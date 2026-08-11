import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, ShieldAlert, Play, Square, Settings, RefreshCw, Trash2, Globe, 
  LayoutDashboard, ArrowUpDown, Camera, Clock, BarChart2, Database, 
  Code, Shield, Lock, Unlock, Moon, Sun, Flame, X, ChevronRight, HelpCircle,
  Activity, User, Crown, Cpu, BookOpen, Columns, Wallet, ArrowRightLeft
} from 'lucide-react';

interface RiskPreset {
  id: string;
  name: string;
  stakeSizing: number;
  riskSizingPolicy: string;
  dailyMaxDrawdownUSD: number;
  circuitBreakerStopLossUSD: number;
  sessionTargetGoalUSD: number;
  aiRiskGrowthEnabled: boolean;
  aiSizingAggressiveLevel: string;
}

interface TraderFastDockProps {
  isBotRunning: boolean;
  setIsBotRunning: (val: boolean) => void;
  balance: number;
  setBalance: (val: number) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  superOverdrive: boolean;
  setSuperOverdrive: (val: boolean) => void;
  theme: 'dark' | 'light' | 'batman';
  setTheme: (theme: 'dark' | 'light' | 'batman') => void;
  activeSymbol: string;
  setActiveSymbol: (val: string) => void;
  isSettingsLocked: boolean;
  setIsSettingsLocked: (val: boolean) => void;
  addLog: (msg: string) => void;
  setLogs: React.Dispatch<React.SetStateAction<any[]>>;
  riskPresets: RiskPreset[];
  applyRiskPreset: (preset: RiskPreset) => void;
  derivAuthorized: boolean;
  websocketActive: boolean;
  stakeSizing: number;
  updateStakeSizingManually: (valOrFn: number | ((prev: number) => number)) => void;
  onOpenCashier?: () => void;
  accountMode?: string;
  setAccountMode?: (mode: 'demo' | 'real') => void;
}

