import React, { useState, useMemo, useEffect } from 'react';
import {
  ComposedChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell
} from 'recharts';
import {
  TrendingUp,
  Activity,
  ShieldAlert,
  Percent,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Shield,
  Zap,
  RefreshCw,
  Info,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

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

interface DailyProfitDrawdownChartProps {
  journals: TradeJournalEntry[];
  theme: 'dark' | 'light' | 'batman';
}

interface HourlyDataPoint {
  time: string;
  hourIndex: number;
  netProfit: number;
  cumulativeProfit: number;
  balance: number;
  peakBalance: number;
  drawdown: number;
  drawdownPercent: number;
  tradesCount: number;
  winRate: number;
}

export default function DailyProfitDrawdownChart({ journals, theme }: DailyProfitDrawdownChartProps) {
  const [dataSource, setDataSource] = useState<'live' | 'simulation'>('simulation');
  const [drawdownUnit, setDrawdownUnit] = useState<'usd' | 'percent'>('percent');
  const [showLog, setShowLog] = useState<boolean>(true);
  const [volatilityBoost, setVolatilityBoost] = useState<boolean>(false);
  const [logs, setLogs] = useState<string[]>([
    '⚙️ [SYSTEM]: Drawdown monitoring pipeline synchronized.',
    '🕒 [SYSTEM]: Rolling 24h tracker calibrated with local timezone coordinates.'
  ]);

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [`[${time}] ${msg}`, ...prev.slice(0, 24)]);
  };

  // Generate simulated 24-hour rolling data
  const simulatedData = useMemo(() => {
    const currentHour = new Date().getHours();
    const data: HourlyDataPoint[] = [];
    const baseBalance = 10000;
    let cumulativeProfit = 0;
    let peakBalance = baseBalance;

    // Standard high-fidelity pattern simulating a volatile but profitable 24h HFT run
    const profitPattern = [
      15.50, 22.10, -8.40, 18.90, 31.25, // Hours 0-4 (Steady climb)
      -95.00, -120.00, -65.00, 45.30, 85.00, // Hours 5-9 (Severe drawdown & initial bounce)
      110.20, 145.60, 22.40, 18.50, -45.00, // Hours 10-14 (Strong recovery to new peak, small dip)
      -180.00, -150.00, -90.00, 120.00, 210.50, // Hours 15-19 (Second deep drawdown & explosive V-recovery)
      135.40, 88.90, -35.20, 115.80 // Hours 20-23 (Stable finish near all-time high)
    ];

    // If volatility boost is enabled, amplify the losses to trigger drawdown alarms
    const pattern = profitPattern.map(p => {
      if (volatilityBoost) {
        return p < 0 ? p * 2.5 : p * 0.8;
      }
      return p;
    });

    for (let i = 23; i >= 0; i--) {
      const hour = (currentHour - i + 24) % 24;
      const timeStr = `${String(hour).padStart(2, '0')}:00`;
      
      const netProfit = pattern[23 - i];
      cumulativeProfit += netProfit;
      const balance = baseBalance + cumulativeProfit;
      
      if (balance > peakBalance) {
        peakBalance = balance;
      }

      const drawdown = peakBalance - balance;
      const drawdownPercent = (drawdown / peakBalance) * 100;
      
      // Simulated trades count & win rate
      const isProfitable = netProfit > 0;
      const tradesCount = isProfitable ? Math.floor(Math.random() * 5) + 3 : Math.floor(Math.random() * 4) + 2;
      const winRate = isProfitable ? Math.floor(Math.random() * 20) + 75 : Math.floor(Math.random() * 25) + 40;

      data.push({
        time: timeStr,
        hourIndex: 23 - i,
        netProfit: Number(netProfit.toFixed(2)),
        cumulativeProfit: Number(cumulativeProfit.toFixed(2)),
        balance: Number(balance.toFixed(2)),
        peakBalance: Number(peakBalance.toFixed(2)),
        drawdown: Number(drawdown.toFixed(2)),
        drawdownPercent: Number(drawdownPercent.toFixed(3)),
        tradesCount,
        winRate
      });
    }

    return data;
  }, [volatilityBoost]);

  // Live data parser for the rolling 24-hour period
  const liveData = useMemo(() => {
    if (journals.length === 0) return [];

    const currentHour = new Date().getHours();
    const now = new Date();
    const data: HourlyDataPoint[] = [];
    const baseBalance = 10000;
    let cumulativeProfit = 0;
    let peakBalance = baseBalance;

    // Create 24 hourly buckets going backward from current hour
    const buckets = Array.from({ length: 24 }).map((_, i) => {
      const targetHour = (currentHour - (23 - i) + 24) % 24;
      return {
        hour: targetHour,
        label: `${String(targetHour).padStart(2, '0')}:00`,
        trades: [] as TradeJournalEntry[]
      };
    });

    // Sort journals oldest to newest
    const sortedJournals = [...journals].reverse();

    sortedJournals.forEach(entry => {
      try {
        let entryDate: Date;
        if (!isNaN(Number(entry.timestamp))) {
          entryDate = new Date(Number(entry.timestamp));
        } else {
          entryDate = new Date(entry.timestamp);
        }

        if (isNaN(entryDate.getTime())) return;

        // Check if within last 24 hours
        const diffMs = now.getTime() - entryDate.getTime();
        if (diffMs >= 0 && diffMs <= 24 * 60 * 60 * 1000) {
          const entryHour = entryDate.getHours();
          const bucket = buckets.find(b => b.hour === entryHour);
          if (bucket) {
            bucket.trades.push(entry);
          }
        }
      } catch (e) {
        // Safe bypass
      }
    });

    // Populate the 24 hour sequential array
    buckets.forEach((bucket, idx) => {
      let netProfit = 0;
      let wins = 0;
      const tradesCount = bucket.trades.length;

      bucket.trades.forEach(t => {
        netProfit += t.profit;
        if (t.result === 'GAIN') {
          wins += 1;
        }
      });

      cumulativeProfit += netProfit;
      const balance = baseBalance + cumulativeProfit;
      
      if (balance > peakBalance) {
        peakBalance = balance;
      }

      const drawdown = peakBalance - balance;
      const drawdownPercent = (drawdown / peakBalance) * 100;
      const winRate = tradesCount > 0 ? Math.round((wins / tradesCount) * 100) : 0;

      data.push({
        time: bucket.label,
        hourIndex: idx,
        netProfit: Number(netProfit.toFixed(2)),
        cumulativeProfit: Number(cumulativeProfit.toFixed(2)),
        balance: Number(balance.toFixed(2)),
        peakBalance: Number(peakBalance.toFixed(2)),
        drawdown: Number(drawdown.toFixed(2)),
        drawdownPercent: Number(drawdownPercent.toFixed(3)),
        tradesCount,
        winRate
      });
    });

    return data;
  }, [journals]);

  // Determine active dataset
  const activeData = useMemo(() => {
    if (dataSource === 'live' && journals.length > 0) {
      return liveData;
    }
    return simulatedData;
  }, [dataSource, liveData, simulatedData, journals]);

  const maxDD = useMemo(() => {
    if (activeData.length === 0) return 0;
    return Math.max(...activeData.map(d => d.drawdownPercent));
  }, [activeData]);

  const lastLoggedDDPRef = React.useRef<string>('');

  // Handle auto notifications for simulated drawdown threshold breach
  useEffect(() => {
    if (activeData.length === 0) return;
    let alertMsg = '';
    if (maxDD > 3.5) {
      alertMsg = `🚨 [ALERT]: Rolling drawdown peak reached ${maxDD.toFixed(2)}%. Critical threshold exceeded!`;
    } else if (maxDD > 1.5) {
      alertMsg = `⚠️ [WARNING]: Rolling drawdown elevated to ${maxDD.toFixed(2)}%. Approaching risk limit.`;
    } else {
      alertMsg = `🛡️ [STABLE]: Account drawdown is in optimal safe state. (${maxDD.toFixed(2)}% peak).`;
    }

    if (alertMsg !== lastLoggedDDPRef.current) {
      lastLoggedDDPRef.current = alertMsg;
      addLog(alertMsg);
    }
  }, [maxDD, dataSource, activeData.length]);

  // Calculate stats summary
  const stats = useMemo(() => {
    if (activeData.length === 0) {
      return {
        totalNetProfit: 0,
        maxDrawdownPercent: 0,
        maxDrawdownUSD: 0,
        safetyRating: 100,
        recoveryStatus: 'N/A',
        winRate: 0,
        tradesTotal: 0
      };
    }

    let totalNetProfit = 0;
    let maxDrawdownPercent = 0;
    let maxDrawdownUSD = 0;
    let totalTrades = 0;
    let accumulatedWins = 0;

    activeData.forEach(d => {
      totalNetProfit += d.netProfit;
      if (d.drawdownPercent > maxDrawdownPercent) {
        maxDrawdownPercent = d.drawdownPercent;
      }
      if (d.drawdown > maxDrawdownUSD) {
        maxDrawdownUSD = d.drawdown;
      }
      totalTrades += d.tradesCount;
      accumulatedWins += (d.winRate / 100) * d.tradesCount;
    });

    const averageWinRate = totalTrades > 0 ? Math.round((accumulatedWins / totalTrades) * 100) : 80;
    const safetyRating = Math.max(0, Math.min(100, 100 - maxDrawdownPercent * 15));

    let recoveryStatus = 'STABLE';
    const lastDD = activeData[activeData.length - 1]?.drawdownPercent || 0;
    if (lastDD === 0 && maxDrawdownPercent > 0) {
      recoveryStatus = 'FULLY RECOVERED';
    } else if (lastDD < maxDrawdownPercent * 0.3 && lastDD > 0) {
      recoveryStatus = 'OPTIMAL RECOVERY';
    } else if (lastDD >= maxDrawdownPercent * 0.8 && lastDD > 1.5) {
      recoveryStatus = 'DEEP DRAWDOWN';
    }

    return {
      totalNetProfit: Number(totalNetProfit.toFixed(2)),
      maxDrawdownPercent: Number(maxDrawdownPercent.toFixed(2)),
      maxDrawdownUSD: Number(maxDrawdownUSD.toFixed(2)),
      safetyRating: Number(safetyRating.toFixed(1)),
      recoveryStatus,
      winRate: averageWinRate,
      tradesTotal: totalTrades
    };
  }, [activeData]);

  const colors = useMemo(() => {
    const isLight = theme === 'light';
    const isBatman = theme === 'batman';
    return {
      profit: '#00e5a0',
      loss: '#ff4d6a',
      drawdown: '#ff4d6a',
      drawdownArea: 'rgba(255, 77, 106, 0.15)',
      grid: isLight ? '#e2e8f0' : 'rgba(255, 255, 255, 0.03)',
      text: isLight ? '#334155' : '#8891b0',
      border: isLight ? 'border-slate-200' : isBatman ? 'border-yellow-500/20' : 'border-white/[0.06]',
      bg: isLight ? 'bg-white' : isBatman ? 'bg-black' : 'bg-[#12162690]'
    };
  }, [theme]);

  return (
    <div
      id="titan-daily-profit-drawdown-chart"
      className={`relative p-5 rounded-2xl border transition-all duration-300 animate-fade-in ${colors.bg} ${colors.border}`}
    >
      {/* HEADER SECTION */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between pb-4 mb-4 border-b border-[#ffffff10] dark:border-slate-200/10 gap-4">
        <div className="flex items-center gap-2.5">
          <span className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 shadow-inner">
            <Activity size={18} className="animate-pulse" />
          </span>
          <div>
            <h4 className="font-mono text-xs font-black uppercase tracking-widest leading-none text-slate-250 dark:text-slate-100 flex items-center gap-2">
              📊 ROLLING 24H NET PROFIT & DRAWDOWN ANALYZER
            </h4>
            <p className="text-[10px] text-slate-400 font-mono mt-1.5">
              Dual-axis Composed Engine tracking real-time hourly net profits against peak-to-valley drawdown curves
            </p>
          </div>
        </div>

        {/* CONTROLS */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {/* Data Source Selector */}
          <div className="flex bg-slate-950/80 p-1 rounded-xl border border-slate-800/80">
            <button
              onClick={() => {
                setDataSource('simulation');
                addLog('⚙️ [DATA]: Switched to simulated high-fidelity historical drawdown feed.');
              }}
              className={`px-3 py-1 text-[9px] font-mono font-bold rounded-lg uppercase transition-all cursor-pointer ${
                dataSource === 'simulation'
                  ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Simulated Feed
            </button>
            <button
              onClick={() => {
                if (journals.length === 0) {
                  addLog('⚠️ [DATA]: Switched to Live failed. No trades recorded in local journal database.');
                  return;
                }
                setDataSource('live');
                addLog(`⚙️ [DATA]: Connected successfully to Live session feed (${journals.length} trades).`);
              }}
              className={`px-3 py-1 text-[9px] font-mono font-bold rounded-lg uppercase transition-all relative cursor-pointer ${
                dataSource === 'live'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              } ${journals.length === 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              Live Session
              {journals.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              )}
            </button>
          </div>

          {/* Unit Toggle */}
          <div className="flex bg-slate-950/80 p-1 rounded-xl border border-slate-800/80">
            <button
              onClick={() => {
                setDrawdownUnit('percent');
                addLog('⚙️ [DISPLAY]: Drawdown axis switched to Percentage (%) representation.');
              }}
              className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded-lg transition-all cursor-pointer ${
                drawdownUnit === 'percent'
                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              % Drawdown
            </button>
            <button
              onClick={() => {
                setDrawdownUnit('usd');
                addLog('⚙️ [DISPLAY]: Drawdown axis switched to Cash USD ($) absolute metrics.');
              }}
              className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded-lg transition-all cursor-pointer ${
                drawdownUnit === 'usd'
                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              $ Drawdown
            </button>
          </div>

          {/* Interactive Simulation Trigger */}
          <button
            onClick={() => {
              setVolatilityBoost(prev => !prev);
              addLog(`⚡ [SIMULATOR]: Volatility multiplier ${!volatilityBoost ? 'BOOSTED to 2.5x' : 'RESET to normal parameters'}. recalculating drawdown spikes.`);
            }}
            className={`px-3 py-1.5 rounded-xl text-[9px] font-mono font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              volatilityBoost
                ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30'
                : 'bg-slate-900 border border-white/[0.05] hover:border-white/[0.15] text-slate-300'
            }`}
          >
            <Zap size={11} className={volatilityBoost ? 'animate-bounce text-rose-400' : ''} />
            {volatilityBoost ? '💥 VOLATILITY: ACTIVE (2.5x)' : '⚡ BOOST VOLATILITY'}
          </button>
        </div>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-5 font-mono">
        {/* Total Net Profit */}
        <div className={`p-4 rounded-xl border border-slate-800/40 bg-slate-950/20 flex flex-col justify-between`}>
          <div className="flex justify-between items-center text-slate-400 text-[9.5px] uppercase font-bold">
            <span>24h Net Profit</span>
            <DollarSign size={12} className="text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className={`text-lg font-black leading-none ${stats.totalNetProfit >= 0 ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
              {stats.totalNetProfit >= 0 ? '+' : ''}${stats.totalNetProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            {stats.totalNetProfit !== 0 && (
              <span className={`text-[8.5px] font-bold ${stats.totalNetProfit >= 0 ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                {stats.totalNetProfit >= 0 ? <ArrowUpRight size={10} className="inline" /> : <ArrowDownRight size={10} className="inline" />}
              </span>
            )}
          </div>
          <span className="text-[8px] text-slate-500 mt-1 uppercase">
            Hourly net yields accumulated
          </span>
        </div>

        {/* Max Drawdown */}
        <div className={`p-4 rounded-xl border border-slate-800/40 bg-slate-950/20 flex flex-col justify-between`}>
          <div className="flex justify-between items-center text-slate-400 text-[9.5px] uppercase font-bold">
            <span>Max 24h Drawdown</span>
            <ShieldAlert size={12} className="text-rose-400 animate-pulse" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black leading-none text-rose-400">
              {drawdownUnit === 'percent' ? `${stats.maxDrawdownPercent}%` : `$${stats.maxDrawdownUSD.toFixed(2)}`}
            </span>
          </div>
          <span className="text-[8px] text-slate-500 mt-1 uppercase">
            Peak drawdown stress coordinate
          </span>
        </div>

        {/* Safety Rating */}
        <div className={`p-4 rounded-xl border border-slate-800/40 bg-slate-950/20 flex flex-col justify-between`}>
          <div className="flex justify-between items-center text-slate-400 text-[9.5px] uppercase font-bold">
            <span>Drawdown State</span>
            <Shield size={12} className={stats.maxDrawdownPercent > 3.5 ? 'text-rose-400' : stats.maxDrawdownPercent > 1.5 ? 'text-amber-400' : 'text-emerald-400'} />
          </div>
          <div className="mt-2">
            <span className={`text-xs font-black tracking-widest uppercase px-2 py-1.5 rounded-lg border font-mono ${
              stats.maxDrawdownPercent > 3.5
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 animate-pulse'
                : stats.maxDrawdownPercent > 1.5
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-[#00e5a0]'
            }`}>
              {stats.maxDrawdownPercent > 3.5 ? 'CRITICAL LIMIT' : stats.maxDrawdownPercent > 1.5 ? 'MODERATE RISK' : 'SAFE ZONE'}
            </span>
          </div>
          <span className="text-[8px] text-slate-500 mt-1 uppercase">
            Safety threshold status
          </span>
        </div>

        {/* Recovery Status */}
        <div className={`p-4 rounded-xl border border-slate-800/40 bg-slate-950/20 flex flex-col justify-between`}>
          <div className="flex justify-between items-center text-slate-400 text-[9.5px] uppercase font-bold">
            <span>Recovery Status</span>
            <RefreshCw size={12} className="text-indigo-400" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black leading-none text-indigo-400">
              {stats.recoveryStatus}
            </span>
          </div>
          <span className="text-[8px] text-slate-500 mt-1 uppercase">
            Current valley-to-peak phase
          </span>
        </div>
      </div>

      {/* CHART DRAW PANEL */}
      <div className="w-full bg-slate-950/70 rounded-xl border border-slate-900/80 p-3 h-72 sm:h-80 relative">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={activeData} margin={{ top: 15, right: -5, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="composedProfit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={colors.profit} stopOpacity={0.4} />
                <stop offset="95%" stopColor={colors.profit} stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="composedDrawdown" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={colors.drawdown} stopOpacity={0.25} />
                <stop offset="95%" stopColor={colors.drawdown} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
            <XAxis
              dataKey="time"
              stroke={colors.text}
              fontSize={9}
              tickLine={false}
              fontFamily="Courier, monospace"
            />
            
            {/* Left Y-Axis for Net Profit */}
            <YAxis
              yAxisId="profit"
              stroke={colors.text}
              fontSize={9}
              tickLine={false}
              fontFamily="Courier, monospace"
              label={{
                value: 'NET PROFIT ($)',
                angle: -90,
                position: 'insideLeft',
                style: { fontSize: '7.5px', fill: colors.text, fontFamily: 'monospace', fontWeight: 'bold' },
                offset: 10
              }}
            />

            {/* Right Y-Axis for Drawdown */}
            <YAxis
              yAxisId="drawdown"
              orientation="right"
              stroke={colors.text}
              fontSize={9}
              tickLine={false}
              fontFamily="Courier, monospace"
              domain={drawdownUnit === 'percent' ? [0, 'dataMax + 1'] : [0, 'dataMax + 50']}
              reversed={true} // Reversing to show drawdowns pointing downwards, highly intuitive!
              label={{
                value: drawdownUnit === 'percent' ? 'DRAWDOWN (%)' : 'DRAWDOWN ($)',
                angle: 90,
                position: 'insideRight',
                style: { fontSize: '7.5px', fill: '#ff4d6a', fontFamily: 'monospace', fontWeight: 'bold' },
                offset: 5
              }}
            />

            <Tooltip content={<CustomChartTooltip drawdownUnit={drawdownUnit} colors={colors} />} />
            
            <Legend 
              wrapperStyle={{ fontSize: '8px', fontFamily: 'monospace', marginTop: '10px' }} 
              verticalAlign="bottom" 
              height={15}
            />

            {/* Area for Drawdown (Reversed on Right Axis so it forms "gaps" representing valleys in the equity curve) */}
            <Area
              yAxisId="drawdown"
              name="Peak Drawdown"
              type="monotone"
              dataKey={drawdownUnit === 'percent' ? 'drawdownPercent' : 'drawdown'}
              stroke={colors.drawdown}
              strokeWidth={1.5}
              fill="url(#composedDrawdown)"
              dot={false}
            />

            {/* Bars for Net Profit per hour */}
            <Bar
              yAxisId="profit"
              name="Hourly Profit"
              dataKey="netProfit"
              radius={[3, 3, 0, 0]}
            >
              {activeData.map((entry, index) => {
                const isPositive = entry.netProfit >= 0;
                return (
                  <Cell
                    key={`cell-${index}`}
                    fill={isPositive ? colors.profit : colors.loss}
                    fillOpacity={0.6}
                  />
                );
              })}
            </Bar>

            {/* Line for Cumulative Profit trend */}
            <Line
              yAxisId="profit"
              name="Cumulative Profit"
              type="monotone"
              dataKey="cumulativeProfit"
              stroke="#818cf8"
              strokeWidth={2}
              dot={{ r: 2.5, stroke: '#070a13', strokeWidth: 1 }}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* FOOTER LEGEND */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between text-[8.5px] font-mono text-slate-500 mt-3 gap-2 border-t border-[#ffffff04] pt-3">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded bg-[#00e5a0]/60" /> HOURLY POSITIVE RETURN
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded bg-[#ff4d6a]/60" /> HOURLY NEGATIVE RETURN
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#818cf8]" /> CUMULATIVE RETURN LINE
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded bg-[#ff4d6a]/20 border border-[#ff4d6a]/60" /> ACCOUNT DRAWDOWN VALLEY
          </span>
        </div>
        <span className="italic shrink-0">
          {dataSource === 'simulation' ? '⚡ Simulated 24h feed' : '📊 Real-time live analytics'}
        </span>
      </div>

      {/* LOGS narrative feed */}
      <div className="mt-4 p-3 bg-slate-950/50 rounded-xl border border-white/[0.03]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Clock size={10} /> DRAWDOWN TRACKING LOG
          </span>
          <button
            onClick={() => setShowLog(!showLog)}
            className="text-[8px] font-mono text-indigo-400 hover:text-indigo-300 uppercase cursor-pointer"
          >
            {showLog ? 'Collapse Logs' : 'Expand Logs'}
          </button>
        </div>
        {showLog && (
          <div className="max-h-24 overflow-y-auto space-y-1 font-mono text-[8.5px] text-slate-400 scrollbar-thin divide-y divide-white/[0.01]">
            {logs.map((log, i) => (
              <div key={i} className="py-1 flex items-start gap-1.5">
                <span className="text-indigo-500 shrink-0">➔</span>
                <span>{log}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CustomChartTooltip({ active, payload, label, drawdownUnit, colors }: any) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const isGain = data.netProfit >= 0;

    return (
      <div className="bg-[#070a13] border-2 border-slate-800 p-3.5 rounded-xl font-mono shadow-2xl opacity-95 text-xs min-w-48 space-y-1.5 text-left">
        <div className="font-extrabold uppercase text-slate-100 flex items-center justify-between border-b border-slate-800 pb-1.5">
          <span>🕒 HOUR {label}</span>
          <span className={isGain ? 'text-[#00e5a0]' : 'text-[#ff4d6a]'}>
            {isGain ? '🏆 PROSPER' : '🚨 RECOIL'}
          </span>
        </div>
        <div className="space-y-1 text-[#8891b0] text-[10px]">
          <div className="flex justify-between">
            <span>Hourly Profit:</span>
            <span className={`font-bold ${isGain ? 'text-[#00e5a0]' : 'text-[#ff4d6a]'}`}>
              {isGain ? '+' : ''}${data.netProfit.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Cumulative Profit:</span>
            <span className="text-indigo-400 font-bold">${data.cumulativeProfit.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Account Balance:</span>
            <span className="text-slate-200 font-bold">${data.balance.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>24h Peak Balance:</span>
            <span className="text-slate-350 font-bold">${data.peakBalance.toLocaleString()}</span>
          </div>
          <div className="flex justify-between border-t border-slate-800/60 pt-1 mt-1">
            <span className="text-[#ff4d6a]">Account Drawdown:</span>
            <span className="text-[#ff4d6a] font-black">
              {drawdownUnit === 'percent'
                ? `${data.drawdownPercent.toFixed(3)}%`
                : `$${data.drawdown.toFixed(2)}`}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Trades Executed:</span>
            <span className="text-slate-200 font-bold">{data.tradesCount} pos</span>
          </div>
          <div className="flex justify-between">
            <span>Win Accuracy:</span>
            <span className="text-slate-200 font-bold">{data.winRate}%</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}
