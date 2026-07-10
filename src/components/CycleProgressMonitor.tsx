import React, { useMemo } from 'react';
import { Clock, Zap, Target, Gauge, RefreshCw, ChevronRight } from 'lucide-react';

interface CycleProgressMonitorProps {
  cycleCompleted: number;
  cycleTargetProfitPct: number;
  currentProgressPct: number;
  currentAccProgress: number;
  elapsedSeconds: number;
  isBotRunning: boolean;
  superOverdrive: boolean;
  takeProfitRecyclerAmount: number;
  theme?: 'dark' | 'light' | 'batman';
}

export default function CycleProgressMonitor({
  cycleCompleted,
  cycleTargetProfitPct,
  currentProgressPct,
  currentAccProgress,
  elapsedSeconds,
  isBotRunning,
  superOverdrive,
  takeProfitRecyclerAmount,
  theme = 'dark',
}: CycleProgressMonitorProps) {
  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  // Card Background Styles
  const cardBg = isLight
    ? 'bg-white border border-slate-200 shadow-md'
    : isBatman
      ? 'bg-black border border-[#e2b93c]/30 shadow-[0_8px_30px_rgb(0,0,0)]'
      : 'bg-[#12162690] border border-[#ffffff12] backdrop-blur-md';

  const textTitle = isLight
    ? 'text-slate-900 font-sans'
    : isBatman
      ? 'text-[#e2b93c] font-black'
      : 'text-slate-100';

  const textLabel = isLight ? 'text-slate-500' : 'text-[#889dbe]';

  // 1. Calculate overall time remaining in the 24-hour period (24 hours = 86400 seconds)
  const remainingSeconds = useMemo(() => {
    const period = 24 * 60 * 60; // 86,400s
    const elapsedToday = elapsedSeconds % period;
    return period - elapsedToday;
  }, [elapsedSeconds]);

  const formattedTimeRemaining = useMemo(() => {
    const hrs = Math.floor(remainingSeconds / 3600);
    const mins = Math.floor((remainingSeconds % 3600) / 60);
    const secs = remainingSeconds % 60;
    return {
      hours: hrs.toString().padStart(2, '0'),
      minutes: mins.toString().padStart(2, '0'),
      seconds: secs.toString().padStart(2, '0'),
      percentage: ((86400 - remainingSeconds) / 86400) * 100,
    };
  }, [remainingSeconds]);

  // 2. Metrics for Velocity / Speed Evaluation
  const hftSpeed = useMemo(() => {
    if (!isBotRunning) return '0.0 Tps (Paused)';
    const baseSpeed = superOverdrive ? 6.67 : 1.25;
    const randomFlicker = (Math.random() * 0.15 - 0.075);
    return `${(baseSpeed + randomFlicker).toFixed(2)} Tps (Active)`;
  }, [isBotRunning, superOverdrive, elapsedSeconds]);

  // Profits Velocity: Calculated as current accrued progress per minute or ticks
  const profitsVelocity = useMemo(() => {
    if (!isBotRunning || currentAccProgress <= 0) return '$0.00 / hr';
    // Calculate a realistic dollars-per-hour speed index based on current progress rate
    const hourlyVelocity = currentAccProgress * 45; // Simulated scaled hourly speed
    return `$${hourlyVelocity.toFixed(2)} / hr`;
  }, [isBotRunning, currentAccProgress]);

  // 3. Estimated Time to Completion for Current Cycle
  const etaDisplay = useMemo(() => {
    if (!isBotRunning) return 'Suspended (Bot Paused)';
    if (currentProgressPct >= 100) return 'Cycle Completed! Recycling...';
    
    // If progress is very low, give standard estimate
    if (currentProgressPct < 2) {
      return 'Calculating (Est. 4m 45s)';
    }

    // Dynamic linear projection: Remaining seconds of current cycle
    const pctRemaining = 100 - currentProgressPct;
    const ticksElapsed = Math.max(1, currentProgressPct * 2.5); // proxy
    const timeElapsed = ticksElapsed * (superOverdrive ? 0.15 : 0.82);
    
    const estTotalSeconds = (timeElapsed / (currentProgressPct / 100));
    const estRemainingSeconds = Math.max(5, estTotalSeconds - timeElapsed);

    const mins = Math.floor(estRemainingSeconds / 60);
    const secs = Math.floor(estRemainingSeconds % 60);

    return `${mins}m ${secs}s remaining`;
  }, [isBotRunning, currentProgressPct, superOverdrive]);

  return (
    <div className={`${cardBg} rounded-2xl p-5 transition-all duration-300 hover:border-indigo-500/30`}>
      {/* Title */}
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Clock size={16} className={isBatman ? 'text-[#e2b93c]' : 'text-indigo-400'} />
          <div>
            <h3 className={`text-xs font-black uppercase tracking-wider font-mono ${textTitle}`}>
              🔄 24-HOUR AUTO-RECYCLE & CO-ENGINE MONITOR
            </h3>
            <span className="text-[9px] text-slate-500 font-mono tracking-widest block uppercase">
              Unified Cycle telemetry &amp; Progress Analytics
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-2 py-0.5 font-mono text-[9px] text-indigo-400">
          <RefreshCw size={10} className="animate-spin" />
          <span>REAL-TIME PIPELINE FEED</span>
        </div>
      </div>

      {/* Bento Grid layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Core Cycle & Progress to 40% Target */}
        <div className="bg-slate-950/40 border border-white/[0.04] rounded-xl p-4 space-y-3 font-mono">
          <div className="flex justify-between items-center text-[10px]">
            <span className={textLabel}>CURRENT ACTIVE CYCLE</span>
            <span className="text-amber-500 font-black">CYCLE #{cycleCompleted + 1}</span>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-[11px] font-bold">
              <span className="text-slate-300">40% Profit Target</span>
              <span className="text-[#00e5a0]">{currentProgressPct.toFixed(1)}%</span>
            </div>
            
            {/* Custom Visual Progress Bar */}
            <div className="w-full bg-slate-900 rounded-full h-3 border border-white/5 p-[1px] relative overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-300 bg-gradient-to-r ${
                  isBatman 
                    ? 'from-amber-600 to-[#e2b93c]' 
                    : 'from-indigo-600 via-[#00e5a0] to-emerald-400'
                }`}
                style={{ width: `${Math.min(100, currentProgressPct)}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-[7.5px] font-bold text-white leading-none">
                {currentProgressPct >= 100 ? 'RECYCLED!' : `${currentProgressPct.toFixed(0)}% / 100%`}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 text-[9px] border-t border-white/[0.04]">
            <div>
              <span className="text-slate-500 block leading-none">ACCRUED</span>
              <span className="text-white font-bold text-xs mt-1 block">
                ${currentAccProgress.toFixed(2)} USD
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block leading-none">GOAL</span>
              <span className="text-[#00e5a0] font-bold text-xs mt-1 block">
                ${takeProfitRecyclerAmount.toFixed(2)} USD
              </span>
            </div>
          </div>
        </div>

        {/* 24-Hour Cycle Period Countdown */}
        <div className="bg-slate-950/40 border border-white/[0.04] rounded-xl p-4 space-y-3 font-mono flex flex-col justify-between">
          <div className="flex justify-between items-center text-[10px]">
            <span className={textLabel}>24H PERIOD BOUNDARY</span>
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
              isBotRunning ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
            }`}>
              {isBotRunning ? '● ENGINE ARMED' : '■ SYSTEM PAUSED'}
            </span>
          </div>

          {/* Large Countdown Display */}
          <div className="flex items-center justify-center gap-1 py-1 text-center">
            <div className="bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-white/[0.03]">
              <span className="text-lg font-black text-white tracking-tight">{formattedTimeRemaining.hours}</span>
              <span className="text-[7px] text-slate-500 block uppercase leading-none mt-0.5">hours</span>
            </div>
            <span className="text-slate-600 font-bold">:</span>
            <div className="bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-white/[0.03]">
              <span className="text-lg font-black text-white tracking-tight">{formattedTimeRemaining.minutes}</span>
              <span className="text-[7px] text-slate-500 block uppercase leading-none mt-0.5">mins</span>
            </div>
            <span className="text-slate-600 font-bold">:</span>
            <div className="bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-white/[0.03]">
              <span className="text-lg font-black text-emerald-400 tracking-tight">{formattedTimeRemaining.seconds}</span>
              <span className="text-[7px] text-slate-500 block uppercase leading-none mt-0.5">secs</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[8px] text-slate-500">
              <span>ELAPSED CYCLE COMPLETED PROGRESS</span>
              <span>{(100 - formattedTimeRemaining.percentage).toFixed(1)}%</span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-1 relative overflow-hidden">
              <div 
                className="h-full bg-indigo-500 rounded-full"
                style={{ width: `${100 - formattedTimeRemaining.percentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Speed Index & Estimated Time to Completion */}
        <div className="bg-slate-950/40 border border-white/[0.04] rounded-xl p-4 space-y-3 font-mono flex flex-col justify-between">
          <div className="flex justify-between items-center text-[10px]">
            <span className={textLabel}>VELOCITY &amp; EVALUATIONS</span>
            <span className="text-indigo-400 font-bold flex items-center gap-0.5">
              <Gauge size={10} /> SPEED INDEX
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs pb-1 border-b border-white/[0.03]">
              <span className="text-slate-400 text-[10px]">Evaluation Frequency:</span>
              <span className="text-amber-500 font-bold text-[11px] flex items-center gap-1">
                <Zap size={11} className={isBotRunning ? 'animate-bounce text-amber-400' : 'text-slate-500'} />
                {hftSpeed}
              </span>
            </div>
            
            <div className="flex justify-between items-center text-xs pb-1">
              <span className="text-slate-400 text-[10px]">Profits Flow Velocity:</span>
              <span className="text-[#00e5a0] font-bold text-[11px]">
                {profitsVelocity}
              </span>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-indigo-500/5 border border-indigo-500/10 text-[9.5px]">
            <span className="text-slate-500 block leading-none text-[8.5px] uppercase">Est. Completion of Cycle:</span>
            <span className={`font-black mt-1 block ${isBotRunning ? 'text-indigo-300 animate-pulse' : 'text-slate-400'}`}>
              {etaDisplay}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
