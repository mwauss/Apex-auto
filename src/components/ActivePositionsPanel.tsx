import React from 'react';
import { ShieldAlert, TrendingUp, AlertTriangle, Play, Pause, Square, ExternalLink, Activity, Ban, Layers, RefreshCw } from 'lucide-react';

interface ActivePositionsPanelProps {
  activeContractId: number | null;
  activeContractDetails: any;
  handleManualExitContract: (contractId: number) => void;
  derivAuthorized: boolean;
  websocketActive: boolean;
  journals: any[];
  activeSymbol: string;
  activeStrategyId: string;
  isBotRunning: boolean;
  setIsBotRunning: (running: boolean) => void;
  theme: string;
}

export default function ActivePositionsPanel({
  activeContractId,
  activeContractDetails,
  handleManualExitContract,
  derivAuthorized,
  websocketActive,
  journals,
  activeSymbol,
  activeStrategyId,
  isBotRunning,
  setIsBotRunning,
  theme
}: ActivePositionsPanelProps) {
  const hasActiveTrade = activeContractId !== null && activeContractDetails !== null;
  const c = activeContractDetails;

  // Extract variables safely
  const entryPrice = c ? Number(c.buy_price || 0) : 0;
  const entrySpot = c ? Number(c.entry_spot || 0) : 0;
  const currentSpot = c ? Number(c.current_spot || 0) : 0;
  const profit = c ? Number(c.profit || 0) : 0;
  const payout = c ? Number(c.payout || 0) : 0;
  const tickCount = c ? Number(c.tick_count || 0) : 0;
  const totalTicks = c ? Number(c.duration || 5) : 5;
  const contractType = c ? String(c.contract_type || 'ACCUMULATORS') : '';
  const isProfitPositive = profit >= 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fade-in shadow-2xl" id="active-positions-panel-wrapper">
      {/* HEADER BAR */}
      <div className="bg-[#090d16] border border-[#ffffff0f] p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-black text-slate-100 flex items-center gap-2 tracking-wider">
            <Activity className="text-rose-500 animate-pulse" size={16} />
            <span>REAL-TIME CONTRACT POSITIONS ENGINE</span>
          </h2>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Monitor real-time WebSocket order states, active barrier ratios, and execute emergency manual terminations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#0e1322] border border-[#ffffff0a] px-3 py-1.5 rounded-lg flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${websocketActive && derivAuthorized ? 'bg-emerald-400 animate-ping' : 'bg-slate-650'}`} />
            <span className="font-mono text-[9px] text-slate-400 uppercase tracking-widest font-black">
              {websocketActive && derivAuthorized ? 'BROKER SECURED CONNECTION' : 'DISCONNECTED'}
            </span>
          </div>
        </div>
      </div>

      {/* CORE INTERACTIVE STAGE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ACTIVE POSITION DETAILS (LEFT 2 COLS) */}
        <div className="lg:col-span-2 space-y-6">
          {hasActiveTrade ? (
            <div className={`p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden shadow-xl ${
              isProfitPositive 
                ? 'bg-emerald-950/10 border-emerald-500/30 shadow-emerald-950/20' 
                : 'bg-rose-950/10 border-rose-500/30 shadow-rose-950/20'
            }`}>
              {/* GLOW DECORATIONS */}
              <div className={`absolute top-0 right-0 w-64 h-64 rounded-full blur-[120px] opacity-[0.08] pointer-events-none ${
                isProfitPositive ? 'bg-emerald-400' : 'bg-rose-400'
              }`} />

              <div className="flex items-start justify-between relative z-10">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] px-2 py-0.5 rounded font-black font-sans tracking-wider text-black ${
                      isProfitPositive ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}>
                      {contractType}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-300">
                      ID: #{activeContractId}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-white uppercase tracking-tight pt-1">
                    {activeSymbol.replace('_', ' ')} Index Contract
                  </h3>
                </div>

                <div className="text-right font-mono">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">CURRENT PERFORMANCE</span>
                  <span className={`text-2xl font-black ${isProfitPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isProfitPositive ? '+' : ''}${profit.toFixed(2)} USD
                  </span>
                </div>
              </div>

              {/* LIVE TELEMETRY MATRIX */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 bg-[#090d16]/70 border border-[#ffffff08] p-4 rounded-xl relative z-10 font-mono">
                <div>
                  <span className="text-slate-500 block text-[8px] uppercase font-black">ENTRY SPOT</span>
                  <span className="text-slate-200 text-xs font-bold">${entrySpot.toFixed(3)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[8px] uppercase font-black">CURRENT SPOT</span>
                  <span className={`text-xs font-bold ${isProfitPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                    ${currentSpot.toFixed(3)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[8px] uppercase font-black">BUY PRICE (STAKE)</span>
                  <span className="text-slate-200 text-xs font-bold">${entryPrice.toFixed(2)} USD</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[8px] uppercase font-black">ESTIMATED PAYOUT</span>
                  <span className="text-slate-200 text-xs font-bold">${payout > 0 ? payout.toFixed(2) : (entryPrice + profit).toFixed(2)} USD</span>
                </div>
              </div>

              {/* TICK PROGRESS METER */}
              <div className="mt-6 space-y-2 relative z-10">
                <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
                  <span className="font-bold uppercase">Websocket Pulse Progress</span>
                  <span>{tickCount} / {totalTicks} Ticks Concluded</span>
                </div>
                <div className="h-2 w-full bg-[#090d16] rounded-full overflow-hidden border border-[#ffffff05] p-0.5">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${isProfitPositive ? 'bg-emerald-400' : 'bg-rose-400 animate-pulse'}`}
                    style={{ width: `${Math.min(100, (tickCount / totalTicks) * 100)}%` }}
                  />
                </div>
              </div>

              {/* EMERGENCY EXIT CONTROLS */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3 relative z-10">
                <button
                  onClick={() => handleManualExitContract(activeContractId!)}
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-black text-xs font-mono flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-lg active:scale-[0.98] border-b-4 border-red-800"
                >
                  <ShieldAlert size={16} className="animate-pulse" />
                  <span>MANUAL EMERGENCY EXIT (SELL CONTRACT)</span>
                </button>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-[9px] font-mono text-slate-500 justify-center">
                <AlertTriangle size={12} className="text-rose-400" />
                <span>Note: Manual sells are dispatched instantly to the Deriv node. Early exits may result in a loss.</span>
              </div>

            </div>
          ) : (
            <div className="bg-[#090d16]/30 border border-[#ffffff06] rounded-2xl p-10 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[340px]">
              {/* RADAR DECORATION */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-56 h-56 rounded-full border border-[#ffffff03] animate-ping" />
                <div className="w-40 h-40 rounded-full border border-[#ffffff03] animate-pulse" />
              </div>

              <div className="relative z-10 space-y-4">
                <div className="p-4 rounded-full bg-[#0e1322] border border-[#ffffff08] inline-block text-slate-500">
                  <RefreshCw size={24} className="animate-spin text-slate-400" style={{ animationDuration: '4s' }} />
                </div>
                <div className="space-y-1 max-w-sm">
                  <h3 className="text-sm font-black text-slate-300 uppercase tracking-widest">
                    SYSTEM STANDBY MODE
                  </h3>
                  <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
                    Currently listening to market ticks. The autopilot strategy <strong>'{activeStrategyId.toUpperCase()}'</strong> is active and scanning Volatility Indexes for optimal barrier criteria.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SYSTEM STATS & COMPLETED INFO (RIGHT 1 COL) */}
        <div className="space-y-6">
          
          {/* QUICK TELEMETRY CARD */}
          <div className="bg-[#090d16] border border-[#ffffff0f] rounded-2xl p-5 space-y-4 font-mono">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-[#ffffff06] pb-2 flex items-center gap-2">
              <Layers size={12} className="text-[#00e5a0]" />
              <span>BOT EXECUTION STATS</span>
            </h4>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Active Strategy:</span>
                <span className="font-bold text-[#00e5a0]">{activeStrategyId.toUpperCase()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Target Asset:</span>
                <span className="font-bold text-slate-200">{activeSymbol.replace('_', ' ')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Trading State:</span>
                <span className={`font-bold ${isBotRunning ? 'text-[#00e5a0] animate-pulse' : 'text-amber-400'}`}>
                  {isBotRunning ? 'AUTOPILOT RUNNING' : 'BOT PAUSED'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Active Contract:</span>
                <span className={`font-bold ${hasActiveTrade ? 'text-rose-400 animate-pulse' : 'text-slate-550'}`}>
                  {hasActiveTrade ? 'ACQUIRED & TRADING' : 'NONE'}
                </span>
              </div>
            </div>
          </div>

          {/* QUICK MANUAL TOGGLE */}
          <div className="bg-[#090d16] border border-[#ffffff0f] rounded-2xl p-5 space-y-3 flex flex-col justify-center">
            <button
              onClick={() => setIsBotRunning(!isBotRunning)}
              className={`w-full py-2.5 rounded-xl font-black text-xs font-mono flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isBotRunning
                  ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20'
                  : 'bg-[#00e5a0]/10 hover:bg-[#00e5a0]/20 text-[#00e5a0] border border-[#00e5a0]/20'
              }`}
            >
              {isBotRunning ? (
                <>
                  <Pause size={13} />
                  <span>PAUSE TRADING BOT</span>
                </>
              ) : (
                <>
                  <Play size={13} />
                  <span>START TRADING BOT</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>

      {/* RECENT POSITION LOGS */}
      <div className="bg-[#090d16] border border-[#ffffff0f] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#ffffff08] pb-3">
          <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest flex items-center gap-2 font-mono">
            <Layers size={13} className="text-[#00e5a0]" />
            <span>HISTORICAL ORDER ACTIVITY (JOURNAL LOGS)</span>
          </h3>
          <span className="font-mono text-[9px] text-slate-500 font-bold">Showing last 8 trades</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="text-slate-500 border-b border-[#ffffff05] text-[9px] uppercase tracking-wider font-bold">
                <th className="py-2.5">Time</th>
                <th className="py-2.5">Result</th>
                <th className="py-2.5">Stake</th>
                <th className="py-2.5">Payout</th>
                <th className="py-2.5">Net Profit</th>
                <th className="py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ffffff04]">
              {journals.slice(0, 8).map((entry, idx) => {
                const isGain = entry.result === 'GAIN' || entry.profit > 0;
                return (
                  <tr key={entry.id || idx} className="hover:bg-[#ffffff02] transition-colors">
                    <td className="py-2 text-slate-400 text-[10px]">{entry.timestamp}</td>
                    <td className="py-2">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${isGain ? 'bg-emerald-500/10 text-[#00e5a0]' : 'bg-rose-500/10 text-rose-450'}`}>
                        {entry.result}
                      </span>
                    </td>
                    <td className="py-2 text-slate-300">${Number(entry.stake).toFixed(2)}</td>
                    <td className="py-2 text-slate-300">${Number(entry.payout).toFixed(2)}</td>
                    <td className={`py-2 font-bold ${isGain ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                      {isGain ? '+' : ''}${entry.profit.toFixed(2)}
                    </td>
                    <td className="py-2 text-slate-500 text-[10px]">{entry.status || 'Verified Trade'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
