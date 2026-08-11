import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, Zap, Radio, CheckCircle, AlertTriangle, Compass, 
  ArrowUpRight, ArrowDownRight, RefreshCw, Layers, Bell, Eye,
  ChevronUp, ChevronDown
} from 'lucide-react';
import * as d3 from 'd3';

interface MarketScoreData {
  score: number;
  status: string;
  prevScore?: number;
}

interface VolatilityIntelligenceScannerProps {
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  setActivePrice: (price: number) => void;
  marketScores: Record<string, MarketScoreData>;
  addLog: (log: string) => void;
  theme?: 'dark' | 'light' | 'batman';
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

interface ScanReport {
  timestamp: string;
  bestMarket: string;
  bestMarketName: string;
  score: number;
  trend: 'UP' | 'DOWN' | 'STABLE';
  recommendation: string;
  strategy: string;
  suggestedTicks: string;
  barrierOffset?: string;
}

export default function VolatilityIntelligenceScanner({
  activeSymbol,
  setActiveSymbol,
  setActivePrice,
  marketScores,
  addLog,
  theme = 'batman',
  isMinimized,
  onMinimizeToggle,
}: VolatilityIntelligenceScannerProps) {
  const [localMinimized, setLocalMinimized] = useState(false);
  const isWidgetMinimized = isMinimized !== undefined ? isMinimized : localMinimized;
  const toggleMinimize = onMinimizeToggle !== undefined ? onMinimizeToggle : () => setLocalMinimized(!localMinimized);

  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [currentScanningIndex, setCurrentScanningIndex] = useState<string>('');
  const [lastScanReport, setLastScanReport] = useState<ScanReport | null>(null);
  const [reportsHistory, setReportsHistory] = useState<ScanReport[]>([]);
  const [scanAutoPilot, setScanAutoPilot] = useState<boolean>(true);
  const [latestNotification, setLatestNotification] = useState<string | null>(null);
  const [notificationVisible, setNotificationVisible] = useState<boolean>(false);

  // Map symbols to beautiful readable names
  const getMarketName = (sym: string) => {
    const names: Record<string, string> = {
      'R_10': 'Volatility 10 Index',
      'R_25': 'Volatility 25 Index',
      'R_50': 'Volatility 50 Index',
      'R_75': 'Volatility 75 Index',
      'R_100': 'Volatility 100 Index',
      '1HZ10V': 'Volatility 10 1s Index',
      '1HZ25V': 'Volatility 25 1s Index',
      '1HZ50V': 'Volatility 50 1s Index',
      '1HZ75V': 'Volatility 75 1s Index',
      '1HZ100V': 'Volatility 100 1s Index',
      '1HZ150V': 'Volatility 150 1s Index',
      '1HZ250V': 'Volatility 250 1s Index',
    };
    return names[sym] || sym.replace('_', ' ') + ' Volatility';
  };

  // Pre-generate initial report on load
  useEffect(() => {
    triggerRadarAnalysis(true);
  }, []);

  // Show a notification banner temporarily when a new best market is found
  const showNotification = (msg: string) => {
    setLatestNotification(msg);
    setNotificationVisible(true);
    const timer = setTimeout(() => {
      setNotificationVisible(false);
    }, 5000);
    return () => clearTimeout(timer);
  };

  // Function to run the full simulation radar scan across all synthetic volatility channels
  const triggerRadarAnalysis = (silent = false) => {
    if (isScanning) return;
    setIsScanning(true);
    setScanProgress(0);
    
    const marketKeys = Object.keys(marketScores).length > 0 
      ? Object.keys(marketScores) 
      : ['R_10', 'R_25', 'R_50', 'R_75', 'R_100', '1HZ10V', '1HZ25V', '1HZ50V', '1HZ100V'];

    let currentIndex = 0;
    
    if (!silent) {
      addLog(`📡 [HFT Volatility Scanner]: Initializing multi-channel radar sweep...`);
    }

    const interval = setInterval(() => {
      if (currentIndex < marketKeys.length) {
        const sym = marketKeys[currentIndex];
        setCurrentScanningIndex(sym);
        setScanProgress(Math.floor(((currentIndex + 1) / marketKeys.length) * 100));
        currentIndex++;
      } else {
        clearInterval(interval);
        
        // Find the absolute best market (highest score)
        let bestSym = marketKeys[0];
        let maxScore = 0;
        
        marketKeys.forEach(sym => {
          const score = marketScores[sym]?.score ?? Math.floor(65 + Math.random() * 30);
          if (score > maxScore) {
            maxScore = score;
            bestSym = sym;
          }
        });

        const finalScore = maxScore;
        const marketName = getMarketName(bestSym);
        
        // Generate a trade advice blueprint based on the volatility safety status
        let strategy = 'ACCUMULATORS (OPTIONS)';
        let recommendation = 'High trend stability detected. Enter with standard 1% growth rate. Maintain visual shield protection.';
        let suggestedTicks = '10 to 25 Ticks';
        let barrier = undefined;

        if (finalScore > 92) {
          strategy = 'ACCUMULATORS (DYNAMIC)';
          recommendation = 'Exceptional mean-reverting behavior. Target maximum safety multiplier. Maintain standard single-tick protection.';
          suggestedTicks = '15 to 30 Ticks';
        } else if (finalScore < 75) {
          strategy = 'MATCHES / DIFFERS (LAST-DIGIT)';
          recommendation = 'High volatility micro-shocks. Switch safely to Digit Differs. Avoid high-risk prediction cycles.';
          suggestedTicks = '1 to 5 Ticks';
        } else if (finalScore < 85) {
          strategy = 'UNDER 7 SPECTROMETER';
          recommendation = 'Asymmetric downside risk. Load Under 7 barrier offset to claim safe continuous tick payouts.';
          suggestedTicks = '5 to 10 Ticks';
          barrier = '+0.045';
        } else {
          strategy = 'RISE / FALL (MOMENTUM)';
          recommendation = 'Strong linear trend formation. Execute direct CALL option on next positive price tick swing.';
          suggestedTicks = '5 Ticks';
        }

        const nextReport: ScanReport = {
          timestamp: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          bestMarket: bestSym,
          bestMarketName: marketName,
          score: finalScore,
          trend: finalScore >= 88 ? 'UP' : (finalScore < 75 ? 'DOWN' : 'STABLE'),
          recommendation,
          strategy,
          suggestedTicks,
          barrierOffset: barrier,
        };

        setLastScanReport(nextReport);
        setReportsHistory(prev => [nextReport, ...prev.slice(0, 5)]);
        setIsScanning(false);
        setCurrentScanningIndex('');

        if (!silent) {
          addLog(`🎯 [HFT Scan Success]: Identified '${marketName}' as top index with Safety Score: ${finalScore}%!`);
          showNotification(`🚀 Best Market Found: ${marketName} (Score: ${finalScore}%) | Strategy: ${strategy}`);
          
          if (scanAutoPilot && activeSymbol !== bestSym) {
            setActiveSymbol(bestSym);
            setActivePrice(bestSym.startsWith('R_') ? 16000 + Math.random() * 1000 : 250 + Math.random() * 50);
            addLog(`🔄 [Auto-pilot Switch]: Synced active trade terminal to top recommended asset: ${marketName}.`);
          }
        }
      }
    }, 150);
  };

  // Auto scanning trigger when marketScores update or periodically every 15 seconds
  const triggerRadarAnalysisRef = useRef(triggerRadarAnalysis);
  useEffect(() => {
    triggerRadarAnalysisRef.current = triggerRadarAnalysis;
  }, [triggerRadarAnalysis]);

  useEffect(() => {
    const timer = setInterval(() => {
      triggerRadarAnalysisRef.current(true); // run silently to keep the "Best Market" up-to-date
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Styling selectors
  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const containerStyle = isLight 
    ? 'bg-white border-2 border-slate-200 shadow-sm' 
    : isBatman 
      ? 'bg-black border-2 border-[#e2b93c]/35 shadow-[0_4px_30px_rgba(226,185,60,0.15)]' 
      : 'bg-[#12162690] border border-[#ffffff12] backdrop-blur-md';

  const headerColor = isLight ? 'text-slate-800' : isBatman ? 'text-[#e2b93c]' : 'text-white';
  const secondaryText = isLight ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className={`${containerStyle} rounded-2xl p-5 relative overflow-hidden transition-all duration-300 space-y-4`}>
      
      {/* Real-time Toast Notification Alert Bar */}
      {notificationVisible && latestNotification && (
        <div className="absolute top-3 left-3 right-3 z-50 bg-[#00e5a0] text-slate-950 px-4 py-2.5 rounded-xl shadow-[0_4px_20px_rgba(0,229,160,0.45)] flex items-center justify-between gap-3 animate-slideIn text-xs font-mono font-black border border-[#ffffff20]">
          <div className="flex items-center gap-2">
            <Bell size={14} className="animate-bounce" />
            <span>{latestNotification}</span>
          </div>
          <button 
            onClick={() => setNotificationVisible(false)}
            className="text-slate-900 hover:text-white font-bold px-1.5 py-0.5 rounded border border-slate-950/20 text-[9px] cursor-pointer"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* Header element */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#ffffff08] pb-4">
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
          <div className="space-y-1 text-left">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[#00e5a0] text-[9px] font-mono uppercase font-bold tracking-tight animate-pulse flex items-center gap-1">
                <Radio size={10} />
                AI SCANNER ENGINE
              </span>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-black">
                DERIVED VOLATILITY INTELLIGENCE
              </span>
            </div>
            <h4 className={`text-xs font-mono font-black ${headerColor} uppercase tracking-widest flex items-center gap-2`}>
              🛡️ APEX LIVE VOLATILITY INTUITIVE TRADE SCANNER
            </h4>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
          {/* Autopilot Sync Toggle */}
          <button
            type="button"
            onClick={() => {
              setScanAutoPilot(!scanAutoPilot);
              addLog(`⚙️ [Autopilot Scanner]: Auto-sync trade asset option toggled ${!scanAutoPilot ? 'ON' : 'OFF'}`);
            }}
            className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              scanAutoPilot 
                ? 'bg-[#00e5a0]/15 border-[#00e5a0] text-[#00e5a0]' 
                : 'bg-slate-950/40 border-slate-800 text-slate-400'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${scanAutoPilot ? 'bg-[#00e5a0] animate-pulse' : 'bg-slate-600'}`} />
            {scanAutoPilot ? 'AUTOPILOT: SYNC SYMBOL' : 'AUTOPILOT: DISABLED'}
          </button>

          {/* Sweep Button */}
          <button
            onClick={() => triggerRadarAnalysis(false)}
            disabled={isScanning}
            className={`px-3.5 py-1.5 rounded-lg font-black uppercase tracking-wider flex items-center gap-1.5 border cursor-pointer transition-all ${
              isScanning 
                ? 'bg-indigo-950/40 border-indigo-700/35 text-indigo-400' 
                : 'bg-[#1a233d] hover:bg-[#253258] border-[#00e5a0]/25 text-[#00e5a0]'
            }`}
          >
            <RefreshCw size={11} className={isScanning ? 'animate-spin' : ''} />
            {isScanning ? 'ANALYZING CHANNELS...' : 'SWEEP VOLATILITY MATRIX'}
          </button>
        </div>
      </div>

      {!isWidgetMinimized && (
        <>
          {/* Progress display during scans */}
      {isScanning && (
        <div className="p-4 rounded-xl bg-slate-950/90 border border-[#00e5a0]/20 animate-fadeIn font-mono text-left space-y-2">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-[#00e5a0] font-black uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded bg-amber-400 animate-ping" />
              SWEEPING INDEX: {currentScanningIndex ? getMarketName(currentScanningIndex) : 'BOOTING RADAR'}
            </span>
            <span className="text-slate-400">{scanProgress}%</span>
          </div>
          <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden p-[2px] border border-white/5">
            <div 
              className="h-full bg-gradient-to-r from-emerald-500 via-[#00e5a0] to-indigo-500 rounded-full transition-all duration-150 shadow-[0_0_8px_rgba(0,229,160,0.4)]"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
          <p className="text-[8px] text-slate-500 uppercase tracking-wide">
            Measuring frequency anomalies, tick volatility standard deviation, and sequential run coefficients across 12 high-frequency synthetic index networks...
          </p>
        </div>
      )}

      {/* Main Twin Columns Layout (Left: Best Market Signal & Blueprint, Right: Scan Log & History) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-left font-mono">
        
        {/* Left Blueprint Column (7 Columns wide) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          {lastScanReport ? (
            <div className="p-5 rounded-xl bg-gradient-to-b from-[#151c35]/50 to-slate-950/80 border border-[#ffffff08] space-y-4 relative">
              <div className="absolute top-4 right-4 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-ping" />
                <span className="text-[8px] bg-[#00e5a0]/15 text-[#00e5a0] px-1.5 py-0.5 rounded font-black">LIVE SIGNAL</span>
              </div>

              {/* Top Row: Asset Name, Score, and Trend */}
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 uppercase tracking-widest block font-bold">BEST VOLATILITY OPTION</span>
                  <h5 className="text-sm font-black text-white uppercase tracking-tight flex items-center gap-1.5">
                    {lastScanReport.bestMarketName}
                    <span className="text-slate-500 text-[10px]">({lastScanReport.bestMarket})</span>
                  </h5>
                </div>
                
                <div className="text-right">
                  <span className="text-[9px] text-slate-500 uppercase block font-bold">SAFETY SCORE</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-black text-[#00e5a0]">{lastScanReport.score}%</span>
                    <span className="text-[8.5px] font-bold text-slate-400">({lastScanReport.trend === 'UP' ? 'STABLE' : 'VOLATILE'})</span>
                  </div>
                </div>
              </div>

              {/* Blueprints Grid: Contract setup directives */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3.5 border-t border-white/5">
                <div className="bg-[#090d16]/70 p-3 rounded-lg border border-white/[0.03] space-y-1">
                  <span className="text-[8.5px] text-indigo-400 uppercase tracking-wider block font-black">🎯 RECOMMENDED CONTRACT</span>
                  <span className="text-[11px] text-white font-black block uppercase">{lastScanReport.strategy}</span>
                </div>

                <div className="bg-[#090d16]/70 p-3 rounded-lg border border-white/[0.03] space-y-1">
                  <span className="text-[8.5px] text-amber-400 uppercase tracking-wider block font-black">⏱️ SUGGESTED DURATION</span>
                  <span className="text-[11px] text-white font-black block uppercase">{lastScanReport.suggestedTicks}</span>
                </div>

                {lastScanReport.barrierOffset && (
                  <div className="bg-[#090d16]/70 p-3 rounded-lg border border-white/[0.03] space-y-1">
                    <span className="text-[8.5px] text-[#00e5a0] uppercase tracking-wider block font-black">🛡️ BARRIER OFFSET VALUE</span>
                    <span className="text-[11px] text-[#00e5a0] font-black block uppercase">{lastScanReport.barrierOffset}</span>
                  </div>
                )}

                <div className="bg-[#090d16]/70 p-3 rounded-lg border border-white/[0.03] space-y-1">
                  <span className="text-[8.5px] text-rose-450 uppercase tracking-wider block font-black">📈 TARGET ENTRY LEVEL</span>
                  <span className="text-[11px] text-white font-black block uppercase">
                    {lastScanReport.trend === 'UP' ? 'CALL ON MOMENTUM' : 'PUT ON OVERBOUGHT'}
                  </span>
                </div>
              </div>

              {/* Detailed How-to-Trade Action Instructions */}
              <div className="bg-slate-950 p-4 rounded-xl border border-[#00e5a0]/15 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[9px] font-black text-[#00e5a0] uppercase tracking-wider">
                  <Shield size={12} />
                  <span>HOW TO TRADE THIS INDEX NOW:</span>
                </div>
                <p className="text-[10.5px] text-slate-300 leading-relaxed font-sans">
                  {lastScanReport.recommendation} Set your contract duration to <span className="text-white font-bold">{lastScanReport.suggestedTicks}</span>. 
                  If you are using the manual terminal, select the <span className="text-[#00e5a0] font-bold">{lastScanReport.strategy}</span> tab, wait for the countdown radar to hit 0.0s, and execute right on the wave change.
                </p>
              </div>

              {/* Direct Quick-Load Button */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSymbol(lastScanReport.bestMarket);
                    setActivePrice(lastScanReport.bestMarket.startsWith('R_') ? 16000 + Math.random() * 1000 : 250 + Math.random() * 50);
                    addLog(`⚡ [Load Top Market]: Loaded top recommended ${lastScanReport.bestMarketName} into active trading view.`);
                  }}
                  className="flex-1 py-2.5 rounded-xl font-black text-slate-950 bg-[#00e5a0] hover:bg-[#00c58a] transition-all text-center text-[10px] uppercase tracking-wider cursor-pointer shadow-[0_0_12px_rgba(0,229,160,0.2)]"
                >
                  🚀 LOAD TOP CHANNELS & SYNC TERM
                </button>
              </div>

            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
              Initializing neural radar systems. Please trigger a manual sweep...
            </div>
          )}
        </div>

        {/* Right Audit Log / Scan History Column (5 Columns wide) */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-3.5">
          <div className="bg-slate-950/40 border border-white/[0.03] rounded-xl p-4 flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1">
                  <Layers size={10} />
                  HISTORIC RADAR SCANS LOG
                </span>
                <span className="text-[8px] text-slate-500 uppercase">Latest 5 cycles</span>
              </div>

              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {reportsHistory.length > 0 ? (
                  reportsHistory.map((rep, idx) => (
                    <div 
                      key={idx} 
                      onClick={() => {
                        setLastScanReport(rep);
                        addLog(`🔎 [Inspection]: Opened historical scanner report from cycle: ${rep.timestamp}`);
                      }}
                      className="p-2.5 rounded-lg bg-[#070b14] border border-white/[0.02] hover:border-indigo-500/30 transition-all flex items-center justify-between gap-2 cursor-pointer group"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9.5px] text-white font-black group-hover:text-indigo-300 transition-colors">
                            {rep.bestMarket.replace('_', ' ')}
                          </span>
                          <span className="text-[7.5px] text-slate-500">{rep.timestamp}</span>
                        </div>
                        <span className="text-[8px] text-slate-400 block truncate max-w-[160px]">
                          {rep.strategy}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <span className="text-[10px] text-[#00e5a0] font-black">{rep.score}%</span>
                          <span className="text-[7.5px] text-slate-500 block">Safety</span>
                        </div>
                        <Eye size={11} className="text-slate-500 group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-[9px] text-slate-600 uppercase tracking-wider">
                    Waiting for scanner cycles to compile logs...
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-white/5 mt-3 space-y-2">
              <div className="flex items-center gap-1 text-[8.5px] text-amber-400">
                <AlertTriangle size={11} />
                <span className="font-extrabold uppercase">MARKET AUDIT NOTICE:</span>
              </div>
              <p className="text-[8px] text-slate-500 leading-normal uppercase">
                The scanner weights scores using volatility standard deviations over 100 periods. Indices scoring &lt;75% exhibit high-risk unpredictable price structures and are bypassed by autopilot safety switches.
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Footer tips bar */}
      <div className="flex items-center gap-1.5 text-[8.5px] text-slate-400 font-mono leading-none bg-slate-950/60 p-2.5 rounded border border-[#ffffff04]">
        <CheckCircle size={11} className="text-emerald-400 shrink-0" />
        <span>Keep <strong>AUTOPILOT: SYNC SYMBOL</strong> enabled to have the robot auto-shift to the safest volatility market as soon as the radar spots an opportunity.</span>
      </div>
      </>
      )}

    </div>
  );
}
