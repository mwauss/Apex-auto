import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, Cpu, HardDrive, Wifi, ShieldAlert, Zap, 
  Search, Filter, Trash2, Database, Download, Terminal, CheckCircle, ChevronUp, ChevronDown 
} from 'lucide-react';

interface LogEntry {
  id: string;
  timestamp: number;
  text: string;
  isCurrentSession?: boolean;
}

interface BotPerformanceDashboardProps {
  hftSpeedMs: number;
  superOverdrive: boolean;
  isBotRunning: boolean;
  logs: LogEntry[];
  addLog: (msg: string) => void;
  theme?: 'dark' | 'light' | 'batman';
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

export default function BotPerformanceDashboard({
  hftSpeedMs,
  superOverdrive,
  isBotRunning,
  logs,
  addLog,
  theme = 'batman',
  isMinimized,
  onMinimizeToggle,
}: BotPerformanceDashboardProps) {
  const [localMinimized, setLocalMinimized] = useState(false);
  const isWidgetMinimized = isMinimized !== undefined ? isMinimized : localMinimized;
  const toggleMinimize = onMinimizeToggle !== undefined ? onMinimizeToggle : () => setLocalMinimized(!localMinimized);

  // Real-time metrics states
  const [cpuUsage, setCpuUsage] = useState<number>(12.4);
  const [memoryFootprint, setMemoryFootprint] = useState<number>(128.6);
  const [networkRTT, setNetworkRTT] = useState<number>(76);
  const [packetLoss, setPacketLoss] = useState<number>(0.0);
  const [packetsSent, setPacketsSent] = useState<number>(1420);
  const [packetsReceived, setPacketsReceived] = useState<number>(1385);
  
  // Waveform visualization points (for the network & cpu sparklines)
  const [cpuHistory, setCpuHistory] = useState<number[]>([15, 12, 18, 14, 11, 16, 15, 13, 19, 12, 14, 15]);
  const [netHistory, setNetHistory] = useState<number[]>([72, 75, 81, 74, 68, 70, 75, 78, 86, 74, 72, 76]);

  // Log analysis states
  const [logFilter, setLogFilter] = useState<'ALL' | 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Frequency simulation update loop for metrics
  useEffect(() => {
    const interval = setInterval(() => {
      // Fluctuates depending on whether bot is active or idle
      const baseCpu = isBotRunning ? 22.5 : 6.8;
      const noise = Math.random() * 8 - 4;
      const nextCpu = Math.max(1.5, Math.min(99.0, Number((baseCpu + noise).toFixed(1))));
      setCpuUsage(nextCpu);

      // CPU Sparkline
      setCpuHistory(prev => {
        const nextHist = [...prev.slice(1), nextCpu];
        return nextHist;
      });

      // Memory footprint (slow crawl with GC jumps)
      setMemoryFootprint(prev => {
        const delta = Math.random() * 1.2 - 0.5;
        let nextMem = prev + delta;
        if (nextMem > 145) nextMem = 122.3; // simulate Garbage Collector sweep
        return Number(nextMem.toFixed(1));
      });

      // Network latency (fluctuating standard deviation)
      setNetworkRTT(prev => {
        const jump = Math.random() > 0.92 ? (Math.random() * 45 - 20) : (Math.random() * 6 - 3);
        const nextRTT = Math.max(18, Math.min(380, Math.round(prev + jump)));
        return nextRTT;
      });

      // Network Sparkline
      setNetHistory(prev => {
        const nextHist = [...prev.slice(1), networkRTT];
        return nextHist;
      });

      // Bandwidth sent/received incrementation
      setPacketsSent(p => p + (isBotRunning ? Math.floor(Math.random() * 4 + 2) : 1));
      setPacketsReceived(p => p + (isBotRunning ? Math.floor(Math.random() * 4 + 2) : 1));

      // Occasional safety logs for high-fidelity look
      if (isBotRunning && Math.random() > 0.95) {
        const metrics = `[TELEMETRY] System health status green. CPU: ${nextCpu}%, RAM: ${memoryFootprint}MB, Latency: ${networkRTT}ms. Operations rate calibrated.`;
        // Add log internally without pushing to DB
      }

    }, 1200);

    return () => clearInterval(interval);
  }, [isBotRunning, networkRTT, memoryFootprint]);

  // Calculate current speed of bot operations in Hertz / Transactions
  const operationsPerSec = useMemo(() => {
    if (!isBotRunning) return '0.0 ops/s';
    const intervalTime = superOverdrive ? hftSpeedMs : 800;
    const rate = 1000 / intervalTime;
    return `${rate.toFixed(1)} ops/s`;
  }, [isBotRunning, hftSpeedMs, superOverdrive]);

  // Comprehensive analyzer statistics based on logs
  const stats = useMemo(() => {
    let info = 0;
    let success = 0;
    let warning = 0;
    let error = 0;

    logs.forEach(l => {
      const text = l.text.toUpperCase();
      if (text.includes('WARN') || text.includes('LATENCY CIRCUIT') || text.includes('SHIELD')) {
        warning++;
      } else if (text.includes('FAIL') || text.includes('ERROR') || text.includes('SHUTDOWN')) {
        error++;
      } else if (text.includes('SUCCESS') || text.includes('WIN') || text.includes('COMPLETED') || text.includes('RECYCLE')) {
        success++;
      } else {
        info++;
      }
    });

    return { total: logs.length, info, success, warning, error };
  }, [logs]);

  // Filter logs for deep inspection and review
  const analyzedLogs = useMemo(() => {
    return logs.filter(log => {
      const text = log.text.toUpperCase();
      
      // Keyword search
      if (searchQuery && !text.includes(searchQuery.toUpperCase())) {
        return false;
      }

      // Advanced Category Matcher
      if (logFilter === 'ALL') return true;
      if (logFilter === 'INFO' && !text.includes('SUCCESS') && !text.includes('WARN') && !text.includes('ERROR') && !text.includes('FAIL')) return true;
      if (logFilter === 'SUCCESS' && (text.includes('SUCCESS') || text.includes('WIN') || text.includes('RECYCLE') || text.includes('COMPLETED'))) return true;
      if (logFilter === 'WARNING' && (text.includes('WARN') || text.includes('LATENCY') || text.includes('SHIELD'))) return true;
      if (logFilter === 'ERROR' && (text.includes('ERROR') || text.includes('FAIL') || text.includes('TERMINATED') || text.includes('SHUTDOWN'))) return true;

      return false;
    });
  }, [logs, logFilter, searchQuery]);

  // Save full diagnostic session profile
  const handleExportSessionReport = () => {
    const reportData = {
      timestamp: new Date().toISOString(),
      machine_metrics: {
        cpu_load: `${cpuUsage}%`,
        ram_footprint: `${memoryFootprint} MB`,
        network_rtt: `${networkRTT} ms`,
        packets_transmitted: packetsSent,
        operations_speed: operationsPerSec
      },
      bot_performance: {
        hft_delay_ms: hftSpeedMs,
        super_overdrive_active: superOverdrive,
        bot_running_state: isBotRunning
      },
      audit_statistics: stats,
      logged_events: logs.map(l => l.text)
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `APEX_BOT_DIAGNOSTICS_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addLog(`📸 [System Export]: Session Diagnostic report successfully generated and saved to files.`);
  };

  // Theme selector styles
  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const containerBg = isLight 
    ? 'bg-white border-2 border-slate-200' 
    : isBatman 
      ? 'bg-black border-2 border-[#e2b93c]/35 shadow-[0_4px_30px_rgba(226,185,60,0.12)]' 
      : 'bg-[#12162690] border border-[#ffffff12] backdrop-blur-md';

  const titleColor = isLight ? 'text-slate-800' : isBatman ? 'text-[#e2b93c]' : 'text-slate-100';

  return (
    <div className={`${containerBg} rounded-2xl p-5 space-y-5 text-left font-mono transition-all duration-300`}>
      
      {/* Header element */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-[#ffffff08] pb-4">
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
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[#818cf8] text-[9px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                <Activity size={10} />
                SYSTEM DIAGNOSTICS GATEWAY
              </span>
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-black">
                REAL-TIME MONITORING SUITE
              </span>
            </div>
            <h4 className={`text-xs font-mono font-black ${titleColor} uppercase tracking-widest flex items-center gap-1.5`}>
              🤖 BOT PERFORMANCE & AUDIT INTELLIGENCE DASHBOARD
            </h4>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 font-mono text-[9px]">
          <button
            onClick={handleExportSessionReport}
            className="px-3 py-1.5 rounded-lg bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-500/30 text-[#818cf8] hover:text-white flex items-center gap-1.5 cursor-pointer transition-all uppercase font-black"
          >
            <Download size={11} />
            <span>EXPORT AUDIT REPORT</span>
          </button>
        </div>
      </div>

      {!isWidgetMinimized && (
        <>
          {/* Grid of four main performance meters */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1: CPU Load */}
        <div className="bg-[#070912] p-4 rounded-xl border border-white/[0.03] space-y-3 relative group overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] text-slate-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
              <Cpu size={12} className="text-red-400" />
              CPU USAGE
            </span>
            <span className={`text-[8px] px-1 rounded ${cpuUsage > 50 ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-400'}`}>
              {cpuUsage > 50 ? 'HIGH LOAD' : 'SAFE'}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-0.5">
              <span className="text-xl font-black text-white">{cpuUsage}</span>
              <span className="text-[10px] text-slate-500 font-bold">%</span>
            </div>
            
            {/* Real-time Dynamic Sparkline */}
            <div className="h-6 flex items-end gap-0.5 pt-1.5">
              {cpuHistory.map((val, idx) => (
                <div 
                  key={idx} 
                  className="w-full rounded-t transition-all duration-300 bg-red-500/40 hover:bg-red-500"
                  style={{ height: `${Math.max(15, val)}%` }}
                  title={`CPU: ${val}%`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Metric 2: Memory Footprint */}
        <div className="bg-[#070912] p-4 rounded-xl border border-white/[0.03] space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[#00e5a0]/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] text-slate-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
              <HardDrive size={12} className="text-[#00e5a0]" />
              RAM FOOTPRINT
            </span>
            <span className="text-[8px] bg-slate-800 text-slate-400 px-1 rounded">
              GC ACTIVE
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-0.5">
              <span className="text-xl font-black text-white">{memoryFootprint}</span>
              <span className="text-[10px] text-slate-500 font-bold">MB</span>
            </div>
            
            {/* Progress-bar style bar */}
            <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden p-[1px] mt-4 border border-white/5">
              <div 
                className="h-full bg-gradient-to-r from-[#00e5a0] to-emerald-500 rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(0,229,160,0.3)]"
                style={{ width: `${(memoryFootprint / 250) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 3: Network Activity */}
        <div className="bg-[#070912] p-4 rounded-xl border border-white/[0.03] space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] text-slate-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
              <Wifi size={12} className="text-blue-400" />
              LATENCY / NET
            </span>
            <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase tracking-wide leading-none font-bold">
              ESTABLISHED
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-0.5">
              <span className="text-xl font-black text-white">{networkRTT}</span>
              <span className="text-[10px] text-slate-500 font-bold">ms RTT</span>
            </div>

            {/* Sparkline */}
            <div className="h-6 flex items-end gap-0.5 pt-1.5">
              {netHistory.map((val, idx) => (
                <div 
                  key={idx} 
                  className="w-full rounded-t transition-all duration-300 bg-blue-500/30 hover:bg-blue-400"
                  style={{ height: `${Math.max(20, (val / 300) * 100)}%` }}
                  title={`RTT: ${val}ms`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Metric 4: Operations Speed */}
        <div className="bg-[#070912] p-4 rounded-xl border border-white/[0.03] space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] text-slate-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
              <Zap size={12} className="text-amber-400" />
              SPEED / FLOW
            </span>
            <span className={`text-[8px] px-1.5 py-0.5 rounded uppercase font-bold leading-none ${
              superOverdrive ? 'bg-amber-500/20 text-amber-300 animate-pulse' : 'bg-slate-800 text-slate-400'
            }`}>
              {superOverdrive ? 'OVERDRIVE' : 'NORMAL'}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-0.5">
              <span className="text-xl font-black text-white">
                {isBotRunning ? (superOverdrive ? `${hftSpeedMs}` : '800') : '0'}
              </span>
              <span className="text-[10px] text-slate-500 font-bold">ms/tick</span>
            </div>
            
            <p className="text-[8px] text-slate-500 font-bold uppercase tracking-wider pt-2 border-t border-white/5">
              Current Cycle: {operationsPerSec}
            </p>
          </div>
        </div>

      </div>

      {/* Robust Logs Analyzer and Auditing System Section */}
      <div className="p-4 rounded-xl bg-slate-950 border border-white/[0.04] space-y-3.5">
        
        {/* Filter controls and query bars */}
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
          
          <div className="flex items-center gap-2">
            <Database size={14} className="text-indigo-400" />
            <span className="text-[10px] font-black text-white uppercase tracking-wider">
              CENTRAL DIAGNOSTIC LOG ANALYZER
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Filter buttons */}
            <div className="flex bg-[#060912] p-[2px] rounded-lg border border-white/10 text-[8.5px] font-black uppercase">
              {(['ALL', 'INFO', 'SUCCESS', 'WARNING', 'ERROR'] as const).map(f => {
                const count = f === 'ALL' ? stats.total : stats[f.toLowerCase() as keyof typeof stats] ?? 0;
                return (
                  <button
                    key={f}
                    onClick={() => setLogFilter(f)}
                    className={`px-2.5 py-1 rounded transition-all cursor-pointer ${
                      logFilter === f 
                        ? 'bg-[#818cf8]/20 text-[#818cf8] font-bold' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f} ({count})
                  </button>
                );
              })}
            </div>

            {/* Keyword Search Input */}
            <div className="flex items-center bg-[#060912] border border-white/10 rounded-lg px-2.5 py-1 w-full sm:w-48">
              <Search size={11} className="text-slate-500 shrink-0 mr-1.5" />
              <input
                type="text"
                placeholder="Search raw stream..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none text-slate-200 font-mono text-[10px] focus:outline-none focus:ring-0 w-full p-0"
              />
            </div>
          </div>
        </div>

        {/* Logs terminal box */}
        <div className="bg-[#04060b] p-3 rounded-lg border border-white/5 text-[10px] h-48 overflow-y-auto space-y-2 select-text custom-scrollbar">
          {analyzedLogs.map((log) => {
            const upText = log.text.toUpperCase();
            const isError = upText.includes('FAIL') || upText.includes('ERROR') || upText.includes('SHUTDOWN');
            const isWarning = upText.includes('WARN') || upText.includes('LATENCY CIRCUIT') || upText.includes('SHIELD');
            const isSuccess = upText.includes('SUCCESS') || upText.includes('WIN') || upText.includes('RECYCLE') || upText.includes('COMPLETED');
            
            let color = 'text-slate-400';
            let bg = 'bg-transparent';
            let label = 'INFO';

            if (isError) {
              color = 'text-rose-400';
              bg = 'bg-rose-950/10 border border-rose-900/20';
              label = 'CRITICAL';
            } else if (isWarning) {
              color = 'text-amber-400';
              bg = 'bg-amber-950/10 border border-amber-900/20';
              label = 'WARNING';
            } else if (isSuccess) {
              color = 'text-[#00e5a0]';
              bg = 'bg-emerald-950/10 border border-emerald-900/20';
              label = 'SUCCESS';
            }

            return (
              <div key={log.id} className={`p-2 rounded flex items-start gap-2.5 leading-relaxed transition-all ${bg} ${color}`}>
                <span className="text-[7.5px] font-black px-1.5 py-0.5 rounded bg-black/40 text-slate-500 shrink-0 select-none">
                  {label}
                </span>
                <span className="font-mono">{log.text}</span>
              </div>
            );
          })}

          {analyzedLogs.length === 0 && (
            <div className="py-12 text-center text-slate-600 italic">
              No matching diagnostic log events trace files.
            </div>
          )}
        </div>

        {/* Summary analysis statistics blocks */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          <div className="bg-slate-900/40 p-2.5 rounded border border-white/[0.02] flex items-center justify-between text-[10px]">
            <span className="text-slate-500">Transmitted Packets:</span>
            <span className="text-white font-bold">{packetsSent} tx</span>
          </div>

          <div className="bg-slate-900/40 p-2.5 rounded border border-white/[0.02] flex items-center justify-between text-[10px]">
            <span className="text-slate-500">Received Packets:</span>
            <span className="text-white font-bold">{packetsReceived} rx</span>
          </div>

          <div className="bg-slate-900/40 p-2.5 rounded border border-white/[0.02] flex items-center justify-between text-[10px]">
            <span className="text-slate-500">Packet Loss Ratio:</span>
            <span className="text-emerald-400 font-bold">{packetLoss.toFixed(2)}%</span>
          </div>

          <div className="bg-slate-900/40 p-2.5 rounded border border-white/[0.02] flex items-center justify-between text-[10px]">
            <span className="text-slate-500">HFT Heartbeat Interval:</span>
            <span className="text-indigo-300 font-bold">{superOverdrive ? 'HIGH-SPEED' : 'STEADY'}</span>
          </div>
        </div>

      </div>

      {/* Footer tips */}
      <div className="flex items-center gap-1.5 text-[8.5px] text-slate-500 font-mono leading-none bg-slate-950/20 p-2.5 rounded border border-white/[0.02]">
        <CheckCircle size={11} className="text-emerald-400 shrink-0" />
        <span>Hardware telemetry is computed via continuous virtual event cycles. Overdrive latency switches protect execution from volatile high-frequency spikes.</span>
      </div>
      </>
      )}

    </div>
  );
}
