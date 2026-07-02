import React from 'react';
import { BotState, BotStrategy } from '../types';
import { 
  TrendingUp, 
  RefreshCw, 
  Clock, 
  Coins, 
  Cpu, 
  Gauge, 
  ShieldCheck, 
  BarChart3, 
  Flame 
} from 'lucide-react';

interface BotStatsProps {
  state: BotState;
  strategyName: string;
  strategyRisk: string;
}

export default function BotStats({ state, strategyName, strategyRisk }: BotStatsProps) {
  // Profit calculations
  const profitAmount = (state.investmentAmount * state.currentProgressPercent) / 100;
  const targetProfitAmount = (state.investmentAmount * state.targetProfitPercent) / 100;
  const currentTotalFund = state.investmentAmount + profitAmount;

  // Render countdown formatted as HH:MM:SS
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return [
      hrs.toString().padStart(2, '0'),
      mins.toString().padStart(2, '0'),
      secs.toString().padStart(2, '0')
    ].join(':');
  };

  const percentProgressOfTarget = Math.min(
    (state.currentProgressPercent / state.targetProfitPercent) * 100,
    100
  );

  return (
    <div id="bot-metrics-grid" className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* CARD 1: FUND TRACKER (MONEY TRADED WITH) */}
      <div id="funding-metrics-card" className="bg-dark-surface border border-dark-border/60 rounded-xl p-5 relative overflow-hidden flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-24 h-24 bg-brand-green/5 blur-2xl rounded-full pointer-events-none" />
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 font-mono text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-brand-green" /> Total Traded Assets
            </span>
            <span className="bg-brand-green/10 text-brand-green text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border border-brand-green/20">
              Live Pool
            </span>
          </div>
          <div id="total-fund-display" className="text-3xl font-display font-bold text-white tracking-tight mt-1">
            ${currentTotalFund.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-gray-500 font-mono mt-1">
            Base margin: <span className="text-gray-300 font-semibold">${state.investmentAmount.toFixed(2)}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-dark-border/40 font-mono text-xs">
          <div>
            <div className="text-gray-500 text-[10px] uppercase">LEVERAGE SPEED</div>
            <div className="text-white font-semibold text-sm">{state.leverage}X MULTI</div>
          </div>
          <div>
            <div className="text-gray-500 text-[10px] uppercase">TICK FREQUENCY</div>
            <div className="text-brand-cyan font-semibold text-sm">SUPERSONIC</div>
          </div>
        </div>
      </div>

      {/* CARD 2: PROFIT CYCLE MONITOR (+40% TRIGGER EVENT) */}
      <div id="cycle-profit-card" className="bg-dark-surface border border-dark-border/60 rounded-xl p-5 relative overflow-hidden flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-24 h-24 bg-brand-cyan/5 blur-2xl rounded-full pointer-events-none" />
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 font-mono text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-brand-cyan" /> Profit target & Progress
            </span>
            <span className="bg-brand-cyan/10 text-brand-cyan text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border border-brand-cyan/20">
              Target: {state.targetProfitPercent}%
            </span>
          </div>

          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-display font-bold text-brand-green">
              +{state.currentProgressPercent.toFixed(2)}%
            </span>
            <span className="text-xs text-gray-500 font-mono">
              of {state.targetProfitPercent}%
            </span>
          </div>

          {/* Glowing Dynamic Progress Bar */}
          <div id="target-progress-wrapper" className="mt-3">
            <div className="w-full bg-[#05090d] h-2.5 rounded-full overflow-hidden border border-dark-border/30 p-[1px] relative">
              <div 
                className={`h-full rounded-full transition-all duration-300 relative ${
                  percentProgressOfTarget >= 90 
                    ? 'bg-gradient-to-r from-brand-cyan to-brand-green animate-pulse shadow-[0_0_8px_rgba(0,255,85,0.7)]' 
                    : 'bg-brand-green'
                }`}
                style={{ width: `${percentProgressOfTarget}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-mono mt-1.5 text-gray-500">
              <span>PROFIT: +${profitAmount.toFixed(2)}</span>
              <span className="text-brand-green font-bold flex items-center gap-1">
                <Flame className="w-3 h-3 text-brand-green" /> {percentProgressOfTarget.toFixed(0)}% REACHED
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-dark-border/40 font-mono text-xs">
          <div>
            <div className="text-gray-500 text-[10px] uppercase">CYCLES COMPLETED</div>
            <div className="text-brand-cyan font-bold text-sm flex items-center gap-1">
              <RefreshCw className="w-3 h-3 text-brand-cyan" /> {state.cyclesCompleted} RUNS
            </div>
          </div>
          <div>
            <div className="text-gray-500 text-[10px] uppercase">CUMULATIVE EARNINGS</div>
            <div className="text-brand-green font-bold text-sm">${state.totalProfitsEarned.toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* CARD 3: WATCHDOG CYCLE TIMER (24 HOURS) */}
      <div id="watchdog-timer-card" className="bg-dark-surface border border-dark-border/60 rounded-xl p-5 relative overflow-hidden flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 blur-2xl rounded-full pointer-events-none" />
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 font-mono text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-purple-400" /> Watchdog 24H Watch
            </span>
            <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${
              state.isRunning 
                ? 'bg-purple-950/40 text-purple-400 border-purple-500/20 animate-pulse' 
                : 'bg-gray-800 text-gray-500 border-transparent'
            }`}>
              {state.isRunning ? 'RUNNING' : 'STANDBY'}
            </span>
          </div>

          <div id="countdown-timer-display" className="text-3xl font-display font-medium text-white tracking-widest mt-1">
            {formatTime(state.totalTimeRemainingSeconds)}
          </div>
          <p className="text-xs text-gray-500 font-mono mt-1">
            Total active uptime: <span className="text-gray-300">{formatTime(state.uptimeSeconds)}</span>
          </p>
        </div>

        {/* System Diagnostics indicators */}
        <div className="mt-4 pt-3 border-t border-dark-border/40 font-mono text-[11px] space-y-1.5 text-gray-500">
          <div className="flex justify-between items-center">
            <span className="flex items-center gap-1"><Cpu className="w-3 h-3" /> CURRENT BOT:</span>
            <span className="text-white font-semibold truncate max-w-[120px]">{strategyName}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="flex items-center gap-1"><Gauge className="w-3 h-3" /> RISK THRESHOLD:</span>
            <span className={`font-semibold ${strategyRisk === 'Low' ? 'text-green-400' : 'text-brand-pink'}`}>{strategyRisk}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
