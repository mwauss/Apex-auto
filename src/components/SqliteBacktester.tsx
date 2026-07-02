import React, { useState, useEffect } from 'react';
import { 
  Database, 
  RefreshCw, 
  Play, 
  Trash2, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  Sliders, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  BarChart4, 
  Settings2,
  HardDrive
} from 'lucide-react';
import { STRATEGIES_REGISTRY } from '../strategiesConfig';

interface DbStatus {
  status: string;
  dbPath: string;
  counts: {
    ticks: number;
    trades: number;
    sessions: number;
  };
}

interface BacktestSummary {
  strategyId: string;
  symbol: string;
  initialBalance: number;
  finalBalance: number;
  totalProfit: number;
  winCount: number;
  lossCount: number;
  winRate: number;
  totalTrades: number;
}

interface BacktestTrade {
  id: string;
  symbol: string;
  type: string;
  price: number;
  amount: number;
  multiplier: number;
  profitPercent: number;
  outcome: 'WIN' | 'LOSS';
  timestamp: number;
  strategyId: string;
}

interface DbSession {
  id: string;
  startTime: number;
  endTime: number;
  initialBalance: number;
  finalBalance: number;
  totalProfit: number;
  winCount: number;
  lossCount: number;
  strategyId: string;
  isBacktest: number;
}

interface SqliteBacktesterProps {
  addLog?: (msg: string) => void;
  autoSaveTicks?: boolean;
  setAutoSaveTicks?: (val: boolean) => void;
}