export default function TraderFastDock({
  isBotRunning,
  setIsBotRunning,
  balance,
  setBalance,
  activeTab,
  setActiveTab,
  superOverdrive,
  setSuperOverdrive,
  theme,
  setTheme,
  activeSymbol,
  setActiveSymbol,
  isSettingsLocked,
  setIsSettingsLocked,
  addLog,
  setLogs,
  riskPresets,
  applyRiskPreset,
  derivAuthorized,
  websocketActive,
  stakeSizing,
  updateStakeSizingManually,
  onOpenCashier,
  accountMode = 'demo',
  setAccountMode
}: TraderFastDockProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  // Quick preset helper
  const handlePresetSelect = (preset: RiskPreset) => {
    // Unlock temporarily if needed, apply preset, then restore lock if desired, or just do it.
    const originallyLocked = isSettingsLocked;
    if (originallyLocked) {
      setIsSettingsLocked(false);
    }
    // Timeout to let state propagate or just execute
    setTimeout(() => {
      applyRiskPreset(preset);
      if (originallyLocked) {
        setIsSettingsLocked(true);
      }
    }, 50);
  };

  const handleEmergencyStop = () => {
    setIsBotRunning(false);
    addLog("🛑 EMERGENCY DOCK INITIATED: Active High-Frequency Trading suspended. All automated contract cycles terminated.");
  };

  const handleStartCycles = () => {
    if (!derivAuthorized || !websocketActive) {
      addLog("⚠️ [Broker Authorization Required]: Simulated offline trading is disabled. The app is configured to trade 100% using the official Deriv API. Please provide a valid Deriv API Token (PAT) and authorize your connection before starting the bot.");
      return;
    }
    setIsBotRunning(true);
    addLog("▶️ EMERGENCY DOCK RESUME: Restarted algorithmic trading cycles on " + activeSymbol.replace('_', ' '));
  };

  const handleResetBalance = () => {
    setBalance(10000.00);
    addLog("⚡ [FAST ACTION]: Recovered initial trading capital setting. Restored to $10,000.00 USD.");
  };

  const handleClearLogs = () => {
    setLogs([]);
    addLog("🧹 [FAST ACTION]: Terminal log cleared successfully. Workspace cache flushed.");
  };

  const coreNavTabs = [
    { id: 'markets', label: 'MARKETS', icon: Globe, color: 'text-[#00e5a0]' },
    { id: 'cockpit', label: 'DASHBOARD', icon: LayoutDashboard, color: 'text-emerald-400' },
    { id: 'split-analysis', label: 'SPLIT DOCK', icon: Columns, color: 'text-indigo-400' },
    { id: 'positions', label: 'POSITIONS', icon: Activity, color: 'text-rose-400' },
    { id: 'trade', label: 'RAPID TRADE', icon: ArrowUpDown, color: 'text-teal-400' },
    { id: 'chart-analysis', label: 'AI VISION', icon: Camera, color: 'text-sky-400' },
    { id: 'journal', label: 'ACTIVITY', icon: Clock, color: 'text-slate-400' },
    { id: 'auth', label: 'PROFILE', icon: User, color: 'text-emerald-300' }
  ];

  const advancedNavTabs = [
    { id: 'premium', label: 'VIP ANALYSER', icon: Crown, color: 'text-amber-400' },
    { id: 'diagnostics', label: 'DIAGS HUB', icon: Cpu, color: 'text-pink-400' },
    { id: 'expert', label: 'RULES', icon: Code, color: 'text-rose-400' },
    { id: 'analyzer', label: 'STRATEGY', icon: BarChart2, color: 'text-[#00e5a0]' },
    { id: 'backtester', label: 'SQLITE', icon: Database, color: 'text-purple-400' },
    { id: 'nexus-trade', label: 'NEXUS COG', icon: BookOpen, color: 'text-indigo-400' }
  ];

  return (
    <>
      {/* FLOATING ACTION TRIGGER TRIGGER - persistent, styled, smaller than original */}
      <div 
        id="trader-fast-hud-trigger-container"
        className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2 font-mono"
      >
        {/* Simple Hover Info */}
        <AnimatePresence>
          {showTooltip && !isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.9 }}
              className="bg-slate-950/95 text-slate-300 border border-white/10 px-2.5 py-1.5 rounded-lg text-[9.5px] max-w-[200px] shadow-2xl text-right leading-relaxed uppercase"
            >
              ⚡ <span className="text-[#00e5a0] font-bold">TRADER HUD PANEL</span>
              <br />
              All shortcuts, risk presets, emergency stop & fast navigation.
            </motion.div>
          )}
        </AnimatePresence>

        <button
          id="btn-fast-hud-launcher"
          onClick={() => setIsOpen(!isOpen)}
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all duration-300 shadow-2xl cursor-pointer select-none group relative ${
            isOpen
              ? 'bg-rose-500 border-rose-300 text-white'
              : isBotRunning
                ? 'bg-gradient-to-r from-red-600 to-rose-600 border-red-400 text-white animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                : 'bg-[#090d16]/95 border-[#00e5a0] text-[#00e5a0] hover:bg-slate-900 hover:scale-[1.05]'
          }`}
        >
          {isOpen ? (
            <X size={18} className="animate-spin-slow" />
          ) : (
            <div className="relative flex items-center justify-center">
              {isBotRunning ? (
                <>
                  <Square size={14} className="animate-pulse" />
                  <span className="absolute -top-1.5 -right-1.5 w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
                </>
              ) : (
                <Zap size={16} className="text-[#00e5a0] group-hover:rotate-12 transition-transform" />
              )}
            </div>
          )}
          {/* Small running indicators */}
          {isBotRunning && !isOpen && (
            <span className="absolute -top-1 -left-1 bg-red-500 text-[7px] text-white font-sans font-black px-1 rounded-full uppercase leading-none py-0.5 animate-bounce">
              STOP
            </span>
          )}
        </button>
      </div>

      {/* EXPANDABLE MODAL / CONSOLE PANEL */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-45 flex items-end justify-center sm:items-center sm:justify-end sm:pr-8 sm:pb-24 pointer-events-none font-mono">
            {/* Backdrop for click-away */}
            <div 
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs pointer-events-auto cursor-pointer"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
              className="relative w-full max-w-sm sm:max-w-md bg-[#070b13]/98 border-t sm:border border-white/10 sm:rounded-2xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8)] overflow-hidden pointer-events-auto flex flex-col z-50 mb-0 sm:mb-2 max-h-[85vh] sm:max-h-[640px]"
            >
              {/* Header Accent Bar */}
              <div className="h-1 bg-gradient-to-r from-red-500 via-[#00e5a0] to-indigo-500 w-full" />

              {/* Title Section */}
              <div className="p-4 border-b border-white/5 bg-slate-950/60 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded bg-[#00e5a0]/10 text-[#00e5a0] border border-[#00e5a0]/20">
                    <Zap size={14} className="animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-100 tracking-wider uppercase flex items-center gap-1.5">
                      TRADER SHORTCUT HUD
                      <span className="text-[7.5px] bg-[#00e5a0]/15 text-[#00e5a0] px-1 py-0.2 rounded border border-[#00e5a0]/30 font-bold leading-none uppercase">
                        V4.5 ACCEL
                      </span>
                    </h3>
                    <p className="text-[8.5px] text-slate-400 uppercase tracking-widest mt-0.5">
                      TACTICAL TRADING SYSTEM COCKPIT
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1 text-slate-400 hover:text-white hover:bg-white/5 rounded transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              {/* HUD Contents (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar text-xs">
                
                {/* 1. EMERGENCY STOP / RUNNING PIPELINE CONTROLS */}
                <div className="space-y-2">
                  <span className="text-[8.5px] font-bold text-slate-450 uppercase tracking-widest block">
                    🔴 PIPELINE EXECUTION ENGINE
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Emergency Stop Button */}
                    <button
                      id="fast-hud-emergency-stop"
                      onClick={handleEmergencyStop}
                      className="p-3 rounded-xl bg-gradient-to-r from-red-650 to-rose-700 hover:from-red-600 hover:to-rose-650 border border-red-400/40 hover:border-red-400 text-white flex flex-col items-center justify-center gap-1 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-red-950/40 relative group"
                    >
                      <span className="absolute -top-1.5 -left-1.5 bg-yellow-400 text-slate-950 font-black text-[7.5px] px-1 rounded-full uppercase scale-90">
                        EMERGENCY
                      </span>
                      <Square size={16} className="text-white fill-white animate-pulse" />
                      <span className="font-sans font-black text-[10.5px] tracking-wider uppercase mt-1">
                        STOP CYCLES
                      </span>
                      <span className="text-[7.5px] text-red-200 uppercase font-mono tracking-tight leading-none">
                        Halt All Activity
                      </span>
                    </button>

                    {/* Start Bot Cycles Button */}
                    <button
                      id="fast-hud-resume-cycles"
                      onClick={handleStartCycles}
                      className={`p-3 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] border shadow-lg ${
                        isBotRunning 
                          ? 'bg-slate-950/45 border-emerald-500/20 text-slate-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-[#00e5a0]/15 to-emerald-950/20 hover:from-[#00e5a0]/25 hover:to-emerald-900/35 border-[#00e5a0]/40 hover:border-[#00e5a0] text-[#00e5a0] shadow-emerald-950/30'
                      }`}
                      disabled={isBotRunning}
                    >
                      <Play size={16} className={isBotRunning ? "text-slate-500" : "text-[#00e5a0] fill-[#00e5a0]"} />
                      <span className="font-sans font-black text-[10.5px] tracking-wider uppercase mt-1">
                        START BOT
                      </span>
                      <span className="text-[7.5px] text-slate-400 uppercase font-mono tracking-tight leading-none">
                        {isBotRunning ? 'BOT IS RUNNING' : 'Launch Autopilot'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* NEW: 1B. FAST STAKE SIZING CONTROLLER (SHORTCUTS OVERLAY) */}
                <div className="space-y-2 bg-slate-950/45 p-3 rounded-xl border border-white/5 font-mono">
                  <div className="flex justify-between items-center">
                    <span className="text-[8.5px] font-bold text-slate-450 uppercase tracking-widest block">
                      💵 HUD FAST STAKE SELECTOR
                    </span>
                    <span className="text-[9.5px] text-emerald-400 font-bold bg-[#00e5a0]/10 px-2 py-0.5 rounded border border-[#00e5a0]/15">
                      ACTIVE: ${stakeSizing.toFixed(2)} USD
                    </span>
                  </div>

                  {/* Manual Steppers */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      onClick={() => updateStakeSizingManually(prev => Math.max(0.35, Number((prev - 5).toFixed(2))))}
                      className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/5 text-[9.5px] hover:text-white font-bold transition-all cursor-pointer"
                    >
                      -$5
                    </button>
                    <button
                      onClick={() => updateStakeSizingManually(prev => Math.max(0.35, Number((prev - 0.50).toFixed(2))))}
                      className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/5 text-[9.5px] hover:text-white font-bold transition-all cursor-pointer"
                    >
                      -$0.5
                    </button>
                    
                    <div className="flex-1 bg-slate-950 border border-white/5 rounded-lg py-1.5 text-center text-[11px] font-black text-white">
                      ${stakeSizing.toFixed(2)}
                    </div>

                    <button
                      onClick={() => updateStakeSizingManually(prev => Math.min(2000, Number((prev + 0.50).toFixed(2))))}
                      className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/5 text-[9.5px] hover:text-white font-bold transition-all cursor-pointer"
                    >
                      +$0.5
                    </button>
                    <button
                      onClick={() => updateStakeSizingManually(prev => Math.min(2000, Number((prev + 5).toFixed(2))))}
                      className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/5 text-[9.5px] hover:text-white font-bold transition-all cursor-pointer"
                    >
                      +$5
                    </button>
                  </div>

                  {/* Quick Sizing Shortcuts (Appended) */}
                  <div className="grid grid-cols-5 gap-1 pt-1">
                    {[0.35, 1, 5, 10, 25, 50, 100, 250, 500, 1000].map(val => (
                      <button
                        key={val}
                        onClick={() => {
                          updateStakeSizingManually(val);
                          addLog(`💸 [Fast HUD]: Configured active trade stake to $${val.toFixed(2)}.`);
                        }}
                        className={`py-1 rounded text-[8px] font-black border transition-all cursor-pointer ${
                          stakeSizing === val
                            ? 'bg-[#00e5a0]/15 border-[#00e5a0] text-[#00e5a0]'
                            : 'bg-slate-900 border-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        ${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                      </button>
                    ))}
                  </div>

                  {/* Quick Balance Percent shortcuts (Appended) */}
                  <div className="pt-1.5 space-y-1">
                    <span className="text-[7.5px] text-slate-450 uppercase font-bold tracking-wider block">Capital Percentage Shortcuts</span>
                    <div className="grid grid-cols-4 gap-1">
                      {[0.5, 1, 2, 3, 5, 10, 15, 20].map(pct => {
                        const calculated = Number(((balance * pct) / 100).toFixed(2));
                        const clamped = Math.max(0.35, Math.min(2000, calculated));
                        return (
                          <button
                            key={pct}
                            onClick={() => {
                              updateStakeSizingManually(clamped);
                              addLog(`💸 [Fast HUD]: Sizing calibrated to ${pct}% of balance ($${balance.toFixed(2)}): $${clamped.toFixed(2)} USD.`);
                            }}
                            className="py-1 rounded text-[8px] font-semibold border bg-emerald-950/20 border-emerald-500/20 text-emerald-400 hover:bg-emerald-900/30 transition-all cursor-pointer"
                            title={`Set to $${clamped.toFixed(2)}`}
                          >
                            {pct}% (${clamped >= 1000 ? `${(clamped/1000).toFixed(1)}k` : clamped.toFixed(0)})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 2. INSTANT RISK PRESETS SELECTOR */}
                <div className="space-y-2 bg-slate-950/45 p-3 rounded-xl border border-white/5">
                  <div className="flex justify-between items-center">
                    <span className="text-[8.5px] font-bold text-slate-450 uppercase tracking-widest block">
                      ♻️ RISK CALIBRATION PRESETS
                    </span>
                    <button
                      onClick={() => setIsSettingsLocked(!isSettingsLocked)}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider flex items-center gap-1 border transition-colors ${
                        isSettingsLocked 
                          ? 'bg-rose-950/30 border-rose-500/20 text-rose-400 hover:bg-rose-900/40'
                          : 'bg-[#00e5a0]/10 border-[#00e5a0]/25 text-[#00e5a0] hover:bg-[#00e5a0]/20'
                      }`}
                    >
                      {isSettingsLocked ? <Lock size={9} /> : <Unlock size={9} />}
                      {isSettingsLocked ? 'LOCKED' : 'UNLOCKED'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {riskPresets.map(preset => {
                      const isSafe = preset.name.toLowerCase().includes('safe');
                      const isBalanced = preset.name.toLowerCase().includes('balanced');
                      const borderCol = isSafe 
                        ? 'hover:border-emerald-500 hover:text-emerald-400' 
                        : isBalanced 
                        ? 'hover:border-indigo-500 hover:text-indigo-400' 
                        : 'hover:border-rose-500 hover:text-rose-400';

                      return (
                        <button
                          key={preset.id}
                          onClick={() => handlePresetSelect(preset)}
                          className={`p-2 rounded-lg bg-slate-900 border border-white/5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${borderCol}`}
                        >
                          <span className={`text-[10px] font-black uppercase ${
                            isSafe ? 'text-emerald-400' : isBalanced ? 'text-indigo-400' : 'text-rose-400'
                          }`}>
                            {preset.name}
                          </span>
                          <span className="text-[8px] text-slate-400 font-bold leading-none font-sans">
                            Stake: ${preset.stakeSizing.toFixed(2)}
                          </span>
                          <span className="text-[7px] text-slate-500 uppercase leading-none font-mono">
                            SL: ${preset.dailyMaxDrawdownUSD.toFixed(0)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. RAPID MULTI-MARKET TELEPORTER (REPLACES ORIGINAL SIMPLE VOLATILITY ROW) */}
                <div className="space-y-2 bg-slate-950/45 p-3 rounded-xl border border-white/5">
                  <span className="text-[8.5px] font-bold text-slate-450 uppercase tracking-widest block">
                    📈 INSTANT MULTI-MARKET TELEPORTER
                  </span>
                  
                  {/* Group 1: Synthetic Volatility */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-[7.5px] text-[#00e5a0] font-bold uppercase tracking-wider block">Synthetic Indices</span>
                      <span className="text-[7px] bg-[#00e5a0]/10 text-[#00e5a0] px-1 rounded font-black border border-[#00e5a0]/20 font-mono scale-90 origin-right">LIVE ENGINE</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { symbol: 'R_10', label: 'V10' },
                        { symbol: 'R_25', label: 'V25' },
                        { symbol: 'R_50', label: 'V50' },
                        { symbol: 'R_75', label: 'V75' },
                        { symbol: 'R_100', label: 'V100' }
                      ].map(asset => {
                        const isActive = activeSymbol === asset.symbol;
                        return (
                          <button
                            key={asset.symbol}
                            onClick={() => {
                              setActiveSymbol(asset.symbol);
                              addLog(`⚡ [FAST ACTION]: Teleported active trading pipeline focus to Volatility ${asset.label} Index.`);
                            }}
                            className={`py-1 rounded border text-[8.5px] font-black cursor-pointer transition-all ${
                              isActive
                                ? 'bg-[#00e5a0]/15 border-[#00e5a0] text-[#00e5a0]'
                                : 'bg-slate-900 border-white/5 text-slate-400 hover:border-slate-750 hover:text-slate-200'
                            }`}
                          >
                            {asset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Group 2: Crypto Volatility */}
                  <div className="space-y-1 pt-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[7.5px] text-amber-400 font-bold uppercase tracking-wider block">Cryptocurrency</span>
                      <span className="text-[7px] bg-slate-950/40 text-slate-400 px-1 rounded font-black border border-white/5 font-mono scale-90 origin-right">ANALYSIS ONLY</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { symbol: 'BTC', label: 'BTC/USD' },
                        { symbol: 'ETH', label: 'ETH/USD' },
                        { symbol: 'SOL', label: 'SOL/USD' },
                        { symbol: 'XRP', label: 'XRP/USD' }
                      ].map(asset => {
                        const isActive = activeSymbol === asset.symbol;
                        return (
                          <button
                            key={asset.symbol}
                            onClick={() => {
                              setActiveSymbol(asset.symbol);
                              addLog(`⚡ [FAST ACTION]: Teleported active trading pipeline focus to ${asset.label}.`);
                            }}
                            className={`py-1 rounded border text-[8.5px] font-black cursor-pointer transition-all ${
                              isActive
                                ? 'bg-amber-500/15 border-amber-500 text-amber-400'
                                : 'bg-slate-900 border-white/5 text-slate-400 hover:border-slate-750 hover:text-slate-200'
                            }`}
                          >
                            {asset.label.split('/')[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Group 3: Forex Volatility */}
                  <div className="space-y-1 pt-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[7.5px] text-indigo-400 font-bold uppercase tracking-wider block">Foreign Exchange</span>
                      <span className="text-[7px] bg-slate-950/40 text-slate-400 px-1 rounded font-black border border-white/5 font-mono scale-90 origin-right">ANALYSIS ONLY</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { symbol: 'EUR_USD', label: 'EUR/USD' },
                        { symbol: 'GBP_USD', label: 'GBP/USD' },
                        { symbol: 'USD_JPY', label: 'USD/JPY' },
                        { symbol: 'AUD_USD', label: 'AUD/USD' }
                      ].map(asset => {
                        const isActive = activeSymbol === asset.symbol;
                        return (
                          <button
                            key={asset.symbol}
                            onClick={() => {
                              setActiveSymbol(asset.symbol);
                              addLog(`⚡ [FAST ACTION]: Teleported active trading pipeline focus to ${asset.label}.`);
                            }}
                            className={`py-1 rounded border text-[8.5px] font-black cursor-pointer transition-all ${
                              isActive
                                ? 'bg-indigo-500/15 border-indigo-500 text-indigo-400'
                                : 'bg-slate-900 border-white/5 text-slate-400 hover:border-slate-750 hover:text-slate-200'
                            }`}
                          >
                            {asset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 4. SPEED SHORTCUTS NAVIGATION TAB GRIDS */}
                <div className="space-y-3 bg-slate-950/45 p-3 rounded-xl border border-white/5 font-mono">
                  <div className="flex justify-between items-center pb-1 border-b border-white/5">
                    <span className="text-[8.5px] font-bold text-slate-450 uppercase tracking-widest block">
                      🎯 HUD NAVIGATION CONTROL
                    </span>
                    <span className="text-[7.5px] bg-emerald-500/10 text-[#00e5a0] px-1.5 py-0.5 rounded font-bold uppercase">
                      ALL SIDEBAR ITEMS
                    </span>
                  </div>

                  {/* FAST CASHIER & ACCOUNT MODE DOCK */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      id="hud-fast-cashier-btn"
                      onClick={() => {
                        if (onOpenCashier) onOpenCashier();
                        setIsOpen(false);
                      }}
                      className="p-2 rounded-lg bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/40 text-[#00e5a0] hover:border-emerald-400 hover:brightness-110 flex items-center justify-between text-left transition-all cursor-pointer shadow-md group"
                    >
                      <div className="flex items-center gap-1.5">
                        <Wallet size={13} className="text-[#00e5a0] animate-pulse" />
                        <div>
                          <span className="text-[8.5px] font-black uppercase tracking-wider block">CASHIER</span>
                          <span className="text-[7px] text-emerald-300/80 block">DEPOSIT / WITHDRAW</span>
                        </div>
                      </div>
                      <ChevronRight size={12} className="text-[#00e5a0] group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    <button
                      id="hud-account-mode-btn"
                      onClick={() => {
                        if (setAccountMode) {
                          const nextMode = accountMode === 'demo' ? 'real' : 'demo';
                          setAccountMode(nextMode);
                          addLog(`🔄 [Fast HUD]: Switched trading account portfolio mode to: ${nextMode.toUpperCase()}`);
                        }
                      }}
                      className={`p-2 rounded-lg border flex items-center justify-between text-left transition-all cursor-pointer ${
                        accountMode === 'real'
                          ? 'bg-rose-950/40 border-rose-500/40 text-rose-400 hover:bg-rose-900/50'
                          : 'bg-emerald-950/40 border-emerald-500/40 text-[#00e5a0] hover:bg-emerald-900/50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <ArrowRightLeft size={13} className="animate-pulse" />
                        <div>
                          <span className="text-[8.5px] font-black uppercase tracking-wider block">
                            {accountMode === 'real' ? 'REAL ACCT' : 'DEMO ACCT'}
                          </span>
                          <span className="text-[7px] opacity-80 block">
                            {accountMode === 'real' ? 'LIVE FUNDS' : 'SANDBOX'}
                          </span>
                        </div>
                      </div>
                      <span className="text-[7.5px] font-bold px-1 rounded bg-black/40">TOGGLE</span>
                    </button>
                  </div>

                  {/* Core Navigation Group */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[7.5px] text-slate-500 font-bold uppercase tracking-wider block">Core Navigation</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {coreNavTabs.map(tab => {
                        const isActive = activeTab === tab.id;
                        const IconComp = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setActiveTab(tab.id);
                              setIsOpen(false); // Close dock on jump for focus
                            }}
                            className={`p-2 rounded-lg border text-[8px] font-bold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                              isActive
                                ? 'bg-slate-900 border-[#00e5a0]/50 text-white shadow-md shadow-[#00e5a0]/5'
                                : 'bg-[#05070e] border-[#ffffff03] text-slate-400 hover:border-white/10 hover:bg-slate-900 hover:text-slate-200'
                            }`}
                          >
                            <IconComp size={12} className={isActive ? 'text-[#00e5a0]' : tab.color} />
                            <span className="text-[7px] uppercase tracking-wide leading-none text-center truncate w-full">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Advanced Navigation Group */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[7.5px] text-slate-500 font-bold uppercase tracking-wider block">Advanced System Tools</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {advancedNavTabs.map(tab => {
                        const isActive = activeTab === tab.id;
                        const IconComp = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setActiveTab(tab.id);
                              setIsOpen(false); // Close dock on jump for focus
                            }}
                            className={`p-2 rounded-lg border text-[8px] font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              isActive
                                ? 'bg-slate-900 border-[#00e5a0]/50 text-white shadow-md shadow-[#00e5a0]/5'
                                : 'bg-[#05070e] border-[#ffffff03] text-slate-400 hover:border-white/10 hover:bg-slate-900 hover:text-slate-200'
                            }`}
                          >
                            <IconComp size={12} className={isActive ? 'text-[#00e5a0]' : tab.color} />
                            <span className="text-[7.5px] uppercase tracking-wide leading-none text-center truncate w-full">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 5. TACTICAL SYSTEM OVERRIDES */}
                <div className="space-y-2">
                  <span className="text-[8.5px] font-bold text-slate-450 uppercase tracking-widest block">
                    🛠️ ADVANCED KERNEL TWEAKS
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Super Overdrive toggle */}
                    <button
                      onClick={() => {
                        setSuperOverdrive(!superOverdrive);
                        addLog(`⚙️ [FAST ACTION]: Changed Super Overdrive state to: ${!superOverdrive ? 'ACTIVE OVERCLOCKING' : 'STANDARD LATENCY'}`);
                      }}
                      className={`p-2.5 rounded-lg border flex items-center justify-between transition-all cursor-pointer text-left ${
                        superOverdrive
                          ? 'bg-[#e2b93c]/10 border-[#e2b93c]/40 text-[#e2b93c]'
                          : 'bg-slate-900 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-200'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <span className="text-[9px] font-black uppercase tracking-wider block">OVERDRIVE</span>
                        <span className="text-[7.5px] text-slate-500 font-normal block leading-none">
                          {superOverdrive ? 'ACTIVE AT 150MS' : 'DEACTIVATED'}
                        </span>
                      </div>
                      <Zap size={13} className={superOverdrive ? 'animate-pulse text-[#e2b93c]' : 'text-slate-500'} />
                    </button>

                    {/* Clean Cache / Clear Logs */}
                    <button
                      onClick={handleClearLogs}
                      className="p-2.5 rounded-lg border bg-slate-900 border-white/5 text-slate-400 hover:border-rose-500/30 hover:text-rose-400 flex items-center justify-between transition-all cursor-pointer text-left"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[9px] font-black uppercase tracking-wider block">CLEAR CORE</span>
                        <span className="text-[7.5px] text-slate-500 font-normal block leading-none">
                          Wipe log stack
                        </span>
                      </div>
                      <Trash2 size={13} className="text-slate-500 group-hover:text-rose-400" />
                    </button>

                    {/* Theme switcher */}
                    <div className="p-2.5 rounded-lg border bg-slate-900 border-white/5 text-slate-400 col-span-2 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[9px] font-black uppercase tracking-wider block">UI THEME CONTROLLER</span>
                        <span className="text-[7.5px] text-slate-500 font-normal block leading-none">
                          Current: {theme.toUpperCase()} MODE
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {(['dark', 'light', 'batman'] as const).map(t => (
                          <button
                            key={t}
                            onClick={() => {
                              setTheme(t);
                              addLog(`🎨 [FAST ACTION]: Switched visual interface theme mode to: ${t.toUpperCase()}`);
                            }}
                            className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase transition-colors border ${
                              theme === t 
                                ? 'bg-[#00e5a0]/15 border-[#00e5a0]/40 text-[#00e5a0]' 
                                : 'bg-slate-950 border-white/5 hover:border-slate-700 hover:text-white'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Reset Balance */}
                    <button
                      onClick={handleResetBalance}
                      className="p-2.5 rounded-lg border bg-slate-900 border-white/5 text-slate-400 hover:border-emerald-500/30 hover:text-emerald-400 col-span-2 flex items-center justify-between transition-all cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2">
                        <RefreshCw size={13} className="text-slate-400" />
                        <div>
                          <span className="text-[9px] font-black uppercase tracking-wider block">RESTORE BALANCE TO $10,000</span>
                          <span className="text-[7.5px] text-slate-500 font-normal block mt-0.5 leading-none">
                            Instant demo capital settings injection
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-extrabold text-emerald-400">${balance.toFixed(2)}</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Footer Status Indicators */}
              <div className="p-3 border-t border-white/5 bg-slate-950/80 text-[8.5px] text-slate-500 flex justify-between items-center shrink-0">
                <span className="flex items-center gap-1 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-pulse inline-block" />
                  HEDGING ENGINE STABILIZED
                </span>
                <span className="font-mono">
                  ACTIVE PORT: <span className="text-[#00e5a0] font-bold">3000</span>
                </span>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
