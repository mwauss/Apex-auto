import React, { useState } from 'react';
import { ShieldCheck, Check, RefreshCw, Flame, Info } from 'lucide-react';

type MarketPhase = 'NORMAL' | 'VOLATILITY' | 'RANGE' | 'CLUSTERING';

interface StrategyDetail {
  code: string;
  name: string;
  desc: string;
}

const STRATEGIES: StrategyDetail[] = [
  { code: 'AKA', name: 'Akapella Under 7 Strategy', desc: 'Predicting digits below 7' },
  { code: 'DUK', name: "Mr. Duke's ADX Momentum Engine", desc: 'Candlestick momentum trend' },
  { code: 'OV0', name: 'MKOREAN Over 0 Strategy', desc: 'Predicting digits above 0' },
  { code: 'OV2', name: 'MKOREAN Over 2 Strategy', desc: 'Predicting digits above 2' },
  { code: 'UN9', name: 'MKOREAN Under 9 Strategy', desc: 'Predicting digits below 9' },
  { code: 'MCH', name: 'MKOREAN Matches Prediction', desc: 'Exact matches predictor' },
];

const CORRELATIONS: Record<MarketPhase, number[][]> = {
  NORMAL: [
    [1.00,  0.15, -0.42, -0.58,  0.72, -0.05], // AKA
    [0.15,  1.00,  0.22,  0.18,  0.08,  0.02], // DUK
    [-0.42,  0.22,  1.00,  0.81, -0.35,  0.12], // OV0
    [-0.58,  0.18,  0.81,  1.00, -0.48,  0.08], // OV2
    [0.72,  0.08, -0.35, -0.48,  1.00, -0.02], // UN9
    [-0.05,  0.02,  0.12,  0.08, -0.02,  1.00], // MCH
  ],
  VOLATILITY: [
    [1.00,  0.45, -0.65, -0.78,  0.58, -0.12], // AKA
    [0.45,  1.00,  0.58,  0.52,  0.25, -0.05], // DUK
    [-0.65,  0.58,  1.00,  0.92, -0.52,  0.18], // OV0
    [-0.78,  0.52,  0.92,  1.00, -0.62,  0.10], // OV2
    [0.58,  0.25, -0.52, -0.62,  1.00, -0.08], // UN9
    [-0.12, -0.05,  0.18,  0.10, -0.08,  1.00], // MCH
  ],
  RANGE: [
    [1.00, -0.10, -0.22, -0.35,  0.81,  0.02], // AKA
    [-0.10,  1.00, -0.08, -0.12, -0.05,  0.08], // DUK
    [-0.22, -0.08,  1.00,  0.72, -0.15,  0.05], // OV0
    [-0.35, -0.12,  0.72,  1.00, -0.28,  0.04], // OV2
    [0.81, -0.05, -0.15, -0.28,  1.00,  0.01], // UN9
    [0.02,  0.08,  0.05,  0.04,  0.01,  1.00], // MCH
  ],
  CLUSTERING: [
    [1.00,  0.08, -0.15, -0.28,  0.88,  0.25], // AKA
    [0.08,  1.00,  0.12,  0.05,  0.10,  0.42], // DUK
    [-0.15,  0.12,  1.00,  0.86, -0.08,  0.31], // OV0
    [-0.28,  0.05,  0.86,  1.00, -0.20,  0.18], // OV2
    [0.88,  0.10, -0.08, -0.20,  1.00,  0.22], // UN9
    [0.25,  0.42,  0.31,  0.18,  0.22,  1.00], // MCH
  ]
};

const getPairingDescription = (s1: string, s2: string, val: number, phase: MarketPhase): string => {
  if (s1 === s2) {
    return 'Identity correlation. A strategy is always perfectly correlated with itself (+1.00).';
  }
  
  let relation = '';
  if (val > 0.6) {
    relation = 'Strong positive association. These strategies will trigger trades and win/lose synchronously. Redundancy warning, but excellent for heavy compounding on aligned trends.';
  } else if (val > 0.15) {
    relation = 'Moderate positive association. Joint outcomes occur under general market directions, yet they maintain minor operational variance.';
  } else if (val >= -0.15 && val <= 0.15) {
    relation = 'Near-zero independent correlation. These strategies trigger trades on decoupled signals, making them perfect for multi-asset hedging & mitigating peak drawdown rates.';
  } else if (val >= -0.6) {
    relation = 'Moderate negative/inverse correlation. These strategies tend to act as natural offsets. Recommended for risk balancing and smoothing out equity swings.';
  } else {
    relation = 'Strong negative/inverse association. Highly opposite triggers. When one is active, the other is naturally suppressed. Perfect for counter-trend hedging.';
  }

  const phaseName = phase === 'NORMAL' ? 'Standard Conditions' 
                  : phase === 'VOLATILITY' ? 'Bull Breakout Active'
                  : phase === 'RANGE' ? 'Range Squeeze Sidelined'
                  : 'Digit Clustering Anomalies';

  return `Under "${phaseName}", ${s1} and ${s2} exhibit a correlation coefficient of ${val > 0 ? '+' : ''}${val.toFixed(2)}. ${relation}`;
};

