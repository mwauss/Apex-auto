import React, { useState, useEffect } from 'react';
import { ShieldCheck, Check, RefreshCw, Flame, Info, ChevronUp, ChevronDown, Minus, Radio } from 'lucide-react';
import { STRATEGIES_REGISTRY, evaluateStrategyRules } from '../strategiesConfig';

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

interface IndicatorMatrixProps {
  activeSymbol?: string;
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

export default function IndicatorMatrix({ 
  activeSymbol = 'R_100',
  isMinimized,
  onMinimizeToggle,
}: IndicatorMatrixProps) {
  const [localMinimized, setLocalMinimized] = useState(false);
  const isWidgetMinimized = isMinimized !== undefined ? isMinimized : localMinimized;
  const toggleMinimize = onMinimizeToggle !== undefined ? onMinimizeToggle : () => setLocalMinimized(!localMinimized);

  const [activeTab, setActiveTab] = useState<'OSCILLATORS' | 'MA' | 'STRATEGIES'>('OSCILLATORS');
  const [speedMode, setSpeedMode] = useState<'TURBO' | 'BALANCED' | 'SAFE'>('TURBO');

  // Heatmap State
  const [phase, setPhase] = useState<MarketPhase>('NORMAL');
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({ r: 0, c: 4 }); // AKA vs UN9
  const [isCalculating, setIsCalculating] = useState(false);
  const [, setFlickerOffset] = useState(0);

  // Live fluctuating ticks counter
  const [ticks, setTicks] = useState(0);

  const [expandedStrategyId, setExpandedStrategyId] = useState<string | null>(null);
  const [strategyGroupFilter, setStrategyGroupFilter] = useState<string>('ALL');
  const [rsiTrendConfirmEnabled, setRsiTrendConfirmEnabled] = useState(true);

  // Generate simulated digit rows to feed into evaluateStrategyRules dynamically
  const getSimulatedDigitRowData = () => {
    const basePcts = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10];
    const codeSum = activeSymbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const rawPcts = basePcts.map((base, idx) => {
      const wave = Math.sin(ticks * 0.05 + idx * 0.6 + codeSum * 0.1) * 4.5;
      const noise = Math.cos(ticks * 0.12 - idx * 0.4) * 2.0;
      return Math.max(2, base + wave + noise);
    });
    
    const sum = rawPcts.reduce((a, b) => a + b, 0);
    const normalizedPcts = rawPcts.map(p => Number(((p / sum) * 100).toFixed(1)));
    
    const currentSum = normalizedPcts.reduce((a, b) => a + b, 0);
    const diff = Number((100 - currentSum).toFixed(1));
    normalizedPcts[9] = Number((normalizedPcts[9] + diff).toFixed(1));
    
    return normalizedPcts.map((pct, digit) => {
      const isRamping = Math.sin(ticks * 0.08 + digit) > 0.2;
      return {
        digit,
        pct,
        tag: isRamping ? '▲ RAMPING' : '▼ DECAYING'
      };
    });
  };

  const simulatedDigitRowData = getSimulatedDigitRowData();

  const filteredStrategiesList = STRATEGIES_REGISTRY.filter(strat => {
    if (strategyGroupFilter === 'ALL') return true;
    if (strategyGroupFilter === 'AKAPELLA') return strat.group === 'Akapella' || strat.group === 'Mr. Duke';
    if (strategyGroupFilter === 'OVERUNDER') return strat.group === 'MKOREAN Over/Under';
    if (strategyGroupFilter === 'MATCHES') return strat.group === 'MKOREAN Matches';
    return true;
  });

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

  // Speed mode interval selection
  const intervalMs = speedMode === 'TURBO' ? 400 : speedMode === 'BALANCED' ? 1000 : 2200;

