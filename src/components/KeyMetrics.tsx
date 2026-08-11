import React, { memo } from 'react';
import { Zap, DollarSign, Award, Target, TrendingUp, HelpCircle, Lock, Power, Wallet, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

interface KeyMetricsProps {
  balance: number;
  cycleTargetProfitPct: number;
  currentProgressPct: number;
  currentAccProgress: number;
  stakeSizing: number;
  cycleCompleted: number;
  superOverdrive: boolean;
  currentTickCount: number;
  currentSessionStake: number;
  aiCompoundWinsStreak?: number;
  goSlowRiskCompounding?: boolean;
  retainCurrentStake?: boolean;
  onToggleRetainCurrentStake?: (active: boolean) => void;
  startingBalance?: number;
  liveStakeAmplifyMode?: 'streak' | 'balance-gained';
  onToggleAmplifyMode?: (mode: 'streak' | 'balance-gained') => void;
  isBotRunning?: boolean;
  handleEarlyClaimProfit?: () => void;
  setIsHoveringClaim?: (isHovering: boolean) => void;
  pendingStakeSizing?: number | null;
  isAppShutdown?: boolean;
  onToggleAppShutdown?: (shutdown: boolean) => void;
  onToggleBot?: () => void;
  onOpenCashier?: () => void;
}

function KeyMetrics({
  balance,
  cycleTargetProfitPct,
  currentProgressPct,
  currentAccProgress,
  stakeSizing,
  cycleCompleted,
  superOverdrive,
  currentTickCount,
  currentSessionStake,
  aiCompoundWinsStreak = 0,
  goSlowRiskCompounding = false,
  retainCurrentStake = false,
  onToggleRetainCurrentStake,
  startingBalance = 10000,
  liveStakeAmplifyMode = 'balance-gained',
  onToggleAmplifyMode,
  isBotRunning = false,
  handleEarlyClaimProfit,
  setIsHoveringClaim,
  pendingStakeSizing = null,
  isAppShutdown = false,
  onToggleAppShutdown,
  onToggleBot,
  onOpenCashier,
}: KeyMetricsProps) {
  // Target USD value
  const targetUSD = stakeSizing * (cycleTargetProfitPct / 100);
  
  // Make progress net text and style based on positive/negative
  const isLoss = currentAccProgress < 0;
  const progressPercentText = isLoss ? `0.0%` : `${currentProgressPct.toFixed(1)}%`;
  
  // Calculate compounding multiplier to show "how is the live stake bigger"
  const multiplierStage = liveStakeAmplifyMode === 'balance-gained'
    ? (() => {
        const balanceGained = Math.max(0, balance - startingBalance);
        const gainRatio = startingBalance > 0 ? (balanceGained / startingBalance) : 0;
        return 1.0 + (gainRatio * 3.0);
      })()
    : (goSlowRiskCompounding
        ? (aiCompoundWinsStreak >= 6 ? 1.25 : 1.0)
        : (aiCompoundWinsStreak >= 4 ? 1 + (aiCompoundWinsStreak - 3) * 0.25 : 1.0)
      );

  const liveAmplifiedStake = stakeSizing * multiplierStage;
  const increasePct = Math.round((multiplierStage - 1.0) * 100);

  return (
    <div id="key-metrics-grid" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      
      {/* CARD 1: CAPITAL BALANCE */}
      <div className="bg-[#12162690] border border-[#ffffff12] p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-[#00e5a0]/40 transition-colors flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-24 h-24 bg-[#00e5a0] opacity-[0.02] rounded-full blur-2xl group-hover:opacity-[0.04] transition-opacity" />
        <div>
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-[#889dbe] uppercase tracking-wider block font-mono">CAPITAL BALANCE</span>
            <span className="text-[10px] font-mono bg-cyan-500/10 text-[#00e5ff] px-1.5 py-0.5 rounded uppercase font-bold">USD</span>
          </div>
          <div className="text-2xl font-black text-slate-100 font-mono tracking-tight my-1 relative flex items-center justify-between">
            <span>${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>

        {/* CASHIER QUICK DEPOSIT / WITHDRAW ACTION BUTTONS */}
        <div className="pt-2 mt-1 border-t border-white/10 flex items-center gap-1.5 font-mono">
          <button
            onClick={() => onOpenCashier && onOpenCashier()}
            className="flex-1 py-1 px-2 rounded-lg bg-[#00e5a0]/15 hover:bg-[#00e5a0]/25 border border-[#00e5a0]/40 text-[#00e5a0] text-[9.5px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer uppercase"
            title="Deposit funds via Deriv Cashier"
          >
            <ArrowDownLeft size={11} />
            <span>Deposit</span>
          </button>
          <button
            onClick={() => onOpenCashier && onOpenCashier()}
            className="flex-1 py-1 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[9.5px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer uppercase"
            title="Withdraw funds via Deriv Cashier"
          >
            <ArrowUpRight size={11} />
            <span>Withdraw</span>
          </button>
        </div>

        {currentTickCount > 0 ? (
          <div className="text-[10px] text-rose-400 font-mono mt-1.5 flex justify-between items-center bg-rose-500/10 p-1.5 rounded border border-rose-500/15">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
              <span>In Play Trade:</span>
            </span>
            <span className="font-extrabold text-rose-350">-${currentSessionStake.toFixed(2)}</span>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="text-[10px] text-[#8891b0] font-mono mt-1 flex justify-between">
              <span>Base Sizing:</span>
              <span className="text-[#00e5a0] font-bold">${stakeSizing.toFixed(2)}</span>
            </div>
            {pendingStakeSizing !== null && (
              <div className="text-[9px] text-[#e2b93c] font-mono flex justify-between items-center bg-[#e2b93c]/10 px-1.5 py-0.5 rounded border border-[#e2b93c]/20 animate-pulse">
                <span>Pending Base:</span>
                <span className="font-bold">${pendingStakeSizing.toFixed(2)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CARD 2: CYCLE PROGRESS DIAL */}
      <div className="bg-[#12162690] border border-[#ffffff12] p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-[#00e5a0]/40 transition-colors">
        <div className="absolute top-0 right-0 w-24 h-24 bg-[#00e5a0] opacity-[0.02] rounded-full blur-2xl group-hover:opacity-[0.04] transition-opacity" />
        <div className="flex justify-between items-start mb-2">
          <span className="text-xs font-bold text-[#889dbe] uppercase tracking-wider block font-mono">CYCLE PROGRESS</span>
          <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${isLoss ? 'bg-rose-500/10 text-rose-400' : 'bg-[#00e5a0]/10 text-[#00e5a0]'}`}>
            {isLoss ? 'LOSS' : `+${progressPercentText}`}
          </span>
        </div>
        <div className={`text-2xl font-black font-mono tracking-tight my-1 ${isLoss ? 'text-rose-500' : 'text-[#00e5a0]'}`}>
          {isLoss ? '' : '+'}${currentAccProgress.toFixed(2)} 
          <span className="text-[#8891b0] text-sm font-normal"> / ${targetUSD.toFixed(1)}</span>
        </div>
        
        {/* Progress Rate visual bar with status */}
        <div className="w-full bg-[#101422] rounded-full h-1.5 mt-3 p-[1px] border border-[#ffffff09] relative overflow-hidden">
          <div 
            className={`h-full rounded-full shadow-md relative ${isLoss ? 'bg-rose-500 shadow-rose-500/20' : 'bg-gradient-to-r from-[#00b87a] to-[#00e5a0] shadow-[#00e5a0]/25'}`}
            style={{ 
              width: `${isLoss ? 0 : Math.min(100, currentProgressPct)}%`,
              transition: 'width 1.2s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse rounded-full" />
          </div>
        </div>
        <div className="flex justify-between items-center text-[8.5px] text-slate-400 font-mono mt-1.5">
          <span>Target Recycler Pct:</span>
          <span className="text-indigo-300 font-semibold">{cycleTargetProfitPct}%</span>
        </div>
      </div>

      {/* CARD 3: CYCLE RECYCLES */}
      <div className="bg-[#12162690] border border-[#ffffff12] p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500 opacity-[0.02] rounded-full blur-2xl group-hover:opacity-[0.04] transition-opacity" />
        <div className="flex justify-between items-start mb-2">
          <span className="text-xs font-bold text-[#889dbe] uppercase tracking-wider block font-mono">RECYCLES COUNT</span>
          <span className="text-[10px] font-bold text-indigo-400 font-mono bg-indigo-500/10 px-1.5 py-0.5 rounded uppercase">Completed</span>
        </div>
        <div className="text-2xl font-black text-slate-100 font-mono tracking-tight my-1">
          {cycleCompleted} <span className="text-xs text-slate-400 font-normal">runs recycled</span>
        </div>
        <div className="text-[10px] text-[#8891b0] font-mono mt-1.5 flex justify-between">
          <span>Strategy state:</span>
          <span className="text-[#00e5a0] font-bold">Auto-Recycle Active</span>
        </div>
      </div>

      {/* CARD 4: LIVE STAKE AMPLIFICATION (ANSWERS "HOW IS THE LIVE STAKE BIGGER") */}
      <div className="bg-[#12162690] border border-[#ffffff12] p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-amber-500/40 transition-colors">
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500 opacity-[0.02] rounded-full blur-2xl group-hover:opacity-[0.04] transition-opacity" />
        <div className="flex justify-between items-start mb-2">
          <span className="text-xs font-bold text-[#889dbe] uppercase tracking-wider block font-mono">LIVE STAKE AMPLIFIER</span>
          <span className="text-[10px] font-bold text-amber-400 font-mono bg-amber-500/10 px-1.5 py-0.5 rounded uppercase font-bold">
            {increasePct > 0 ? `+${increasePct}%` : 'BASE'}
          </span>
        </div>
        <div className="text-2xl font-black font-mono tracking-tight my-1 flex items-baseline gap-1">
          <span className={increasePct > 0 ? "text-amber-300 animate-pulse" : "text-slate-100"}>
            ${liveAmplifiedStake.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[#8891b0] text-[10px] font-normal font-mono">vs (${stakeSizing.toFixed(0)})</span>
        </div>
        <div className="text-[9.5px] text-[#8891b0] font-mono mt-1 pt-1.5 border-t border-slate-800/45 flex justify-between items-center">
          {liveStakeAmplifyMode === 'balance-gained' ? (
            <span className="text-amber-400 font-bold">Gains: +${Math.max(0, balance - startingBalance).toFixed(2)}</span>
          ) : (
            <span className="text-slate-450">Streak level: {aiCompoundWinsStreak > 0 ? `🔥 W${aiCompoundWinsStreak}` : 'Waiting'}</span>
          )}
          <span className={`font-black ${increasePct > 0 ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`}>
            {increasePct > 0 ? 'Amps Live!' : 'Base Stake'}
          </span>
        </div>

        {/* Dynamic Mode Selector Switchboard */}
        <div className="flex items-center justify-between border-t border-slate-800/45 mt-2 pt-2 gap-2">
          <span className="text-[8.5px] font-mono text-[#889dbe] font-bold">METHOD:</span>
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => onToggleAmplifyMode?.('streak')}
              id="amp-method-streak-btn"
              type="button"
              className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold cursor-pointer transition-all border ${
                liveStakeAmplifyMode === 'streak'
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/35 font-black shadow-inner shadow-amber-500/10'
                  : 'bg-slate-900/60 text-slate-500 border-[#ffffff0a] hover:text-slate-350 hover:bg-slate-900'
              }`}
            >
              STREAK
            </button>
            <button
              onClick={() => onToggleAmplifyMode?.('balance-gained')}
              id="amp-method-balance-btn"
              type="button"
              className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold cursor-pointer transition-all border ${
                liveStakeAmplifyMode === 'balance-gained'
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/35 font-black shadow-inner shadow-amber-500/10'
                  : 'bg-slate-900/60 text-slate-500 border-[#ffffff0a] hover:text-slate-350 hover:bg-slate-900'
              }`}
            >
              BAL GAIN
            </button>
          </div>
        </div>

        {/* Retain Selector */}
        <div className="flex items-center justify-between border-t border-slate-800/45 mt-2 pt-2 gap-2">
          <span className="text-[8.5px] font-mono text-[#889dbe] font-bold">STAKE LOCK:</span>
          <button 
            id="retain-stake-toggle-btn"
            type="button"
            onClick={() => onToggleRetainCurrentStake?.(!retainCurrentStake)}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-mono font-black transition-all cursor-pointer ${
              retainCurrentStake 
                ? 'bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 animate-pulse' 
                : 'bg-[#00e5a0]/15 border border-[#00e5a0]/30 text-[#00e5a0] hover:bg-[#00e5a0]/25'
            }`}
            title={retainCurrentStake ? "Currently retaining current level stake size. Click for Fast Growth compounding." : "Currently on Fast Growth compounding. Click to lock / retain current level."}
          >
            {retainCurrentStake ? (
              <>
                <Lock size={8} className="text-rose-400 shrink-0" />
                <span>LOCK ACTIVE</span>
              </>
            ) : (
              <>
                <TrendingUp size={8} className="text-[#00e5a0] shrink-0" />
                <span>GROWTH ON</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* CARD 5: CRASHPROOF ENGINE SPEED */}
      <div className="bg-[#12162690] border border-[#ffffff12] p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-emerald-500/40 transition-colors flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500 opacity-[0.02] rounded-full blur-2xl group-hover:opacity-[0.04] transition-opacity" />
        <div className="space-y-2">
          <div className="flex justify-between items-start mb-1">
            <span className="text-xs font-bold text-[#889dbe] uppercase tracking-wider block font-mono">AUTOMATED VELOCITY</span>
            <span className="text-[10px] font-bold text-[#00e5a0] font-mono bg-[#00e5a0]/10 px-1.5 py-0.5 rounded uppercase font-bold">Speed Gate</span>
          </div>
          <div className="text-sm font-bold text-[#00e5a0] uppercase tracking-wider font-mono my-1 tracking-tight flex items-center gap-1.5 leading-none">
            <Zap size={14} className="text-[#00e5a0] animate-bounce" /> <span>OVERDRIVE ACTIVE</span>
          </div>
          <div className="text-[10px] text-[#8891b0] font-mono flex justify-between">
            <span>Ref-speed latency:</span>
            <span className="text-emerald-400 font-bold">{superOverdrive ? 'Instant (HFT)' : '800ms tick'}</span>
          </div>
        </div>

        {/* INTEGRATED MANUAL CLAIM ACCRUED PROFIT EARLY BUTTON PLACED DIRECTLY BELOW AUTOMATED VELOCITY */}
        <div className="mt-4 border-t border-slate-800/60 pt-3">
          <button
            id="keymetrics-claim-accrued-early"
            type="button"
            onClick={handleEarlyClaimProfit}
            onMouseEnter={() => {
              if (isBotRunning && currentTickCount > 0 && currentAccProgress > 0) {
                setIsHoveringClaim?.(true);
              }
            }}
            onMouseLeave={() => setIsHoveringClaim?.(false)}
            disabled={!isBotRunning || currentTickCount === 0 || currentAccProgress <= 0}
            className={`w-full py-2 px-2 rounded-xl border font-mono font-black tracking-normal uppercase text-[9px] cursor-pointer flex items-center justify-between transition-all ${
              isBotRunning && currentTickCount > 0 && currentAccProgress > 0
                ? 'bg-gradient-to-r from-amber-500/15 to-yellow-600/20 border-amber-500/70 hover:from-amber-500/25 hover:to-yellow-600/30 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.2)] hover:scale-[1.01] active:scale-[0.98]'
                : 'bg-slate-900/40 border-slate-950 text-slate-500 opacity-60 cursor-not-allowed'
            }`}
            title="Secure current accrued profit and recycle immediately"
          >
            <div className="flex items-center gap-1">
              <span className={`inline-block w-2 h-2 rounded-full ${isBotRunning && currentTickCount > 0 && currentAccProgress > 0 ? 'bg-amber-400 animate-pulse' : 'bg-slate-700'}`} />
              <span>💰 CLAIM EARLY</span>
            </div>
            <div className="font-extrabold text-[#00e5a0]">
              {currentTickCount > 0 && currentAccProgress > 0 ? `+$${currentAccProgress.toFixed(2)}` : '$0.00'}
            </div>
          </button>
        </div>
      </div>

      {/* CARD 6: COCKPIT CONTROL & SHUTDOWN */}
      <div className="bg-[#12162690] border border-[#ffffff12] p-5 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-rose-500/40 transition-colors flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500 opacity-[0.02] rounded-full blur-2xl group-hover:opacity-[0.04] transition-opacity" />
        <div className="space-y-2">
          <div className="flex justify-between items-start mb-1">
            <span className="text-xs font-bold text-[#889dbe] uppercase tracking-wider block font-mono">COCKPIT ENGINE</span>
            <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded uppercase ${isAppShutdown ? 'bg-rose-500/10 text-rose-450 animate-pulse border border-rose-500/25' : 'bg-[#00e5a0]/10 text-[#00e5a0]'}`}>
              {isAppShutdown ? 'SHUTDOWN' : 'OPERATIONAL'}
            </span>
          </div>
          <div className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono my-1 tracking-tight flex items-center gap-1.5 leading-none">
            <Power size={14} className={isAppShutdown ? "text-rose-500" : "text-[#00e5a0] animate-pulse"} /> 
            <span>{isAppShutdown ? "OFFLINE LOCK" : "SYSTEM ARMED"}</span>
          </div>
          
          {/* Autopilot Button Toggle */}
          <div className="pt-1.5">
            <button
              id="keymetrics-toggle-autopilot"
              type="button"
              disabled={isAppShutdown}
              onClick={onToggleBot}
              className={`w-full py-2 px-2.5 rounded-xl border font-mono text-[9px] font-black uppercase flex items-center justify-between transition-all ${
                isAppShutdown
                  ? 'bg-slate-900/40 border-slate-950 text-slate-500 opacity-50 cursor-not-allowed'
                  : isBotRunning
                    ? 'bg-red-500/15 border-red-500/50 hover:bg-red-500/25 text-red-400 cursor-pointer shadow-[0_0_8px_rgba(239,68,68,0.15)] active:scale-95'
                    : 'bg-[#00e5a0]/15 border-[#00e5a0]/50 hover:bg-[#00e5a0]/25 text-[#00e5a0] cursor-pointer active:scale-95'
              }`}
              title={isAppShutdown ? "Autopilot disabled during cockpit shutdown" : isBotRunning ? "Stop Active Autopilot execution" : "Activate Autopilot execution"}
            >
              <span>🤖 AUTOPILOT</span>
              <span>{isBotRunning ? '● ACTIVE' : '○ STANDBY'}</span>
            </button>
          </div>
        </div>

        {/* Shutdown Button */}
        <div className="mt-4 border-t border-slate-800/60 pt-3">
          <button
            id="keymetrics-terminate-cockpit"
            type="button"
            onClick={() => onToggleAppShutdown?.(!isAppShutdown)}
            className={`w-full py-2 px-2 rounded-xl border font-mono font-black tracking-normal uppercase text-[9px] cursor-pointer flex items-center justify-between transition-all ${
              isAppShutdown
                ? 'bg-[#00e5a0]/10 border-[#00e5a0]/40 hover:bg-[#00e5a0]/20 text-[#00e5a0] shadow-[0_0_10px_rgba(0,229,160,0.15)] hover:scale-[1.01] active:scale-[0.98]'
                : 'bg-rose-500/10 border-rose-500/40 hover:bg-rose-500/20 text-rose-350 hover:scale-[1.01] active:scale-[0.98]'
            }`}
            title={isAppShutdown ? "De-terminate and power on the cockpit" : "Shutdown and power off the cockpit"}
          >
            <div className="flex items-center gap-1">
              <span className={`inline-block w-2 h-2 rounded-full ${isAppShutdown ? 'bg-rose-500' : 'bg-emerald-400 animate-pulse'}`} />
              <span>{isAppShutdown ? '🔌 RE-IGNITE' : '🔌 SHUTDOWN'}</span>
            </div>
            <div className="font-extrabold text-[10px]">
              {isAppShutdown ? 'OFFLINE' : 'ONLINE'}
            </div>
          </button>
        </div>
      </div>

    </div>
  );
}

export default memo(KeyMetrics);