export default function SqliteBacktester({ 
  addLog = () => {},
  autoSaveTicks = false,
  setAutoSaveTicks = () => {}
}: SqliteBacktesterProps) {
  // DB States
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedSymbol, setSeedSymbol] = useState('R_100');
  const [seedCount, setSeedCount] = useState(2500);

  // Backtester Config States
  const [selectedStrategy, setSelectedStrategy] = useState(STRATEGIES_REGISTRY[0]?.id || 'akapella-under7');
  const [backtestSymbol, setBacktestSymbol] = useState('R_100');
  const [initialBalance, setInitialBalance] = useState(1000);
  const [stake, setStake] = useState(10);
  const [martingaleMultiplier, setMartingaleMultiplier] = useState(1.5);
  const [maxMartingaleSteps, setMaxMartingaleSteps] = useState(3);

  // Backtest Run Outcome States
  const [isTesting, setIsTesting] = useState(false);
  const [testSummary, setTestSummary] = useState<BacktestSummary | null>(null);
  const [testTrades, setTestTrades] = useState<BacktestTrade[]>([]);
  const [recentSessions, setRecentSessions] = useState<DbSession[]>([]);
  const [recentDbTrades, setRecentDbTrades] = useState<BacktestTrade[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'run' | 'history' | 'trades'>('run');

  // Error/Success Notifications
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Fetch Database Status
  const fetchDbStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const res = await fetch('/api/database/status');
      if (res.ok) {
        const data = await res.json();
        setDbStatus(data);
      }
    } catch (e) {
      console.error('Error fetching SQLite status:', e);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  // Fetch History Logs
  const fetchHistory = async () => {
    try {
      const sRes = await fetch('/api/database/sessions?limit=15');
      if (sRes.ok) {
        const sData = await sRes.json();
        setRecentSessions(sData);
      }
      const tRes = await fetch('/api/database/trades?limit=50');
      if (tRes.ok) {
        const tData = await tRes.json();
        setRecentDbTrades(tData);
      }
    } catch (e) {
      console.error('Error fetching history:', e);
    }
  };

  useEffect(() => {
    fetchDbStatus();
    fetchHistory();
  }, []);

  // Show notification wrapper
  const showNotif = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 6000);
  };

  // Seed SQLite Ticks
  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      const res = await fetch('/api/database/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: seedSymbol, count: seedCount })
      });
      const data = await res.json();
      if (res.ok) {
        showNotif('success', `Successfully seeded ${seedCount} ticks for ${seedSymbol}!`);
        addLog(`💾 [SQLite Database]: Seeded ${seedCount} synthetic ticks for ${seedSymbol}.`);
        fetchDbStatus();
      } else {
        showNotif('error', data.error || 'Failed to seed database');
      }
    } catch (err: any) {
      showNotif('error', 'Network error while seeding database');
    } finally {
      setIsSeeding(false);
    }
  };

  // Clear SQLite Tables
  const handleClear = async (table: 'ticks' | 'trades' | 'sessions' | 'all') => {
    if (!window.confirm(`Are you absolutely sure you want to delete all entries in the SQLite ${table} table?`)) {
      return;
    }
    try {
      const res = await fetch('/api/database/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table })
      });
      if (res.ok) {
        showNotif('success', `Successfully cleared SQLite ${table} records!`);
        addLog(`🧹 [SQLite Database]: Cleared ${table} tables dynamically.`);
        fetchDbStatus();
        fetchHistory();
        if (table === 'trades' || table === 'all') setTestTrades([]);
        if (table === 'sessions' || table === 'all') setTestSummary(null);
      }
    } catch (e) {
      showNotif('error', 'Failed to clear database records.');
    }
  };

  // Run Strategy Backtest Simulation
  const handleRunBacktest = async () => {
    setIsTesting(true);
    setTestSummary(null);
    setTestTrades([]);
    try {
      const res = await fetch('/api/database/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategyId: selectedStrategy,
          symbol: backtestSymbol,
          initialBalance,
          stake,
          martingaleMultiplier,
          maxMartingaleSteps
        })
      });
      const data = await res.json();
      if (res.ok) {
        setTestSummary(data.summary);
        setTestTrades(data.trades);
        showNotif('success', `Backtest complete! Profit: $${data.summary.totalProfit}`);
        addLog(`📊 [SQLite Backtester]: Completed backtest for ${selectedStrategy}. Profit: $${data.summary.totalProfit} | WinRate: ${data.summary.winRate}%`);
        fetchDbStatus();
        fetchHistory();
      } else {
        showNotif('error', data.error || 'Failed to execute strategy backtest.');
      }
    } catch (e) {
      showNotif('error', 'Network error during strategy simulation.');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div id="sqlite-backtester-container" className="space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 p-5 rounded-2xl bg-[#0b101d] border border-[#ffffff0a]">
        <div>
          <h1 className="text-xl font-bold font-sans text-slate-50 flex items-center gap-2">
            <Database className="text-[#00e5a0] animate-pulse" size={24} />
            <span>SQLite Backtesting & Database Center</span>
          </h1>
          <p className="text-xs text-[#8891b0] font-mono mt-1 leading-relaxed">
            Execute professional backtesting simulations on persistent, localized tick streams. Optimized via <code className="text-[#00e5a0]">better-sqlite3</code>.
          </p>
        </div>
        
        {/* Real-time sync toggler */}
        <div className="flex items-center gap-3 bg-[#111728] px-4 py-2.5 rounded-xl border border-[#ffffff0a] shrink-0">
          <input 
            type="checkbox" 
            id="sync-ticks-checkbox"
            checked={autoSaveTicks}
            onChange={(e) => {
              setAutoSaveTicks(e.target.checked);
              addLog(e.target.checked 
                ? "📥 [SQLite Pipeline]: Live tick streaming database hook connected." 
                : "📥 [SQLite Pipeline]: Live tick streaming database hook disconnected."
              );
            }}
            className="w-4 h-4 rounded text-[#00e5a0] bg-[#090d16] border-[#ffffff15] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#00e5a0]"
          />
          <label htmlFor="sync-ticks-checkbox" className="text-xs font-mono font-bold text-slate-300 cursor-pointer">
            Auto-Save Live Ticks to SQL
          </label>
        </div>
      </div>

      {/* NOTIFICATIONS CONTAINER */}
      {notification && (
        <div className={`p-4 rounded-xl flex items-start gap-3 border transition-all ${
          notification.type === 'success' 
            ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400' 
            : 'bg-rose-950/20 border-rose-500/20 text-rose-400'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 size={16} className="shrink-0 mt-0.5" /> : <AlertTriangle size={16} className="shrink-0 mt-0.5" />}
          <span className="text-xs font-mono leading-relaxed">{notification.message}</span>
        </div>
      )}

      {/* DATABASE STATUS TELEMETRY & DATA SEEDING */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* DB Telemetry Panel */}
        <div className="lg:col-span-5 bg-[#090d16] rounded-2xl border border-[#ffffff09] overflow-hidden flex flex-col justify-between">
          <div className="p-5 border-b border-[#ffffff05] bg-[#0c111e]/40 flex justify-between items-center">
            <h2 className="text-xs font-mono font-bold text-[#889dbe] uppercase tracking-wider flex items-center gap-1.5">
              <HardDrive size={14} className="text-[#00e5a0]" />
              <span>SQLite Persistence Engine</span>
            </h2>
            <button 
              onClick={fetchDbStatus}
              disabled={isLoadingStatus}
              className="p-1 rounded bg-[#111728] hover:bg-[#1a233d] border border-[#ffffff0a] text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <RefreshCw size={12} className={isLoadingStatus ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="p-5 space-y-4 flex-1">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[#0e1322] p-3 rounded-xl border border-[#ffffff04] text-center">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Tick Data</span>
                <span className="text-lg font-bold text-slate-100 font-mono tracking-tight block mt-1">
                  {dbStatus?.counts.ticks.toLocaleString() ?? '0'}
                </span>
              </div>
              <div className="bg-[#0e1322] p-3 rounded-xl border border-[#ffffff04] text-center">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Trades Log</span>
                <span className="text-lg font-bold text-slate-100 font-mono tracking-tight block mt-1">
                  {dbStatus?.counts.trades.toLocaleString() ?? '0'}
                </span>
              </div>
              <div className="bg-[#0e1322] p-3 rounded-xl border border-[#ffffff04] text-center">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Sessions</span>
                <span className="text-lg font-bold text-slate-100 font-mono tracking-tight block mt-1">
                  {dbStatus?.counts.sessions.toLocaleString() ?? '0'}
                </span>
              </div>
            </div>

            <div className="space-y-2 bg-[#0e1322]/55 p-3.5 rounded-xl border border-[#ffffff04]">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-slate-400">Connection Status:</span>
                <span className="text-[#00e5a0] font-bold">● ACTIVE</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono pt-1.5 border-t border-[#ffffff03]">
                <span className="text-slate-400">SQLite Engine:</span>
                <span className="text-indigo-400 font-bold">v3.42.0 (Native)</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono pt-1.5 border-t border-[#ffffff03]">
                <span className="text-slate-400">File Path:</span>
                <span className="text-slate-300 font-bold max-w-[150px] truncate" title={dbStatus?.dbPath}>
                  {dbStatus?.dbPath.split('/').pop() ?? 'local_bot.db'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Clear controls */}
          <div className="p-4 bg-[#0c111e]/20 border-t border-[#ffffff05] flex justify-between gap-2">
            <button 
              onClick={() => handleClear('ticks')}
              className="flex-1 py-1.5 rounded-lg bg-rose-950/10 hover:bg-rose-950/30 border border-rose-500/10 hover:border-rose-500/25 text-rose-400 text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
            >
              <Trash2 size={10} />
              <span>CLEAR TICKS</span>
            </button>
            <button 
              onClick={() => handleClear('all')}
              className="flex-1 py-1.5 rounded-lg bg-slate-800/25 hover:bg-slate-850 border border-slate-700/20 text-slate-400 text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
            >
              <Trash2 size={10} />
              <span>WIPE DB</span>
            </button>
          </div>
        </div>

        {/* Database Seeder Suite */}
        <div className="lg:col-span-7 bg-[#090d16] rounded-2xl border border-[#ffffff09] p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-mono font-bold text-[#889dbe] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Sliders size={14} className="text-indigo-400" />
              <span>Historical Tick Generator Suite</span>
            </h2>
            <p className="text-xs text-[#8891b0] font-mono leading-relaxed mb-4">
              To backtest strategies, SQLite requires historical spot data. Generate custom synthetic candle price paths mapping to specific volatility targets.
            </p>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Select Asset Symbol</label>
                <select 
                  value={seedSymbol}
                  onChange={(e) => setSeedSymbol(e.target.value)}
                  className="w-full text-xs font-mono bg-[#0e1322] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200 outline-none focus:border-[#00e5a0]/40"
                >
                  <option value="R_100">Volatility 100 Index</option>
                  <option value="R_10">Volatility 10 (1s) Index</option>
                  <option value="R_25">Volatility 25 (1s) Index</option>
                  <option value="R_50">Volatility 50 (1s) Index</option>
                  <option value="R_75">Volatility 75 Index</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Quantity of Ticks</label>
                <select 
                  value={seedCount}
                  onChange={(e) => setSeedCount(Number(e.target.value))}
                  className="w-full text-xs font-mono bg-[#0e1322] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200 outline-none focus:border-[#00e5a0]/40"
                >
                  <option value={1000}>1,000 spot ticks (Quick)</option>
                  <option value={2500}>2,500 spot ticks (Optimal)</option>
                  <option value={5000}>5,000 spot ticks (In-depth)</option>
                  <option value={10000}>10,000 spot ticks (Heavy)</option>
                </select>
              </div>
            </div>
          </div>

          <button 
            onClick={handleSeed}
            disabled={isSeeding}
            className="w-full py-3 bg-indigo-950/20 hover:bg-indigo-950/50 border border-indigo-500/20 text-indigo-400 hover:text-indigo-300 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {isSeeding ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>GENERATING SYNTHETIC DRIFT STREAM...</span>
              </>
            ) : (
              <>
                <RefreshCw size={14} />
                <span>SEED DATABASE WITH HISTORICAL SPOT TICKS</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* CORE WORKSPACE: BACKTEST RUNNER VS HISTORIES */}
      <div className="bg-[#090d16] rounded-2xl border border-[#ffffff09] overflow-hidden">
        
        {/* SUBTAB BAR */}
        <div className="flex border-b border-[#ffffff05] bg-[#0c111e]/30 px-4 pt-3 gap-2">
          <button 
            onClick={() => setActiveSubTab('run')}
            className={`px-4 py-2 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'run' 
                ? 'border-[#00e5a0] text-[#00e5a0]' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders size={12} />
            <span>RUN BACKTEST</span>
          </button>
          
          <button 
            onClick={() => setActiveSubTab('history')}
            className={`px-4 py-2 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'history' 
                ? 'border-[#00e5a0] text-[#00e5a0]' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock size={12} />
            <span>BACKTEST HISTORY</span>
          </button>

          <button 
            onClick={() => setActiveSubTab('trades')}
            className={`px-4 py-2 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'trades' 
                ? 'border-[#00e5a0] text-[#00e5a0]' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart4 size={12} />
            <span>SQL TRADE JOURNAL</span>
          </button>
        </div>

        {/* WORKSPACE PANELS */}
        <div className="p-6">
          
          {/* TAB 1: RUN BACKTEST PANEL */}
          {activeSubTab === 'run' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Backtest config parameter selectors */}
              <div className="lg:col-span-5 bg-[#0e1322]/40 rounded-xl p-5 border border-[#ffffff04] space-y-4">
                <h3 className="text-xs font-mono font-bold text-[#889dbe] uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-[#ffffff03]">
                  <Settings2 size={13} className="text-[#00e5a0]" />
                  <span>Simulation Variables</span>
                </h3>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Target Strategy</label>
                  <select 
                    value={selectedStrategy}
                    onChange={(e) => setSelectedStrategy(e.target.value)}
                    className="w-full text-xs font-mono bg-[#090d16] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200 outline-none focus:border-[#00e5a0]/40"
                  >
                    {STRATEGIES_REGISTRY.map(strat => (
                      <option key={strat.id} value={strat.id}>{strat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Backtest Symbol</label>
                  <select 
                    value={backtestSymbol}
                    onChange={(e) => setBacktestSymbol(e.target.value)}
                    className="w-full text-xs font-mono bg-[#090d16] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200 outline-none"
                  >
                    <option value="R_100">Volatility 100 Index</option>
                    <option value="R_10">Volatility 10 (1s) Index</option>
                    <option value="R_25">Volatility 25 (1s) Index</option>
                    <option value="R_50">Volatility 50 (1s) Index</option>
                    <option value="R_75">Volatility 75 Index</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 block mb-1">INITIAL CAPITAL ($)</label>
                    <input 
                      type="number" 
                      value={initialBalance}
                      onChange={(e) => setInitialBalance(Number(e.target.value))}
                      className="w-full text-xs font-mono bg-[#090d16] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 block mb-1">BASE STAKE ($)</label>
                    <input 
                      type="number" 
                      value={stake}
                      onChange={(e) => setStake(Number(e.target.value))}
                      className="w-full text-xs font-mono bg-[#090d16] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 block mb-1">MARTINGALE MULTIPLIER</label>
                    <input 
                      type="number" 
                      step="0.1"
                      value={martingaleMultiplier}
                      onChange={(e) => setMartingaleMultiplier(Number(e.target.value))}
                      className="w-full text-xs font-mono bg-[#090d16] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 block mb-1">MAX MARTINGALE STEPS</label>
                    <input 
                      type="number" 
                      value={maxMartingaleSteps}
                      onChange={(e) => setMaxMartingaleSteps(Number(e.target.value))}
                      className="w-full text-xs font-mono bg-[#090d16] border border-[#ffffff10] rounded-lg px-3 py-2 text-slate-200"
                    />
                  </div>
                </div>

                <button 
                  onClick={handleRunBacktest}
                  disabled={isTesting}
                  className="w-full py-3 bg-[#00e5a0] hover:bg-[#00c78b] text-[#05070e] font-sans font-black tracking-wider text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 shadow-lg shadow-[#00e5a0]/10"
                >
                  {isTesting ? (
                    <>
                      <RefreshCw size={14} className="animate-spin text-slate-950" />
                      <span>SIMULATING Algorithmic Trades...</span>
                    </>
                  ) : (
                    <>
                      <Play size={14} className="fill-current text-slate-950" />
                      <span>START ROBUST SQL BACKTEST</span>
                    </>
                  )}
                </button>
              </div>

              {/* Outcomes and analytics display */}
              <div className="lg:col-span-7 flex flex-col justify-between">
                {testSummary ? (
                  <div className="space-y-5">
                    
                    {/* Visual metrics cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-[#0e1322] p-3.5 rounded-xl border border-[#ffffff04]">
                        <span className="text-[9px] font-mono text-slate-400 block uppercase">Profit / Loss</span>
                        <span className={`text-base font-bold font-mono block mt-1 ${testSummary.totalProfit >= 0 ? 'text-[#00e5a0]' : 'text-rose-500'}`}>
                          {testSummary.totalProfit >= 0 ? '+' : ''}${testSummary.totalProfit.toFixed(2)}
                        </span>
                      </div>
                      <div className="bg-[#0e1322] p-3.5 rounded-xl border border-[#ffffff04]">
                        <span className="text-[9px] font-mono text-slate-400 block uppercase">Ending Capital</span>
                        <span className="text-base font-bold font-mono block mt-1 text-slate-100">
                          ${testSummary.finalBalance.toFixed(2)}
                        </span>
                      </div>
                      <div className="bg-[#0e1322] p-3.5 rounded-xl border border-[#ffffff04]">
                        <span className="text-[9px] font-mono text-slate-400 block uppercase">Win Rate</span>
                        <span className="text-base font-bold font-mono block mt-1 text-indigo-400">
                          {testSummary.winRate}%
                        </span>
                      </div>
                      <div className="bg-[#0e1322] p-3.5 rounded-xl border border-[#ffffff04]">
                        <span className="text-[9px] font-mono text-slate-400 block uppercase">Simulated Trades</span>
                        <span className="text-base font-bold font-mono block mt-1 text-slate-300">
                          {testSummary.totalTrades}
                        </span>
                      </div>
                    </div>

                    {/* Detailed transaction run list */}
                    <div className="bg-[#0e1322]/20 border border-[#ffffff04] rounded-xl overflow-hidden flex-1">
                      <div className="p-3 bg-[#0c111e]/40 border-b border-[#ffffff04] flex justify-between items-center">
                        <span className="text-[10px] font-mono font-bold text-slate-400">Trade Journals Execution (Last 50)</span>
                        <span className="text-[10px] font-mono text-[#00e5a0]">{testSummary.winCount} Wins / {testSummary.lossCount} Losses</span>
                      </div>

                      <div className="max-h-[220px] overflow-y-auto divide-y divide-[#ffffff03] text-xs font-mono">
                        {testTrades.map((trade, idx) => (
                          <div key={trade.id || idx} className="p-2.5 flex items-center justify-between hover:bg-[#ffffff01]">
                            <div className="flex items-center gap-2">
                              <span className={`w-1.5 h-1.5 rounded-full ${trade.outcome === 'WIN' ? 'bg-[#00e5a0]' : 'bg-rose-500'}`} />
                              <span className="text-slate-300 font-bold">{trade.type}</span>
                              <span className="text-slate-500 text-[10px]">{trade.symbol}</span>
                            </div>
                            <div className="flex items-center gap-4 text-right">
                              <div className="text-[10px]">
                                <span className="text-slate-500 block">Spot price</span>
                                <span className="text-slate-300">${trade.price}</span>
                              </div>
                              <div className="text-[10px]">
                                <span className="text-slate-500 block">Stake</span>
                                <span className="text-slate-300">${trade.amount}</span>
                              </div>
                              <div className="w-16">
                                <span className={`text-[10px] font-bold ${trade.outcome === 'WIN' ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                                  {trade.outcome === 'WIN' ? `+$${(trade.amount * (trade.profitPercent / 100)).toFixed(2)}` : `-$${trade.amount}`}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="h-full min-h-[280px] bg-[#0e1322]/15 border border-dashed border-[#ffffff0a] rounded-xl flex flex-col items-center justify-center text-center p-6">
                    <Sliders size={32} className="text-[#8891b0]/35 mb-2.5" />
                    <span className="text-xs font-mono font-bold text-slate-350">Configure parameters and hit Run Backtest above</span>
                    <p className="text-[10px] text-slate-500 max-w-sm mt-1.5">
                      The simulator scans spot ticks stored in the local SQLite file, checking entry criteria on sliding windows and storing transaction journals.
                    </p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: BACKTEST HISTORY LOG */}
          {activeSubTab === 'history' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-mono font-bold text-[#889dbe] uppercase tracking-wider block">Historical Runs Stored in SQLite</span>
                <button 
                  onClick={() => handleClear('sessions')}
                  className="px-2 py-1 bg-rose-950/10 hover:bg-rose-950/30 border border-rose-500/10 hover:border-rose-500/25 text-rose-400 text-[10px] font-mono font-bold transition-all cursor-pointer rounded flex items-center gap-1"
                >
                  <Trash2 size={10} />
                  <span>CLEAR SESSION LOG</span>
                </button>
              </div>

              {recentSessions.length > 0 ? (
                <div className="bg-[#0e1322]/20 border border-[#ffffff05] rounded-xl overflow-hidden text-xs font-mono">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-[#0c111e]/50 text-slate-400 uppercase text-[9px] tracking-wider border-b border-[#ffffff05]">
                        <th className="p-3">Session Identifier</th>
                        <th className="p-3">Target Strategy</th>
                        <th className="p-3">Initial Capital</th>
                        <th className="p-3">Ending Capital</th>
                        <th className="p-3">Net Profit</th>
                        <th className="p-3 text-right">Ratio (W/L)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ffffff03] text-slate-300">
                      {recentSessions.map((session) => (
                        <tr key={session.id} className="hover:bg-[#ffffff01]">
                          <td className="p-3 font-bold truncate max-w-[120px]" title={session.id}>
                            {session.id}
                          </td>
                          <td className="p-3 text-indigo-300">
                            {session.strategyId}
                          </td>
                          <td className="p-3">${session.initialBalance}</td>
                          <td className="p-3">${session.finalBalance?.toFixed(2)}</td>
                          <td className="p-3">
                            <span className={`font-bold ${session.totalProfit >= 0 ? 'text-[#00e5a0]' : 'text-rose-500'}`}>
                              {session.totalProfit >= 0 ? '+' : ''}${session.totalProfit.toFixed(2)}
                            </span>
                          </td>
                          <td className="p-3 text-right text-slate-400">
                            <span className="text-emerald-400 font-bold">{session.winCount}W</span> / <span className="text-rose-400 font-bold">{session.lossCount}L</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-[#0e1322]/10 border border-dashed border-[#ffffff0a] rounded-xl p-8 text-center text-slate-500 font-mono text-xs">
                  No historical backtest sessions stored in local SQLite database yet.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: COMPLETE TRADE JOURNAL */}
          {activeSubTab === 'trades' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-mono font-bold text-[#889dbe] uppercase tracking-wider block">Full SQLite Trade Database (All Sessions)</span>
                <button 
                  onClick={() => handleClear('trades')}
                  className="px-2 py-1 bg-rose-950/10 hover:bg-rose-950/30 border border-rose-500/10 hover:border-rose-500/25 text-rose-400 text-[10px] font-mono font-bold transition-all cursor-pointer rounded flex items-center gap-1"
                >
                  <Trash2 size={10} />
                  <span>CLEAR TRADES LOG</span>
                </button>
              </div>

              {recentDbTrades.length > 0 ? (
                <div className="bg-[#0e1322]/20 border border-[#ffffff05] rounded-xl overflow-hidden text-xs font-mono">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-[#0c111e]/50 text-slate-400 uppercase text-[9px] tracking-wider border-b border-[#ffffff05]">
                        <th className="p-3">Trade Ref ID</th>
                        <th className="p-3">Symbol</th>
                        <th className="p-3">Prediction</th>
                        <th className="p-3">Staked Amount</th>
                        <th className="p-3">Spot Price</th>
                        <th className="p-3">Outcome</th>
                        <th className="p-3 text-right">Strategy Identifier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ffffff03] text-slate-300">
                      {recentDbTrades.map((trade) => (
                        <tr key={trade.id} className="hover:bg-[#ffffff01]">
                          <td className="p-3 font-bold truncate max-w-[120px]" title={trade.id}>
                            {trade.id}
                          </td>
                          <td className="p-3 text-slate-400">{trade.symbol}</td>
                          <td className="p-3 text-slate-300">{trade.type}</td>
                          <td className="p-3 text-slate-300">${trade.amount}</td>
                          <td className="p-3 text-slate-300">${trade.price}</td>
                          <td className="p-3">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                              trade.outcome === 'WIN' 
                                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border border-[#00e5a0]/20' 
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}>
                              {trade.outcome}
                            </span>
                          </td>
                          <td className="p-3 text-right text-indigo-300 max-w-[150px] truncate" title={trade.strategyId}>
                            {trade.strategyId}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-[#0e1322]/10 border border-dashed border-[#ffffff0a] rounded-xl p-8 text-center text-slate-500 font-mono text-xs">
                  No individual trade outcomes stored in SQLite yet. Seed and run backtests or stream trades to populate!
                </div>
              )}
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