  useEffect(() => {
    const timer = setInterval(() => {
      setTicks((prev) => prev + 1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  // Translate Active Symbol to a human readable title
  const getSymbolTitle = (sym: string) => {
    const cleanSym = sym.replace('R_', 'VOLATILITY ').replace('_1S', ' (1S)');
    return cleanSym.toUpperCase() + ' INDEX';
  };

  // Base price computation for indicator ranges
  const getBasePrice = (sym: string) => {
    const code = sym.replace('_1S', '').replace('R_', '');
    const num = parseInt(code, 10) || 75;
    return num * 1850 + 1250.50 + Math.sin(ticks * 0.02) * 22;
  };

  const basePrice = getBasePrice(activeSymbol);

  // 1. Oscillators list definitions (11 total)
  const oscillatorsList = [
    {
      name: 'RSI(14)',
      value: (50 + Math.sin(ticks * 0.05) * 16 + (activeSymbol.charCodeAt(2) % 10)).toFixed(2),
      action: 'Neutral',
    },
    {
      name: 'Stochastic %K(14, 3, 3)',
      value: (50 + Math.cos(ticks * 0.08) * 28 + (activeSymbol.charCodeAt(1) % 12)).toFixed(2),
      action: 'Neutral',
    },
    {
      name: 'CCI(20)',
      value: Math.round(Math.sin(ticks * 0.04) * 140 + (activeSymbol.charCodeAt(0) % 30)).toFixed(2),
      action: 'Neutral',
    },
    {
      name: 'ADX(14)',
      value: (18 + Math.abs(Math.sin(ticks * 0.03) * 24)).toFixed(2),
      action: 'Neutral',
    },
    {
      name: 'Awesome Oscillator',
      value: (Math.sin(ticks * 0.06) * 4.2).toFixed(3),
      action: 'Neutral',
    },
    {
      name: 'Momentum(10)',
      value: (Math.cos(ticks * 0.05) * 7.5).toFixed(2),
      action: 'Neutral',
    },
    {
      name: 'MACD(12, 26)',
      value: (Math.sin(ticks * 0.07) * 1.8).toFixed(3),
      action: 'Neutral',
    },
    {
      name: 'Stochastic RSI Fast(14)',
      value: Math.round(50 + Math.sin(ticks * 0.1) * 44).toFixed(0),
      action: 'Neutral',
    },
    {
      name: 'Williams %R(14)',
      value: (-50 + Math.sin(ticks * 0.09) * 38).toFixed(2),
      action: 'Neutral',
    },
    {
      name: 'Ultimate Oscillator',
      value: (46 + Math.cos(ticks * 0.06) * 12).toFixed(2),
      action: 'Neutral',
    },
    {
      name: 'Bull Bear Power',
      value: (Math.sin(ticks * 0.08) * 3.4).toFixed(3),
      action: 'Neutral',
    }
  ];

  // Dynamic status evaluation for Oscillators
  const evaluatedOscillators = oscillatorsList.map(osc => {
    const val = parseFloat(osc.value);
    let act = 'Neutral';
    if (osc.name.startsWith('RSI')) {
      if (rsiTrendConfirmEnabled) {
        act = val > 70 ? 'Sell (Overbought)' : val < 30 ? 'Buy (Oversold)' : val > 55 ? 'Buy' : val < 45 ? 'Sell' : 'Neutral';
      } else {
        act = 'Neutral';
      }
    } else if (osc.name.startsWith('Stochastic %K')) {
      act = val > 80 ? 'Sell' : val < 20 ? 'Buy' : 'Neutral';
    } else if (osc.name.startsWith('CCI')) {
      act = val > 100 ? 'Buy' : val < -100 ? 'Sell' : 'Neutral';
    } else if (osc.name.startsWith('ADX')) {
      act = val > 25 ? 'Strong Trend' : 'Weak Range';
    } else if (osc.name.startsWith('Awesome')) {
      act = val > 0 ? 'Buy' : 'Sell';
    } else if (osc.name.startsWith('Momentum')) {
      act = val > 0 ? 'Buy' : 'Sell';
    } else if (osc.name.startsWith('MACD')) {
      act = val > 0 ? 'Buy' : 'Sell';
    } else if (osc.name.startsWith('Stochastic RSI')) {
      act = val > 80 ? 'Sell' : val < 20 ? 'Buy' : 'Neutral';
    } else if (osc.name.startsWith('Williams')) {
      act = val > -20 ? 'Sell' : val < -80 ? 'Buy' : 'Neutral';
    } else if (osc.name.startsWith('Ultimate')) {
      act = val > 60 ? 'Buy' : val < 40 ? 'Sell' : 'Neutral';
    } else {
      act = val > 0 ? 'Buy' : 'Sell';
    }
    return { ...osc, action: act };
  });

  // 2. Moving Averages list definitions (12 total)
  const maList = [
    { name: 'EMA(10)', value: (basePrice + Math.sin(ticks * 0.04) * 8).toFixed(2) },
    { name: 'SMA(10)', value: (basePrice + Math.cos(ticks * 0.035) * 11).toFixed(2) },
    { name: 'EMA(20)', value: (basePrice - 8 + Math.sin(ticks * 0.03) * 14).toFixed(2) },
    { name: 'SMA(20)', value: (basePrice - 12 + Math.cos(ticks * 0.025) * 18).toFixed(2) },
    { name: 'EMA(50)', value: (basePrice - 35 + Math.sin(ticks * 0.015) * 25).toFixed(2) },
    { name: 'SMA(50)', value: (basePrice - 42 + Math.cos(ticks * 0.012) * 28).toFixed(2) },
    { name: 'EMA(100)', value: (basePrice - 110 + Math.sin(ticks * 0.008) * 35).toFixed(2) },
    { name: 'SMA(100)', value: (basePrice - 125 + Math.cos(ticks * 0.007) * 38).toFixed(2) },
    { name: 'EMA(200)', value: (basePrice - 260 + Math.sin(ticks * 0.004) * 55).toFixed(2) },
    { name: 'SMA(200)', value: (basePrice - 280 + Math.cos(ticks * 0.003) * 60).toFixed(2) },
    { name: 'Ichimoku Tenkan-sen', value: (basePrice - 4 + Math.sin(ticks * 0.045) * 6).toFixed(2) },
    { name: 'Hull Moving Average', value: (basePrice + 5 + Math.sin(ticks * 0.055) * 12).toFixed(2) }
  ];

  // Dynamic status evaluation for Moving Averages (Compare current price vs MA value)
  const evaluatedMAs = maList.map(ma => {
    const val = parseFloat(ma.value);
    const act = basePrice > val ? 'Buy' : 'Sell';
    return { ...ma, action: act };
  });

  // Calculate Aggregates for Gauge consensus
  const allIndicators = [...evaluatedOscillators, ...evaluatedMAs];
  const countBuy = allIndicators.filter(ind => ind.action.includes('Buy')).length;
  const countSell = allIndicators.filter(ind => ind.action.includes('Sell')).length;
  const countNeutral = allIndicators.length - countBuy - countSell;

  // Final TradingView sentiment determination
  let consensus = 'NEUTRAL';
  let consensusColor = 'text-gray-400';
  let consensusBg = 'bg-gray-500/10 border-gray-500/20';
  let gaugeAngle = 0; // -90deg (Sell) to +90deg (Buy)

  const consensusScore = countBuy - countSell; // -23 max sell to +23 max buy

  if (consensusScore >= 10) {
    consensus = 'STRONG BUY';
    consensusColor = 'text-[#00e5a0]';
    consensusBg = 'bg-emerald-500/10 border-[#00e5a0]/30';
  } else if (consensusScore >= 3) {
    consensus = 'BUY';
    consensusColor = 'text-emerald-400';
    consensusBg = 'bg-emerald-500/10 border-emerald-500/20';
  } else if (consensusScore <= -10) {
    consensus = 'STRONG SELL';
    consensusColor = 'text-rose-500';
    consensusBg = 'bg-rose-500/10 border-rose-500/30';
  } else if (consensusScore <= -3) {
    consensus = 'SELL';
    consensusColor = 'text-rose-400';
    consensusBg = 'bg-rose-500/10 border-rose-500/20';
  } else {
    consensus = 'NEUTRAL';
    consensusColor = 'text-slate-400';
    consensusBg = 'bg-slate-500/10 border-slate-500/20';
  }

  // Map -23 to +23 scale onto -90deg to +90deg needle angle
  gaugeAngle = Math.round((consensusScore / 23) * 90);

  // Fallback / legacy view strategy checkboxes
  const strategyChecklists = {
    BUY: [
      { num: 1, text: 'Spot price > EMA-20 indicator', desc: 'Price trading above the EMA-20 fast line.', status: 'ACTIVE' },
      { num: 2, text: 'EMA-20 slope > EMA-50 (Bullish Crossover)', desc: 'Fast moving average is heading upwards above baseline.', status: 'ACTIVE' },
      { num: 3, text: 'RSI-14 momentum index > 55 (Trending High)', desc: 'Relative Strength Index shows high momentum.', status: 'ACTIVE' },
      { num: 4, text: 'Price trading above Middle Bollinger Band', desc: 'Price envelope is tracking in the upper quartile.', status: 'ACTIVE' },
      { num: 5, text: 'Bollinger expand breakout (Bandwidth > 0.12%)', desc: 'Volatility band width indicates a breakout trend activation.', status: 'ACTIVE' }
    ],
    SELL: [
      { num: 1, text: 'Spot price < EMA-20 indicator', desc: 'Price trading below the EMA-20 fast line.', status: 'ACTIVE' },
      { num: 2, text: 'EMA-20 slope < EMA-50 (Bearish Crossover)', desc: 'Fast moving average is heading downwards below baseline.', status: 'ACTIVE' },
      { num: 3, text: 'RSI-14 momentum index < 45 (Trending Down)', desc: 'Relative Strength Index shows low momentum.', status: 'ACTIVE' },
      { num: 4, text: 'Price trading below Middle Bollinger Band', desc: 'Price envelope is tracking in the lower quartile.', status: 'ACTIVE' },
      { num: 5, text: 'Bollinger band contraction (Bandwidth < 0.05%)', desc: 'Volatility squeeze is preparing for expansion.', status: 'ACTIVE' }
    ],
    RANGE: [
      { num: 1, text: 'Spot price oscillating around EMA-20', desc: 'Price crossing EMA-20 frequently.', status: 'ACTIVE' },
      { num: 2, text: 'EMA-20 and EMA-50 slope near zero', desc: 'Moving averages are running horizontally flat.', status: 'ACTIVE' },
      { num: 3, text: 'RSI-14 momentum index between 45 and 55', desc: 'RSI is sitting flat in standard limits.', status: 'ACTIVE' },
      { num: 4, text: 'Price staying inside Bollinger Bands', desc: 'Volume checks indicate range bounds intact.', status: 'ACTIVE' },
      { num: 5, text: 'Bollinger bandwidth flat (0.05% - 0.12%)', desc: 'Muted breakout probability.', status: 'ACTIVE' }
    ]
  };

  return (
    <div id="indicator_matrix" className="space-y-6">
      
      {/* HEADER BAR */}
      <div className="flex items-center justify-between bg-[#12162690] border border-[#ffffff12] rounded-2xl p-4 backdrop-blur-md">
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
          <div className="flex items-center gap-1.5 font-bold">
            <Radio size={14} className="text-[#00e5a0] animate-pulse" />
            <h3 className="font-sans font-black text-slate-100 text-xs tracking-tight uppercase">
              TECHNICAL STRATEGY MATRIX INDICATOR GRID
            </h3>
          </div>
        </div>
        <span className="text-[10px] bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/20 px-2 py-0.5 rounded font-mono font-bold">
          LIVE SCALES ACTIVE
        </span>
      </div>

      {!isWidgetMinimized && (
        <>
          {/* FIRST ROW: TRADINGVIEW TECHNICAL GAUGE & DETAILED TABLES */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* COLUMN 1 (1/3 Width): SUMMARY TRADINGVIEW TECHNICAL GAUGE */}
        <div className="bg-[#121626]/90 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between shadow-xl">
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-800/60">
              <div className="flex items-center gap-1.5">
                <Radio size={14} className="text-[#00e5a0] animate-pulse" />
                <h3 className="font-sans font-black text-slate-100 text-xs tracking-tight uppercase">
                  TRADINGVIEW GAUGING SYSTEM
                </h3>
              </div>
              <span className="text-[10px] text-[#889dbe] tracking-widest uppercase block mt-1 font-mono font-bold">
                REAL-TIME SENTIMENT SUMMARY
              </span>
            </div>

            {/* LIVE TARGET INDEX BANNER */}
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-white/[0.03] text-center font-mono">
              <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Evaluating Asset Channel</div>
              <div className="text-xs text-indigo-400 font-black tracking-tight mt-0.5">{getSymbolTitle(activeSymbol)}</div>
            </div>

            {/* TRADINGVIEW SEMI-CIRCULAR GAUGE COMPONENT */}
            <div className="flex flex-col items-center justify-center py-3 select-none">
              <div className="relative w-44 h-24 overflow-hidden flex items-end justify-center">
                
                {/* SVG Gauge Arc */}
                <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 176 88">
                  {/* Outer track */}
                  <path 
                    d="M10,88 A78,78 0 0,1 166,88" 
                    fill="none" 
                    stroke="rgba(30, 41, 59, 0.4)" 
                    strokeWidth="14" 
                  />
                  {/* Strong Sell (Red) */}
                  <path 
                    d="M10,88 A78,78 0 0,1 41.2,50" 
                    fill="none" 
                    stroke="#f43f5e" 
                    strokeWidth="14" 
                    strokeDasharray="1 1"
                  />
                  {/* Sell (Light Red) */}
                  <path 
                    d="M41.2,50 A78,78 0 0,1 78,16" 
                    fill="none" 
                    stroke="#fb7185" 
                    strokeWidth="14" 
                  />
                  {/* Neutral (Gray) */}
                  <path 
                    d="M78,16 A78,78 0 0,1 98,16" 
                    fill="none" 
                    stroke="#64748b" 
                    strokeWidth="14" 
                  />
                  {/* Buy (Light Green) */}
                  <path 
                    d="M98,16 A78,78 0 0,1 134.8,50" 
                    fill="none" 
                    stroke="#34d399" 
                    strokeWidth="14" 
                  />
                  {/* Strong Buy (Bright Emerald) */}
                  <path 
                    d="M134.8,50 A78,78 0 0,1 166,88" 
                    fill="none" 
                    stroke="#00e5a0" 
                    strokeWidth="14" 
                  />
                </svg>

                {/* Sweeping Indicator Needle */}
                <div 
                  className="absolute bottom-0 w-[4px] h-[72px] bg-slate-100 rounded-full origin-bottom transition-all duration-700 ease-out shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                  style={{ 
                    transform: `rotate(${gaugeAngle}deg)`,
                    transformOrigin: '50% 100%'
                  }}
                />

                {/* Central Anchor Cap */}
                <div className="absolute bottom-0 w-6 h-3 bg-slate-900 border-2 border-slate-300 rounded-t-full shadow-[0_-2px_6px_rgba(255,255,255,0.15)] z-10" />
              </div>

              {/* CONSENSUS VALUE BADGE */}
              <div className={`mt-3 px-3.5 py-1.5 rounded-xl border text-center font-mono font-black tracking-tight leading-none text-xs ${consensusBg} ${consensusColor}`}>
                {consensus}
              </div>

              {/* THREE INDEPENDENT TECHNICAL VALUE PILLS */}
              <div className="flex gap-2.5 mt-4 text-[9px] font-mono font-black text-center w-full max-w-[210px]">
                <div className="flex-1 bg-rose-500/5 border border-rose-500/10 rounded-lg p-1.5">
                  <div className="text-rose-400">SELL</div>
                  <div className="text-xs text-rose-500 mt-0.5">{countSell}</div>
                </div>
                <div className="flex-1 bg-slate-800/20 border border-slate-800/50 rounded-lg p-1.5 text-slate-400">
                  <div>NEUTRAL</div>
                  <div className="text-xs text-slate-300 mt-0.5">{countNeutral}</div>
                </div>
                <div className="flex-1 bg-[#00e5a0]/5 border border-[#00e5a0]/10 rounded-lg p-1.5">
                  <div className="text-[#00e5a0]">BUY</div>
                  <div className="text-xs text-[#00e5a0] mt-0.5">{countBuy}</div>
                </div>
              </div>
            </div>

            {/* SPEED CONFIG PANEL */}
            <div className="space-y-2.5 pt-3 border-t border-slate-800/60 font-mono text-[11px]">
              <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">
                <span>Speed Mode Integration:</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'TURBO', label: '🚀 TURBO', tooltip: '0.4s sync intervals' },
                  { id: 'BALANCED', label: '⚖️ BALANCED', tooltip: '1s sync intervals' },
                  { id: 'SAFE', label: '🛡️ SAFE', tooltip: '2.2s sync intervals' }
                ].map(mode => {
                  const isSel = speedMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      onClick={() => setSpeedMode(mode.id as any)}
                      className={`py-1.5 px-1 rounded-lg text-[8.5px] font-bold border transition-all cursor-pointer leading-none text-center ${
                        isSel 
                          ? 'border-[#00e5a0] bg-[#00e5a0]/10 text-[#00e5a0] font-black'
                          : 'border-slate-800 bg-[#060912]/80 text-slate-500 hover:border-slate-700 hover:text-slate-350'
                      }`}
                      title={mode.tooltip}
                    >
                      {mode.label.split(' ')[1]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RSI TREND CONFIRMATION TOGGLE */}
            <div className="space-y-2 pt-3 border-t border-slate-800/60 font-mono text-[11px]">
              <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">
                <span>RSI-Based confirmation:</span>
              </div>
              <button
                id="btn-toggle-rsi-trend-confirm"
                type="button"
                onClick={() => setRsiTrendConfirmEnabled(!rsiTrendConfirmEnabled)}
                className={`w-full py-1.5 px-3 rounded-lg text-[9px] font-bold border transition-all cursor-pointer flex items-center justify-between ${
                  rsiTrendConfirmEnabled 
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-300'
                    : 'border-slate-800 bg-[#060912]/80 text-slate-500 hover:border-[#00e5a0]/40'
                }`}
              >
                <span>{rsiTrendConfirmEnabled ? '🟢 RSI TREND ENABLED' : '🔴 RSI TREND DISABLED'}</span>
                <span className="text-[8px] opacity-70">TOGGLE</span>
              </button>
            </div>
          </div>

          <div className="text-[9px] font-mono text-slate-500 bg-[#060912]/50 p-2 rounded-lg border border-white/[0.01] mt-4 flex items-center gap-1.5 select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] shrink-0 animate-ping" />
            <span>Tick interval {intervalMs}ms. Calibrated on micro oscillators.</span>
          </div>
        </div>

        {/* COLUMN 2 & 3 (2/3 Width): DETAILED TABLES */}
        <div className="lg:col-span-2 bg-[#121626]/90 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-slate-800/60 gap-3 mb-4">
              <div>
                <h3 className="font-sans font-black text-slate-100 text-xs tracking-tight uppercase">
                  TRADINGVIEW TECHNICAL SUITE
                </h3>
                <span className="text-[10px] text-[#889dbe] tracking-widest uppercase block mt-1 font-mono font-bold">
                  PROGRAMMATIC INDICATORS AND SCALES
                </span>
              </div>

              {/* TAB SELECTORS: OSCILLATORS / MOVING AVERAGES / CORE CHECKLIST */}
              <div className="flex bg-[#060912] p-1 rounded-xl border border-white/[0.02] font-mono text-[9.5px] uppercase font-bold">
                {[
                  { id: 'OSCILLATORS', label: '📊 Oscillators (11)' },
                  { id: 'MA', label: '📈 MAs (12)' },
                  { id: 'STRATEGIES', label: '🛡️ Strategies Scanner' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                      activeTab === tab.id 
                        ? 'bg-[#00e5a0] text-slate-950 font-black' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* TAB CONTENTS 1: OSCILLATORS */}
            {activeTab === 'OSCILLATORS' && (
              <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1 font-mono text-[10px] scrollbar-thin">
                <div className="grid grid-cols-12 gap-2 text-slate-500 font-bold px-2 py-1 uppercase text-[8.5px] border-b border-slate-800/40 select-none">
                  <div className="col-span-5">Name</div>
                  <div className="col-span-3 text-right">Value</div>
                  <div className="col-span-4 text-right">Action</div>
                </div>
                {evaluatedOscillators.map((osc, idx) => {
                  const isBuy = osc.action.includes('Buy');
                  const isSell = osc.action.includes('Sell');
                  return (
                    <div 
                      key={idx}
                      className="grid grid-cols-12 gap-2 px-2 py-1.5 hover:bg-slate-800/25 rounded-md border border-transparent hover:border-white/[0.02] transition-colors items-center"
                    >
                      <div className="col-span-5 text-slate-250 font-bold">{osc.name}</div>
                      <div className="col-span-3 text-right text-slate-400 font-bold">{osc.value}</div>
                      <div className="col-span-4 text-right">
                        <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase ${
                          isBuy 
                            ? 'text-[#00e5a0] bg-[#00e5a0]/10' 
                            : isSell 
                              ? 'text-rose-455 bg-rose-500/10' 
                              : 'text-slate-400 bg-slate-800/40'
                        }`}>
                          {osc.action}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB CONTENTS 2: MOVING AVERAGES */}
            {activeTab === 'MA' && (
              <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1 font-mono text-[10px] scrollbar-thin">
                <div className="grid grid-cols-12 gap-2 text-slate-500 font-bold px-2 py-1 uppercase text-[8.5px] border-b border-slate-800/40 select-none">
                  <div className="col-span-5">MAs (Value at Ref)</div>
                  <div className="col-span-3 text-right">Price Value</div>
                  <div className="col-span-4 text-right">Action</div>
                </div>
                {evaluatedMAs.map((ma, idx) => {
                  const isBuy = ma.action === 'Buy';
                  return (
                    <div 
                      key={idx}
                      className="grid grid-cols-12 gap-2 px-2 py-1.5 hover:bg-slate-800/25 rounded-md border border-transparent hover:border-white/[0.02] transition-colors items-center"
                    >
                      <div className="col-span-5 text-slate-250 font-bold">{ma.name}</div>
                      <div className="col-span-3 text-right text-slate-400 font-bold">{ma.value}</div>
                      <div className="col-span-4 text-right">
                        <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase ${
                          isBuy 
                            ? 'text-[#00e5a0] bg-[#00e5a0]/10' 
                            : 'text-rose-455 bg-rose-500/10'
                        }`}>
                          {ma.action}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB CONTENTS 3: LIVE STRATEGIES SCANNER */}
            {activeTab === 'STRATEGIES' && (
              <div className="space-y-3">
                {/* STRATEGY GROUPS FILTER TABS */}
                <div className="flex bg-slate-950/60 p-1 rounded-lg border border-white/[0.02] font-mono text-[8px] uppercase font-bold gap-1">
                  {[
                    { id: 'ALL', label: '🌐 All' },
                    { id: 'AKAPELLA', label: '🎵 Akapella/Duke' },
                    { id: 'OVERUNDER', label: '📈 Over/Under' },
                    { id: 'MATCHES', label: '🎯 Matches' }
                  ].map(filter => (
                    <button
                      key={filter.id}
                      onClick={() => setStrategyGroupFilter(filter.id)}
                      className={`px-2 py-1 rounded transition-all cursor-pointer ${
                        strategyGroupFilter === filter.id 
                          ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30' 
                          : 'text-slate-500 hover:text-slate-350 border border-transparent'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>

                {/* STRATEGIES SCROLLER LIST */}
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 font-mono text-[10.5px] scrollbar-thin">
                  {filteredStrategiesList.map((strat) => {
                    const evaluation = evaluateStrategyRules(strat.id, simulatedDigitRowData);
                    const score = evaluation.matchScore;
                    const isExpanded = expandedStrategyId === strat.id;

                    let signalLabel = '🟥 STANDBY';
                    let badgeStyle = 'text-slate-400 bg-slate-800/40 border-slate-700/20';
                    let barStyle = 'bg-slate-700/40';

                    if (score >= 75) {
                      signalLabel = '🟩 STRONG BUY';
                      badgeStyle = 'text-[#00e5a0] bg-[#00e5a0]/10 border-[#00e5a0]/30 animate-pulse font-black shadow-[0_0_8px_rgba(0,229,160,0.1)]';
                      barStyle = 'bg-gradient-to-r from-[#00c580] to-[#00e5a0] shadow-[0_0_8px_rgba(0,229,160,0.25)]';
                    } else if (score >= 45) {
                      signalLabel = '🟨 COMPLIANT';
                      badgeStyle = 'text-amber-400 bg-amber-500/10 border-amber-500/20 font-bold';
                      barStyle = 'bg-gradient-to-r from-amber-500 to-amber-300';
                    }

                    return (
                      <div 
                        key={strat.id}
                        className={`p-2.5 bg-[#060912]/80 rounded-xl border transition-all ${
                          isExpanded ? 'border-indigo-500/30 bg-indigo-950/5' : 'border-white/[0.02] hover:border-white/[0.05]'
                        }`}
                      >
                        {/* Summary Header */}
                        <div 
                          className="flex items-center justify-between gap-3 cursor-pointer select-none"
                          onClick={() => setExpandedStrategyId(isExpanded ? null : strat.id)}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[8px] bg-slate-850 text-slate-400 px-1.5 py-0.5 rounded uppercase tracking-wider font-extrabold shrink-0">
                                {strat.group}
                              </span>
                              <h4 className="text-slate-250 font-bold truncate leading-tight">
                                {strat.name}
                              </h4>
                            </div>
                            <p className="text-[9.5px] text-slate-500 truncate mt-0.5 max-w-[280px]">
                              {strat.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`px-2 py-0.5 rounded text-[8.5px] border font-black uppercase leading-none tracking-tight ${badgeStyle}`}>
                              {signalLabel}
                            </span>
                            {isExpanded ? (
                              <ChevronUp size={14} className="text-slate-500" />
                            ) : (
                              <ChevronDown size={14} className="text-slate-500" />
                            )}
                          </div>
                        </div>

                        {/* SIGNAL PROGRESS BAR SECTION */}
                        <div className="mt-2.5 flex items-center gap-3">
                          <div className="flex-1 bg-slate-950 rounded-full h-2 overflow-hidden border border-white/[0.02]">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ease-out ${barStyle}`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                          <span className={`text-[10px] font-black shrink-0 ${score >= 75 ? 'text-[#00e5a0]' : score >= 45 ? 'text-amber-400' : 'text-slate-400'}`}>
                            {score}% Match
                          </span>
                        </div>

                        {/* EXPANDABLE RULES CHECKLIST DETAILS */}
                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-white/[0.04] space-y-2 animate-fadeIn">
                            <div className="text-[9.5px] text-slate-400 font-bold mb-1 uppercase tracking-wider">
                              Rules Compliance Checklist:
                            </div>
                            {evaluation.checklist.map((rule, ruleIdx) => (
                              <div key={ruleIdx} className="flex items-start gap-2 text-[9.5px] leading-tight">
                                {rule.isMet ? (
                                  <span className="text-[#00e5a0] font-black shrink-0">✓</span>
                                ) : (
                                  <span className="text-rose-500 font-black shrink-0">✗</span>
                                )}
                                <span className={rule.isMet ? 'text-slate-300' : 'text-slate-500 line-through'}>
                                  {rule.name}
                                </span>
                              </div>
                            ))}
                            {strat.volatilityRecommandation && (
                              <div className="mt-2 text-[8.5px] text-slate-500 italic bg-slate-950/40 p-1.5 rounded border border-white/[0.01] flex flex-wrap gap-x-2 gap-y-1 justify-between">
                                <span>Recommended setup: {strat.volatilityRecommandation} • Est: {strat.expectedProfit}</span>
                                {strat.recommendedDuration && (
                                  <span className="text-amber-400 font-bold font-mono">⏱️ Duration: {strat.recommendedDuration}</span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* DYNAMIC RELIABILITY CHECK FOOTER */}
          <div className="flex items-center justify-between p-3 bg-[#00e5a0]/5 border border-[#00e5a0]/20 rounded-xl mt-4 font-mono">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-[#00e5a0]" />
              <span className="text-[11px] font-black text-slate-200 uppercase">Gauging Index Reliability Score:</span>
            </div>
            <span className="text-[10px] font-black text-[#00e5a0] bg-[#00e5a0]/12 px-2.5 py-1 rounded border border-[#00e5a0]/20">
              {allIndicators.filter(i => i.action.includes('Buy')).length} BUY SECTORS ACTIVE ({(allIndicators.filter(i => i.action.includes('Buy')).length / allIndicators.length * 100).toFixed(0)}%)
            </span>
          </div>
        </div>
      </div>

      {/* SECOND ROW: INTERACTIVE STRATEGY CORRELATION HEATMAP */}
      <div className="bg-[#121626]/90 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md shadow-xl space-y-5">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-slate-800/60 gap-3">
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
        <div className="flex items-start gap-2 bg-[#060912]/80 p-3 rounded-xl border border-slate-800/60 text-[9.5px] text-slate-500 font-mono leading-relaxed select-none">
          <Info size={14} className="text-[#889dbe] shrink-0 mt-0.5" />
          <span>
            <strong>Quantum Portfolio Advice:</strong> Combining highly inverse strategies (e.g., correlations below -0.40) into your active automation cycle helps smooth the compound portfolio downside profile during unpredictable cluster distributions.
          </span>
        </div>

      </div>
      </>
      )}

    </div>
  );
}
