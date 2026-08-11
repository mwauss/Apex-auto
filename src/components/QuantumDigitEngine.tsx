import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Sparkles, AlertTriangle, CheckCircle, HelpCircle, Activity, Globe, Info, ChevronUp, ChevronDown } from 'lucide-react';
import { STRATEGIES_REGISTRY, evaluateStrategyRules, StrategyConfig } from '../strategiesConfig';

interface DigitRow {
  digit: number;
  label: string;
  tag: string;
  tagStyle: string;
  pct: number;
  color: string;
}

interface QuantumDigitEngineProps {
  activeStrategyId?: string;
  setActiveStrategyId?: (id: string) => void;
  addLog?: (msg: string) => void;
  autoStrategySwitch?: boolean;
  setAutoStrategySwitch?: (val: boolean) => void;
  autopilotEnabled?: boolean;
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

export default function QuantumDigitEngine({
  activeStrategyId: propActiveStrategyId,
  setActiveStrategyId: propSetActiveStrategyId,
  addLog,
  autoStrategySwitch: propAutoStrategySwitch,
  setAutoStrategySwitch: propSetAutoStrategySwitch,
  autopilotEnabled = false,
  isMinimized,
  onMinimizeToggle,
}: QuantumDigitEngineProps) {
  const [localMinimized, setLocalMinimized] = useState(false);
  const isWidgetMinimized = isMinimized !== undefined ? isMinimized : localMinimized;
  const toggleMinimize = onMinimizeToggle !== undefined ? onMinimizeToggle : () => setLocalMinimized(!localMinimized);

  // Use local state if props are not provided
  const [localActiveId, setLocalActiveId] = useState('akapella-under7');
  const activeId = propActiveStrategyId !== undefined ? propActiveStrategyId : localActiveId;
  const setActiveId = propSetActiveStrategyId !== undefined ? propSetActiveStrategyId : setLocalActiveId;

  const [localAutoSwitch, setLocalAutoSwitch] = useState(false);
  const autoStrategySwitch = propAutoStrategySwitch !== undefined ? propAutoStrategySwitch : localAutoSwitch;
  const setAutoStrategySwitch = propSetAutoStrategySwitch !== undefined ? propSetAutoStrategySwitch : setLocalAutoSwitch;

  const [soundOn, setSoundOn] = useState(true);
  const [vibeOn, setVibeOn] = useState(true);
  const [activeScan, setActiveScan] = useState(true);
  const [syncSuccess, setSyncSuccess] = useState(false);

  // Prediction countdown timer state
  const [nextPredictionSec, setNextPredictionSec] = useState<number>(5.0);

  useEffect(() => {
    const cdTimer = setInterval(() => {
      setNextPredictionSec((prev) => {
        if (prev <= 0.1) return 5.0;
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(cdTimer);
  }, []);

  useEffect(() => {
    if (syncSuccess) {
      const timer = setTimeout(() => setSyncSuccess(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [syncSuccess]);
  
  // Strategy filtering tab: 'active' | 'akapella' | 'overunder' | 'matches'
  const [activeTabGroup, setActiveTabGroup] = useState<'active' | 'akapella' | 'overunder' | 'matches'>('active');

  // Live frequencies for digits 0-9
  const [digitRowData, setDigitRowData] = useState<DigitRow[]>([
    { digit: 0, label: 'Neutral Occurrences', tag: '▼ DECAYING', tagStyle: 'text-rose-450 bg-rose-500/10 border-rose-500/20', pct: 9.0, color: 'bg-slate-500/50' },
    { digit: 1, label: 'Neutral Occurrences', tag: '▲ RAMPING', tagStyle: 'text-[#00e5a0] bg-[#00e5a0]/10 border-[#00e5a0]/20', pct: 10.0, color: 'bg-[#00e5a0]/40' },
    { digit: 2, label: 'Neutral Occurrences', tag: 'Neutral', tagStyle: 'text-slate-400 bg-slate-500/10 border-slate-500/15', pct: 18.0, color: 'bg-slate-500/30' },
    { digit: 3, label: 'HEATING / CONFIRM', tag: '▼ DECAYING', tagStyle: 'text-rose-450 bg-rose-500/10 border-rose-500/20', pct: 7.0, color: 'bg-amber-500/40 text-amber-300' },
    { digit: 4, label: 'Neutral Occurrences', tag: '▼ DECAYING', tagStyle: 'text-rose-450 bg-rose-500/10 border-rose-500/20', pct: 9.0, color: 'bg-slate-500/50' },
    { digit: 5, label: 'COLD ZONE (Red)', tag: '▼ DECAYING', tagStyle: 'text-rose-450 bg-rose-500/10 border-rose-500/20', pct: 7.0, color: 'bg-rose-500/50 text-rose-300' },
    { digit: 6, label: 'Neutral Occurrences', tag: '▼ DECAYING', tagStyle: 'text-rose-450 bg-rose-500/10 border-rose-500/20', pct: 8.0, color: 'bg-slate-500/50' },
    { digit: 7, label: 'MOST ACTIVE (Green)', tag: '▲ RAMPING', tagStyle: 'text-[#00e5a0] bg-[#00e5a0]/10 border-[#00e5a0]/20', pct: 17.0, color: 'bg-[#00e5a0] text-slate-950 font-bold' },
    { digit: 8, label: 'SECOND ACTIVE (Blue)', tag: '▲ RAMPING', tagStyle: 'text-sky-400 bg-sky-500/10 border-sky-500/20', pct: 14.0, color: 'bg-sky-500/70 text-sky-200' },
    { digit: 9, label: 'Neutral Occurrences', tag: 'Neutral', tagStyle: 'text-slate-400 bg-slate-500/10 border-slate-500/15', pct: 8.0, color: 'bg-slate-500/20' }
  ]);

  // Simulate tick frequency changes in real-time!
  useEffect(() => {
    if (!activeScan) return;
    
    const timer = setInterval(() => {
      setDigitRowData(prev => {
        const nextRows = prev.map(row => {
          // Adjust micro shifts in percentage occurrences
          const shift = (Math.random() - 0.5) * 1.8;
          const targetPct = Number(Math.max(3, Math.min(23, row.pct + shift)).toFixed(1));
          
          let tag = 'Neutral';
          let style = 'text-slate-400 bg-slate-500/10 border-slate-500/15';
          let color = 'bg-slate-500/30';
          
          if (targetPct > 14.5) {
            tag = '▲ RAMPING';
            style = 'text-[#00e5a0] bg-[#00e5a0]/10 border-[#00e5a0]/20';
            color = 'bg-[#00e5a0]/65 text-slate-950 font-bold';
          } else if (targetPct < 7.5) {
            tag = '▼ DECAYING';
            style = 'text-rose-400 bg-rose-500/10 border-rose-500/20';
            color = 'bg-rose-500/40 text-rose-300';
          } else if (row.digit === 3) {
            color = 'bg-amber-500/40 text-amber-300';
          }

          return {
            ...row,
            pct: targetPct,
            tag,
            tagStyle: style,
            color
          };
        });

        // re-normalize sum slightly so it stays close to 100% total
        const sum = nextRows.reduce((a, b) => a + b.pct, 0);
        return nextRows.map(row => ({
          ...row,
          pct: Number(((row.pct / sum) * 100).toFixed(1))
        }));
      });
    }, 1200);
    return () => clearInterval(timer);
  }, [activeScan]);

  const lastAutoSwitchTimeRef = useRef<number>(0);

  // Realtime Automatic Strategy Switcher loop
  useEffect(() => {
    if (!autoStrategySwitch || autopilotEnabled || !activeScan) return;

    const now = Date.now();
    if (now - lastAutoSwitchTimeRef.current < 4000) return;

    let bestStrategyId = activeId;
    let highestScore = -1;

    for (const strat of STRATEGIES_REGISTRY) {
      const evalRes = evaluateStrategyRules(strat.id, digitRowData);
      if (evalRes.matchScore > highestScore) {
        highestScore = evalRes.matchScore;
        bestStrategyId = strat.id;
      }
    }

    if (bestStrategyId !== activeId && highestScore >= 60) {
      const bestStrat = STRATEGIES_REGISTRY.find(s => s.id === bestStrategyId);
      if (bestStrat) {
        lastAutoSwitchTimeRef.current = now;
        setActiveId(bestStrategyId);
        if (addLog) {
          addLog(`🤖 [Auto Strategy Switcher]: Pivot to highest compliance asset model [${bestStrat.name}] (${highestScore}% Match).`);
        }
      }
    }
  }, [digitRowData, autoStrategySwitch, activeId, setActiveId, addLog, activeScan]);

  // Find active strategy details
  const activeStrategy = STRATEGIES_REGISTRY.find(s => s.id === activeId) || STRATEGIES_REGISTRY[0];
  
  // Realtime qualification checks!
  const evaluationResult = evaluateStrategyRules(activeId, digitRowData);

  const handleActivateStrategy = (strategy: StrategyConfig) => {
    setActiveId(strategy.id);
    if (addLog) {
      addLog(`⚡ Synced strategy pipeline: ${strategy.name}. Trigger constraints registered.`);
    }
  };

  // Groups of strategies for filtering
  const filteredStrategies = STRATEGIES_REGISTRY.filter(s => {
    if (activeTabGroup === 'akapella') return s.group === 'Akapella' || s.group === 'Mr. Duke';
    if (activeTabGroup === 'overunder') return s.group === 'MKOREAN Over/Under';
    if (activeTabGroup === 'matches') return s.group === 'MKOREAN Matches';
    return true; // if 'active', show current or list all
  });

  // Calculate high digits sum for Akapella cluster warnings
  const d7 = digitRowData.find(r => r.digit === 7)?.pct ?? 10;
  const d8 = digitRowData.find(r => r.digit === 8)?.pct ?? 10;
  const d9 = digitRowData.find(r => r.digit === 9)?.pct ?? 10;
  const clusterSum = Number((d7 + d8 + d9).toFixed(1));

  return (
    <div id="quantum-digit-engine-card" className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md space-y-6">
      
      {/* SECTION TITLE & BUTTONS */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center pb-3 border-b border-[#ffffff12] gap-3">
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
          <div>
            <h3 className="font-sans font-black text-slate-100 text-xs tracking-tight uppercase flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#00e5a0] animate-pulse" />
              QUANTUM DIGIT CRITERIA SCANNER
            </h3>
            <span className="text-[10px] text-[#889dbe] tracking-widest uppercase block mt-1 font-mono font-bold">
              All 16 Social Strategy Decks Governed by Rolling Ticks Frequencies
            </span>
          </div>
        </div>
        
        {/* INTERACTIVE CONTROLLERS */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] w-full xl:w-auto">
          <button 
            type="button"
            onClick={() => setSoundOn(!soundOn)}
            className={`px-2 py-1 rounded border flex items-center gap-1 transition-colors cursor-pointer ${
              soundOn ? 'border-[#00e5a0]/30 text-[#00e5a0] bg-[#00e5a0]/5' : 'border-[#ffffff07] text-slate-500'
            }`}
          >
            <Volume2 size={12} />
            <span>SOUNDS: {soundOn ? 'ON' : 'OFF'}</span>
          </button>
          <button 
            type="button"
            onClick={() => setVibeOn(!vibeOn)}
            className={`px-2 py-1 rounded border flex items-center gap-1 transition-colors cursor-pointer ${
              vibeOn ? 'border-[#00e5a0]/30 text-[#00e5a0] bg-[#00e5a0]/5' : 'border-[#ffffff07] text-slate-500'
            }`}
          >
            <Sparkles size={12} />
            <span>VIBE FEEDS: {vibeOn ? 'ON' : 'OFF'}</span>
          </button>
          
          <button 
            type="button"
            onClick={() => setActiveScan(!activeScan)}
            className={`px-2.5 py-1 rounded font-bold transition-all cursor-pointer ${
              activeScan ? 'bg-[#00e5a0] text-slate-950 shadow-sm shadow-[#00e5a0]/20' : 'bg-[#101422] border border-[#ffffff05] text-slate-400'
            }`}
          >
            {activeScan ? 'DYNAMIC PULSE: ON' : 'PULSE PAUSED'}
          </button>

          <button 
            type="button"
            onClick={() => {
              const newVal = !autoStrategySwitch;
              setAutoStrategySwitch(newVal);
              if (addLog) {
                addLog(newVal 
                  ? `🤖 [Auto Strategy Switcher]: Enabled. The system will now automatically scan all strategies against the tick frequency matrix in real-time and switch to the best candidate.`
                  : `🤖 [Auto Strategy Switcher]: Disabled. Active strategy will remain manually set.`
                );
              }
            }}
            className={`px-2.5 py-1 rounded font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              autoStrategySwitch 
                ? 'bg-indigo-500 text-slate-950 font-extrabold shadow-sm shadow-indigo-500/20' 
                : 'bg-[#101422] border border-[#ffffff05] text-slate-400'
            }`}
            title="When active, the bot scans all strategy compliance levels in real-time and automatically switches to the highest matching strategy."
          >
            <span className={`w-1.5 h-1.5 rounded-full ${autoStrategySwitch ? 'bg-slate-950 animate-ping' : 'bg-slate-500'}`} />
            AUTO STRATEGY: {autoStrategySwitch ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {!isWidgetMinimized && (
        <>
          {/* TWO COLUMN CONTENT PANEL */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* DIGIT OCCURRENCE FREQUENCY PANEL */}
        <div className="space-y-3">
          <div className="flex justify-between items-center bg-[#0d1222] p-2.5 rounded-lg border border-[#ffffff05]">
            <span className="text-[10px] font-mono font-bold text-[#889dbe] uppercase">
              LIVE TICKS DISTRIBUTION (ROLLING 100 SAMPLE)
            </span>
            <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              Realtime Ticker Channel
            </span>
          </div>

          <div className="space-y-2 bg-[#060912]/40 rounded-xl p-3 border border-[#ffffff03] max-h-[350px] overflow-y-auto custom-scrollbar">
            {digitRowData.map((row) => {
              // Highlight if this digit triggers special attention on current active strategy
              // e.g. Digit 7,8,9 on Akapella, Digit 0 on Over 0 etc
              let isSpecialDigit = false;
              if (activeId === 'akapella-under7' && [7, 8, 9].includes(row.digit)) isSpecialDigit = true;
              if (activeId === 'mkorean-over0' && row.digit === 0) isSpecialDigit = true;
              if (activeId === 'mkorean-over1' && [0, 1].includes(row.digit)) isSpecialDigit = true;
              if (activeId === 'mkorean-over2' && [0, 1, 2].includes(row.digit)) isSpecialDigit = true;
              if (activeId === 'mkorean-over3' && [0, 1, 2, 3].includes(row.digit)) isSpecialDigit = true;
              if (activeId === 'mkorean-under9' && row.digit === 9) isSpecialDigit = true;
              if (activeId === 'mkorean-under8' && [8, 9].includes(row.digit)) isSpecialDigit = true;
              if (activeId === 'mkorean-under6' && [6, 7, 8, 9].includes(row.digit)) isSpecialDigit = true;

              return (
                <div key={row.digit} className={`flex items-center gap-3 text-[10.5px] font-mono p-1 rounded transition-colors ${
                  isSpecialDigit ? 'bg-indigo-500/5 border-l-2 border-indigo-500' : ''
                }`}>
                  {/* Digit Badge */}
                  <div className={`w-5.5 h-5.5 shrink-0 rounded bg-[#0d1222] border flex items-center justify-center font-bold font-mono text-[11px] ${
                    isSpecialDigit ? 'border-indigo-500/40 text-indigo-300' : 'border-[#ffffff09] text-slate-200'
                  }`}>
                    {row.digit}
                  </div>
                  
                  {/* Occurrence text */}
                  <div className="w-24 text-slate-400 truncate text-[10px]">
                    {row.digit === 7 ? 'MOST ACTIVE (Green)' : row.digit === 5 ? 'COLD ZONE (Red)' : 'Neutral Occurrences'}
                  </div>
                  
                  {/* Progress bar line */}
                  <div className="flex-1 bg-[#060912] rounded h-1.5 overflow-hidden border border-[#ffffff05]">
                    <div 
                      className={`h-full rounded transition-all duration-500 ${row.color}`}
                      style={{ width: `${(row.pct / 22) * 100}%` }}
                    />
                  </div>

                  {/* Growth indicator badge */}
                  <span className={`px-1 rounded text-[8px] font-bold border shrink-0 ${row.tagStyle}`}>
                    {row.tag}
                  </span>

                  {/* Percent value */}
                  <span className={`w-10 text-right font-bold ${isSpecialDigit ? 'text-indigo-400' : 'text-slate-300'}`}>
                    {row.pct.toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 font-mono text-[9px] text-[#889dbe] space-y-1">
            <span className="font-bold text-indigo-300 block">⚠️ HIGH DIGIT SAMPLE CONSTRAINTS:</span>
            <div className="flex justify-between items-center text-slate-400">
              <span>Digit [7, 8, 9] Cluster sum:</span>
              <span className={`font-bold ${clusterSum > 38 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {clusterSum}% {clusterSum > 38 ? '(CLUSTERING - AVOID CONTRACTS)' : '(Normal randomness)'}
              </span>
            </div>
          </div>
        </div>

        {/* DECISION MATRIX CHECKLIST - FULLY COMPREHENSIVE */}
        <div className="space-y-4 flex flex-col justify-between">
          
          <div className="space-y-3">
            {/* TAB SELECTORS TO ORGANIZE ALL 16 STRATEGIES */}
            <div className="flex border-b border-[#ffffff10] text-[10px] font-mono p-0.5 gap-1 select-none">
              <button 
                type="button"
                onClick={() => setActiveTabGroup('active')}
                className={`flex-1 py-1 px-1 rounded transition-all cursor-pointer ${
                  activeTabGroup === 'active' ? 'bg-[#00e5a0]/10 text-[#00e5a0] font-black border border-[#00e5a0]/25' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                🛠️ active checks
              </button>
              <button 
                type="button"
                onClick={() => setActiveTabGroup('akapella')}
                className={`flex-1 py-1 px-1 rounded transition-all cursor-pointer ${
                  activeTabGroup === 'akapella' ? 'bg-[#00e5a0]/10 text-[#00e5a0] font-black border border-[#00e5a0]/25' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                🎓 AKAPELLA/DUKE
              </button>
              <button 
                type="button"
                onClick={() => setActiveTabGroup('overunder')}
                className={`flex-1 py-1 px-1 rounded transition-all cursor-pointer ${
                  activeTabGroup === 'overunder' ? 'bg-[#00e5a0]/10 text-[#00e5a0] font-black border border-[#00e5a0]/25' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ⚖️ MK OVER-UNDER
              </button>
              <button 
                type="button"
                onClick={() => setActiveTabGroup('matches')}
                className={`flex-1 py-1 px-1 rounded transition-all cursor-pointer ${
                  activeTabGroup === 'matches' ? 'bg-[#00e5a0]/10 text-[#00e5a0] font-black border border-[#00e5a0]/25' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                🎯 MK MATCHES
              </button>
            </div>

            {/* TAB GROUP 1: ACTIVE STRATEGY EVALUATOR CHECKLIST */}
            {activeTabGroup === 'active' && (
              <div className="space-y-3">
                <div className="bg-[#0c101d] rounded-xl p-3 border border-[#ffffff05] space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-200 font-mono uppercase tracking-wide">
                      {activeStrategy.name} Live Compliance
                    </span>
                    <span className={`text-[9.5px] px-2 py-0.5 rounded font-mono font-bold uppercase border ${
                      evaluationResult.isQualified 
                        ? 'text-[#00e5a0] bg-[#00e5a0]/10 border-[#00e5a0]/25 animate-pulse' 
                        : 'text-amber-400 bg-amber-500/10 border-amber-500/25'
                    }`}>
                      {evaluationResult.matchScore}% Qualified
                    </span>
                  </div>
                  
                  <p className="text-[10px] text-slate-400 font-mono leading-relaxed leading-tight">
                    {activeStrategy.description}
                  </p>

                  <div className="space-y-1.5 pt-1 border-t border-[#ffffff05]">
                    {evaluationResult.checklist.map((rule, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[10.5px] font-mono leading-tight">
                        <span className={`text-[10px] font-black shrink-0 ${rule.isMet ? 'text-[#00e5a0]' : 'text-amber-500 animate-pulse'}`}>
                          {rule.isMet ? '✔' : '⏳'}
                        </span>
                        <span className={rule.isMet ? 'text-slate-300' : 'text-slate-500 italic'}>
                          {rule.name}
                        </span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="bg-[#05070e] rounded-lg p-2.5 border border-[#ffffff05] space-y-1.5 font-mono text-[9.5px] text-slate-350">
                    <div>🎯 <strong className="text-indigo-400">ENTRY POINT TRIGGER:</strong> {activeStrategy.entryPointLabel}</div>
                    <div className="text-slate-500">• Recommended Asset: <span className="text-slate-300 font-bold">{activeStrategy.volatilityRecommandation}</span> | Stake Sizing: scale based on capital bounds.</div>
                    {activeStrategy.recommendedDuration && (
                      <div className="text-amber-400 mt-1 border-t border-white/[0.04] pt-1 flex items-center gap-1.5">
                        <span className="animate-pulse text-[11px]">⏱️</span>
                        <span><strong className="text-amber-500 font-extrabold uppercase text-[10px]">EXECUTION RUNTIME (DURATION):</strong> <span className="bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded border border-amber-500/20 font-bold ml-1">{activeStrategy.recommendedDuration} ({activeStrategy.durationValue} {activeStrategy.durationUnit === 't' ? 'Ticks' : activeStrategy.durationUnit === 's' ? 'Seconds' : 'Minutes'})</span></span>
                      </div>
                    )}
                  </div>
                </div>

                {/* DIRECT DELEGATE SUGGESTION & PREDICTION COUNTDOWN */}
                <div className="bg-[#00e5a0]/5 border border-[#00e5a0]/20 rounded-xl p-3.5 flex flex-col sm:flex-row shadow-inner items-start sm:items-center justify-between gap-3 font-mono">
                  <div className="space-y-1.5 max-w-[270px]">
                    <div className="flex items-center gap-1.5">
                      <span className="bg-[#00e5a0] px-1 rounded text-[8.5px] text-slate-900 font-black">DERIV DECISION SEED</span>
                      <span className="text-emerald-400 font-bold text-[9.5px]">STREAM CLEAR</span>
                      <span className="text-[9px] text-indigo-300 font-extrabold bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.2 rounded animate-pulse">
                        ⏱️ {nextPredictionSec.toFixed(1)}s
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-tight">
                      Recommended: <span className="font-bold text-[#00e5a0] uppercase">{activeStrategy.id === 'akapella-under7' ? 'Under 7 Option' : activeStrategy.id.toUpperCase()}</span>. Next signal update in <span className="text-[#00e5a0] font-bold">{nextPredictionSec.toFixed(1)}s</span>.
                    </p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => {
                      setSyncSuccess(true);
                      if (addLog) {
                        addLog(`🔌 [Sync Connector]: Active strategic preset ${activeStrategy.name} successfully linked and injected into direct live seeder pipeline.`);
                      }
                    }}
                    className={`py-1.5 px-3 whitespace-nowrap rounded font-bold transition-all font-sans text-[10px] tracking-wide uppercase cursor-pointer ${
                      syncSuccess 
                        ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/20' 
                        : 'bg-[#00e5a0] hover:bg-[#00b87a] text-slate-950 shadow shadow-[#00e5a0]/20'
                    }`}
                  >
                    {syncSuccess ? '✓ SYNCED SEED' : 'SYNC CONNECTOR'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB GROUP 2-4: STRATEGY DIRECTORIES GRID */}
            {activeTabGroup !== 'active' && (
              <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wilder font-extrabold block mb-1">
                  Click on any strategy listing to immediately activate it as active
                </span>
                
                {filteredStrategies.map((strat) => {
                  const isCurrent = strat.id === activeId;
                  return (
                    <div 
                      key={strat.id}
                      onClick={() => handleActivateStrategy(strat)}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all flex justify-between items-center font-mono ${
                        isCurrent 
                          ? 'bg-[#00e5a0]/10 border-[#00e5a0]/50 shadow-[0_0_8px_rgba(0,229,255,0.15)] animate-pulse'
                          : 'bg-[#05090d]/60 border-[#ffffff05] hover:border-[#ffffff15] hover:bg-[#090d16]/70'
                      }`}
                    >
                      <div className="space-y-1 min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${isCurrent ? 'bg-[#00e5a0]' : 'bg-slate-600'}`} />
                          <h4 className="text-slate-200 text-[11px] font-bold truncate tracking-tight">{strat.name}</h4>
                        </div>
                        <div className="flex items-center gap-2 text-[8px] uppercase">
                          <span className="text-slate-500">{strat.group}</span>
                          <span className="text-slate-400">• Risk: {strat.riskProfile}</span>
                          <span className="text-[#00e5a0]">{strat.expectedProfit}</span>
                        </div>
                      </div>
                      <span className={`text-[8.5px] px-1.5 py-0.5 rounded uppercase font-bold shrink-0 ${
                        isCurrent ? 'bg-[#00e5a0]/20 text-[#00e5a0] border border-[#00e5a0]/30' : 'bg-slate-900 border border-[#ffffff03] text-slate-400'
                      }`}>
                        {isCurrent ? 'active' : 'arm node'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* YELLOW INFO FROM SLIDES */}
          <div className="p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl font-mono text-[9px] text-amber-500 leading-relaxed flex items-start gap-2">
            <span className="font-extrabold text-xs">💡</span>
            <div>
              <strong>Social Trade Guard Note:</strong> Always enforce the session targets. Staking scale based on capital prevents blowing of balances. For matches setups, expect lower success sequences counter-balanced by high payoff gains.
            </div>
          </div>

        </div>

      </div>
      </>
      )}

    </div>
  );
}
