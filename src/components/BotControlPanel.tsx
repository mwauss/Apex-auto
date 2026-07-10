import React, { useState, memo } from 'react';
import { BotStrategy, StrategyDetails } from '../types';
import { Play, Square, Settings2, Shield, Flame, RotateCcw, Info } from 'lucide-react';

interface BotControlPanelProps {
  isRunning: boolean;
  investmentAmount: number;
  onSetInvestmentAmount: (val: number) => void;
  targetProfitPercent: number;
  onSetTargetProfitPercent: (val: number) => void;
  leverage: number;
  onSetLeverage: (val: number) => void;
  activeStrategy: BotStrategy;
  onSetStrategy: (val: BotStrategy) => void;
  strategies: StrategyDetails[];
  onStartBot: () => void;
  onStopBot: () => void;
  onResetAllStats: () => void;
}

function BotControlPanel({
  isRunning,
  investmentAmount,
  onSetInvestmentAmount,
  targetProfitPercent,
  onSetTargetProfitPercent,
  leverage,
  onSetLeverage,
  activeStrategy,
  onSetStrategy,
  strategies,
  onStartBot,
  onStopBot,
  onResetAllStats,
}: BotControlPanelProps) {
  const [isSettingOpen, setIsSettingOpen] = useState(true);

  const selectedStrategy = strategies.find((s) => s.id === activeStrategy) || strategies[0];

  return (
    <div id="bot-control-panel-card" className="bg-dark-surface border border-dark-border/60 rounded-xl p-5 relative overflow-hidden flex flex-col justify-between">
      {/* Glow highlight */}
      <div className="absolute top-0 left-0 w-24 h-24 bg-brand-pink/5 blur-2xl rounded-full pointer-events-none" />

      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-400 font-mono text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
            <Settings2 className="w-3.5 h-3.5 text-brand-pink" /> Core Engine Configuration
          </span>
          <button
            onClick={() => setIsSettingOpen(!isSettingOpen)}
            id="toggle-settings-btn"
            className="text-[10px] text-gray-500 hover:text-white uppercase font-bold border border-dark-border px-2 py-0.5 rounded cursor-pointer transition-colors"
          >
            {isSettingOpen ? 'COLLAPSE' : 'EXPAND'}
          </button>
        </div>

        {isSettingOpen && (
          <div className="space-y-4 font-mono">
            {/* Strategy Selection */}
            <div>
              <label id="strategy-select-label" className="block text-[11px] text-gray-500 uppercase font-semibold mb-1.5">
                AI Trading Strategy Module
              </label>
              <select
                disabled={isRunning}
                value={activeStrategy}
                id="bot-strategy-selector"
                onChange={(e) => onSetStrategy(e.target.value as BotStrategy)}
                className="w-full bg-[#05090d] text-white border border-dark-border rounded px-3 py-2 text-xs focus:outline-none focus:border-brand-green disabled:opacity-50 transition-colors"
              >
                {strategies.map((strat) => (
                  <option key={strat.id} value={strat.id}>
                    {strat.name} (Win Rate: {strat.winRate})
                  </option>
                ))}
              </select>
              <div className="mt-1.5 bg-dark-bg/60 rounded p-2 border border-dark-border/30 text-[10px] text-gray-400 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 text-brand-cyan shrink-0 mt-0.5" />
                <p>
                  <span className="text-gray-300 font-semibold">{selectedStrategy.name}</span>: {selectedStrategy.description} Has a risk classification of <span className="text-brand-pink font-semibold">{selectedStrategy.riskProfile}</span>.
                </p>
              </div>
            </div>

            {/* Grid fields for Target Profits, Leverage & capital */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Traded Margin input */}
              <div>
                <label id="margin-input-label" className="block text-[10px] text-gray-500 uppercase font-semibold mb-1">
                  Traded Capital ($)
                </label>
                <input
                  disabled={isRunning}
                  type="number"
                  min="10"
                  max="100000"
                  value={investmentAmount}
                  id="bot-capital-input"
                  onChange={(e) => onSetInvestmentAmount(Math.max(10, Number(e.target.value)))}
                  className="w-full bg-[#05090d] text-white border border-dark-border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-brand-green disabled:opacity-50 text-center font-bold"
                />
              </div>

              {/* Profit Target Input: "When 40% target achieved, close & restart" */}
              <div>
                <label id="target-percent-label" className="block text-[10px] text-gray-500 uppercase font-semibold mb-1">
                  Close/Restart @ %
                </label>
                <div className="relative">
                  <input
                    disabled={isRunning}
                    type="number"
                    min="5"
                    max="500"
                    value={targetProfitPercent}
                    id="bot-target-percent-input"
                    onChange={(e) => onSetTargetProfitPercent(Math.max(5, Math.min(500, Number(e.target.value))))}
                    className="w-full bg-[#05090d] text-white border border-dark-border rounded px-2 px-1.5 text-xs focus:outline-none focus:border-brand-green disabled:opacity-50 pr-6 text-center font-bold text-brand-green"
                  />
                  <span className="absolute right-2.5 top-1.5 text-[10px] text-gray-500 font-bold">%</span>
                </div>
              </div>

              {/* Leverage Selector */}
              <div>
                <label id="leverage-input-label" className="block text-[10px] text-gray-500 uppercase font-semibold mb-1">
                  Leverage Settings
                </label>
                <select
                  disabled={isRunning}
                  value={leverage}
                  id="bot-leverage-selector"
                  onChange={(e) => onSetLeverage(Number(e.target.value))}
                  className="w-full bg-[#05090d] text-white border border-dark-border rounded px-2 py-1.5 text-xs focus:outline-none focus:border-brand-green disabled:opacity-50 text-center font-bold"
                >
                  <option value="1">1x No Multi</option>
                  <option value="10">10x Heavy</option>
                  <option value="25">25x Master</option>
                  <option value="50">50x Quantum</option>
                  <option value="100">100x Apex</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Execution controls */}
      <div className="mt-5 pt-4 border-t border-dark-border/40 space-y-3 font-mono">
        <div className="flex gap-2">
          {!isRunning ? (
            <button
              onClick={onStartBot}
              id="start-bot-action"
              className="flex-1 bg-gradient-to-r from-emerald-500 to-brand-green hover:from-emerald-400 hover:to-green-400 text-black font-extrabold uppercase py-3.5 px-6 rounded-xl shadow-[0_0_15px_rgba(0,255,85,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer text-sm animate-pulse-glow"
            >
              <Play className="w-4 h-4 fill-black text-black" /> Run Bot Engine
            </button>
          ) : (
            <button
              onClick={onStopBot}
              id="stop-bot-action"
              className="flex-1 bg-gradient-to-r from-rose-600 to-brand-pink hover:from-rose-500 hover:to-pink-500 text-white font-extrabold uppercase py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer text-sm shadow-[0_0_12px_rgba(255,0,127,0.3)]"
            >
              <Square className="w-4 h-4 fill-white" /> Stop Bot Manually
            </button>
          )}

          <button
            onClick={onResetAllStats}
            title="Reset Earnings & Cycles"
            id="reset-all-action-btn"
            className="bg-[#05090d] hover:bg-red-950/20 text-gray-500 hover:text-brand-pink border border-dark-border hover:border-brand-pink/30 rounded-xl px-4 transition-all flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Engine protection safeguards disclaimer */}
        <div className="flex items-center justify-center gap-1 text-[9px] text-gray-500 uppercase tracking-widest text-center">
          <Shield className="w-3.5 h-3.5 text-brand-green" /> Anti-hanging system shielding is enabled
        </div>
      </div>
    </div>
  );
}

export default memo(BotControlPanel);
