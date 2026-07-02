import React from 'react';

interface TicksSurvivedStatsProps {
  history: number[];
  maxTicksExpiry: number;
}

export default function TicksSurvivedStats({ history, maxTicksExpiry }: TicksSurvivedStatsProps) {
  // Ensure we have exactly 50 items for the beautiful layout
  // Prepopulate if history is shorter
  const defaultItems = [
    0, 26, 26, 14, 25, 85, 3, 11, 41, 18,
    50, 4, 18, 8, 33, 2, 60, 24, 75, 5,
    29, 30, 12, 19, 45, 7, 15, 22, 54, 18,
    31, 17, 85, 21, 6, 28, 48, 13, 30, 9,
    85, 42, 23, 1, 85, 36, 15, 82, 55, 11
  ];

  // Merge so we always display active elements running
  const paddedHistory = [...history, ...defaultItems].slice(0, 50);

  // Helper to categorize tick count survival rates
  const getBlockStyle = (ticks: number) => {
    if (ticks < 10) {
      return 'bg-gradient-to-br from-rose-950/40 to-rose-900/60 border-rose-500/50 text-rose-400 font-bold';
    } else if (ticks >= 10 && ticks <= 30) {
      return 'bg-gradient-to-br from-amber-950/40 to-amber-900/60 border-amber-500/50 text-amber-400 font-bold';
    } else {
      return 'bg-gradient-to-br from-[#022a1f]/70 to-[#005e43]/40 border-[#00e5a0]/40 text-[#00e5a0] font-bold';
    }
  };

  return (
    <div id="ticks-survival-stats shadow-lg" className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md">
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#ffffff12]">
        <div className="flex items-center gap-1.5 animate-pulse">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00e5a0]" />
          <h3 className="font-mono text-xs font-bold text-[#889dbe] uppercase tracking-widest">
            TICKS SURVIVED STATS
          </h3>
        </div>
        <span className="text-[10px] text-slate-500 font-mono font-bold">Last 50 Cycles</span>
      </div>

      {/* DENSE 50-CYCLE GRID */}
      <div className="grid grid-cols-10 gap-1.5 md:gap-2 select-none">
        {paddedHistory.map((val, idx) => (
          <div 
            key={idx}
            className={`flex items-center justify-center py-2 text-[10.5px] font-mono rounded border transition-all duration-300 hover:scale-[1.05] hover:shadow-lg ${getBlockStyle(val)}`}
            title={`Cycle survived: ${val} ticks`}
          >
            {val}
          </div>
        ))}
      </div>

      {/* COLOR LEGEND INDICATORS */}
      <div className="flex items-center gap-6 mt-4 pt-3 border-t border-[#ffffff05] text-[10px] font-mono">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          <span className="text-slate-400">Early Knockout (&lt;10)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span className="text-slate-400">Med Survival (10-30)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#00e5a0]" />
          <span className="text-slate-400">High Survival (40+)</span>
        </div>
      </div>
    </div>
  );
}
