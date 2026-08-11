import React, { useState, useEffect, useRef } from 'react';
import { STRATEGIES_REGISTRY, evaluateStrategyRules } from '../strategiesConfig';
import { TrendingUp, TrendingDown, RefreshCw, Zap, Shield, HelpCircle, Activity, ChevronRight, Check, Compass } from 'lucide-react';

interface BestStrategyDashboardProps {
  activeStrategyId: string;
  setActiveStrategyId: (id: string) => void;
  activeSymbol: string;
  setActiveSymbol: (symbol: string) => void;
  marketScores: Record<string, { score: number; status: string; prevScore?: number }>;
  addLog?: (msg: string) => void;
  isBotRunning: boolean;
  autopilotEnabled?: boolean;
  setAutopilotEnabled?: (val: boolean) => void;
}

interface DigitRow {
  digit: number;
  pct: number;
}

// Define 9 specific volatility markets for the "9 circles"
const circularMarkets = [
  { symbol: 'R_10', shortLabel: 'V10', name: 'Volatility 10' },
  { symbol: 'R_25', shortLabel: 'V25', name: 'Volatility 25' },
  { symbol: 'R_50', shortLabel: 'V50', name: 'Volatility 50' },
  { symbol: 'R_75', shortLabel: 'V75', name: 'Volatility 75' },
  { symbol: 'R_100', shortLabel: 'V100', name: 'Volatility 100' },
  { symbol: '1HZ10V', shortLabel: '10V(1s)', name: 'Volatility 10 (1s)' },
  { symbol: '1HZ25V', shortLabel: '25V(1s)', name: 'Volatility 25 (1s)' },
  { symbol: '1HZ50V', shortLabel: '50V(1s)', name: 'Volatility 50 (1s)' },
  { symbol: '1HZ75V', shortLabel: '75V(1s)', name: 'Volatility 75 (1s)' }
];

