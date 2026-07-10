import React, { useState } from 'react';
import { 
  Activity, 
  ShieldAlert, 
  TrendingUp, 
  TrendingDown, 
  Info,
  Calendar,
  DollarSign,
  Zap,
  Gauge,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Award,
  Camera,
  Trash2,
  Sliders,
  Database,
  History
} from 'lucide-react';

interface TradeJournalEntry {
  id: string;
  timestamp: string;
  cycle: number;
  result: 'GAIN' | 'CRASH';
  stake: number;
  payout: number;
  ticksSurvived: number;
  profit: number;
  status: string;
}

interface PerformanceTrendsProps {
  journals: TradeJournalEntry[];
  theme: 'dark' | 'light' | 'batman';
  systemSnapshots?: any[];
  onCaptureManualSnapshot?: () => void;
  snapshotIntervalSec?: number;
  setSnapshotIntervalSec?: (sec: number) => void;
  onClearSnapshots?: () => void;
}

export default function PerformanceTrends({ 
  journals, 
  theme,
  systemSnapshots = [],
  onCaptureManualSnapshot,
  snapshotIntervalSec = 300,
  setSnapshotIntervalSec,
  onClearSnapshots
}: PerformanceTrendsProps) {
  const [filterType, setFilterType] = useState<'all' | 'gain' | 'crash'>('all');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showAverageLine, setShowAverageLine] = useState<boolean>(true);
  
  // Tab control: 'session' (existing trade performance analysis) vs 'snapshots' (new automated snapshots history)
  const [activeSubTab, setActiveSubTab] = useState<'session' | 'snapshots'>('session');
  // State for which metric to display in the snapshots trend chart
  const [selectedSnapshotMetric, setSelectedSnapshotMetric] = useState<'balance' | 'dailyProfit' | 'winRate' | 'currentStake'>('balance');
  // Hovered snapshot index for tooltip
  const [hoveredSnapshotIdx, setHoveredSnapshotIdx] = useState<number | null>(null);

  // Take the last 100 trades and reverse to read chronologically (oldest -> newest)
  const recentTrades = journals.slice(0, 100).reverse();

  // Highlight filters
  const filteredTrades = recentTrades.filter(t => {
    if (filterType === 'gain') return t.result === 'GAIN';
    if (filterType === 'crash') return t.result === 'CRASH';
    return true;
  });

  // Calculate Streak & Volatility metrics
  const calculateMetrics = () => {
    if (recentTrades.length === 0) {
      return {
        maxConsecutiveLosses: 0,
        currentConsecutiveLosses: 0,
        lossStreaks: [],
        averageWinStreak: 0,
        volatilityScore: 'STABLE',
        recoveryRateScore: 100
      };
    }

    let maxLossStreak = 0;
    let currentLossStreak = 0;
    let maxWinStreak = 0;
    let currentWinStreak = 0;
    
    let totalWinStreaks = 0;
    let winStreakCount = 0;

    let totalLossesCount = 0;
    let totalWinsCount = 0;

    const streaksList: { startIndex: number; length: number }[] = [];
    let currentLossStreakStart = -1;

    recentTrades.forEach((trade, idx) => {
      if (trade.result === 'CRASH') {
        totalLossesCount++;
        // Reset win streaks
        if (currentWinStreak > 0) {
          totalWinStreaks += currentWinStreak;
          winStreakCount++;
          currentWinStreak = 0;
        }

        // Loss streak calculations
        if (currentLossStreak === 0) {
          currentLossStreakStart = idx;
        }
        currentLossStreak++;
        if (currentLossStreak > maxLossStreak) {
          maxLossStreak = currentLossStreak;
        }
      } else {
        totalWinsCount++;
        // Reset loss streaks
        if (currentLossStreak >= 2) {
          streaksList.push({ startIndex: currentLossStreakStart, length: currentLossStreak });
        }
        currentLossStreak = 0;
        currentLossStreakStart = -1;

        // Win streak calculations
        currentWinStreak++;
        if (currentWinStreak > maxWinStreak) {
          maxWinStreak = currentWinStreak;
        }
      }
    });

    // Final tail checks
    if (currentLossStreak >= 2) {
      streaksList.push({ startIndex: currentLossStreakStart, length: currentLossStreak });
    }
    if (currentWinStreak > 0) {
      totalWinStreaks += currentWinStreak;
      winStreakCount++;
    }

    // Determine current trailing consecutive losses (at the very end of chronological array)
    let trailingLosses = 0;
    for (let i = recentTrades.length - 1; i >= 0; i--) {
      if (recentTrades[i].result === 'CRASH') {
        trailingLosses++;
      } else {
        break;
      }
    }

    const avgWinStreak = winStreakCount > 0 ? Number((totalWinStreaks / winStreakCount).toFixed(1)) : 0;

    // Volatility levels based on max drawdown/consecutive losses
    let volatilityScore: 'STABLE' | 'MODERATE' | 'VOLATILE' | 'HIGH RISK' = 'STABLE';
    if (maxLossStreak >= 4) {
      volatilityScore = 'HIGH RISK';
    } else if (maxLossStreak === 3) {
      volatilityScore = 'VOLATILE';
    } else if (maxLossStreak === 2) {
      volatilityScore = 'MODERATE';
    }

    // Recovery speed score: percentage of trades that were profitable
    const recoveryRateScore = recentTrades.length > 0 
      ? Math.round((totalWinsCount / recentTrades.length) * 100) 
      : 100;

    return {
      maxConsecutiveLosses: maxLossStreak,
      currentConsecutiveLosses: trailingLosses,
      lossStreaks: streaksList,
      averageWinStreak: avgWinStreak,
      volatilityScore,
      recoveryRateScore
    };
  };

  const metrics = calculateMetrics();

  // Compute Cumulative Equity coordinates for SVG D3-style component
  const getEquityCurveData = () => {
    let currentSum = 0;
    const points = recentTrades.map((t, index) => {
      currentSum += t.profit;
      return {
        index,
        x: 0,
        y: 0,
        runningSum: currentSum,
        trade: t
      };
    });

    if (points.length === 0) return { points: [], dLine: '', dArea: '', dAvgLine: '', yZero: 0 };

    const width = 850;
    const height = 180;
    const paddingX = 45;
    const paddingY = 25;

    const profits = points.map(p => p.runningSum);
    const minProfit = Math.min(0, ...profits);
    const maxProfit = Math.max(15, ...profits);
    const rangeProfit = maxProfit - minProfit;

    points.forEach((point, idx) => {
      const denomX = points.length > 1 ? points.length - 1 : 1;
      point.x = paddingX + (idx / denomX) * (width - 2 * paddingX);
      point.y = height - paddingY - ((point.runningSum - minProfit) / (rangeProfit || 1)) * (height - 2 * paddingY);
    });

    // Zero-line Y coordinate
    const yZero = height - paddingY - ((0 - minProfit) / (rangeProfit || 1)) * (height - 2 * paddingY);

    // Build SVG Path strings
    const lineParts = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`);
    const dLine = lineParts.join(' ');

    const dArea = points.length > 0
      ? `${dLine} L ${points[points.length - 1].x} ${yZero} L ${points[0].x} ${yZero} Z`
      : '';

    // Calculate rolling 10-trade moving average line if requested
    let dAvgLine = '';
    if (showAverageLine && points.length >= 2) {
      const avgPoints: string[] = [];
      for (let i = 0; i < points.length; i++) {
        // Average of last 10 points
        const start = Math.max(0, i - 9);
        const subset = points.slice(start, i + 1);
        const avgSum = subset.reduce((sum, p) => sum + p.runningSum, 0) / subset.length;
        const avgY = height - paddingY - ((avgSum - minProfit) / (rangeProfit || 1)) * (height - 2 * paddingY);
        avgPoints.push(`${i === 0 ? 'M' : 'L'} ${points[i].x} ${avgY}`);
      }
      dAvgLine = avgPoints.join(' ');
    }

    return { points, dLine, dArea, dAvgLine, yZero, width, height, paddingX, paddingY, minProfit, maxProfit };
  };

  const getSnapshotCurveData = () => {
    if (systemSnapshots.length === 0) return null;
    
    const width = 850;
    const height = 180;
    const paddingX = 45;
    const paddingY = 25;
    
    const values = systemSnapshots.map(s => {
      if (selectedSnapshotMetric === 'balance') return s.balance;
      if (selectedSnapshotMetric === 'dailyProfit') return s.dailyProfit;
      if (selectedSnapshotMetric === 'winRate') return s.winRate;
      if (selectedSnapshotMetric === 'currentStake') return s.currentStake;
      return s.balance;
    });
    
    const minVal = Math.min(...values, 0);
    const maxVal = Math.max(...values, 10);
    const range = maxVal - minVal;
    
    const points = systemSnapshots.map((snap, idx) => {
      const val = selectedSnapshotMetric === 'balance' ? snap.balance :
                  selectedSnapshotMetric === 'dailyProfit' ? snap.dailyProfit :
                  selectedSnapshotMetric === 'winRate' ? snap.winRate : snap.currentStake;
                  
      const denomX = systemSnapshots.length > 1 ? systemSnapshots.length - 1 : 1;
      const x = paddingX + (idx / denomX) * (width - 2 * paddingX);
      const y = height - paddingY - ((val - minVal) / (range || 1)) * (height - 2 * paddingY);
      
      return { x, y, val, snapshot: snap };
    });
    
    const yZero = height - paddingY - ((0 - minVal) / (range || 1)) * (height - 2 * paddingY);
    
    const lineParts = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`);
    const dLine = lineParts.join(' ');
    const dArea = points.length > 0 
      ? `${dLine} L ${points[points.length - 1].x} ${yZero} L ${points[0].x} ${yZero} Z`
      : '';
      
    return { points, dLine, dArea, yZero, width, height, minVal, maxVal };
  };

  const curve = getEquityCurveData();
  const snapCurve = getSnapshotCurveData();

  return (
    <div 
      id="titan-performance-trends-card animate-fade-in" 
      className={`p-5 rounded-2xl border transition-all duration-300 ${
        theme === 'light'
          ? 'bg-white border-slate-200 shadow-sm text-slate-850'
          : 'bg-[#12162690] border-[#ffffff10] backdrop-blur-md text-[#e3e6ed]'
      }`}
    >
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 mb-2 border-b border-[#ffffff10] dark:border-slate-200/10 gap-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
            <Activity size={16} className="animate-pulse" />
          </span>
          <div>
            <h4 className="font-mono text-[11px] font-extrabold uppercase tracking-widest leading-none">
              💎 ADVANCED PERFORMANCE TRENDS & VOLATILITY
            </h4>
            <p className="text-[10px] text-slate-400 font-mono mt-1">
              Analyzing operations and system performance snapshots
            </p>
          </div>
        </div>

        {activeSubTab === 'session' && (
          <div className="flex items-center gap-1.5 self-stretch sm:self-auto justify-between">
            <span className="text-[9.5px] font-mono text-slate-500 uppercase">FILTERS:</span>
            <div className="flex bg-slate-950/60 p-1 rounded-lg border border-[#ffffff05] gap-1">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 text-[8.5px] font-mono font-bold rounded-md uppercase transition-colors pointer-events-auto cursor-pointer ${
                  filterType === 'all' 
                    ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({recentTrades.length})
              </button>
              <button
                onClick={() => setFilterType('gain')}
                className={`px-2.5 py-1 text-[8.5px] font-mono font-bold rounded-md uppercase transition-colors pointer-events-auto cursor-pointer ${
                  filterType === 'gain' 
                    ? 'bg-emerald-500/20 text-[#00e5a0] border border-emerald-500/30' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Wins
              </button>
              <button
                onClick={() => setFilterType('crash')}
                className={`px-2.5 py-1 text-[8.5px] font-mono font-bold rounded-md uppercase transition-colors pointer-events-auto cursor-pointer ${
                  filterType === 'crash' 
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Losses
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PERFORMANCE SUB-TABS */}
      <div className="flex border-b border-[#ffffff10] dark:border-slate-200/10 mb-4 pb-1 gap-4">
        <button
          onClick={() => setActiveSubTab('session')}
          className={`pb-2 px-1 text-[11px] font-mono font-bold uppercase border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === 'session'
              ? 'border-[#00e5a0] text-[#00e5a0]'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Zap size={12} />
          Current Session Analysis
        </button>
        <button
          onClick={() => setActiveSubTab('snapshots')}
          className={`pb-2 px-1 text-[11px] font-mono font-bold uppercase border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === 'snapshots'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <History size={12} />
          Historical Snapshots & Trends
          <span className="px-1.5 py-0.2 text-[8px] bg-indigo-500/20 text-indigo-300 rounded-md font-sans ml-1">
            {systemSnapshots.length}
          </span>
        </button>
      </div>

      {activeSubTab === 'session' ? (
        recentTrades.length === 0 ? (
          <div className="py-12 text-center text-slate-500 font-mono text-xs flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full border border-dashed border-slate-600/30 flex items-center justify-center text-slate-400 animate-spin">
              <Gauge size={18} />
            </div>
            <div>
              <p className="font-extrabold text-slate-350">NO TELEMETRY RECORDED IN SESSION</p>
              <p className="text-[10px] mt-1 text-slate-550">Activate the HFT bot to paint the dynamic equity curve & streak distributions.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* VOLATILITY METRIC INDICATORS CARDS */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              
              {/* VOLATILITY LEVEL GAUGE */}
              <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                    Volatility Index
                  </span>
                  <Gauge size={12} className={
                    metrics.volatilityScore === 'STABLE' ? 'text-emerald-400' :
                    metrics.volatilityScore === 'MODERATE' ? 'text-amber-400' : 'text-rose-400'
                  } />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className={`text-[15px] font-black tracking-wide font-mono ${
                    metrics.volatilityScore === 'STABLE' ? 'text-emerald-400' :
                    metrics.volatilityScore === 'MODERATE' ? 'text-amber-400' : 'text-rose-400'
                  }`}>
                    {metrics.volatilityScore}
                  </span>
                </div>
                <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                  Based on max consecutive loss peaks 
                </span>
              </div>
  
              {/* MAX DRAWDOWN DEFEAT LIMIT */}
              <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                    Max Crash Streak
                  </span>
                  <ShieldAlert size={12} className="text-[#8891b0]" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className={`text-xl font-black font-sans ${metrics.maxConsecutiveLosses >= 3 ? 'text-rose-450' : 'text-[#e3e6ed]'}`}>
                    {metrics.maxConsecutiveLosses}
                  </span>
                  <span className="text-[8.5px] font-mono text-slate-500">CONSECUTIVE</span>
                </div>
                <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                  Drawdown spike ceiling in current loop
                </span>
              </div>
  
              {/* CURRENT ACTIVE STREAK drawdown indicator */}
              <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                    Active Loss Load
                  </span>
                  <span className={`w-2 h-2 rounded-full ${metrics.currentConsecutiveLosses > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className={`text-xl font-black font-sans ${metrics.currentConsecutiveLosses > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {metrics.currentConsecutiveLosses}
                  </span>
                  <span className="text-[8.5px] font-mono text-slate-500">/ 3 Max Cap</span>
                </div>
                <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                  {metrics.currentConsecutiveLosses > 0 ? '⚠️ drawdown risk in play' : 'Safe zone, no consecutive losses active'}
                </span>
              </div>
  
              {/* RECOVERY resilience index */}
              <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                    Resilience Score
                  </span>
                  <Award size={12} className="text-yellow-400" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-xl font-black font-sans text-emerald-400">
                    {metrics.recoveryRateScore}%
                  </span>
                  <span className="text-[8.5px] font-mono text-slate-500">RATING</span>
                </div>
                <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                  Avg win streak length: <span className="font-bold text-slate-350">{metrics.averageWinStreak}x</span>
                </span>
              </div>
  
            </div>
  
            {/* D3 CUMULATIVE EQUITY AREA CHART & DRAWDOWN ZONE HIGHLIGHTS */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                  CUMULATIVE PERFORMANCE EQUIVALENCE & DRAWDOWNS
                </span>
                
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input 
                    type="checkbox"
                    checked={showAverageLine}
                    onChange={(e) => setShowAverageLine(e.target.checked)}
                    className="rounded bg-slate-950 border border-slate-800 text-indigo-500 focus:ring-0 w-3 h-3 cursor-pointer"
                  />
                  <span className="text-[9px] font-mono text-slate-400 font-bold uppercase">MA(10) Trend Engine</span>
                </label>
              </div>
  
              {/* RESPONSIVE SVG VECTOR CHART CONTAINER */}
              <div className="relative w-full overflow-hidden bg-slate-950/70 rounded-xl border border-[#ffffff0c] p-2 aspect-[850/190] sm:aspect-[850/180]">
                
                {/* Drawdowns Overlay labels for safety spikes */}
                {metrics.maxConsecutiveLosses >= 2 && (
                  <div className="absolute top-2 left-3 flex items-center gap-1.5 bg-rose-950/65 border border-rose-500/30 px-2 py-0.5 rounded-md text-[8.5px] font-mono text-rose-300 backdrop-blur-sm select-none z-10">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                    <span>CRASH PEAKS HIGHLIGHTED</span>
                  </div>
                )}
  
                <svg 
                  viewBox={`0 0 ${curve.width} ${curve.height}`} 
                  className="w-full h-full"
                  id="d3-volatility-svg"
                >
                  <defs>
                    {/* Area gradient for gains (positive) */}
                    <linearGradient id="equitySlopeGain" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00e5a0" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#00e5a0" stopOpacity="0.0" />
                    </linearGradient>
  
                    {/* Area gradient for losses (negative/drawdown) */}
                    <linearGradient id="equitySlopeLoss" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
                    </linearGradient>
  
                    <pattern id="diagonalLossStripes" width="10" height="10" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="0" x2="0" y2="10" stroke="#f43f5e" strokeWidth="1" strokeOpacity="0.15" />
                    </pattern>
                  </defs>
  
                  {/* Horizontal reference grids (0%, 25%, 50%, 75%, 100% bounds) */}
                  {[0.25, 0.5, 0.75].map((level, i) => {
                    const yVal = curve.paddingY + level * (curve.height - 2 * curve.paddingY);
                    return (
                      <line 
                        key={i}
                        x1={curve.paddingX}
                        y1={yVal}
                        x2={curve.width - curve.paddingX}
                        y2={yVal}
                        stroke="#ffffff"
                        strokeOpacity="0.03"
                        strokeDasharray="4 4"
                      />
                    );
                  })}
  
                  {/* Highlight consecutive loss drawdown sections */}
                  {metrics.lossStreaks.map((streak, i) => {
                    if (streak.startIndex + streak.length <= curve.points.length) {
                      const startPoint = curve.points[streak.startIndex];
                      const endPoint = curve.points[streak.startIndex + streak.length - 1];
                      const leftX = startPoint ? startPoint.x : curve.paddingX;
                      const rightX = endPoint ? endPoint.x : curve.width - curve.paddingX;
                      return (
                        <g key={i}>
                          {/* Shaded Red Region */}
                          <rect 
                            x={leftX}
                            y={curve.paddingY}
                            width={Math.max(10, rightX - leftX)}
                            height={curve.height - 2 * curve.paddingY}
                            fill="url(#diagonalLossStripes)"
                          />
                          <rect 
                            x={leftX}
                            y={curve.paddingY}
                            width={Math.max(10, rightX - leftX)}
                            height={curve.height - 2 * curve.paddingY}
                            fill="#ef4444"
                            fillOpacity="0.04"
                          />
                          {/* Shaded boundary limit lines */}
                          <line 
                            x1={leftX}
                            y1={curve.paddingY}
                            x2={leftX}
                            y2={curve.height - curve.paddingY}
                            stroke="#ef4444"
                            strokeOpacity="0.35"
                            strokeWidth="1"
                            strokeDasharray="2 2"
                          />
                          <line 
                            x1={rightX}
                            y1={curve.paddingY}
                            x2={rightX}
                            y2={curve.height - curve.paddingY}
                            stroke="#ef4444"
                            strokeOpacity="0.35"
                            strokeWidth="1"
                            strokeDasharray="2 2"
                          />
                        </g>
                      );
                    }
                    return null;
                  })}
  
                  {/* BREAK-EVEN ZERO LEVEL DASHED HORIZONTAL REFERENCE */}
                  <line 
                    x1={curve.paddingX}
                    y1={curve.yZero}
                    x2={curve.width - curve.paddingX}
                    y2={curve.yZero}
                    stroke="#ef4444"
                    strokeOpacity="0.3"
                    strokeWidth="1.2"
                    strokeDasharray="5 3"
                  />
                  <text 
                    x={curve.paddingX - 10} 
                    y={curve.yZero + 3} 
                    fill="#f43f5e" 
                    fillOpacity="0.6"
                    className="text-[8.5px] font-mono text-right font-bold"
                    textAnchor="end"
                  >
                    $0.00
                  </text>
  
                  {/* AREA UNDER INTEGRATED SLOPE */}
                  <path 
                    d={curve.dArea}
                    fill={curve.points[curve.points.length - 1]?.runningSum >= 0 ? 'url(#equitySlopeGain)' : 'url(#equitySlopeLoss)'}
                    stroke="none"
                  />
  
                  {/* ROLLING MOVING AVERAGE TIMELINE OVERLAY */}
                  {showAverageLine && curve.dAvgLine && (
                    <path 
                      d={curve.dAvgLine}
                      fill="none"
                      stroke="#818cf8"
                      strokeWidth="1"
                      strokeOpacity="0.6"
                      strokeDasharray="3 1"
                    />
                  )}
  
                  {/* CUMULATIVE PATH LINE */}
                  <path 
                    d={curve.dLine}
                    fill="none"
                    stroke={curve.points[curve.points.length - 1]?.runningSum >= 0 ? '#00e5a0' : '#ef4444'}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
  
                  {/* CUMULATIVE AXIS METRIC LABELS */}
                  <text 
                    x={curve.paddingX - 10} 
                    y={curve.paddingY + 3} 
                    fill="#cbd5e1" 
                    fillOpacity="0.4"
                    className="text-[8.5px] font-mono text-right"
                    textAnchor="end"
                  >
                    ${curve.maxProfit.toFixed(0)}
                  </text>
                  <text 
                    x={curve.paddingX - 10} 
                    y={curve.height - curve.paddingY + 3} 
                    fill="#cbd5e1" 
                    fillOpacity="0.4"
                    className="text-[8.5px] font-mono text-right"
                    textAnchor="end"
                  >
                    ${curve.minProfit.toFixed(0)}
                  </text>
  
                  {/* PLOTTED DOT POINT NODES AND DYNAMIC INTERACTIONS */}
                  {curve.points.map((point, idx) => {
                    const isHovered = hoveredIdx === idx;
                    const isConsecLoss = point.trade.result === 'CRASH';
  
                    return (
                      <g key={`${point.trade.id}-${idx}`}>
                        {/* Invisible wider hover capture shield */}
                        <circle 
                          cx={point.x}
                          cy={point.y}
                          r="11"
                          fill="transparent"
                          className="cursor-crosshair pointer-events-auto"
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onMouseLeave={() => setHoveredIdx(null)}
                        />
                        
                        {/* Small visual node dot */}
                        {(isHovered || idx === curve.points.length - 1 || idx % 10 === 0) && (
                          <circle 
                            cx={point.x}
                            cy={point.y}
                            r={isHovered ? 4.5 : 2.5}
                            fill={isConsecLoss ? '#f43f5e' : '#00e5a0'}
                            stroke={theme === 'light' ? '#ffffff' : '#090d16'}
                            strokeWidth={isHovered ? 1.5 : 1}
                            className="transition-all duration-150"
                          />
                        )}
  
                        {/* Tooltip detail block rendering dynamically on SVG node overlay */}
                        {isHovered && (
                          <g>
                            {/* Left aligned vs right aligned adaptive tooltip positioning so it doesn't clip boundaries */}
                            <rect 
                              x={point.x + (idx > curve.points.length - 20 ? -165 : 12)}
                              y={Math.min(curve.height - 100, Math.max(10, point.y - 45))}
                              width="150"
                              height="82"
                              rx="10"
                              fill={theme === 'light' ? '#f8fafc' : '#070a13'}
                              stroke={isConsecLoss ? 'rgba(239,68,68,0.4)' : 'rgba(0,229,160,0.4)'}
                              strokeWidth="1.5"
                              className="shadow-2xl opacity-95 transition-all"
                            />
                            <text 
                              x={point.x + (idx > curve.points.length - 20 ? -155 : 22)}
                              y={Math.min(curve.height - 100, Math.max(10, point.y - 45)) + 18}
                              className={`text-[9.5px] font-mono font-extrabold ${isConsecLoss ? 'text-rose-400' : 'text-[#00e5a0]'}`}
                            >
                              Trade #{point.trade.cycle} ({point.trade.result})
                            </text>
                            <text 
                              x={point.x + (idx > curve.points.length - 20 ? -155 : 22)}
                              y={Math.min(curve.height - 100, Math.max(10, point.y - 45)) + 33}
                              fill="#94a3b8"
                              className="text-[8.5px] font-mono"
                            >
                              Profit: <tspan className={`font-bold ${point.trade.profit >= 0 ? 'text-[#00e5a0]' : 'text-rose-400'}`}>{point.trade.profit >= 0 ? '+' : ''}${point.trade.profit.toFixed(2)}</tspan>
                            </text>
                            <text 
                              x={point.x + (idx > curve.points.length - 20 ? -155 : 22)}
                              y={Math.min(curve.height - 100, Math.max(10, point.y - 45)) + 48}
                              fill="#94a3b8"
                              className="text-[8px] font-mono"
                            >
                              Ticks survived: <tspan fill="#e2e8f0" className="font-bold">{point.trade.ticksSurvived} ticks</tspan>
                            </text>
                            <text 
                              x={point.x + (idx > curve.points.length - 20 ? -155 : 22)}
                              y={Math.min(curve.height - 100, Math.max(10, point.y - 45)) + 61}
                              fill="#64748b"
                              className="text-[7.5px] font-mono leading-tight truncate"
                            >
                              Time: {point.trade.timestamp}
                            </text>
                            <text 
                              x={point.x + (idx > curve.points.length - 20 ? -155 : 22)}
                              y={Math.min(curve.height - 100, Math.max(10, point.y - 45)) + 73}
                              fill="#64748b"
                              className="text-[7px] font-mono truncate"
                            >
                              Cumul: ${point.runningSum.toFixed(2)} USD
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
  
            {/* CHRONOLOGICAL HEATMAP GRID FOR THE LAST 100 TRADES */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 select-none">
                  📊 HISTOGRAM CHRONO OUTCOME GRID (LAST 100 OPERATIONS)
                </span>
                <span className="text-[8px] font-mono text-slate-500">
                  LATEST POSITION RENDERS LAST ➔
                </span>
              </div>
  
              {/* CHRONO FLEX STRIP OR DOTS MATRIX */}
              <div 
                id="performance-chrono-grid"
                className="grid grid-cols-10 sm:grid-cols-20 gap-1.5 p-3 rounded-xl bg-slate-950/40 border border-[#ffffff05]"
              >
                {recentTrades.map((trade, idx) => {
                  const isGain = trade.result === 'GAIN';
                  const isFiltered = (filterType === 'gain' && !isGain) || (filterType === 'crash' && isGain);
  
                  return (
                    <div 
                      key={`${trade.id}-${idx}`} 
                      className="relative group p-[2px]"
                    >
                      <div 
                        className={`aspect-square rounded-md transition-all duration-300 relative border cursor-pointer hover:scale-110 active:scale-95 flex items-center justify-center text-[8.5px] font-sans font-black select-none ${
                          isFiltered
                            ? 'opacity-15 bg-slate-800 border-slate-700/20 text-slate-550'
                            : isGain
                              ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-500/30 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.15)] hover:shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                              : 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-500/30 text-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.15)] hover:shadow-[0_0_12px_rgba(244,63,94,0.3)]'
                        }`}
                      >
                        <span>{isGain ? 'W' : 'L'}</span>
  
                        {/* Tooltip popover upon hover state */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 rounded-lg bg-slate-950 text-slate-300 text-[8.5px] font-mono opacity-0 group-hover:opacity-100 pointer-events-none scale-90 group-hover:scale-100 transition-all duration-200 z-50 border border-[#ffffff10] shadow-[0_10px_25px_rgba(0,0,0,0.8)]">
                          <div className={`font-extrabold uppercase mb-1 flex justify-between ${isGain ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                            <span>{isGain ? '🏆 WIN GAIN' : '🚨 CRASH CUT'}</span>
                            <span>Cycle #{trade.cycle}</span>
                          </div>
                          <div className="space-y-0.5 text-slate-400 text-[8px]">
                            <div>Time: <span className="text-white">{trade.timestamp}</span></div>
                            <div>Stake: <span className="text-white">${trade.stake.toFixed(2)}</span></div>
                            <div>Profit: <span className={`font-bold ${isGain ? 'text-[#00e5a0]' : 'text-rose-400'}`}>{isGain ? '+' : ''}${trade.profit.toFixed(2)}</span></div>
                            <div>Survived: <span className="text-white font-bold">{trade.ticksSurvived} Ticks</span></div>
                            <div>Status: <span className="text-sky-305 text-[7px] block leading-tight mt-0.5 italic">{trade.status}</span></div>
                          </div>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 rotate-45 bg-slate-950 border-r border-b border-[#ffffff10]" />
                        </div>
  
                      </div>
                    </div>
                  );
                })}
  
                {/* Pad remaining grid to represent 100 targets */}
                {recentTrades.length < 100 && (
                  Array.from({ length: 100 - recentTrades.length }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="p-[2px]">
                      <div className="aspect-square rounded-md bg-slate-900/25 border border-dashed border-[#ffffff04] flex items-center justify-center text-[7px] text-slate-700 font-mono select-none">
                        •
                      </div>
                    </div>
                  ))
                )}
              </div>
  
              <div className="flex flex-wrap items-center gap-4 text-[9px] font-mono text-slate-500 pt-0.5 justify-center sm:justify-start">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-md bg-emerald-500/25 border border-emerald-500/35" /> Gain Target Swells
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-md bg-rose-500/25 border border-rose-500/35" /> Drawdown Crash Knocks
                </span>
                <span className="italic self-center sm:ml-auto">
                  Showing {recentTrades.length} / 100 tracked trades. High fidelity.
                </span>
              </div>
            </div>
  
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* SNAPSHOTS OVERVIEW CARDS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            
            {/* RECORDED COUNT */}
            <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
              theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
            }`}>
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Captured Snapshots
                </span>
                <Database size={12} className="text-indigo-455 text-indigo-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-xl font-black font-sans text-indigo-400">
                  {systemSnapshots.length}
                </span>
                <span className="text-[8.5px] font-mono text-slate-500">RECORDS</span>
              </div>
              <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                Synced dynamically with Cloud Firestore
              </span>
            </div>

            {/* AUTOMATED INTERVAL */}
            <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
              theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
            }`}>
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Logging Interval
                </span>
                <Sliders size={12} className="text-amber-400" />
              </div>
              <div className="mt-2">
                <select
                  value={snapshotIntervalSec}
                  onChange={(e) => setSnapshotIntervalSec && setSnapshotIntervalSec(Number(e.target.value))}
                  className="bg-slate-950 border border-slate-800 text-[10px] font-mono text-amber-400 rounded-md px-1.5 py-1 w-full focus:ring-0 focus:outline-none cursor-pointer"
                >
                  <option value="60">Every 1 Min (Demo)</option>
                  <option value="300">Every 5 Min</option>
                  <option value="900">Every 15 Min</option>
                  <option value="3600">Every 1 Hour</option>
                  <option value="86400">Every 24 Hours (Daily)</option>
                </select>
              </div>
              <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                Interval for automated metrics logging
              </span>
            </div>

            {/* INSTANT CAPTURE TRIGGER */}
            <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
              theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
            }`}>
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Trigger Snapshot
                </span>
                <Camera size={12} className="text-emerald-400" />
              </div>
              <div className="mt-2">
                <button
                  onClick={onCaptureManualSnapshot}
                  className="w-full py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-[#00e5a0] border border-emerald-500/30 rounded-md text-[10px] font-mono font-bold transition-all uppercase cursor-pointer flex items-center justify-center gap-1"
                >
                  <Camera size={10} /> Capture Now
                </button>
              </div>
              <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                Log current system state on-demand
              </span>
            </div>

            {/* PURGE RECORDS */}
            <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
              theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/20 border-[#ffffff06]'
            }`}>
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Snapshot Purge
                </span>
                <Trash2 size={12} className="text-rose-455 text-rose-400" />
              </div>
              <div className="mt-2">
                <button
                  onClick={onClearSnapshots}
                  disabled={systemSnapshots.length === 0}
                  className="w-full py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-md text-[10px] font-mono font-bold transition-all uppercase cursor-pointer flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Trash2 size={10} /> Purge Records
                </button>
              </div>
              <span className="text-[8px] text-slate-500 font-mono mt-1 block leading-tight">
                Danger: Deletes history from Firestore
              </span>
            </div>

          </div>

          {/* SYSTEM TREND CHART FOR SNAPSHOTS */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-1 gap-2">
              <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                HISTORICAL SYSTEM METRICS TREND CHART
              </span>

              {/* METRIC CHOOSE SELECTOR */}
              <div className="flex bg-slate-950/60 p-1 rounded-lg border border-[#ffffff05] gap-1 self-stretch sm:self-auto">
                <button
                  onClick={() => setSelectedSnapshotMetric('balance')}
                  className={`px-2 py-0.5 text-[8px] font-mono font-bold rounded uppercase transition-colors cursor-pointer ${
                    selectedSnapshotMetric === 'balance' 
                      ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Balance
                </button>
                <button
                  onClick={() => setSelectedSnapshotMetric('dailyProfit')}
                  className={`px-2 py-0.5 text-[8px] font-mono font-bold rounded uppercase transition-colors cursor-pointer ${
                    selectedSnapshotMetric === 'dailyProfit' 
                      ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Profit
                </button>
                <button
                  onClick={() => setSelectedSnapshotMetric('winRate')}
                  className={`px-2 py-0.5 text-[8px] font-mono font-bold rounded uppercase transition-colors cursor-pointer ${
                    selectedSnapshotMetric === 'winRate' 
                      ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Win Rate
                </button>
                <button
                  onClick={() => setSelectedSnapshotMetric('currentStake')}
                  className={`px-2 py-0.5 text-[8px] font-mono font-bold rounded uppercase transition-colors cursor-pointer ${
                    selectedSnapshotMetric === 'currentStake' 
                      ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Stake
                </button>
              </div>
            </div>

            {systemSnapshots.length === 0 ? (
              <div className="py-12 text-center text-slate-500 font-mono text-xs flex flex-col items-center justify-center gap-2 bg-slate-950/40 rounded-xl border border-[#ffffff05]">
                <Info size={16} />
                <p className="font-bold">NO HISTORICAL SNAPSHOTS DETECTED</p>
                <p className="text-[10px] text-slate-500">Trigger an instant snapshot or run the bot to populate trends.</p>
              </div>
            ) : (
              /* PLOT CHART FOR SNAPSHOTS */
              <div className="relative w-full overflow-hidden bg-slate-950/70 rounded-xl border border-[#ffffff0c] p-2 aspect-[850/190] sm:aspect-[850/180]">
                {snapCurve && (
                  <svg 
                    viewBox={`0 0 ${snapCurve.width} ${snapCurve.height}`} 
                    className="w-full h-full"
                  >
                    <defs>
                      <linearGradient id="snapSlopeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Grids */}
                    {[0.25, 0.5, 0.75].map((level, i) => {
                      const yVal = 25 + level * (snapCurve.height - 50);
                      return (
                        <line 
                          key={i}
                          x1={45}
                          y1={yVal}
                          x2={snapCurve.width - 45}
                          y2={yVal}
                          stroke="#ffffff"
                          strokeOpacity="0.03"
                          strokeDasharray="4 4"
                        />
                      );
                    })}

                    {/* Break-even zero level dashed horizontal reference */}
                    <line 
                      x1={45}
                      y1={snapCurve.yZero}
                      x2={snapCurve.width - 45}
                      y2={snapCurve.yZero}
                      stroke="#ef4444"
                      strokeOpacity="0.15"
                      strokeWidth="1"
                      strokeDasharray="5 3"
                    />

                    {/* AREA */}
                    <path 
                      d={snapCurve.dArea}
                      fill="url(#snapSlopeGrad)"
                      stroke="none"
                    />

                    {/* LINE */}
                    <path 
                      d={snapCurve.dLine}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Labels */}
                    <text 
                      x={35} 
                      y={28} 
                      fill="#cbd5e1" 
                      fillOpacity="0.4"
                      className="text-[8.5px] font-mono text-right"
                      textAnchor="end"
                    >
                      {selectedSnapshotMetric === 'winRate' ? `${snapCurve.maxVal.toFixed(0)}%` : `$${snapCurve.maxVal.toFixed(0)}`}
                    </text>
                    <text 
                      x={35} 
                      y={snapCurve.height - 22} 
                      fill="#cbd5e1" 
                      fillOpacity="0.4"
                      className="text-[8.5px] font-mono text-right"
                      textAnchor="end"
                    >
                      {selectedSnapshotMetric === 'winRate' ? `${snapCurve.minVal.toFixed(0)}%` : `$${snapCurve.minVal.toFixed(0)}`}
                    </text>

                    {/* Plotted nodes */}
                    {snapCurve.points.map((point, idx) => {
                      const isHovered = hoveredSnapshotIdx === idx;
                      return (
                        <g key={point.snapshot.id}>
                          <circle 
                            cx={point.x}
                            cy={point.y}
                            r="11"
                            fill="transparent"
                            className="cursor-crosshair pointer-events-auto"
                            onMouseEnter={() => setHoveredSnapshotIdx(idx)}
                            onMouseLeave={() => setHoveredSnapshotIdx(null)}
                          />

                          {(isHovered || idx === snapCurve.points.length - 1 || idx % 5 === 0) && (
                            <circle 
                              cx={point.x}
                              cy={point.y}
                              r={isHovered ? 5 : 3}
                              fill="#6366f1"
                              stroke={theme === 'light' ? '#ffffff' : '#090d16'}
                              strokeWidth={isHovered ? 2 : 1}
                            />
                          )}

                          {isHovered && (
                            <g>
                              <rect 
                                x={point.x + (idx > snapCurve.points.length - 10 ? -165 : 12)}
                                y={Math.min(snapCurve.height - 110, Math.max(10, point.y - 50))}
                                width="150"
                                height="95"
                                rx="10"
                                fill={theme === 'light' ? '#f8fafc' : '#070a13'}
                                stroke="rgba(99,102,241,0.4)"
                                strokeWidth="1.5"
                                className="shadow-2xl opacity-95"
                              />
                              <text 
                                x={point.x + (idx > snapCurve.points.length - 10 ? -155 : 22)}
                                y={Math.min(snapCurve.height - 110, Math.max(10, point.y - 50)) + 18}
                                className="text-[9.5px] font-mono font-extrabold text-indigo-400"
                              >
                                Snapshot @ {point.snapshot.timestamp}
                              </text>
                              <text 
                                x={point.x + (idx > snapCurve.points.length - 10 ? -155 : 22)}
                                y={Math.min(snapCurve.height - 110, Math.max(10, point.y - 50)) + 33}
                                fill="#94a3b8"
                                className="text-[8.5px] font-mono"
                              >
                                Balance: <tspan className="font-bold text-white">${point.snapshot.balance.toFixed(2)}</tspan>
                              </text>
                              <text 
                                x={point.x + (idx > snapCurve.points.length - 10 ? -155 : 22)}
                                y={Math.min(snapCurve.height - 110, Math.max(10, point.y - 50)) + 48}
                                fill="#94a3b8"
                                className="text-[8.5px] font-mono"
                              >
                                Daily Profit: <tspan className={`font-bold ${point.snapshot.dailyProfit >= 0 ? 'text-[#00e5a0]' : 'text-rose-400'}`}>{point.snapshot.dailyProfit >= 0 ? '+' : ''}${point.snapshot.dailyProfit.toFixed(2)}</tspan>
                              </text>
                              <text 
                                x={point.x + (idx > snapCurve.points.length - 10 ? -155 : 22)}
                                y={Math.min(snapCurve.height - 110, Math.max(10, point.y - 50)) + 63}
                                fill="#94a3b8"
                                className="text-[8.5px] font-mono"
                              >
                                Win Rate: <tspan className="font-bold text-white">{point.snapshot.winRate}%</tspan>
                              </text>
                              <text 
                                x={point.x + (idx > snapCurve.points.length - 10 ? -155 : 22)}
                                y={Math.min(snapCurve.height - 110, Math.max(10, point.y - 50)) + 76}
                                fill="#94a3b8"
                                className="text-[8px] font-mono"
                              >
                                Mode: <tspan className="font-bold text-amber-400 uppercase">{point.snapshot.accountMode}</tspan> | Stake: <tspan className="font-bold text-white">${point.snapshot.currentStake}</tspan>
                              </text>
                              <text 
                                x={point.x + (idx > snapCurve.points.length - 10 ? -155 : 22)}
                                y={Math.min(snapCurve.height - 110, Math.max(10, point.y - 50)) + 88}
                                fill="#64748b"
                                className="text-[7.5px] font-mono"
                              >
                                Strategy: {point.snapshot.activeStrategy}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                )}
              </div>
            )}
          </div>

          {/* HISTORICAL SNAPSHOTS TABLE */}
          <div className="space-y-2">
            <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 select-none">
              📁 DETAILED RECORD ARCHIVE (CHRONOLOGICAL)
            </span>

            <div className="overflow-x-auto rounded-xl border border-[#ffffff06] bg-slate-950/20">
              <table className="w-full text-left font-mono text-[9px] border-collapse">
                <thead>
                  <tr className="border-b border-[#ffffff10] text-slate-400 uppercase text-[8px] bg-slate-950/40">
                    <th className="p-3">Time</th>
                    <th className="p-3">Account Mode</th>
                    <th className="p-3">Capital Balance</th>
                    <th className="p-3">Daily Profit/Loss</th>
                    <th className="p-3">Win Rate</th>
                    <th className="p-3">Active Stake</th>
                    <th className="p-3">Strategy ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ffffff04]">
                  {systemSnapshots.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-slate-500">
                        No snapshot telemetry files logged yet.
                      </td>
                    </tr>
                  ) : (
                    [...systemSnapshots].reverse().map((snap) => (
                      <tr key={snap.id} className="hover:bg-[#ffffff02] transition-colors">
                        <td className="p-3 font-bold text-slate-300">{snap.timestamp}</td>
                        <td className="p-3">
                          <span className={`px-1.5 py-0.5 rounded text-[7.5px] font-bold uppercase ${
                            snap.accountMode === 'real' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}>
                            {snap.accountMode}
                          </span>
                        </td>
                        <td className="p-3 text-[#00e5a0] font-bold">${snap.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td className={`p-3 font-bold ${snap.dailyProfit >= 0 ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                          {snap.dailyProfit >= 0 ? '+' : ''}${snap.dailyProfit.toFixed(2)}
                        </td>
                        <td className="p-3 font-bold text-indigo-300">{snap.winRate}%</td>
                        <td className="p-3 text-slate-300">${snap.currentStake.toFixed(2)}</td>
                        <td className="p-3 text-slate-500 select-all">{snap.activeStrategy}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
