import React from 'react';
import { Flame, ShieldCheck, Activity, Compass, Info } from 'lucide-react';

interface MarketScoreData {
  score: number;
  status: string;
  prevScore?: number;
}

interface VolatilityHeatmapProps {
  marketScores: Record<string, MarketScoreData>;
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  setActivePrice: (price: number) => void;
  addLog: (log: string) => void;
  theme?: 'dark' | 'light' | 'batman';
}

export default function VolatilityHeatmap({
  marketScores,
  activeSymbol,
  setActiveSymbol,
  setActivePrice,
  addLog,
  theme = 'batman',
}: VolatilityHeatmapProps) {
  
  // Define the core 9-market list for the radar sweep
  const core9Markets = [
    { key: 'R_10', label: 'V10' },
    { key: 'R_25', label: 'V25' },
    { key: 'R_50', label: 'V50' },
    { key: 'R_75', label: 'V75' },
    { key: 'R_100', label: 'V100' },
    { key: '1HZ10V', label: '1S10' },
    { key: '1HZ25V', label: '1S25' },
    { key: '1HZ50V', label: '1S50' },
    { key: '1HZ100V', label: '1S100' },
  ];

  // Helper to map symbol keys to full readable names
  const getFullName = (key: string) => {
    const names: Record<string, string> = {
      'R_10': 'Volatility 10 Index',
      'R_25': 'Volatility 25 Index',
      'R_50': 'Volatility 50 Index',
      'R_75': 'Volatility 75 Index',
      'R_100': 'Volatility 100 Index',
      '1HZ10V': 'Volatility 10 (1s) Index',
      '1HZ25V': 'Volatility 25 (1s) Index',
      '1HZ50V': 'Volatility 50 (1s) Index',
      '1HZ100V': 'Volatility 100 (1s) Index',
    };
    return names[key] || key;
  };

  // Select color intensity based on volatility metrics
  // High volatility (low safety score) -> Intense Rose/Red colors
  // Medium volatility (medium safety score) -> Amber/Orange colors
  // Low volatility (high safety score) -> Emerald/Teal colors
  const getHeatmapColorStyles = (score: number) => {
    if (score < 70) {
      // High Volatility (Crash Risk) - Intense Rose
      return {
        bg: 'bg-rose-950/80 border-rose-500/50 hover:bg-rose-900',
        text: 'text-rose-400',
        badge: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
        intensity: '🔥 EXTREME VOLATILITY',
        percentageColor: 'text-rose-200',
        glow: 'shadow-[inset_0_0_15px_rgba(244,63,94,0.3)]',
      };
    } else if (score < 80) {
      // Moderate High Volatility - Dark Orange/Amber
      return {
        bg: 'bg-orange-950/75 border-orange-500/40 hover:bg-orange-900/80',
        text: 'text-orange-400',
        badge: 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
        intensity: '⚡ HIGH SWELLS',
        percentageColor: 'text-orange-200',
        glow: 'shadow-[inset_0_0_12px_rgba(249,115,22,0.2)]',
      };
    } else if (score < 90) {
      // Normal range - Indigo/Amber
      return {
        bg: 'bg-amber-950/40 border-amber-500/35 hover:bg-amber-950/60',
        text: 'text-amber-400',
        badge: 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
        intensity: '⚖️ STEADY CYCLE',
        percentageColor: 'text-amber-200',
        glow: 'shadow-[none]',
      };
    } else {
      // Low Volatility (Stable Trend) - Vibrant Emerald
      return {
        bg: 'bg-emerald-950/40 border-emerald-500/30 hover:bg-emerald-950/60',
        text: 'text-emerald-400',
        badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        intensity: '🛡️ SECURE HARBOR',
        percentageColor: 'text-emerald-200',
        glow: 'shadow-[inset_0_0_10px_rgba(16,185,129,0.15)]',
      };
    }
  };

  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const titleColor = isLight ? 'text-slate-800' : isBatman ? 'text-[#e2b93c]' : 'text-slate-200';
  const labelColor = isLight ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className="bg-[#0b0e1a]/80 p-4 rounded-xl border border-white/[0.04] space-y-3.5 animate-fadeIn">
      {/* Header section with status summaries */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/[0.05] pb-2">
        <div className="text-left">
          <span className="text-[8px] font-mono font-black text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20 tracking-wider block w-fit mb-1">
            HEATMAP MATRIX
          </span>
          <h4 className={`text-xs font-mono font-black ${titleColor} uppercase tracking-wider flex items-center gap-1.5`}>
            📊 9-CHANNEL VOLATILITY INTENSITY HEATMAP
          </h4>
        </div>
        <div className="flex items-center gap-3 text-[8px] font-mono text-slate-500 uppercase">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded bg-rose-500/80" />
            <span>High Risk (&lt;70)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded bg-orange-500/80" />
            <span>Moderate (70-80)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded bg-amber-500/50" />
            <span>Steady (80-90)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded bg-emerald-500/50" />
            <span>Secure (&gt;90)</span>
          </div>
        </div>
      </div>

      {/* Grid of 3x3 heatmap tiles */}
      <div className="grid grid-cols-3 md:grid-cols-9 gap-2.5">
        {core9Markets.map(({ key, label }) => {
          const scoreData = marketScores[key] || { score: 85, status: 'NORMAL RANGE' };
          const score = scoreData.score;
          const isCurrent = activeSymbol === key;
          const heat = getHeatmapColorStyles(score);

          // Calculate current Volatility score (100 - safety score)
          const volatilityIndex = 100 - score;

          return (
            <button
              key={key}
              onClick={() => {
                setActiveSymbol(key);
                setActivePrice(key.startsWith('R_') ? 16000 + Math.random() * 1000 : 250 + Math.random() * 50);
                addLog(`🔥 [Heatmap Direct Selection]: Focused trading view onto ${getFullName(key)} (Volatility Score: ${volatilityIndex}%)`);
              }}
              className={`p-3 rounded-lg border transition-all duration-300 flex flex-col justify-between text-left relative overflow-hidden group select-none cursor-pointer ${heat.bg} ${heat.glow} ${
                isCurrent 
                  ? 'ring-2 ring-[#00e5a0] shadow-[0_0_12px_rgba(0,229,160,0.25)] z-20 scale-102' 
                  : 'hover:scale-103'
              }`}
            >
              {/* Core visual pulse indicator for active item */}
              {isCurrent && (
                <div className="absolute top-1.5 right-1.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00e5a0] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00e5a0]" />
                </div>
              )}

              {/* Top row with Index key and score */}
              <div className="space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-black text-xs text-white uppercase tracking-tight">
                    {label}
                  </span>
                  <span className={`text-[9px] font-mono font-black ${heat.percentageColor}`}>
                    {score}%
                  </span>
                </div>
                <span className="text-[7.5px] font-mono text-slate-400 block truncate leading-none uppercase">
                  {key}
                </span>
              </div>

              {/* Progress-bar-like micro background tracker */}
              <div className="h-1 w-full bg-black/40 rounded-full overflow-hidden mt-3 mb-1.5 p-[1px] border border-white/5">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    score < 70 ? 'bg-rose-500' : score < 80 ? 'bg-orange-500' : score < 90 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${volatilityIndex * 2}%` }} // map 0-50 to percentage fill
                />
              </div>

              {/* Volatility intensity tag */}
              <div className="flex justify-between items-center text-[7.5px] font-mono text-slate-400 mt-1">
                <span className="uppercase tracking-wider font-extrabold truncate">
                  {score < 70 ? '🔥 HIGH' : score < 80 ? '⚡ MOD' : score < 90 ? '⚖️ MED' : '🛡️ LOW'}
                </span>
                <span className="text-slate-500 font-bold">
                  {volatilityIndex}% VOL
                </span>
              </div>

              {/* Interactive Tooltip on hover */}
              <div className="absolute inset-0 bg-slate-950/95 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-2 text-[7.5px] font-mono flex flex-col justify-between pointer-events-none z-30 border-t border-indigo-500/30">
                <div className="space-y-0.5">
                  <span className="text-white font-extrabold uppercase block truncate">{getFullName(key)}</span>
                  <span className={`${heat.text} font-black text-[8px] uppercase tracking-wider block`}>{heat.intensity}</span>
                </div>
                <div className="border-t border-white/5 pt-1 flex justify-between items-center text-slate-500">
                  <span>Vol Score: {volatilityIndex}%</span>
                  <span className="text-indigo-400 font-extrabold">CLICK TO LOAD</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 text-[8.5px] text-slate-500 font-mono leading-none bg-slate-950/30 p-2 rounded border border-white/[0.02]">
        <Info size={11} className="text-indigo-400 shrink-0" />
        <span>Intensity ranges are calculated dynamically from real-time tick volatility standard deviations. High-volatility zones indicate optimal entry speeds for <strong>DIFFERS</strong> strategies.</span>
      </div>
    </div>
  );
}
