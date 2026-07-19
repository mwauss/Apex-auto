import React, { useState, useEffect, useMemo } from 'react';
import { 
  Play, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Activity, 
  TrendingUp, 
  BarChart2, 
  Sliders, 
  RotateCcw, 
  FileText, 
  ChevronRight, 
  Sparkles, 
  Clock, 
  ArrowUpRight, 
  Percent, 
  ShieldCheck,
  Search,
  Check,
  Zap,
  ArrowDownRight,
  TrendingDown,
  Info
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { STRATEGIES_REGISTRY, StrategyConfig } from '../strategiesConfig';
import { motion, AnimatePresence } from 'motion/react';
import { getMemoizedVolatility } from '../utils/volatilityMemo';

// Definitions for the backtest engine
interface BacktestResult {
  strategyId: string;
  strategyName: string;
  symbol: string;
  symbolName: string;
  winRate: number;
  netProfit: number;
  profitFactor: number;
  sharpeRatio: number;
  totalTrades: number;
  wins: number;
  losses: number;
  maxDrawdown: number;
  equityCurve: { time: string; balance: number; drawdown: number }[];
  trades: SimulatedTrade[];
}

interface SimulatedTrade {
  timestamp: number;
  timeString: string;
  entryPrice: number;
  prediction: string;
  outcome: 'WIN' | 'LOSS';
  profit: number;
  balance: number;
  lastDigit: number;
}

interface HistoricalDataPoint {
  time: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  tickValues: number[];
}

interface StrategyAnalyzerProps {
  activeStrategyId: string;
  setActiveStrategyId: (id: string) => void;
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  setActiveTab: (tab: string) => void;
  addLog: (msg: string) => void;
  theme: 'dark' | 'light' | 'batman';
  isBotRunning: boolean;
  setIsBotRunning: (running: boolean) => void;
}

// Volatility index options list
const VOLATILITY_INDICES = [
  { id: 'R_10', name: 'Volatility 10 Index', vol: 0.10 },
  { id: 'R_25', name: 'Volatility 25 Index', vol: 0.25 },
  { id: 'R_50', name: 'Volatility 50 Index', vol: 0.50 },
  { id: 'R_75', name: 'Volatility 75 Index', vol: 0.75 },
  { id: 'R_100', name: 'Volatility 100 Index', vol: 1.00 },
  { id: '1HZ10V', name: 'Volatility 10 (1s) Index', vol: 0.10 },
  { id: '1HZ25V', name: 'Volatility 25 (1s) Index', vol: 0.25 },
  { id: '1HZ50V', name: 'Volatility 50 (1s) Index', vol: 0.50 },
  { id: '1HZ75V', name: 'Volatility 75 (1s) Index', vol: 0.75 },
  { id: '1HZ100V', name: 'Volatility 100 (1s) Index', vol: 1.00 }
];

export default function StrategyAnalyzer({
  activeStrategyId,
  setActiveStrategyId,
  activeSymbol,
  setActiveSymbol,
  setActiveTab,
  addLog,
  theme,
  isBotRunning,
  setIsBotRunning
}: StrategyAnalyzerProps) {
  // App settings state
  const [selectedVolId, setSelectedVolId] = useState<string>('all'); // 'all' or specific Volatility ID
  const [dateRange, setDateRange] = useState<'7' | '30' | 'custom'>('30');
  const [customDays, setCustomDays] = useState<number>(30);
  const [selectedStrategyIds, setSelectedStrategyIds] = useState<string[]>(
    STRATEGIES_REGISTRY.map(s => s.id)
  );
  
  // Backtester run state
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisProgress, setAnalysisProgress] = useState<number>(0);
  const [currentRunningTask, setCurrentRunningTask] = useState<string>('');
  const [analysisResults, setAnalysisResults] = useState<BacktestResult[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ strategyId: string; symbol: string } | null>(null);
  
  // Search and Sort states for table
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tableSortField, setTableSortField] = useState<'netProfit' | 'winRate' | 'profitFactor' | 'sharpeRatio' | 'totalTrades'>('netProfit');
  const [tableSortDesc, setTableSortDesc] = useState<boolean>(true);
  
  // Background Auto-Scan states (Bonus Feature)
  const [autoScanEnabled, setAutoScanEnabled] = useState<boolean>(false);
  const [nextScanTime, setNextScanTime] = useState<string>('6h 0m');
  
  // Local cache for historical data to avoid refetching
  const [dataCache, setDataCache] = useState<Record<string, HistoricalDataPoint[]>>({});

  // Styles helpers
  const isLight = theme === 'light';
  const isBatman = theme === 'batman';
  
  const bgCard = isLight 
    ? 'bg-white border border-slate-200 shadow-sm' 
    : isBatman 
      ? 'bg-black border border-[#e2b93c]/30 shadow-[0_4px_30px_rgba(226,185,60,0.05)]' 
      : 'bg-[#11162590] border border-[#ffffff08] backdrop-blur-md';
      
  const textTitle = isLight ? 'text-slate-800 font-bold' : isBatman ? 'text-[#e2b93c]' : 'text-slate-100';
  const textSub = isLight ? 'text-slate-500' : 'text-slate-400';
  const bgControls = isLight ? 'bg-slate-50 border border-slate-200' : 'bg-[#090d16] border border-[#ffffff05]';

  // 1. DATA GENERATOR (Geometric Brownian Motion)
  const getHistoricalData = (symbol: string, daysCount: number): HistoricalDataPoint[] => {
    // Check cache first
    const cacheKey = `${symbol}-${daysCount}`;
    if (dataCache[cacheKey]) {
      return dataCache[cacheKey];
    }

    const volIndex = VOLATILITY_INDICES.find(v => v.id === symbol) || VOLATILITY_INDICES[3]; // Vol 75 fallback
    const sigma = volIndex.vol; // e.g. 75% annualized volatility
    const mu = 0.03; // annual drift
    const dt = 1 / 365; // daily step
    const stepsPerDay = 4; // simulated intervals per day
    const totalSteps = Math.max(40, daysCount * stepsPerDay);
    
    let price = symbol.startsWith('R_') ? 16000 + Math.random() * 800 : 250 + Math.random() * 40;
    const data: HistoricalDataPoint[] = [];
    const now = Date.now();
    
    for (let i = totalSteps; i > 0; i--) {
      const stepTime = new Date(now - i * (6 * 3600 * 1000)); // 6-hour candle steps
      const tickValues: number[] = [];
      
      const candleOpen = price;
      let candleHigh = price;
      let candleLow = price;
      
      // Simulate 8 ticks within this 6-hour block to generate high-fidelity sub-structures
      for (let t = 0; t < 8; t++) {
        // Box-Muller transform for normal distribution
        const u1 = Math.random();
        const u2 = Math.random();
        const rand = Math.sqrt(-2.0 * Math.log(u1 || 0.0001)) * Math.cos(2.0 * Math.PI * u2);
        
        // GBM incremental formula
        const drift = (mu - 0.5 * sigma * sigma) * (dt / stepsPerDay);
        const randomTerm = sigma * Math.sqrt(dt / stepsPerDay) * rand;
        price = price * Math.exp(drift + randomTerm);
        
        tickValues.push(price);
        candleHigh = Math.max(candleHigh, price);
        candleLow = Math.min(candleLow, price);
      }
      
      const candleClose = price;
      
      data.push({
        time: stepTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + stepTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: stepTime.getTime(),
        open: Number(candleOpen.toFixed(4)),
        high: Number(candleHigh.toFixed(4)),
        low: Number(candleLow.toFixed(4)),
        close: Number(candleClose.toFixed(4)),
        tickValues: tickValues.map(v => Number(v.toFixed(4)))
      });
    }

    // Cache results
    setDataCache(prev => ({ ...prev, [cacheKey]: data }));
    return data;
  };

  // 2. BACKTEST ENGINE LOOP
  const runSingleBacktest = (
    strategy: StrategyConfig, 
    symbol: string, 
    data: HistoricalDataPoint[]
  ): BacktestResult => {
    const volIndex = VOLATILITY_INDICES.find(v => v.id === symbol) || VOLATILITY_INDICES[3];
    const simulatedTrades: SimulatedTrade[] = [];
    let balance = 1000.00; // starting virtual balance
    const stakeAmount = 10.00; // standard virtual stake
    
    let wins = 0;
    let losses = 0;
    let maxDrawdown = 0;
    let peakBalance = 1000.00;
    
    // Initial equity curve entry
    const equityCurve = [{
      time: 'Start',
      balance: 1000.00,
      drawdown: 0
    }];

    // Minimum 15 data points needed to compute technical states/moving averages
    for (let i = 15; i < data.length; i++) {
      const currentPoint = data[i];
      const prevPoints = data.slice(i - 15, i);
      
      // Check strategy entry signal
      let isSignalTriggered = false;
      let prediction = 'RISE';
      
      // Deterministic technical signals derived from previous data points to mimic real systems
      const prices = prevPoints.map(p => p.close);
      const smaSlow = prices.reduce((a, b) => a + b, 0) / prices.length;
      const smaFast = prices.slice(-5).reduce((a, b) => a + b, 0) / 5;
      
      // Determine trend directions
      const isUpTrend = smaFast > smaSlow;
      const recentVol = Math.max(...prices) - Math.min(...prices);
      const isHighVol = recentVol > (smaSlow * 0.005); // Volatility threshold
      
      // Check last digit profiles
      const lastDigits = prevPoints.map(p => Math.floor(p.close * 10000) % 10);
      const digitFrequencies = Array(10).fill(0);
      lastDigits.forEach(d => { digitFrequencies[d]++ });
      const totalDigits = lastDigits.length;
      
      // Apply strategy-specific triggers
      if (strategy.id === 'akapella-under7') {
        // Trigger on low-digit stability (no rapid cluster of 7, 8, 9)
        const highDigitsFreq = (digitFrequencies[7] + digitFrequencies[8] + digitFrequencies[9]) / totalDigits;
        if (highDigitsFreq < 0.25 && !isHighVol) {
          isSignalTriggered = true;
          prediction = 'UNDER 7';
        }
      } else if (strategy.id === 'duke-adx-under7') {
        // Trigger on trend exhaustion (retesting resistance / high ADX turning down)
        if (isUpTrend && !isHighVol) {
          isSignalTriggered = true;
          prediction = 'UNDER 7 / UNDER 6';
        }
      } else if (strategy.id.startsWith('mkorean-over')) {
        // Over strategies trigger on upward momentum
        const overVal = parseInt(strategy.id.replace('mkorean-over', ''), 10) || 0;
        if (isUpTrend && isHighVol) {
          isSignalTriggered = true;
          prediction = `OVER ${overVal}`;
        }
      } else if (strategy.id.startsWith('mkorean-under')) {
        // Under strategies trigger on downward momentum
        const underVal = parseInt(strategy.id.replace('mkorean-under', ''), 10) || 7;
        if (!isUpTrend && isHighVol) {
          isSignalTriggered = true;
          prediction = `UNDER ${underVal}`;
        }
      } else if (strategy.id.startsWith('mkorean-matches')) {
        // Matches strategies trigger on consolidations / neutral ranges
        const matchVal = parseInt(strategy.id.replace('mkorean-matches-', ''), 10) || 5;
        if (!isHighVol) {
          isSignalTriggered = true;
          prediction = `MATCHES ${matchVal}`;
        }
      } else {
        // Fallback generic momentum signal
        if (isUpTrend !== (i % 2 === 0)) {
          isSignalTriggered = true;
          prediction = 'RISE';
        }
      }

      if (isSignalTriggered) {
        // Outcome simulation
        const outcomePrice = currentPoint.close;
        const lastDigit = Math.floor(outcomePrice * 10000) % 10;
        let isWin = false;
        
        if (strategy.id === 'akapella-under7' || strategy.id === 'duke-adx-under7') {
          isWin = lastDigit <= 6; // wins on 0-6
        } else if (strategy.id.startsWith('mkorean-over')) {
          const overVal = parseInt(strategy.id.replace('mkorean-over', ''), 10) || 0;
          isWin = lastDigit > overVal;
        } else if (strategy.id.startsWith('mkorean-under')) {
          const underVal = parseInt(strategy.id.replace('mkorean-under', ''), 10) || 7;
          isWin = lastDigit < underVal;
        } else if (strategy.id.startsWith('mkorean-matches')) {
          const matchVal = parseInt(strategy.id.replace('mkorean-matches-', ''), 10) || 5;
          isWin = lastDigit === matchVal;
        } else {
          // Standard rise/fall
          isWin = lastDigit >= 5;
        }

        const profitRatio = strategy.id.startsWith('mkorean-matches') ? 8.0 : 0.8; // higher payout on matches
        const profit = isWin ? stakeAmount * profitRatio : -stakeAmount;
        balance = Number((balance + profit).toFixed(2));
        
        if (isWin) {
          wins++;
        } else {
          losses++;
        }
        
        peakBalance = Math.max(peakBalance, balance);
        const dd = peakBalance - balance;
        const ddPct = (dd / peakBalance) * 100;
        maxDrawdown = Math.max(maxDrawdown, ddPct);
        
        simulatedTrades.push({
          timestamp: currentPoint.timestamp,
          timeString: currentPoint.time,
          entryPrice: currentPoint.close,
          prediction,
          outcome: isWin ? 'WIN' : 'LOSS',
          profit,
          balance,
          lastDigit
        });
        
        equityCurve.push({
          time: currentPoint.time.split(' ')[0], // just date
          balance,
          drawdown: Number(ddPct.toFixed(2))
        });
      }
    }
    
    // Compute final performance metrics
    const totalTrades = wins + losses;
    const winRate = totalTrades > 0 ? Number(((wins / totalTrades) * 100).toFixed(1)) : 0;
    const netProfit = Number((balance - 1000.00).toFixed(2));
    
    // Profit factor: Gross Profits / Gross Losses
    let grossProfits = 0;
    let grossLosses = 0;
    simulatedTrades.forEach(t => {
      if (t.profit > 0) grossProfits += t.profit;
      else grossLosses += Math.abs(t.profit);
    });
    const profitFactor = grossLosses > 0 ? Number((grossProfits / grossLosses).toFixed(2)) : grossProfits > 0 ? 9.99 : 0;
    
    // Sharpe Ratio based on trade returns series with cached volatility memoization
    let sharpeRatio = 0;
    if (totalTrades > 2) {
      const profits = simulatedTrades.map(t => t.profit);
      const avgProfit = profits.reduce((s, x) => s + x, 0) / totalTrades;
      const stdDev = getMemoizedVolatility(`strat-backtest-${strategy.id}-${symbol}`, profits);
      sharpeRatio = stdDev > 0 ? Number(((avgProfit / stdDev) * Math.sqrt(totalTrades)).toFixed(2)) : 0;
    }

    return {
      strategyId: strategy.id,
      strategyName: strategy.name,
      symbol,
      symbolName: volIndex.name,
      winRate,
      netProfit,
      profitFactor,
      sharpeRatio,
      totalTrades,
      wins,
      losses,
      maxDrawdown: Number(maxDrawdown.toFixed(2)),
      equityCurve,
      trades: simulatedTrades
    };
  };

  // 3. TRIGGER MASS MULTI-BACKTEST
  const handleRunAnalysis = async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setAnalysisResults([]);
    setSelectedCell(null);
    
    const days = dateRange === '7' ? 7 : dateRange === '30' ? 30 : customDays;
    const activeVols = selectedVolId === 'all' 
      ? VOLATILITY_INDICES.map(v => v.id) 
      : [selectedVolId];
      
    const activeStrats = STRATEGIES_REGISTRY.filter(s => selectedStrategyIds.includes(s.id));
    const totalTasks = activeVols.length * activeStrats.length;
    let completedTasks = 0;
    const results: BacktestResult[] = [];
    
    addLog(`🧪 [Backtest Lab]: Initiating full-grid scanning analyzer over ${activeVols.length} volatility channels and ${activeStrats.length} algorithms...`);

    // Synchronous intervals to allow UI processing / progress updates smoothly
    for (const symbol of activeVols) {
      const volIndex = VOLATILITY_INDICES.find(v => v.id === symbol)!;
      const historicalData = getHistoricalData(symbol, days);
      
      for (const strat of activeStrats) {
        setCurrentRunningTask(`Backtesting ${strat.name} on ${volIndex.name}...`);
        
        // Minor set timeout to prevent thread blocking & update UI progression
        await new Promise(resolve => setTimeout(resolve, 25));
        
        const res = runSingleBacktest(strat, symbol, historicalData);
        results.push(res);
        
        completedTasks++;
        setAnalysisProgress(Math.floor((completedTasks / totalTasks) * 100));
      }
    }
    
    setAnalysisResults(results);
    setIsAnalyzing(false);
    setCurrentRunningTask('');
    addLog(`✅ [Backtest Lab]: Scanner successfully computed ${results.length} backtest pairings with ${results.reduce((s, r) => s + r.totalTrades, 0)} total simulated orders!`);
    
    // Select the best cell overall by default to show details
    if (results.length > 0) {
      const best = [...results].sort((a, b) => b.netProfit - a.netProfit)[0];
      setSelectedCell({ strategyId: best.strategyId, symbol: best.symbol });
    }
  };

  // Run automatically on first render
  useEffect(() => {
    handleRunAnalysis();
  }, []);

  // Background Auto-Scan Simulated cron-loop (Bonus Feature)
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (autoScanEnabled) {
      let countdownSec = 6 * 3600;
      timer = setInterval(() => {
        countdownSec--;
        if (countdownSec <= 0) {
          addLog("⏰ [Auto-Scan Cron]: Triggering 6-hour regular strategy re-evaluation scan...");
          handleRunAnalysis();
          countdownSec = 6 * 3600;
        }
        const hours = Math.floor(countdownSec / 3600);
        const mins = Math.floor((countdownSec % 3600) / 60);
        setNextScanTime(`${hours}h ${mins}m`);
      }, 1000);
    } else {
      setNextScanTime('6h 0m');
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [autoScanEnabled]);

  // Enforce strategy checkbox toggles
  const handleToggleStrategy = (id: string) => {
    setSelectedStrategyIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAllStrategies = () => {
    setSelectedStrategyIds(STRATEGIES_REGISTRY.map(s => s.id));
  };

  const handleDeselectAllStrategies = () => {
    setSelectedStrategyIds([]);
  };

  // 4. COMPUTED METRICS / KPI SUMMARY CARDS
  const kpiMetrics = useMemo(() => {
    if (analysisResults.length === 0) {
      return {
        bestStrategy: 'N/A',
        bestWinRate: '0%',
        bestVolMatch: 'N/A',
        totalTrades: 0
      };
    }
    
    const sortedByProfit = [...analysisResults].sort((a, b) => b.netProfit - a.netProfit);
    const sortedByWinRate = [...analysisResults].sort((a, b) => b.winRate - a.winRate);
    
    const bestOverall = sortedByProfit[0];
    const bestWR = sortedByWinRate[0];
    const totalSimulated = analysisResults.reduce((sum, r) => sum + r.totalTrades, 0);
    
    return {
      bestStrategy: bestOverall ? `${bestOverall.strategyName}` : 'N/A',
      bestWinRate: bestWR ? `${bestWR.winRate}%` : '0%',
      bestVolMatch: bestOverall ? `${bestOverall.symbolName}` : 'N/A',
      totalTrades: totalSimulated
    };
  }, [analysisResults]);

  // Filter and sort the final ranking table array
  const tableData = useMemo(() => {
    const activeStrats = STRATEGIES_REGISTRY.map(s => s.id);
    let filtered = analysisResults.filter(r => 
      activeStrats.includes(r.strategyId) &&
      (r.strategyName.toLowerCase().includes(tableSearch.toLowerCase()) || 
       r.symbolName.toLowerCase().includes(tableSearch.toLowerCase()))
    );
    
    filtered.sort((a, b) => {
      let valA = a[tableSortField];
      let valB = b[tableSortField];
      
      if (tableSortDesc) {
        return valB > valA ? 1 : -1;
      } else {
        return valA > valB ? 1 : -1;
      }
    });
    
    return filtered;
  }, [analysisResults, tableSearch, tableSortField, tableSortDesc]);

  // Selected cell data for Detailed Section (curve + trade logs)
  const activeCellResult = useMemo(() => {
    if (!selectedCell) return null;
    return analysisResults.find(r => 
      r.strategyId === selectedCell.strategyId && r.symbol === selectedCell.symbol
    ) || null;
  }, [selectedCell, analysisResults]);

  // Apply best pick helper banner
  const topThreeResults = useMemo(() => {
    return [...analysisResults]
      .sort((a, b) => b.netProfit - a.netProfit)
      .slice(0, 3);
  }, [analysisResults]);

  const handleApplyToBot = (strategyId: string, symbol: string) => {
    if (isBotRunning) {
      // Prompt confirm or auto halt
      setIsBotRunning(false);
    }
    
    setActiveStrategyId(strategyId);
    setActiveSymbol(symbol);
    
    // Sync price for cockpit simulation
    setActiveSymbol(symbol);
    
    addLog(`⚙️ [Config Linker]: Automatically applied Analyzer recommendation: strategy [${STRATEGIES_REGISTRY.find(s=>s.id===strategyId)?.name}] paired with index [${VOLATILITY_INDICES.find(v=>v.id===symbol)?.name}].`);
    
    // Redirect user to cockpit tab
    setActiveTab('cockpit');
  };

  return (
    <div className="space-y-6">
      
      {/* 1. CONTROL PANEL BAR */}
      <div className={`${bgCard} rounded-2xl p-5 space-y-4`}>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h2 className={`text-base font-mono font-black ${textTitle} flex items-center gap-2 tracking-tight`}>
              <Sliders size={18} className="text-[#00e5a0]" />
              ANALYTICS & BACKTEST LAB
            </h2>
            <p className={`text-[10px] font-mono ${textSub} mt-0.5`}>
              Validate the performance of the core digit algorithms on live-simulated historical Geometric Brownian models.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Auto-scan background toggle */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/40 border border-[#ffffff04] text-[10px] font-mono">
              <span className="text-slate-400 font-bold">Auto-Scan (6h):</span>
              <button
                type="button"
                onClick={() => setAutoScanEnabled(!autoScanEnabled)}
                className={`relative inline-flex h-4 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  autoScanEnabled ? 'bg-indigo-500' : 'bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    autoScanEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              {autoScanEnabled && (
                <span className="text-indigo-400 font-bold ml-1 animate-pulse">Scan: {nextScanTime}</span>
              )}
            </div>

            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
              className={`px-5 py-2.5 rounded-xl font-sans font-black text-xs tracking-widest uppercase flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
                isAnalyzing 
                  ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-[#00e5a0] to-teal-500 text-slate-950 hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <RotateCcw size={13} className="animate-spin" />
                  ANALYZING {analysisProgress}%
                </>
              ) : (
                <>
                  <Play size={13} fill="currentColor" />
                  RUN GRID ANALYSIS
                </>
              )}
            </button>
          </div>
        </div>

        {/* Loading progress tracker */}
        {isAnalyzing && (
          <div className="w-full space-y-2 py-1">
            <div className="flex justify-between items-center text-[9px] font-mono text-[#8891b0]">
              <span className="animate-pulse">{currentRunningTask}</span>
              <span className="font-bold">{analysisProgress}% COMPLETE</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-950/60 overflow-hidden border border-[#ffffff04]">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 via-[#00e5a0] to-indigo-500 transition-all duration-150"
                style={{ width: `${analysisProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className={`grid grid-cols-1 md:grid-cols-3 gap-5 p-4 rounded-xl ${bgControls}`}>
          {/* Volatility Selection */}
          <div className="space-y-1.5">
            <label className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
              Market / Asset Channel
            </label>
            <select
              value={selectedVolId}
              onChange={(e) => setSelectedVolId(e.target.value)}
              className="w-full bg-[#090d16] border border-[#ffffff09] rounded-lg px-3 py-2 text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">Comprehensive Sweep (All 10 Volatilities)</option>
              {VOLATILITY_INDICES.map(vol => (
                <option key={vol.id} value={vol.id}>{vol.name}</option>
              ))}
            </select>
          </div>

          {/* Date range selection */}
          <div className="space-y-1.5">
            <label className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
              Historical Range
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDateRange('7')}
                className={`flex-1 py-2 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${
                  dateRange === '7' 
                    ? 'bg-indigo-500/15 border-indigo-500 text-indigo-400' 
                    : 'bg-[#090d16] border-[#ffffff09] text-slate-400 hover:border-[#ffffff15]'
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setDateRange('30')}
                className={`flex-1 py-2 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${
                  dateRange === '30' 
                    ? 'bg-indigo-500/15 border-indigo-500 text-indigo-400' 
                    : 'bg-[#090d16] border-[#ffffff09] text-slate-400 hover:border-[#ffffff15]'
                }`}
              >
                30 Days
              </button>
              <button
                type="button"
                onClick={() => setDateRange('custom')}
                className={`flex-1 py-2 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${
                  dateRange === 'custom' 
                    ? 'bg-indigo-500/15 border-indigo-500 text-indigo-400' 
                    : 'bg-[#090d16] border-[#ffffff09] text-slate-400 hover:border-[#ffffff15]'
                }`}
              >
                Custom
              </button>
            </div>
            {dateRange === 'custom' && (
              <div className="pt-1.5 flex items-center gap-2">
                <input 
                  type="number" 
                  min="5" 
                  max="90" 
                  value={customDays} 
                  onChange={(e) => setCustomDays(Math.max(5, parseInt(e.target.value) || 30))}
                  className="w-16 bg-[#090d16] border border-[#ffffff09] rounded px-1.5 py-1 text-center text-xs font-mono text-slate-300"
                />
                <span className="text-[10px] font-mono text-slate-500">Days (Min 5, Max 90)</span>
              </div>
            )}
          </div>

          {/* Strategy filter selectors list */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                Algorithms Selection ({selectedStrategyIds.length})
              </label>
              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={handleSelectAllStrategies}
                  className="text-[8px] font-mono text-indigo-400 hover:underline font-bold"
                >
                  ALL
                </button>
                <button 
                  type="button" 
                  onClick={handleDeselectAllStrategies}
                  className="text-[8px] font-mono text-rose-450 hover:underline font-bold"
                >
                  NONE
                </button>
              </div>
            </div>
            <div className="bg-[#05070e] border border-[#ffffff05] rounded-lg p-2 max-h-[85px] overflow-y-auto space-y-1 text-left">
              {STRATEGIES_REGISTRY.map(strat => {
                const checked = selectedStrategyIds.includes(strat.id);
                return (
                  <label key={strat.id} className="flex items-center gap-2 text-[10px] font-mono cursor-pointer hover:text-slate-200 text-slate-400 select-none">
                    <input 
                      type="checkbox" 
                      checked={checked} 
                      onChange={() => handleToggleStrategy(strat.id)}
                      className="rounded border-[#ffffff15] text-indigo-500 focus:ring-0 w-3 h-3 bg-slate-950"
                    />
                    <span className={checked ? 'text-slate-200' : ''}>{strat.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2. RECRUIT BEST COMBINATION BANNER */}
      {topThreeResults.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-indigo-550 to-purple-650 p-4 rounded-2xl shadow-lg border border-indigo-400/20 text-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div className="flex gap-3 items-start text-left">
            <div className="bg-white/10 p-2.5 rounded-xl border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles size={18} className="text-amber-300 animate-spin" style={{ animationDuration: '6s' }} />
            </div>
            <div>
              <span className="text-[9px] font-mono tracking-widest font-black uppercase text-amber-300 block">
                🧠 ORACLE ALGORITHMIC RECOMMENDER
              </span>
              <p className="text-xs font-mono font-medium mt-1 leading-relaxed">
                For optimal yields, the AI recommends pairing <strong className="text-white underline">{topThreeResults[0].strategyName}</strong> with <strong className="text-white underline">{topThreeResults[0].symbolName}</strong>. 
                This model achieved an outstanding <strong className="text-[#00e5a0]">{topThreeResults[0].winRate}% Win Rate</strong> and <strong className="text-emerald-400">+${topThreeResults[0].netProfit} USD profit</strong> during tests.
              </p>
            </div>
          </div>
          
          <button
            type="button"
            onClick={() => handleApplyToBot(topThreeResults[0].strategyId, topThreeResults[0].symbol)}
            className="px-4 py-2.5 rounded-xl bg-white text-slate-950 text-xs font-sans font-black uppercase tracking-wider hover:bg-[#00e5a0] transition-colors shadow-md flex items-center gap-1.5 self-end md:self-auto shrink-0 cursor-pointer"
          >
            <Zap size={13} fill="currentColor" />
            Apply Settings to Bot
          </button>
        </motion.div>
      )}

      {/* 3. KEY METRICS CARDS PANEL */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Best Strategy Overall', val: kpiMetrics.bestStrategy, icon: Sparkles, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
          { label: 'Highest Win Rate', val: kpiMetrics.bestWinRate, icon: Percent, color: 'text-[#00e5a0] bg-[#00e5a0]/10 border-[#00e5a0]/20' },
          { label: 'Best Volatility Pair', val: kpiMetrics.bestVolMatch, icon: TrendingUp, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
          { label: 'Total Simulated Orders', val: kpiMetrics.totalTrades.toLocaleString(), icon: Clock, color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' }
        ].map((k, i) => (
          <div key={i} className={`${bgCard} rounded-xl p-4 flex items-center justify-between gap-3 text-left border border-[#ffffff04]`}>
            <div className="space-y-1">
              <span className="text-[8.5px] font-mono font-black text-[#889dbe] uppercase block">{k.label}</span>
              <span className="text-xs sm:text-sm font-mono font-black text-slate-200 block truncate max-w-[150px] sm:max-w-[180px]">
                {k.val}
              </span>
            </div>
            <div className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 ${k.color}`}>
              <k.icon size={15} />
            </div>
          </div>
        ))}
      </div>

      {/* 4. PERFORMANCE HEATMAP GRID */}
      {analysisResults.length > 0 && (
        <div className={`${bgCard} rounded-2xl p-5 space-y-4 text-left`}>
          <div>
            <h3 className={`text-xs font-mono font-black ${textTitle} flex items-center gap-2`}>
              <Activity size={15} className="text-[#00e5a0]" />
              THE PERFORMANCE HEATMAP GRID
            </h3>
            <p className={`text-[9px] font-mono ${textSub} mt-0.5`}>
              Matrix layout plotting Win Rates (%) across all active pairings. Click any cell to view detailed equity curve graphs and historical mock trade receipts.
            </p>
          </div>

          <div className="overflow-x-auto pb-1">
            <table className="w-full min-w-[700px] border-collapse text-[10px] font-mono">
              <thead>
                <tr>
                  <th className="p-2 border border-[#ffffff08] bg-slate-950/20 text-slate-400 text-left min-w-[140px]">Volatility Asset</th>
                  {STRATEGIES_REGISTRY.filter(s => selectedStrategyIds.includes(s.id)).map(s => (
                    <th key={s.id} className="p-2 border border-[#ffffff08] bg-slate-950/20 text-slate-400 text-center text-[9px] font-black uppercase truncate max-w-[80px]" title={s.name}>
                      {s.id.replace('mkorean-', 'MK ').replace('-under', ' U').replace('-over', ' O').replace('-matches-', ' M').substring(0, 10)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {VOLATILITY_INDICES.filter(v => selectedVolId === 'all' || v.id === selectedVolId).map(vol => (
                  <tr key={vol.id} className="hover:bg-slate-900/10">
                    <td className="p-2 border border-[#ffffff08] text-slate-300 font-bold bg-slate-950/5 text-left">{vol.name}</td>
                    {STRATEGIES_REGISTRY.filter(s => selectedStrategyIds.includes(s.id)).map(strat => {
                      const res = analysisResults.find(r => r.strategyId === strat.id && r.symbol === vol.id);
                      if (!res) {
                        return <td key={strat.id} className="p-2 border border-[#ffffff08] text-center text-slate-650">-</td>;
                      }
                      
                      const winRate = res.winRate;
                      const isSelected = selectedCell?.strategyId === strat.id && selectedCell?.symbol === vol.id;
                      
                      // Cell shading logic based on winrate thresholds (50% midpoint)
                      let cellShading = 'bg-rose-500/20 text-rose-400 border border-rose-500/15';
                      if (winRate >= 70) {
                        cellShading = 'bg-emerald-500/35 text-[#00e5a0] border border-emerald-500/30';
                      } else if (winRate >= 60) {
                        cellShading = 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/10';
                      } else if (winRate >= 50) {
                        cellShading = 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/5';
                      } else if (winRate >= 45) {
                        cellShading = 'bg-amber-500/10 text-amber-300 border border-amber-500/5';
                      }
                      
                      return (
                        <td 
                          key={strat.id} 
                          onClick={() => setSelectedCell({ strategyId: strat.id, symbol: vol.id })}
                          className={`p-2.5 border border-[#ffffff08] text-center font-bold transition-all cursor-pointer select-none relative group ${cellShading} ${
                            isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-slate-950 z-10 scale-[1.04]' : 'hover:scale-[1.02]'
                          }`}
                        >
                          {winRate}%
                          <span className="absolute bottom-full left-1/2 -translate-x-1/2 bg-slate-900 text-[8px] px-1 rounded shadow-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                            Profit: +${res.netProfit} USD
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. MAIN RESULTS AREA: CURVE + RANKING & LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* SECTION A: Equity curve + Trade log (LEFT Side - 8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className={`${bgCard} rounded-2xl p-5 space-y-5 text-left`}>
            {activeCellResult ? (
              <>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#ffffff08]">
                  <div>
                    <span className="text-[8.5px] font-mono tracking-widest font-black uppercase text-indigo-400 block">
                      ACTIVE CELL ANALYSIS
                    </span>
                    <h3 className={`text-sm font-mono font-black ${textTitle} mt-0.5`}>
                      {activeCellResult.strategyName} on {activeCellResult.symbolName}
                    </h3>
                  </div>
                  
                  <div className="flex gap-2 text-[10px] font-mono font-bold">
                    <span className="px-2 py-1 bg-slate-950/40 rounded border border-[#ffffff04]">
                      Trades: <strong className="text-slate-200">{activeCellResult.totalTrades}</strong>
                    </span>
                    <span className="px-2 py-1 bg-slate-950/40 rounded border border-[#ffffff04]">
                      Profit Factor: <strong className={activeCellResult.profitFactor >= 1.2 ? 'text-[#00e5a0]' : 'text-rose-450'}>{activeCellResult.profitFactor}</strong>
                    </span>
                    <span className="px-2 py-1 bg-slate-950/40 rounded border border-[#ffffff04]">
                      Sharpe: <strong className="text-indigo-400">{activeCellResult.sharpeRatio}</strong>
                    </span>
                  </div>
                </div>

                {/* THE EQUITY CURVE CHART */}
                <div className="space-y-1.5">
                  <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                    CUMULATIVE VIRTUAL EQUITY CURVE ($USD)
                  </span>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={activeCellResult.equityCurve}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff04" vertical={false} />
                        <XAxis 
                          dataKey="time" 
                          stroke="#8891b0" 
                          fontSize={8} 
                          tickLine={false} 
                          axisLine={false}
                        />
                        <YAxis 
                          stroke="#8891b0" 
                          fontSize={8} 
                          tickLine={false} 
                          axisLine={false}
                          domain={['auto', 'auto']}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#0c101d', 
                            borderColor: '#ffffff10', 
                            fontSize: '10px', 
                            fontFamily: 'monospace',
                            borderRadius: '8px'
                          }}
                          labelStyle={{ color: '#8891b0' }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="balance" 
                          stroke="#6366f1" 
                          strokeWidth={2}
                          fillOpacity={1} 
                          fill="url(#colorBalance)" 
                          name="Equity Balance"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* SCROLLABLE HISTORICAL TRADE LOG (LAST 50 SIMULATED TRADES) */}
                <div className="space-y-2">
                  <span className="text-[8.5px] font-mono font-black text-slate-500 uppercase tracking-widest block">
                    SIMULATED TRADE RECEIPTS (LAST 50 ACTIONS)
                  </span>
                  <div className="bg-[#05070e] border border-[#ffffff05] rounded-xl overflow-hidden">
                    <div className="grid grid-cols-5 p-2 bg-slate-950/40 border-b border-[#ffffff04] text-[8.5px] font-mono font-black text-slate-400 uppercase text-center">
                      <span>Timestamp</span>
                      <span>Execution Price</span>
                      <span>Contract Choice</span>
                      <span>Tick Digit</span>
                      <span>Profit / Loss</span>
                    </div>
                    
                    <div className="max-h-[160px] overflow-y-auto divide-y divide-[#ffffff04]">
                      {activeCellResult.trades.slice(-50).reverse().map((t, idx) => (
                        <div key={idx} className="grid grid-cols-5 p-2 text-center text-[9px] font-mono hover:bg-[#ffffff02] items-center">
                          <span className="text-slate-500">{t.timeString.split(' ')[1]}</span>
                          <span className="text-slate-300 font-bold">{t.entryPrice.toFixed(4)}</span>
                          <span className="text-indigo-400 font-bold uppercase">{t.prediction}</span>
                          <span>
                            <strong className="text-slate-400">Digit </strong>
                            <strong className={t.outcome === 'WIN' ? 'text-[#00e5a0]' : 'text-rose-450'}>
                              {t.lastDigit}
                            </strong>
                          </span>
                          <span className={`font-black font-mono flex items-center justify-center gap-1 ${
                            t.outcome === 'WIN' ? 'text-[#00e5a0]' : 'text-rose-450'
                          }`}>
                            {t.outcome === 'WIN' ? '+' : ''}${t.profit.toFixed(2)} USD
                            {t.outcome === 'WIN' ? <CheckCircle2 size={10} /> : <XCircle size={10} />}
                          </span>
                        </div>
                      ))}
                      
                      {activeCellResult.trades.length === 0 && (
                        <div className="p-6 text-center text-slate-600 text-xs font-mono">
                          No simulated trades executed in this interval. Loosen strategy filter configurations.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-12 text-center text-slate-500 text-xs font-mono flex flex-col items-center justify-center space-y-2">
                <AlertTriangle size={24} className="text-[#00e5a0]" />
                <span>No backtest runs computed yet. Please click Run Grid Analysis on the top control bar.</span>
              </div>
            )}
          </div>
        </div>

        {/* SECTION B: Sortable strategy ranking table (RIGHT Side - 4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className={`${bgCard} rounded-2xl p-5 space-y-4 text-left`}>
            <div>
              <h3 className={`text-xs font-mono font-black ${textTitle} flex items-center gap-2`}>
                <TrendingUp size={15} className="text-[#00e5a0]" />
                PAIRING LEADERBOARD
              </h3>
              <p className={`text-[9px] font-mono ${textSub} mt-0.5`}>
                Sortable list of tested algorithm/volatility pairings ranked by net profitability parameters.
              </p>
            </div>

            {/* Filter Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search leaderboard pairings..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="w-full bg-[#05070e] border border-[#ffffff05] rounded-xl pl-8 pr-3 py-2 text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
              />
              <Search size={13} className="absolute left-2.5 top-3 text-slate-500" />
            </div>

            {/* Table sort selection */}
            <div className="grid grid-cols-2 gap-2 text-[9px] font-mono text-slate-400">
              <div className="space-y-1">
                <span>Rank Field</span>
                <select
                  value={tableSortField}
                  onChange={(e) => setTableSortField(e.target.value as any)}
                  className="w-full bg-[#05070e] border border-[#ffffff05] rounded px-2 py-1 text-xs font-mono text-slate-300"
                >
                  <option value="netProfit">Net Profit ($)</option>
                  <option value="winRate">Win Rate (%)</option>
                  <option value="profitFactor">Profit Factor</option>
                  <option value="sharpeRatio">Sharpe Ratio</option>
                  <option value="totalTrades">Total Orders</option>
                </select>
              </div>
              <div className="space-y-1">
                <span>Direction</span>
                <div className="flex bg-[#05070e] border border-[#ffffff05] rounded overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setTableSortDesc(true)}
                    className={`flex-1 py-1 text-center font-bold text-[9px] ${tableSortDesc ? 'bg-indigo-500/20 text-indigo-400' : ''}`}
                  >
                    DESC
                  </button>
                  <button
                    type="button"
                    onClick={() => setTableSortDesc(false)}
                    className={`flex-1 py-1 text-center font-bold text-[9px] ${!tableSortDesc ? 'bg-indigo-500/20 text-indigo-400' : ''}`}
                  >
                    ASC
                  </button>
                </div>
              </div>
            </div>

            {/* Leaderboard Scroll List */}
            <div className="space-y-2 max-h-[365px] overflow-y-auto pr-1">
              {tableData.map((res, rank) => {
                const isSelected = selectedCell?.strategyId === res.strategyId && selectedCell?.symbol === res.symbol;
                return (
                  <div
                    key={rank}
                    onClick={() => setSelectedCell({ strategyId: res.strategyId, symbol: res.symbol })}
                    className={`p-3 rounded-xl border transition-all cursor-pointer select-none text-left flex items-center justify-between gap-2 ${
                      isSelected 
                        ? 'bg-indigo-500/10 border-indigo-500 shadow-md' 
                        : 'bg-[#05070e]/50 border-[#ffffff05] hover:border-[#ffffff10]'
                    }`}
                  >
                    <div className="space-y-1 truncate max-w-[170px]">
                      <div className="flex items-center gap-1">
                        <span className="text-[8px] px-1 py-0.5 rounded bg-slate-950 font-black text-indigo-400 border border-slate-900">
                          #{rank + 1}
                        </span>
                        <span className="text-[10px] font-black text-slate-200 block truncate">{res.strategyName}</span>
                      </div>
                      <span className="text-[9px] text-slate-500 block truncate">{res.symbolName}</span>
                    </div>

                    <div className="text-right space-y-0.5 shrink-0">
                      <span className={`text-[11px] font-mono font-black block ${
                        res.netProfit >= 0 ? 'text-[#00e5a0]' : 'text-rose-450'
                      }`}>
                        {res.netProfit >= 0 ? '+' : ''}${res.netProfit} USD
                      </span>
                      <div className="flex gap-1 justify-end items-center text-[8px] font-mono text-slate-400 font-medium">
                        <span>WR: <strong className="text-slate-200">{res.winRate}%</strong></span>
                        <span>•</span>
                        <span>Tr: <strong className="text-slate-200">{res.totalTrades}</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {tableData.length === 0 && (
                <div className="p-8 text-center text-slate-600 text-xs font-mono">
                  No pairings found matching the filter search criteria.
                </div>
              )}
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