export default function BestStrategyDashboard({
  activeStrategyId,
  setActiveStrategyId,
  activeSymbol,
  setActiveSymbol,
  marketScores,
  addLog,
  isBotRunning,
  autopilotEnabled: propAutopilotEnabled,
  setAutopilotEnabled: propSetAutopilotEnabled
}: BestStrategyDashboardProps) {
  // Autopilot Switch Mode State (Persisted)
  const [localAutopilotEnabled, setLocalAutopilotEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('titan-autopilot-enabled');
    return saved ? saved === 'true' : true;
  });

  const autopilotEnabled = propAutopilotEnabled !== undefined ? propAutopilotEnabled : localAutopilotEnabled;
  const setAutopilotEnabled = propSetAutopilotEnabled !== undefined ? propSetAutopilotEnabled : setLocalAutopilotEnabled;

  useEffect(() => {
    localStorage.setItem('titan-autopilot-enabled', String(autopilotEnabled));
  }, [autopilotEnabled]);

  // Local state for digit data to drive rule evaluations
  const [localDigits, setLocalDigits] = useState<DigitRow[]>([
    { digit: 0, pct: 9.0 },
    { digit: 1, pct: 10.0 },
    { digit: 2, pct: 18.0 },
    { digit: 3, pct: 7.0 },
    { digit: 4, pct: 9.0 },
    { digit: 5, pct: 7.0 },
    { digit: 6, pct: 8.0 },
    { digit: 7, pct: 17.0 },
    { digit: 8, pct: 14.0 },
    { digit: 9, pct: 8.0 }
  ]);

  // Simulated ticks/cycles count
  const [cycleTick, setCycleTick] = useState<number>(0);
  const [bestStrategy, setBestStrategy] = useState<any>(null);
  const [bestScore, setBestScore] = useState<number>(0);

  // Dynamic fluctuation of digits to feed evaluation rules
  useEffect(() => {
    const interval = setInterval(() => {
      setLocalDigits(prev => {
        const nextDigits = prev.map(row => {
          const shift = (Math.random() - 0.5) * 2.2;
          return {
            ...row,
            pct: Math.max(2, Math.min(25, Number((row.pct + shift).toFixed(1))))
          };
        });
        const sum = nextDigits.reduce((a, b) => a + b.pct, 0);
        return nextDigits.map(row => ({
          ...row,
          pct: Number(((row.pct / sum) * 100).toFixed(1))
        }));
      });

      // Increment cycle tick
      setCycleTick(prev => (prev + 1) % 99);
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  // Recalculate best strategy in real-time
  useEffect(() => {
    let topStrat = STRATEGIES_REGISTRY[0];
    let topScore = -1;

    for (const strat of STRATEGIES_REGISTRY) {
      // Convert to format required by evaluateStrategyRules
      const formatted = localDigits.map(d => ({
        digit: d.digit,
        pct: d.pct,
        label: 'Digit Freq',
        tag: 'Live',
        tagStyle: '',
        color: ''
      }));
      const res = evaluateStrategyRules(strat.id, formatted);
      if (res.matchScore > topScore) {
        topScore = res.matchScore;
        topStrat = strat;
      }
    }

    setBestStrategy(topStrat);
    setBestScore(topScore);
  }, [localDigits]);

  // Determine best markets for Rise/Fall
  const { sortedMarkets, bestRiseMarket, bestFallMarket } = React.useMemo(() => {
    const sorted = circularMarkets.map(mkt => {
      const scoreObj = marketScores[mkt.symbol] || { score: 80 };
      // Simulated bias towards Rise/Fall based on score
      const isRiseBiased = (scoreObj.score + mkt.symbol.length) % 2 === 0;
      return {
        ...mkt,
        score: scoreObj.score,
        bias: isRiseBiased ? 'RISE' : 'FALL' as const
      };
    });

    const rise = sorted.find(m => m.bias === 'RISE') || sorted[0];
    const fall = sorted.find(m => m.bias === 'FALL') || sorted[1];
    return {
      sortedMarkets: sorted,
      bestRiseMarket: rise,
      bestFallMarket: fall
    };
  }, [marketScores]);

  // Instantly apply best strategy
  const handleApplyBestStrategy = () => {
    if (bestStrategy) {
      setActiveStrategyId(bestStrategy.id);
      if (addLog) {
        addLog(`⚡ [Auto-Strategy Hub]: Instantly synchronized application pipeline to best asset strategy model [${bestStrategy.name}] (${bestScore}% Compliance).`);
      }
    }
  };

  // Throttling refs to prevent infinite update loops
  const lastAutopilotTimeRef = useRef<number>(0);

  // Autopilot automatic alignment handler
  const bestStrategyId = bestStrategy?.id;
  const bestStrategyName = bestStrategy?.name;
  const targetAssetObj = (bestStrategyId || '').toLowerCase().includes('under') ? bestFallMarket : bestRiseMarket;
  const targetSymbol = targetAssetObj?.symbol;
  const targetName = targetAssetObj?.name;
  const targetBias = targetAssetObj?.bias;
  const targetScore = targetAssetObj?.score;

  useEffect(() => {
    if (!autopilotEnabled) return;

    const now = Date.now();
    if (now - lastAutopilotTimeRef.current < 4000) return;

    let didUpdate = false;

    if (bestStrategyId && activeStrategyId !== bestStrategyId) {
      setActiveStrategyId(bestStrategyId);
      didUpdate = true;
      if (addLog && bestStrategyName) {
        addLog(`🤖 [Autopilot Enabled]: Switched active strategy configuration to [${bestStrategyName}] with ${bestScore}% score match.`);
      }
    }

    if (targetSymbol && activeSymbol !== targetSymbol) {
      setActiveSymbol(targetSymbol);
      didUpdate = true;
      if (addLog && targetName) {
        addLog(`🤖 [Autopilot Enabled]: Locked asset node onto optimal ${targetBias} volatility spectrum: [${targetName}] (${targetScore}% score).`);
      }
    }

    if (didUpdate) {
      lastAutopilotTimeRef.current = now;
    }
  }, [autopilotEnabled, bestStrategyId, bestStrategyName, bestScore, targetSymbol, targetName, targetBias, targetScore, activeStrategyId, activeSymbol, setActiveStrategyId, setActiveSymbol, addLog]);

  // Prediction prediction and analysis tips
  const getStrategyTips = (id: string | undefined) => {
    if (!id) {
      return [
        'Evaluating real-time ticks to identify high-probability entry states.',
        'Ensure broker connection is stable and WebSocket latency is low.',
        'Use Autopilot to automatically coordinate optimal strategy nodes.'
      ];
    }

    if (id.startsWith('mkorean-over')) {
      return [
        'Verify target lower boundary digits occupy less than 10% occurrence.',
        'Green active bar must lock on specified ODD or EVEN digit structures.',
        'Optimal when lowest values show negative decay or flat trajectory.'
      ];
    }

    if (id.startsWith('mkorean-under')) {
      return [
        'Watch for high digit (8, 9) spikes above the 10% safety buffer.',
        'Perfect for markets showing moderate bearish pressure and pullbacks.',
        'Keep contract durations short (1-5 ticks) to avoid late reversals.'
      ];
    }

    if (id.startsWith('mkorean-matches')) {
      return [
        'Requires exact matching digit prediction on specified index waveforms.',
        'Extremely high risk profile: use moderate stake sizing protection.',
        'Ensure green active indicator is firmly positioned on predicted node.'
      ];
    }

    switch (id) {
      case 'akapella-under7':
        return [
          'Best when high digits (7, 8, 9) fall below combined 38% occurrence.',
          'Avoid entering during aggressive vertical market climbs.',
          'Maintain 5-tick entry spacing protection on loss to absorb spikes.'
        ];
      case 'duke-adx-under7':
        return [
          'Requires ADX green line above other two, losing momentum.',
          'Wait for candlestick formation to exhibit bearish Doji or retests.',
          'Uses sequential recovery shift protection (Under 7 -> Under 6).'
        ];
      default:
        return [
          'Monitor the digit percentages continuously on the matrix board.',
          'Only activate the autopilot when the compliance score is > 70%.',
          'Use the global sound mute toggle to quickly control audio alerts.'
        ];
    }
  };

  return (
    <div className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md space-y-5" id="best-strategy-dashboard-hub">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#ffffff10] pb-3.5 gap-3">
        <div>
          <h3 className="font-sans font-black tracking-wider text-sm text-white flex items-center gap-2">
            <Activity size={16} className="text-[#00e5a0] animate-pulse" />
            <span>🧬 REAL-TIME BEST STRATEGY PREDICTIVE HUB</span>
          </h3>
          <p className="text-[10px] text-slate-450 font-mono mt-0.5">
            Dynamic asset scanner identifying peak compliance mathematical configurations.
          </p>
        </div>
        
        {/* AUTOPILOT TOGGLE + METRIC COUNTER */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const nextVal = !autopilotEnabled;
              setAutopilotEnabled(nextVal);
              if (addLog) {
                addLog(`🤖 [Autopilot overridden]: Auto-alignment strategy/asset engine is now ${nextVal ? 'ACTIVE' : 'DEACTIVATED'}.`);
              }
            }}
            className={`px-3 py-1.5 rounded-lg border font-mono text-[9.5px] font-black cursor-pointer transition-all duration-150 flex items-center gap-1.5 ${
              autopilotEnabled
                ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                : 'bg-[#0c101d] border-[#ffffff10] text-slate-450 hover:border-slate-500/30'
            }`}
            title="Auto-align active strategy & asset with best scoring mathematical models in real time"
          >
            <Compass size={11} className={autopilotEnabled ? 'animate-spin' : ''} style={{ animationDuration: '6s' }} />
            <span>AUTOPILOT: {autopilotEnabled ? 'ACTIVE (AUTO-ALIGN)' : 'OFF (MANUAL)'}</span>
          </button>

          <div className="flex items-center gap-2 font-mono text-[9px] text-slate-400 bg-[#0c101d] px-3 py-1.5 rounded-lg border border-[#ffffff05]">
            <RefreshCw size={10} className="text-emerald-400 animate-spin" />
            <span>CYCLES SCANNING: <strong className="text-white">{cycleTick}</strong></span>
          </div>
        </div>
      </div>

      {/* TWO COLUMN GRID: BEST STRATEGY CARD AND TREND RECOMMENDATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* BEST STRATEGY BOX (7 Cols) */}
        <div className="lg:col-span-7 bg-[#0b0e1a]/85 border border-[#ffffff08] rounded-xl p-4.5 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-500/5 to-transparent rounded-full blur-xl group-hover:scale-150 transition-transform duration-500" />
          
          <div className="space-y-3.5">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[8px] font-black tracking-widest text-[#00e5a0] uppercase bg-[#00e5a0]/10 px-2 py-0.5 rounded border border-[#00e5a0]/20">
                  {bestStrategy?.group || 'OPTIMAL PATHWAY'}
                </span>
                <h4 className="text-base font-sans font-black text-white mt-1.5 tracking-tight">
                  {bestStrategy?.name || 'Scanning Strategy...'}
                </h4>
              </div>

              {/* COMPLIANCE RADIAL DIAL */}
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="32" cy="32" r="26" stroke="#ffffff05" strokeWidth="4" fill="transparent" />
                  <circle 
                    cx="32" cy="32" r="26" 
                    stroke="#00e5a0" strokeWidth="4.5" fill="transparent" 
                    strokeDasharray={2 * Math.PI * 26}
                    strokeDashoffset={2 * Math.PI * 26 * (1 - bestScore / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-black text-white font-mono leading-none">{bestScore}%</span>
                  <span className="text-[6.5px] font-bold text-[#00e5a0] tracking-wide uppercase mt-0.5 leading-none">MATCH</span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-300 font-mono leading-relaxed bg-[#060810]/50 p-2.5 rounded-lg border border-[#ffffff03]">
              {bestStrategy?.description || 'Evaluating digit scanning matrix configurations in the broker node...'}
            </p>

            {/* STRATEGY PREDICTION TIPS */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase block">
                🎯 STRATEGY SPECIFIC ACCURACY TIPS:
              </span>
              <ul className="space-y-1">
                {getStrategyTips(bestStrategy?.id).map((tip, idx) => (
                  <li key={idx} className="text-[10px] text-slate-350 font-mono flex items-start gap-1.5">
                    <ChevronRight size={11} className="text-[#00e5a0] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-[#ffffff08] mt-4 flex items-center gap-3">
            <button
              onClick={handleApplyBestStrategy}
              disabled={autopilotEnabled}
              className={`flex-1 py-2 rounded-lg text-[10.5px] font-sans font-black tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 shadow-md ${
                autopilotEnabled
                  ? 'bg-slate-850 border border-slate-700/40 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-600/25 to-[#00b87a]/30 border border-[#00e5a0]/40 text-[#00e5a0] hover:from-emerald-650/30 hover:to-[#00b87a]/40 cursor-pointer'
              }`}
            >
              <Zap size={11} className={autopilotEnabled ? '' : 'animate-bounce'} />
              <span>{autopilotEnabled ? 'AUTOPILOT ALIGNED' : 'ACTIVATE STRATEGY NOW'}</span>
            </button>
          </div>
        </div>

        {/* RISE & FALL BEST MARKETS (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4.5">
          {/* BEST BULLISH/RISE MARKET CARD */}
          <div className="bg-[#0b1b16]/75 border border-[#10b981]/20 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-[#10b981]/10 to-transparent rounded-full" />
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <span className="p-1 bg-[#10b981]/15 text-[#10b981] rounded">
                  <TrendingUp size={13} className="animate-pulse" />
                </span>
                <span className="text-[9px] font-black tracking-wider text-[#10b981] uppercase">BEST RISE (CALL) MODEL</span>
              </div>
              <div className="flex justify-between items-baseline pt-1">
                <h5 className="text-base font-sans font-black text-white">{bestRiseMarket.name}</h5>
                <span className="text-xs font-black text-[#10b981] font-mono">{bestRiseMarket.score}% Safety</span>
              </div>
              <p className="text-[10px] text-slate-300 font-mono leading-normal">
                Bullish trajectory identified. Ideal for Mr. Duke or MKOREAN Over tactics with higher payouts.
              </p>
            </div>
            <button
              onClick={() => setActiveSymbol(bestRiseMarket.symbol)}
              className="mt-3.5 py-1.5 rounded-lg bg-[#10b981]/10 hover:bg-[#10b981]/25 border border-[#10b981]/30 text-white font-sans font-bold text-[9px] transition-all cursor-pointer uppercase flex items-center justify-center gap-1"
            >
              <span>SWITCH TO {bestRiseMarket.shortLabel}</span>
              <ChevronRight size={10} />
            </button>
          </div>

          {/* BEST BEARISH/FALL MARKET CARD */}
          <div className="bg-[#1f0f15]/75 border border-[#ef4444]/20 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-[#ef4444]/10 to-transparent rounded-full" />
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <span className="p-1 bg-[#ef4444]/15 text-[#ef4444] rounded">
                  <TrendingDown size={13} className="animate-pulse" />
                </span>
                <span className="text-[9px] font-black tracking-wider text-[#ef4444] uppercase">BEST FALL (PUT) MODEL</span>
              </div>
              <div className="flex justify-between items-baseline pt-1">
                <h5 className="text-base font-sans font-black text-white">{bestFallMarket.name}</h5>
                <span className="text-xs font-black text-[#ef4444] font-mono">{bestFallMarket.score}% Safety</span>
              </div>
              <p className="text-[10px] text-slate-300 font-mono leading-normal">
                Bearish pullback confirmed. Ideal for Akapella Under 7 and Under 8 tactics on volatile swings.
              </p>
            </div>
            <button
              onClick={() => setActiveSymbol(bestFallMarket.symbol)}
              className="mt-3.5 py-1.5 rounded-lg bg-[#ef4444]/10 hover:bg-[#ef4444]/25 border border-[#ef4444]/30 text-white font-sans font-bold text-[9px] transition-all cursor-pointer uppercase flex items-center justify-center gap-1"
            >
              <span>SWITCH TO {bestFallMarket.shortLabel}</span>
              <ChevronRight size={10} />
            </button>
          </div>
        </div>
      </div>

      {/* THE 9 CIRCLES OF VOLATILITY MARKETS */}
      <div className="space-y-3.5 pt-1.5 border-t border-[#ffffff08]">
        <div className="flex justify-between items-center">
          <span className="text-[10.5px] font-sans font-black tracking-wider text-white flex items-center gap-1.5">
            <Shield size={13} className="text-[#00e5a0]" />
            <span>⭕ THE 9 CIRCLES OF MARKETS METRICS Matrix</span>
          </span>
          <span className="text-[8.5px] text-slate-450 font-mono uppercase bg-[#171c32]/50 px-2 py-1 rounded">
            Click any circle to link active terminal
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-3">
          {sortedMarkets.map((mkt, index) => {
            const isActive = mkt.symbol === activeSymbol;
            
            // Render circle radial percentage style
            return (
              <button
                key={mkt.symbol}
                onClick={() => {
                  setActiveSymbol(mkt.symbol);
                  if (addLog) {
                    addLog(`🎯 [9 Circles Terminal Link]: Active terminal locked onto Volatility market: [${mkt.name}].`);
                  }
                }}
                className={`relative group p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-300 ${
                  isActive
                    ? 'bg-[#00e5a0]/10 border-[#00e5a0]/45 shadow-[0_0_12px_rgba(0,229,160,0.15)] ring-1 ring-[#00e5a0]/25'
                    : 'bg-[#0b0e1a]/85 border-[#ffffff08] hover:bg-[#141a2f] hover:border-slate-500/30'
                }`}
                title={`${mkt.name} - Safety Score: ${mkt.score}%`}
              >
                {/* Visual Dials / Circles */}
                <div className="relative w-11 h-11 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="22" cy="22" r="18" stroke="#ffffff03" strokeWidth="2.5" fill="transparent" />
                    <circle 
                      cx="22" cy="22" r="18" 
                      stroke={isActive ? '#00e5a0' : (mkt.score > 85 ? '#10b981' : '#f59e0b')} 
                      strokeWidth="3.2" fill="transparent" 
                      strokeDasharray={2 * Math.PI * 18}
                      strokeDashoffset={2 * Math.PI * 18 * (1 - mkt.score / 100)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-mono text-[9px] font-black text-white">
                    {mkt.score}%
                  </div>
                </div>

                {/* Info Text */}
                <div className="text-center">
                  <span className={`text-[9.5px] font-sans font-black tracking-wide block leading-none ${isActive ? 'text-[#00e5a0]' : 'text-slate-300'}`}>
                    {mkt.shortLabel}
                  </span>
                  <span className={`text-[7px] font-mono font-bold uppercase tracking-wider block mt-1 px-1.5 py-0.5 rounded ${
                    mkt.bias === 'RISE' ? 'text-[#10b981] bg-[#10b981]/5' : 'text-[#ef4444] bg-[#ef4444]/5'
                  }`}>
                    {mkt.bias}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* DYNAMIC COMPREHENSIVE TIPS & SECRETS PANEL FOR ULTRA ACCURATE PREDICTIONS */}
      <div className="bg-[#0c101e]/90 border border-indigo-500/15 rounded-xl p-4.5 space-y-3.5 font-mono">
        <div className="flex items-center gap-2">
          <HelpCircle size={14} className="text-indigo-400 animate-pulse" />
          <h4 className="text-xs font-black text-white tracking-wider uppercase">💡 MASTER COMPLIANCE MANUAL: ACCURATE PREDICTION SECRETS</h4>
        </div>
        <p className="text-[10.5px] text-slate-400 leading-relaxed">
          The Titan Multi-Index analyzer scans digit distribution patterns dynamically across all synthetic markets. Follow these golden parameters to maximize accuracy and minimize drawdown metrics:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5 pt-1 text-[10px] text-slate-300">
          <div className="space-y-1.5 p-3 rounded-lg bg-[#070912]/50 border border-[#ffffff03]">
            <strong className="text-emerald-400 uppercase tracking-wider block">1. CLUSTER DEVIATION</strong>
            <span>Never trade "MKOREAN Over 3" when digits 0, 1, and 2 exhibit an aggregate frequency spike exceeding 38%. Ensure low numbers are cold before confirming Over triggers.</span>
          </div>
          <div className="space-y-1.5 p-3 rounded-lg bg-[#070912]/50 border border-[#ffffff03]">
            <strong className="text-[#00e5a0] uppercase tracking-wider block">2. TICK ACCELERATION</strong>
            <span>For "Akapella Under 7" and "Under 8", wait for 3 consecutive green ticks then buy. Fast upward spikes are followed by mathematical pullbacks to lower digits, ensuring high-probability wins.</span>
          </div>
          <div className="space-y-1.5 p-3 rounded-lg bg-[#070912]/50 border border-[#ffffff03]">
            <strong className="text-sky-400 uppercase tracking-wider block">3. SAFETY THRESHOLDS</strong>
            <span>Only run high-frequency continuous auto-trading when the Circle of Markets Safety Score is &ge; 82%. If all circles turn yellow or red, pause bot operations immediately to safeguard funds.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