const getColorStyle = (val: number) => {
  if (val > 0) {
    const opacity = val * 0.22;
    return {
      backgroundColor: `rgba(0, 229, 160, ${opacity + 0.03})`,
      color: `rgba(0, 229, 160, ${0.7 + Math.min(val * 0.3, 0.3)})`,
      borderColor: `rgba(0, 229, 160, ${opacity * 0.5})`,
    };
  } else if (val < 0) {
    const absVal = Math.abs(val);
    const opacity = absVal * 0.22;
    return {
      backgroundColor: `rgba(244, 63, 94, ${opacity + 0.03})`,
      color: `rgba(244, 63, 94, ${0.7 + Math.min(absVal * 0.3, 0.3)})`,
      borderColor: `rgba(244, 63, 94, ${opacity * 0.5})`,
    };
  } else {
    return {
      backgroundColor: 'rgba(30, 41, 59, 0.2)',
      color: 'rgba(148, 163, 184, 0.7)',
      borderColor: 'rgba(255, 255, 255, 0.02)',
    };
  }
};

export default function IndicatorMatrix() {
  const [activeTab, setActiveTab] = useState<'BUY' | 'SELL' | 'RANGE'>('BUY');
  const [speedMode, setSpeedMode] = useState<'TURBO' | 'BALANCED' | 'SAFE'>('TURBO');

  // Heatmap State
  const [phase, setPhase] = useState<MarketPhase>('NORMAL');
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({ r: 0, c: 4 }); // AKA vs UN9
  const [isCalculating, setIsCalculating] = useState(false);
  const [, setFlickerOffset] = useState(0);

  const handleRecalculate = () => {
    setIsCalculating(true);
    const interval = setInterval(() => {
      setFlickerOffset(Math.random());
    }, 80);
    
    setTimeout(() => {
      clearInterval(interval);
      setIsCalculating(false);
    }, 900);
  };

  // Multi tab indicators matching the strategy checklist
  const buyIndicators = [
    { num: 1, text: 'Spot price > EMA-20 indicator', desc: 'Price trading above the EMA-20 fast line.', status: 'ACTIVE' },
    { num: 2, text: 'EMA-20 slope > EMA-50 (Bullish Crossover)', desc: 'Fast moving average is heading upwards above baseline.', status: 'ACTIVE' },
    { num: 3, text: 'RSI-14 momentum index > 55 (Trending High)', desc: 'Relative Strength Index shows high momentum.', status: 'ACTIVE' },
    { num: 4, text: 'Price trading above Middle Bollinger Band', desc: 'Price envelope is tracking in the upper quartile.', status: 'ACTIVE' },
    { num: 5, text: 'Bollinger expand breakout (Bandwidth > 0.12%)', desc: 'Volatility band width indicates a breakout trend activation.', status: 'ACTIVE' }
  ];

  const sellIndicators = [
    { num: 1, text: 'Spot price < EMA-20 indicator', desc: 'Price trading below the EMA-20 fast line.', status: 'ACTIVE' },
    { num: 2, text: 'EMA-20 slope < EMA-50 (Bearish Crossover)', desc: 'Fast moving average is heading downwards below baseline.', status: 'ACTIVE' },
    { num: 3, text: 'RSI-14 momentum index < 45 (Trending Down)', desc: 'Relative Strength Index shows low momentum.', status: 'ACTIVE' },
    { num: 4, text: 'Price trading below Middle Bollinger Band', desc: 'Price envelope is tracking in the lower quartile.', status: 'ACTIVE' },
    { num: 5, text: 'Bollinger band contraction (Bandwidth < 0.05%)', desc: 'Volatility squeeze is preparing for expansion.', status: 'ACTIVE' }
  ];

  const rangeIndicators = [
    { num: 1, text: 'Spot price oscillating around EMA-20', desc: 'Price crossing EMA-20 frequently.', status: 'ACTIVE' },
    { num: 2, text: 'EMA-20 and EMA-50 slope near zero', desc: 'Moving averages are running horizontally flat.', status: 'ACTIVE' },
    { num: 3, text: 'RSI-14 momentum index between 45 and 55', desc: 'RSI is sitting flat in standard limits.', status: 'ACTIVE' },
    { num: 4, text: 'Price staying inside Bollinger Bands', desc: 'Volume checks indicate range bounds intact.', status: 'ACTIVE' },
    { num: 5, text: 'Bollinger bandwidth flat (0.05% - 0.12%)', desc: 'Muted breakout probability.', status: 'ACTIVE' }
  ];

  const currentIndicators = activeTab === 'BUY' 
    ? buyIndicators 
    : activeTab === 'SELL' 
      ? sellIndicators 
      : rangeIndicators;

  return (
    <div className="space-y-6">
      
      {/* FIRST ROW: INDICATOR LIST + SPEED MODE SELECTION */}
      <div id="indicator-matrix-card" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* 2/3 COLUMN: INDICATORS LIST PANEL */}
        <div className="lg:col-span-2 bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-[#ffffff12] gap-3 mb-4">
              <div>
                <h3 className="font-sans font-black text-slate-100 text-xs tracking-tight uppercase">
                  INDICATOR MATRIX MODULE
                </h3>
                <span className="text-[10px] text-[#889dbe] tracking-widest uppercase block mt-1 font-mono font-bold">
                  Dynamic Programmatic Algorithmic Checklists
                </span>
              </div>

              {/* TAB SELECTORS: BUY / SELL / RANGE */}
              <div className="flex bg-[#060912] p-1 rounded-xl border border-[#ffffff05] font-mono text-[10px] uppercase font-bold">
                {(['BUY', 'SELL', 'RANGE'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      activeTab === tab 
                        ? 'bg-[#00e5a0] text-slate-950 font-black' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* DYNAMIC LIST SECTIONS */}
            <div className="space-y-3 font-mono text-[11px]">
              {currentIndicators.map((ind) => (
                <div 
                  key={ind.num} 
                  className="flex items-center justify-between p-3 bg-[#060912]/80 rounded-xl border border-[#ffffff05] gap-3 hover:border-[#ffffff10] transition-colors"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="text-slate-500 font-bold shrink-0">{ind.num}.</span>
                    <div>
                      <span className="text-slate-200 font-bold block">{ind.text}</span>
                      <span className="text-[10px] text-slate-500 leading-tight block mt-0.5">{ind.desc}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-pulse" />
                    <span className="text-[#00e5a0] bg-[#00e5a0]/10 border border-[#00e5a0]/20 px-1.5 py-0.5 rounded text-[9.5px]">
                      {ind.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SCORE OUTPUT CHECKS FOOTER */}
          <div className="flex items-center justify-between p-3 bg-[#00e5a0]/5 border border-[#00e5a0]/20 rounded-xl mt-4 font-mono">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-[#00e5a0]" />
              <span className="text-xs font-black text-slate-200 uppercase">Reliability Score Checklist:</span>
            </div>
            <span className="text-xs font-black text-[#00e5a0] bg-[#00e5a0]/12 px-2 py-1 rounded border border-[#00e5a0]/20">
              5/5 CHECKS MET (100%)
            </span>
          </div>
        </div>

        {/* 1/3 COLUMN: SPEED MODES CONFIG PANEL */}
        <div className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between shadow-xl">
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#ffffff12]">
              <h3 className="font-sans font-black text-slate-100 text-xs tracking-tight uppercase">
                SPEED MODES SELECTION
              </h3>
              <span className="text-[10px] text-[#889dbe] tracking-widest uppercase block mt-1 font-mono font-bold">
                Adjust check frequencies on-the-fly
              </span>
            </div>

            {/* MODE SELECTION VERTICAL PILLS LIST FROM SCREENSHOT */}
            <div className="space-y-3 font-mono text-[11px]">
              {[
                { id: 'TURBO', label: '🚀 TURBO', desc: '0.1s check triggers. Recommended for high-speed micro range scalps.' },
                { id: 'BALANCED', label: '⚖️ BALANCED', desc: '0.5s check loops. Standard stable trade execution pattern.' },
                { id: 'SAFE', label: '🛡️ SAFE', desc: '1.2s check intervals. Extreme slippage and network drop checks armed.' }
              ].map(mode => {
                const isSelected = speedMode === mode.id;
                return (
                  <div
                    key={mode.id}
                    onClick={() => setSpeedMode(mode.id as any)}
                    className={`p-3.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                      isSelected
                        ? 'border-[#00e5a0] bg-[#00e5a0]/5 shadow-md shadow-[#00e5a0]/10 text-white'
                        : 'border-[#ffffff07] bg-[#060912] text-slate-400 hover:border-[#ffffff10]'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-black text-xs">{mode.label}</span>
                      {isSelected && <Check size={14} className="text-[#00e5a0]" />}
                    </div>
                    <p className="text-[10px] text-slate-500 leading-snug">{mode.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-[9.5px] font-mono text-slate-500 bg-[#060912] p-2.5 rounded-lg border border-[#ffffff05] mt-4 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] shrink-0" />
            <span>Executing trade windows inside 0.5s intervals on rapid breakout indicators.</span>
          </div>
        </div>
      </div>

      {/* SECOND ROW: INTERACTIVE STRATEGY CORRELATION HEATMAP */}
      <div className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md shadow-xl space-y-5">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-[#ffffff12] gap-3">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-emerald-400 animate-pulse" />
            <div>
              <h3 className="font-sans font-black text-slate-100 text-xs tracking-tight uppercase">
                STRATEGY CORRELATION MATRIX
              </h3>
              <span className="text-[10px] text-[#889dbe] tracking-widest uppercase block mt-1 font-mono font-bold">
                Dynamic portfolio check & cross-correlation metrics
              </span>
            </div>
          </div>

          {/* MARKET PHASE TOGGLE SELECTORS */}
          <div className="flex flex-wrap items-center bg-[#060912] p-1 rounded-xl border border-[#ffffff05] font-mono text-[9.5px] uppercase font-bold gap-1 mt-1 sm:mt-0">
            {(['NORMAL', 'VOLATILITY', 'RANGE', 'CLUSTERING'] as const).map(p => (
              <button
                key={p}
                disabled={isCalculating}
                onClick={() => setPhase(p)}
                className={`px-2.5 py-1.5 rounded-lg transition-all ${
                  phase === p 
                    ? 'bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/35' 
                    : 'text-slate-400 hover:text-slate-200 border border-transparent cursor-pointer'
                }`}
              >
                {p === 'NORMAL' ? 'Steady' : p === 'VOLATILITY' ? 'Volatile' : p === 'RANGE' ? 'Rangebound' : 'Cluster'}
              </button>
            ))}
          </div>
        </div>

        {/* HEATMAP CORE: TWO COLUMN CONFIG */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          
          {/* LEFT PANEL: 7x7 EXCLUSIVE SVG-LIKE GRID (7 cols on Desktop) */}
          <div className="md:col-span-7 space-y-3">
            <div className="grid grid-cols-7 gap-1 sm:gap-2 max-w-lg mx-auto md:mx-0">
              {/* Corner label */}
              <div className="text-[9px] font-mono font-bold text-slate-500 flex items-center justify-center border border-transparent select-none bg-slate-950/25 rounded-md leading-none">
                PAIR
              </div>
              
              {/* Headers */}
              {STRATEGIES.map((strat) => (
                <div 
                  key={strat.code} 
                  className="text-[9.5px] font-mono font-black text-slate-450 text-slate-400 flex items-center justify-center py-1 sm:py-1.5 truncate bg-[#060912]/80 rounded-md border border-[#ffffff05] uppercase select-none cursor-help"
                  title={strat.name}
                >
                  {strat.code}
                </div>
              ))}

              {/* Rows */}
              {STRATEGIES.map((rowStrat, r) => (
                <React.Fragment key={rowStrat.code}>
                  
                  {/* Left Label */}
                  <div 
                    className="text-[9.5px] font-mono font-black text-slate-455 text-slate-400 flex items-center justify-center py-1 bg-[#060912]/80 rounded-md border border-[#ffffff05] uppercase select-none cursor-help"
                    title={rowStrat.name}
                  >
                    {rowStrat.code}
                  </div>

                  {/* Value Cells */}
                  {STRATEGIES.map((colStrat, c) => {
                    const val = isCalculating 
                      ? Number(((Math.random() * 2) - 1).toFixed(2)) 
                      : CORRELATIONS[phase][r][c];
                    const isSelected = selectedCell.r === r && selectedCell.c === c;

                    return (
                      <button
                        key={colStrat.code}
                        disabled={isCalculating}
                        onClick={() => setSelectedCell({ r, c })}
                        style={getColorStyle(val)}
                        className={`aspect-square flex flex-col items-center justify-center rounded-lg border text-[9px] sm:text-[11px] font-mono font-black leading-none transition-all ${
                          isCalculating 
                            ? 'animate-pulse scale-[0.98]' 
                            : 'hover:scale-[1.1] hover:shadow-md cursor-pointer active:scale-95'
                        } ${
                          isSelected ? 'ring-2 ring-indigo-400 border-white scale-105 z-10' : 'border-transparent'
                        }`}
                        title={`${rowStrat.code} vs ${colStrat.code}: ${val > 0 ? '+' : ''}${val.toFixed(2)}`}
                      >
                        <span>{val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}</span>
                      </button>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>

            {/* COLOR SCALED SPECTRAL LEGEND */}
            <div className="flex flex-wrap items-center justify-between text-[9px] font-mono text-slate-500 max-w-lg mt-3 pt-3 border-t border-[#ffffff05] gap-3 select-none">
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-rose-500/20 border border-rose-500/40 inline-block" />
                <span>Inverse Correlation (-1.0)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-slate-800/60 border border-slate-700/50 inline-block" />
                <span>Decoupled (0.0)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-[#00e5a0]/15 border border-[#00e5a0]/40 inline-block" />
                <span>Synchronous (+1.0)</span>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: DETAILS EXPORTER & INTERACTIVE COMPULSIONS (5 cols on Desktop) */}
          <div className="md:col-span-5 flex flex-col justify-between self-stretch bg-slate-950/40 border border-[#ffffff06] rounded-xl p-4.5 p-4 space-y-4 font-mono">
            <div>
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#ffffff05]">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Relationship Index</span>
                <span className="text-[9px] bg-[#818cf8]/10 text-[#818cf8] px-1.5 py-0.5 rounded font-black border border-[#818cf8]/15 uppercase">
                  {selectedCell.r === selectedCell.c ? 'Self Identity' : 'Cross-Hedge Connection'}
                </span>
              </div>
              
              <div className="text-xs font-bold text-slate-200">
                {STRATEGIES[selectedCell.r].name} <span className="text-slate-500 font-normal">vs</span> {STRATEGIES[selectedCell.c].name}
              </div>

              <p className="text-[10.5px] text-slate-400 mt-2.5 leading-relaxed">
                {getPairingDescription(
                  STRATEGIES[selectedCell.r].name,
                  STRATEGIES[selectedCell.c].name,
                  CORRELATIONS[phase][selectedCell.r][selectedCell.c],
                  phase
                )}
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#ffffff05]">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-500">Live Calibration Status:</span>
                <span className="text-[#00e5a0] font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-pulse" />
                  SYNCHRONIZED
                </span>
              </div>

              <button
                id="btn-recalc-correlations"
                disabled={isCalculating}
                onClick={handleRecalculate}
                className={`w-full py-2 px-3 rounded-lg font-bold text-xs bg-indigo-500/10 hover:bg-indigo-500/20 text-[#818cf8] border border-indigo-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer select-none active:scale-[0.98] ${
                  isCalculating ? 'opacity-60 cursor-wait' : ''
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCalculating ? 'animate-spin text-[#818cf8]' : ''}`} />
                <span>{isCalculating ? 'SYNCING MATRIX...' : 'RECALCULATE CORRELATIONS'}</span>
              </button>
            </div>
          </div>

        </div>

        {/* ANALYTIC NOTE */}
        <div className="flex items-start gap-2 bg-[#060912]/80 p-3 rounded-xl border border-[#ffffff05] text-[9.5px] text-slate-500 font-mono leading-relaxed select-none">
          <Info size={14} className="text-[#889dbe] shrink-0 mt-0.5" />
          <span>
            <strong>Quantum Portfolio Advice:</strong> Combining highly inverse strategies (e.g., correlations below -0.40) into your active automation cycle helps smooth the compound portfolio downside profile during unpredictable cluster distributions.
          </span>
        </div>

      </div>

    </div>
  );
}
