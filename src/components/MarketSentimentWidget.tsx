import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gauge, TrendingUp, TrendingDown, ShieldAlert, Sparkles, AlertCircle, Info, Bell, Volume2, Shield, ChevronUp, ChevronDown } from 'lucide-react';

interface MarketScoreData {
  score: number;
  status: string;
  prevScore?: number;
}

interface MarketSentimentWidgetProps {
  marketScores: Record<string, MarketScoreData>;
  theme?: 'dark' | 'light' | 'batman';
  addLog: (msg: string) => void;
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

export default function MarketSentimentWidget({
  marketScores,
  theme = 'batman',
  addLog,
  isMinimized,
  onMinimizeToggle,
}: MarketSentimentWidgetProps) {
  const [localMinimized, setLocalMinimized] = useState(false);
  const isWidgetMinimized = isMinimized !== undefined ? isMinimized : localMinimized;
  const toggleMinimize = onMinimizeToggle !== undefined ? onMinimizeToggle : () => setLocalMinimized(!localMinimized);

  const [history, setHistory] = useState<number[]>([76, 75, 77, 76, 78, 80, 79, 81, 80, 82]);

  // Global Volatility Threshold Settings (Volatility = 100 - Safety Score)
  const [volatilityThreshold, setVolatilityThreshold] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('titan-volatility-threshold');
      return saved ? Number(saved) : 95;
    } catch {
      return 95;
    }
  });

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('titan-notifications-enabled');
      return saved ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const [permissionStatus, setPermissionStatus] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  // Keep track of active in-app floating banner state
  const [inAppAlert, setInAppAlert] = useState<{ id: string; symbol: string; volatility: number; message: string; timestamp: string } | null>(null);

  // Auto dismiss alert after 6s
  useEffect(() => {
    if (inAppAlert) {
      const timer = setTimeout(() => {
        setInAppAlert(null);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [inAppAlert]);

  // Track which indices have breached in the previous cycle to avoid notification spam
  const lastBreachedRef = useRef<Record<string, boolean>>({});
  // Track which indices were in a high-volatility state (safety score < 65) to monitor transition to stable trend (score > 90)
  const highVolatilityMarketsRef = useRef<Record<string, boolean>>({});

  // Helper to trigger transition alert when moving from <65 to >90
  const triggerTransitionAlert = (symbol: string, score: number) => {
    const symbolLabel = symbol.replace('_', ' ');
    const message = `🚀 [TRADE OPPORTUNITY]: Monitored index ${symbolLabel} has stabilized from high volatility into a clean trend! Safety Score: ${score}% (Stable > 90%).`;
    
    // 1. Add log to cockpit terminal
    addLog(message);

    // 2. Trigger HTML5 Native Desktop Notification if configured and approved
    if (notificationsEnabled && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const notification = new Notification(`🚀 TRADE OPPORTUNITY: ${symbolLabel}`, {
          body: `Index has stabilized with a Safety Score of ${score}%. Potential high-probability trading setup.`,
          tag: `stability-transition-${symbol}`,
          requireInteraction: false
        });
        
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      } catch (e) {
        console.error('Desktop Notification error:', e);
      }
    }
  };

  // Helper to trigger the notification & alert
  const triggerVolatilityAlert = (symbol: string, volatility: number) => {
    const symbolLabel = symbol.replace('_', ' ');
    const message = `⚠️ [VOLATILITY SPIKE ALERT]: Monitored index ${symbolLabel} has breached safety limits! Current Volatility: ${volatility}% (Threshold Limit: ${volatilityThreshold}%).`;
    
    // 1. Add log to cockpit terminal
    addLog(message);
    
    // 2. Set an in-app visual toast banner
    setInAppAlert({
      id: Date.now().toString(),
      symbol,
      volatility,
      message,
      timestamp: new Date().toLocaleTimeString()
    });

    // 3. Play a soft diagnostic warning alert
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, audioCtx.currentTime); // alert note
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      // Audio permission blocked or not supported
    }

    // 4. Trigger HTML5 Native Desktop Notification if configured and approved
    if (notificationsEnabled && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const notification = new Notification(`⚠️ VOLATILITY ALERT: ${symbolLabel}`, {
          body: `Index volatility surged to ${volatility}%, exceeding your customized threshold setting of ${volatilityThreshold}%.`,
          tag: `volatility-breach-${symbol}`,
          requireInteraction: false
        });
        
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      } catch (e) {
        console.error('Desktop Notification error:', e);
      }
    }
  };

  // Real-time volatility monitoring scanner
  useEffect(() => {
    if (!marketScores) return;
    
    const currentBreaches: Record<string, boolean> = {};
    
    Object.keys(marketScores).forEach((symbol) => {
      const data = marketScores[symbol];
      if (!data) return;
      
      const score = data.score;
      const volatility = 100 - score; // Volatility % = 100 - Safety Index
      
      if (volatility >= volatilityThreshold) {
        currentBreaches[symbol] = true;
        
        // If it was not breached in the previous cycle
        if (!lastBreachedRef.current[symbol]) {
          triggerVolatilityAlert(symbol, volatility);
        }
      }

      // Track transition from high-volatility (score < 65) to stable trend (score > 90)
      if (score < 65) {
        highVolatilityMarketsRef.current[symbol] = true;
      } else if (score > 90) {
        if (highVolatilityMarketsRef.current[symbol]) {
          triggerTransitionAlert(symbol, score);
          highVolatilityMarketsRef.current[symbol] = false;
        }
      }
    });
    
    // Maintain breach states to prevent spamming
    lastBreachedRef.current = currentBreaches;
  }, [marketScores, volatilityThreshold, notificationsEnabled]);

  // Request browser Notification API permission
  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      addLog("❌ Browser environment does not support standard HTML5 Notifications.");
      return;
    }
    
    addLog("📡 Requesting browser Desktop Notification permissions channel...");
    try {
      const permission = await Notification.requestPermission();
      setPermissionStatus(permission);
      if (permission === 'granted') {
        addLog("🟢 Browser Desktop Notification permission GRANTED. Initializing real-time channel.");
        new Notification("Deriv Quantum Node Status", {
          body: "Desktop volatility alert system is fully authorized & armed."
        });
      } else {
        addLog("⚠️ Browser Desktop Notification permission was rejected.");
      }
    } catch (err) {
      addLog(`⚠️ Failed to set permission: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // Extract and compute scores
  const sentimentDetails = useMemo(() => {
    const keys = Object.keys(marketScores);
    if (keys.length === 0) {
      return {
        score: 75,
        avgIndices: 75,
        avgForex: 75,
        spikeCount: 0,
        status: 'NEUTRAL',
        colorClass: 'text-amber-400',
        bgClass: 'bg-amber-500/10 border-amber-500/20',
        desc: 'Establishing market connections...',
        advice: 'Synchronizing real-time feeds.',
      };
    }

    const indicesScores: number[] = [];
    const forexScores: number[] = [];
    let spikeCount = 0;

    keys.forEach((key) => {
      const score = marketScores[key]?.score ?? 75;
      if (score < 70) spikeCount++;

      // Distinguish category based on naming convention
      const isForex = key.includes('_');
      if (isForex) {
        forexScores.push(score);
      } else {
        indicesScores.push(score);
      }
    });

    const avgIndices = indicesScores.length > 0 
      ? indicesScores.reduce((sum, s) => sum + s, 0) / indicesScores.length 
      : 80;
    
    const avgForex = forexScores.length > 0 
      ? forexScores.reduce((sum, s) => sum + s, 0) / forexScores.length 
      : 85;

    // Combined Safety Score (higher score = more stable/bullish sentiment, lower score = fear/high volatility)
    const rawScore = (avgIndices + avgForex) / 2;
    const score = Math.round(rawScore);

    let status = 'NEUTRAL';
    let colorClass = 'text-amber-400';
    let bgClass = 'bg-amber-500/10 border-amber-500/20';
    let desc = 'Balanced volatility. Market conditions are steady and suitable for standard cycle operations.';
    let advice = 'Recommendation: Proceed with standard trade sizes and balanced tick targets.';

    if (score >= 85) {
      status = 'EXTREME STABILITY / RISK-ON';
      colorClass = 'text-emerald-450 text-[#00e5a0]';
      bgClass = 'bg-emerald-500/10 border-emerald-500/20';
      desc = 'Prisinte safety conditions. Volatility is minimal, indicating a highly predictable and calm trend environment.';
      advice = 'Recommendation: Optimal environment for standard/high-tick cycles. Low Differ crash risk.';
    } else if (score >= 75) {
      status = 'OPTIMISTIC STABILITY / STEADY';
      colorClass = 'text-indigo-400';
      bgClass = 'bg-indigo-500/10 border-indigo-500/20';
      desc = 'Constructive trend stability. Most indices and majors are cycling smoothly with low-amplitude noise.';
      advice = 'Recommendation: Good conditions for automated cycle growth with minimal safety offsets.';
    } else if (score >= 65) {
      status = 'CHOPPY / ELEVATED VOLATILITY';
      colorClass = 'text-orange-400';
      bgClass = 'bg-orange-500/10 border-orange-500/20';
      desc = 'Markets experiencing moderate structural shakes. Fast price movements observed across active assets.';
      advice = 'Recommendation: Increase safety barrier spacing and consider scaling down active stake sizing.';
    } else {
      status = 'EXTREME FEAR / EXTREME VOLATILITY';
      colorClass = 'text-rose-450 text-rose-400';
      bgClass = 'bg-rose-500/10 border-rose-500/20';
      desc = 'High-frequency whipsaws and crash spikes detected. Multiple markets breaching standard safety bands.';
      advice = 'Recommendation: Exercise high caution. Enable Circuit Breaker protections or implement wide cushions.';
    }

    return {
      score,
      avgIndices: Math.round(avgIndices),
      avgForex: Math.round(avgForex),
      spikeCount,
      status,
      colorClass,
      bgClass,
      desc,
      advice,
    };
  }, [marketScores]);

  // Track wave trigger for framer-motion subtle wave entry/exit animations
  const [waveTrigger, setWaveTrigger] = useState<number>(0);
  const lastScoreRef = useRef<number>(75);

  useEffect(() => {
    const currentScore = sentimentDetails.score;
    if (lastScoreRef.current === 75 && currentScore !== 75) {
      lastScoreRef.current = currentScore;
      return;
    }
    const diff = Math.abs(currentScore - lastScoreRef.current);
    if (diff >= 3) {
      setWaveTrigger(prev => prev + 1);
      addLog(`🌊 [Market Sentiment Wave]: Detected significant safety index shift of ${diff}% (Current: ${currentScore}%). Dispatching visual wave pulse.`);
      lastScoreRef.current = currentScore;
    }
  }, [sentimentDetails.score, addLog]);

  // Periodic history record
  const currentScoreRef = useRef(sentimentDetails.score);
  useEffect(() => {
    currentScoreRef.current = sentimentDetails.score;
  }, [sentimentDetails.score]);

  useEffect(() => {
    const timer = setInterval(() => {
      setHistory((prev) => {
        const nextHist = [...prev, currentScoreRef.current];
        if (nextHist.length > 15) {
          nextHist.shift();
        }
        return nextHist;
      });
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const widgetBg = isLight 
    ? 'bg-white border-slate-200 shadow-md text-slate-800' 
    : isBatman 
      ? 'bg-[#04060a]/95 border-[#e2b93c]/20 shadow-[0_4px_24px_rgba(226,185,60,0.05)]' 
      : 'bg-[#12162690] border-[#ffffff12] backdrop-blur-md shadow-xl';

  const headingColor = isBatman ? 'text-[#e2b93c]' : 'text-[#e3e6ed]';
  const labelColor = isLight ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className={`p-5 rounded-2xl border transition-all duration-300 flex flex-col gap-4 text-left ${widgetBg}`}>
      
      {/* FLOATING IN-APP CRITICAL BREACH ALERT TOAST */}
      {inAppAlert && (
        <div className="bg-rose-950/95 border-2 border-rose-500/40 text-rose-100 p-4 rounded-xl shadow-[0_8px_32px_rgba(239,68,68,0.3)] flex items-start gap-3.5 animate-fade-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-rose-500" />
          <div className="p-2 bg-rose-500/20 text-rose-400 rounded-lg shrink-0 animate-bounce">
            <ShieldAlert size={18} />
          </div>
          <div className="flex-1 font-mono text-left space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-[9px] font-black text-rose-300 uppercase tracking-widest">
                CRITICAL LIMIT EXCEEDED ({inAppAlert.volatility}%)
              </span>
              <span className="text-[8px] text-rose-400">{inAppAlert.timestamp}</span>
            </div>
            <p className="text-[11px] leading-relaxed font-bold">
              Market index <strong className="text-white underline">{inAppAlert.symbol.replace('_', ' ')}</strong> volatility peaked at {inAppAlert.volatility}%, breaching safety limits.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInAppAlert(null)}
            className="text-rose-400 hover:text-white transition-colors cursor-pointer self-start p-1 font-bold text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Widget Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/[0.05] pb-3">
        <div className="flex items-center gap-2">
          {/* MINIMIZE BUTTON */}
          <button
            type="button"
            onClick={toggleMinimize}
            className="p-1 rounded bg-slate-950/60 border border-white/10 text-slate-400 hover:text-white hover:border-[#00e5a0]/40 transition-colors cursor-pointer mr-1"
            title={isWidgetMinimized ? "Expand Widget" : "Minimize Widget"}
          >
            {isWidgetMinimized ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
          <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 animate-pulse">
            <Gauge size={16} />
          </div>
          <div>
            <h3 className={`text-xs font-mono font-black uppercase tracking-wider ${headingColor} flex items-center gap-1.5`}>
              REAL-TIME MARKET SENTIMENT TERMINAL
            </h3>
            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
              Aggregate Volatility Index & Forex Stability Scanner (0% = Crash Risk, 100% = Pristine Calm)
            </p>
          </div>
        </div>
        <span className="text-[9px] font-mono font-bold bg-[#00e5a0]/10 border border-[#00e5a0]/20 text-[#00e5a0] px-2 py-0.5 rounded-full flex items-center gap-1">
          <Sparkles size={10} className="animate-spin-slow" /> LIVE SENTIMENT INDEX
        </span>
      </div>

      {!isWidgetMinimized && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Left Side: Circular Gauge */}
        <div className="md:col-span-3 flex flex-col items-center justify-center p-3 bg-black/35 rounded-xl border border-white/[0.03] relative min-h-[140px] overflow-hidden">
          {/* Subtle concentric wave entry/exit animation triggers */}
          <AnimatePresence>
            {waveTrigger > 0 && (
              <>
                <motion.div
                  key={`wave-1-${waveTrigger}`}
                  initial={{ scale: 0.6, opacity: 0.8 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.6, ease: "easeOut" }}
                  className="absolute w-24 h-24 rounded-full border border-indigo-500/50 pointer-events-none bg-indigo-500/5"
                />
                <motion.div
                  key={`wave-2-${waveTrigger}`}
                  initial={{ scale: 0.6, opacity: 0.6 }}
                  animate={{ scale: 2.8, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.9, ease: "easeOut", delay: 0.2 }}
                  className="absolute w-24 h-24 rounded-full border border-[#00e5a0]/40 pointer-events-none bg-[#00e5a0]/3"
                />
              </>
            )}
          </AnimatePresence>

          <div className="relative w-24 h-24 flex items-center justify-center z-10">
            {/* SVG Arc Progress */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="rgba(255,255,255,0.03)"
                strokeWidth="7"
                fill="none"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke={sentimentDetails.score < 65 ? '#ef4444' : sentimentDetails.score < 75 ? '#f97316' : sentimentDetails.score < 85 ? '#6366f1' : '#10b981'}
                strokeWidth="7"
                fill="none"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - sentimentDetails.score / 100)}`}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.span
                key={sentimentDetails.score}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
                className={`text-2xl font-black font-sans leading-none tracking-tight ${sentimentDetails.colorClass}`}
              >
                {sentimentDetails.score}%
              </motion.span>
              <span className="text-[8px] font-mono font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                SAFETY LEVEL
              </span>
            </div>
          </div>
        </div>

        {/* Center Side: Classification and Details */}
        <div className="md:col-span-5 space-y-3">
          <div className="space-y-1">
            <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
              CURRENT MARKET ENVIRONMENT
            </span>
            <div className={`text-sm font-black font-mono tracking-wide ${sentimentDetails.colorClass} flex items-center gap-1.5`}>
              {sentimentDetails.status}
            </div>
          </div>

          <div className={`p-3 rounded-xl border font-mono text-[10.5px] leading-relaxed text-slate-300 ${sentimentDetails.bgClass}`}>
            <p>{sentimentDetails.desc}</p>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#00e5a0] font-bold">
            <AlertCircle size={12} className="shrink-0" />
            <span>{sentimentDetails.advice}</span>
          </div>
        </div>

        {/* Right Side: Sparkline, Category breakdown & Stats */}
        <div className="md:col-span-4 space-y-4">
          {/* Sparkline & Volatility Details */}
          <div className="p-3.5 bg-black/25 border border-white/[0.03] rounded-xl space-y-3">
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
              <span className="font-bold">SENTIMENT TRAJECTORY</span>
              <span className="text-[8.5px] text-slate-500">LAST 15 SECS</span>
            </div>
            
            {/* Render sparkline columns */}
            <div className="h-10 flex items-end gap-[3px] px-1 justify-between">
              {history.map((val, idx) => {
                const heightPct = Math.max(10, val);
                const isLatest = idx === history.length - 1;
                return (
                  <div
                    key={idx}
                    className={`w-full rounded-t-sm transition-all duration-500 ${
                      isLatest 
                        ? 'bg-[#00e5a0]' 
                        : val < 65 
                          ? 'bg-rose-500/60' 
                          : val < 75 
                            ? 'bg-orange-500/60' 
                            : val < 85 
                              ? 'bg-indigo-500/50' 
                              : 'bg-emerald-500/60'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`Sentiment Safety: ${val}%`}
                  />
                );
              })}
            </div>

            {/* Quick Metrics Breakdown */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono border-t border-white/[0.04] pt-2.5">
              <div>
                <span className="text-[8px] text-slate-500 block leading-none uppercase font-bold">INDICES SAFETY</span>
                <span className="text-slate-200 font-extrabold text-[11px] block mt-1">{sentimentDetails.avgIndices}%</span>
              </div>
              <div>
                <span className="text-[8px] text-slate-500 block leading-none uppercase font-bold">FOREX MAJORS</span>
                <span className="text-slate-200 font-extrabold text-[11px] block mt-1">{sentimentDetails.avgForex}%</span>
              </div>
              <div>
                <span className="text-[8px] text-slate-500 block leading-none uppercase font-bold">SPIKE DANGER</span>
                <span className={`font-extrabold text-[11px] block mt-1 ${sentimentDetails.spikeCount > 0 ? 'text-rose-450 text-rose-400' : 'text-[#00e5a0]'}`}>
                  {sentimentDetails.spikeCount} CHANNELS
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* GLOBAL VOLATILITY THRESHOLD MONITOR SETTINGS */}
      <div className="border-t border-white/[0.05] pt-4 mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Control Panel: Slider */}
        <div className="p-3.5 bg-black/35 border border-white/[0.03] rounded-xl flex flex-col justify-between gap-3 text-left">
          <div className="space-y-1">
            <span className="text-[8.5px] font-mono font-black text-indigo-400 uppercase tracking-widest block">
              Global Threshold Configurator
            </span>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200 font-mono">
                TRIGGER VOLATILITY THRESHOLD
              </label>
              <span className="text-xs font-black font-mono text-[#00e5a0] bg-[#00e5a0]/10 px-2 py-0.5 rounded">
                {volatilityThreshold}% VOLATILITY
              </span>
            </div>
            <p className="text-[9.5px] text-slate-400 font-mono leading-relaxed mt-1">
              Fires a high-priority system and desktop alert when any synthetic index's live volatility (100% minus safety) hits or exceeds this limit.
            </p>
          </div>

          <div className="flex items-center gap-4 mt-1">
            <input
              type="range"
              min="70"
              max="99"
              step="1"
              value={volatilityThreshold}
              onChange={(e) => {
                const val = Number(e.target.value);
                setVolatilityThreshold(val);
                try {
                  localStorage.setItem('titan-volatility-threshold', String(val));
                } catch {}
              }}
              className="w-full accent-[#00e5a0] bg-slate-800 h-1.5 rounded-lg cursor-pointer"
            />
            <span className="text-[10px] font-mono text-slate-500 font-bold shrink-0">
              (70% - 99%)
            </span>
          </div>
        </div>

        {/* Right Control Panel: Permissions & Testing */}
        <div className="p-3.5 bg-black/35 border border-white/[0.03] rounded-xl flex flex-col justify-between gap-3 text-left">
          <div className="space-y-1">
            <span className="text-[8.5px] font-mono font-black text-indigo-400 uppercase tracking-widest block">
              Authorization & Status
            </span>
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="font-bold text-slate-200">DESKTOP NOTIFICATIONS</span>
              <div className="flex items-center gap-1.5">
                <span className={`text-[8.5px] font-bold px-1.5 py-0.2 rounded uppercase ${
                  permissionStatus === 'granted' 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                    : permissionStatus === 'denied' 
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                      : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                }`}>
                  {permissionStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-2 font-mono">
            {/* Toggle State */}
            <button
              type="button"
              onClick={() => {
                const nextState = !notificationsEnabled;
                setNotificationsEnabled(nextState);
                try {
                  localStorage.setItem('titan-notifications-enabled', String(nextState));
                } catch {}
                addLog(`🔔 [Notification Config]: Desktop notifications turned ${nextState ? 'ON' : 'OFF'}.`);
              }}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black cursor-pointer transition-all border ${
                notificationsEnabled 
                  ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' 
                  : 'bg-black/30 text-slate-500 border-white/[0.03]'
              }`}
            >
              {notificationsEnabled ? '🔔 ACTIVE' : '🔕 MUTED'}
            </button>

            {/* Request Permission Button */}
            {permissionStatus !== 'granted' && (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="px-3 py-1.5 rounded-lg text-[10px] font-black bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/30 hover:bg-[#00e5a0]/25 transition-all cursor-pointer"
              >
                🔑 REQUEST PERMISSION
              </button>
            )}

            {/* Manual Test Trigger */}
            <button
              type="button"
              onClick={() => {
                triggerVolatilityAlert('R_100', 98);
                setWaveTrigger(prev => prev + 1);
                addLog("🧪 [Diagnostic Test]: Dispatched manual 98% Volatility Alert and wave animation simulation.");
              }}
              className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-slate-900 border border-white/[0.05] hover:border-white/[0.15] text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1"
            >
              🧪 TEST ALERT & WAVE
            </button>

            {/* Transition Test Trigger */}
            <button
              type="button"
              onClick={() => {
                highVolatilityMarketsRef.current['R_100'] = true; // Mark as previously volatile
                triggerTransitionAlert('R_100', 95);
                addLog("🧪 [Diagnostic Test]: Simulated transition of R_100 from <65 Safety to 95% Safety. Opportunity notification triggered.");
              }}
              className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-slate-900 border border-white/[0.05] hover:border-white/[0.15] text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1"
            >
              🧪 TEST TRANSITION
            </button>
          </div>
        </div>
      </div>
      </>
      )}

    </div>
  );
}

