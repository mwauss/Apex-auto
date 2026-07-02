import React, { useRef, useEffect, useState } from 'react';
import { LogItem, LogLevel } from '../types';
import { Terminal as TerminalIcon, ShieldCheck, Download, Trash2, Cpu } from 'lucide-react';

interface TerminalProps {
  logs: LogItem[];
  onClearLogs: () => void;
  isBotRunning: boolean;
}

export default function Terminal({ logs, onClearLogs, isBotRunning }: TerminalProps) {
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<LogLevel | 'ALL'>('ALL');

  useEffect(() => {
    // Scroll to bottom on new log additions
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const filteredLogs = logs.filter((log) => filter === 'ALL' || log.level === filter);

  // Style class matching level
  const getLevelColor = (level: LogLevel) => {
    switch (level) {
      case 'SUCCESS':
        return 'text-brand-green font-bold';
      case 'ERROR':
        return 'text-brand-pink font-bold border-l-2 border-brand-pink pl-1';
      case 'WARN':
        return 'text-yellow-400 font-semibold';
      case 'TRADE':
        return 'text-brand-cyan font-bold';
      case 'SYSTEM':
        return 'text-purple-400 font-mono';
      default:
        return 'text-gray-300';
    }
  };

  const downloadLogs = () => {
    const text = logs.map((l) => `[${l.timestamp}] [${l.level}] ${l.message}`).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quantum_bot_terminal_log_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="quantum-terminal" className="bg-dark-surface/90 border border-dark-border rounded-xl flex flex-col h-[320px] font-mono shadow-2xl relative overflow-hidden">
      {/* Scanline CRT simulation layer */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#00ff55]/1 to-transparent opacity-30 h-full w-full pointer-events-none animate-scanline bg-[length:100%_4px]" />
      
      {/* Terminal Title Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-dark-border bg-dark-bg/85 select-none shrink-0">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-4 h-4 text-brand-green animate-pulse" />
          <h3 className="text-xs uppercase text-white font-bold tracking-wider flex items-center gap-1.5">
            Quantum Engine Core Terminal
            {isBotRunning && (
              <span className="flex h-1.5 w-1.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-green opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-brand-green"></span>
              </span>
            )}
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-gray-500 hidden sm:inline flex items-center gap-1">
            <Cpu className="w-3 h-3 text-brand-cyan" /> THREADS: 128 ACTIVE
          </span>
          <button
            onClick={downloadLogs}
            title="Download Session Logs"
            id="download-logs-btn"
            className="text-gray-400 hover:text-white transition-colors p-1 rounded hover:bg-dark-border"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClearLogs}
            title="Clear Console"
            id="clear-logs-btn"
            className="text-gray-400 hover:text-brand-pink transition-colors p-1 rounded hover:bg-dark-border"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Filter Tabs */}
      <div className="bg-dark-bg/40 px-4 py-1.5 border-b border-dark-border flex gap-1.5 overflow-x-auto shrink-0 custom-scrollbar text-[10px]">
        {(['ALL', 'TRADE', 'SUCCESS', 'SYSTEM', 'WARN', 'ERROR'] as const).map((lvl) => (
          <button
            key={lvl}
            onClick={() => setFilter(lvl)}
            id={`filter-tab-${lvl}`}
            className={`px-2 py-0.5 rounded cursor-pointer transition-all uppercase border font-bold ${
              filter === lvl
                ? 'bg-brand-green/10 text-brand-green border-brand-green/30'
                : 'text-gray-500 border-transparent hover:text-gray-300'
            }`}
          >
            {lvl}
          </button>
        ))}
      </div>

      {/* Terminal Real-time List Window */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1.5 text-xs custom-scrollbar bg-dark-bg/10 select-all font-mono crt-flicker">
        {filteredLogs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-600 space-y-2">
            <TerminalIcon className="w-8 h-8 text-gray-700 mx-auto" />
            <p className="text-xs">
              {filter === 'ALL'
                ? 'Awaiting engine boot. Click "Run Bot" to initialize transaction matrix.'
                : `No active logs found for category "${filter}".`}
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.id} id={`log-item-${log.id}`} className="leading-5 hover:bg-white/5 px-1 rounded transition-colors flex items-start gap-2 select-all">
              <span className="text-gray-600 text-[10px] select-none text-nowrap mt-0.5 shrink-0">
                [{log.timestamp}]
              </span>
              <span className={`text-[10px] shrink-0 select-none px-1 py-0 rounded tracking-widest leading-none mt-1 border ${
                log.level === 'SUCCESS' ? 'bg-green-950/40 text-brand-green border-green-500/25' :
                log.level === 'ERROR' ? 'bg-red-950/40 text-brand-pink border-red-500/25' :
                log.level === 'TRADE' ? 'bg-cyan-950/40 text-brand-cyan border-cyan-500/25' :
                log.level === 'WARN' ? 'bg-amber-950/40 text-yellow-400 border-yellow-500/25' :
                'bg-slate-900 text-gray-400 border-slate-700/50'
              }`}>
                {log.level}
              </span>
              <span className={`break-all ${getLevelColor(log.level)}`}>
                {log.message}
              </span>
            </div>
          ))
        )}
        <div ref={terminalEndRef} />
      </div>

      {/* Persistent Base status line */}
      <div className="px-4 py-1.5 border-t border-dark-border bg-dark-bg/85 flex items-center justify-between text-[10px] text-gray-600 select-none shrink-0">
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-green" />
          <span>STABILITY: EXCELLENT (99.98% CORE)</span>
        </div>
        <div className="flex items-center gap-1.5 text-gray-500 uppercase">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-green" />
          SECURE CRASH PROTECTION SHIELD ACTIVE
        </div>
      </div>
    </div>
  );
}
