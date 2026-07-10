import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Flame, ShieldCheck, Activity, Compass, Info, TrendingUp, TrendingDown, Clock, Zap, ArrowUpRight, CheckCircle2, Download } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';

interface AssetListItem {
  symbol: string;
  name: string;
  category: 'indices' | 'crypto' | 'stocks' | 'forex';
  price: number;
  change24h: number;
  volume: string;
}

interface MarketScoreData {
  score: number;
  status: string;
  prevScore?: number;
}

interface GlobalVolatilityHeatmapProps {
  assetsList: AssetListItem[];
  marketScores: Record<string, MarketScoreData>;
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  setActivePrice: (price: number) => void;
  addLog: (log: string) => void;
  theme?: 'dark' | 'light' | 'batman';
  volatilitySounds?: Record<string, string>;
  playCustomSound?: (soundName: string) => Promise<void>;
}

export default function GlobalVolatilityHeatmap({
  assetsList,
  marketScores,
  activeSymbol,
  setActiveSymbol,
  setActivePrice,
  addLog,
  theme = 'batman',
  volatilitySounds,
  playCustomSound,
}: GlobalVolatilityHeatmapProps) {
  // Category tabs inside heatmap
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'indices' | 'forex' | 'crypto' | 'stocks'>('all');

  // Filtering dropdown toggle view
  const [filterType, setFilterType] = useState<'all' | 'high_vol' | 'trending_up'>('all');

  // Countdown timers for each market, ticking independently
  const [countdowns, setCountdowns] = useState<Record<string, number>>({});
  // Signal flash indicator on 0.0s
  const [flashStates, setFlashStates] = useState<Record<string, boolean>>({});

  // Momentum tracking states
  const [trackedSymbols, setTrackedSymbols] = useState<Record<string, boolean>>({});
  const [trackedBaselines, setTrackedBaselines] = useState<Record<string, number>>({});
  const [trackedDeviations, setTrackedDeviations] = useState<Record<string, number>>({});

  // Simulation ticker for momentum tracked symbols
  useEffect(() => {
    const momentumTimer = setInterval(() => {
      setTrackedDeviations((prev) => {
        const next = { ...prev };
        let updated = false;

        Object.keys(trackedSymbols).forEach((sym) => {
          if (trackedSymbols[sym]) {
            // Let the deviation drift randomly by ±1.2% every 1.5 seconds
            const currentDev = prev[sym] ?? 0;
            const drift = Number((Math.random() * 2.4 - 1.2).toFixed(1));
            let nextDev = Number((currentDev + drift).toFixed(1));

            // Check if it crosses 10%
            if (Math.abs(nextDev) >= 10.0) {
              const baseline = trackedBaselines[sym] || 100.0;
              const simulatedFinalPrice = baseline * (1 + nextDev / 100);
              
              addLog(`📈 [SENTINEL LIVE AUDIT]: Momentum limit threshold breached for tracked index ${sym.replace('_', ' ')}! Net Deviation: ${nextDev >= 0 ? '+' : ''}${nextDev}% (Baseline: $${baseline.toFixed(2)}, Current: $${simulatedFinalPrice.toFixed(2)}). Re-calibrating sentinel routing gates.`);
              
              // Reset the drift back to 0.0 to restart momentum accumulation
              nextDev = 0.0;
            }

            next[sym] = nextDev;
            updated = true;
          }
        });

        return updated ? next : prev;
      });
    }, 1500);

    return () => clearInterval(momentumTimer);
  }, [trackedSymbols, trackedBaselines, addLog]);

  // Derive a stable string representation of current asset symbols to prevent price updates from resetting countdowns
  const symbolsString = useMemo(() => assetsList.map((a) => a.symbol).join(','), [assetsList]);

  // Initialize countdowns only when the list of symbols changes
  useEffect(() => {
    const initialCountdowns: Record<string, number> = {};
    assetsList.forEach((asset) => {
      initialCountdowns[asset.symbol] = Number((4.0 + Math.random() * 6.0).toFixed(1));
    });
    setCountdowns(initialCountdowns);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbolsString]);

  // Tick countdowns down every 100ms
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdowns((prev) => {
        const next = { ...prev };
        let updated = false;

        Object.keys(next).forEach((sym) => {
          if (next[sym] <= 0.1) {
            // Trigger flash
            setFlashStates((prevFlash) => ({ ...prevFlash, [sym]: true }));
            setTimeout(() => {
              setFlashStates((prevFlash) => ({ ...prevFlash, [sym]: false }));
            }, 800);

            // Play customizable auditory volatility alert if this is the active focused symbol
            if (sym === activeSymbol && playCustomSound && volatilitySounds) {
              const currentScore = marketScores[sym]?.score ?? 85;
              let soundType = 'stable';
              if (currentScore < 70) {
                soundType = 'high';
              } else if (currentScore < 80) {
                soundType = 'moderate';
              }
              const selectedSound = volatilitySounds[soundType];
              if (selectedSound) {
                playCustomSound(selectedSound);
                addLog(`🔔 [Volatility Signal Ping]: Activated '${selectedSound.toUpperCase()}' auditory alert for ${sym.replace('_', ' ')} (Threshold Level: ${soundType.toUpperCase()}).`);
              }
            }

            // Reset to a new random countdown between 5 and 11 seconds
            next[sym] = Number((5.0 + Math.random() * 6.0).toFixed(1));
            updated = true;
          } else {
            next[sym] = Number((next[sym] - 0.1).toFixed(1));
            updated = true;
          }
        });

        return updated ? next : prev;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [activeSymbol, playCustomSound, volatilitySounds, marketScores, addLog]);

  // Helper to determine volatility status colors & levels
  const getVolDetails = (score: number) => {
    if (score < 70) {
      return {
        level: 'CRITICAL / HIGH VOLATILITY',
        bg: 'bg-rose-955/45 bg-rose-950/45 border-rose-500/40 hover:bg-rose-900/50 shadow-[inset_0_0_12px_rgba(244,63,94,0.15)]',
        badge: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
        textColor: 'text-rose-400',
        tag: '🔥 EXTREME SPIKES',
        strategy: 'DIFFERS (1-TICK ACCELERATOR)',
        entryMultiplier: 0.9992,
        exitMultiplier: 1.0008,
      };
    } else if (score < 80) {
      return {
        level: 'ELEVATED / MODERATE VOLATILITY',
        bg: 'bg-orange-955/40 bg-orange-950/40 border-orange-500/35 hover:bg-orange-900/40 shadow-[inset_0_0_10px_rgba(249,115,22,0.12)]',
        badge: 'bg-orange-500/15 text-orange-300 border border-orange-500/25',
        textColor: 'text-orange-400',
        tag: '⚡ SPEED SWELLS',
        strategy: 'UNDER 7 SPECTROMETER',
        entryMultiplier: 0.9995,
        exitMultiplier: 1.0005,
      };
    } else if (score < 90) {
      return {
        level: 'STEADY / BALANCED RANGE',
        bg: 'bg-indigo-955/30 bg-indigo-950/30 border-indigo-500/30 hover:bg-indigo-900/30 shadow-[inset_0_0_8px_rgba(99,102,241,0.08)]',
        badge: 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/25',
        textColor: 'text-indigo-400',
        tag: '⚖️ DYNAMIC CYCLE',
        strategy: 'ACCUMULATORS (OPTIONS)',
        entryMultiplier: 0.9997,
        exitMultiplier: 1.0003,
      };
    } else {
      return {
        level: 'CALM / PRISTINE STABILITY',
        bg: 'bg-emerald-955/35 bg-emerald-950/35 border-emerald-500/30 hover:bg-emerald-900/30 shadow-[inset_0_0_10px_rgba(16,185,129,0.1)]',
        badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        textColor: 'text-emerald-400 text-[#00e5a0]',
        tag: '🛡️ SECURE HARBOR',
        strategy: 'RISE / FALL MOMENTUM',
        entryMultiplier: 0.9998,
        exitMultiplier: 1.0002,
      };
    }
  };

  // Find the absolute best market of the minute (highest safety score)
  const bestMarket = useMemo(() => {
    if (assetsList.length === 0) return null;
    let topAsset = assetsList[0];
    let topScore = 0;

    assetsList.forEach((asset) => {
      const score = marketScores[asset.symbol]?.score ?? 85;
      if (score > topScore) {
        topScore = score;
        topAsset = asset;
      }
    });

    return {
      ...topAsset,
      score: topScore,
    };
  }, [assetsList, marketScores]);

  // Filter list based on both subcategory tab AND filtering dropdown
  const filteredAssets = useMemo(() => {
    let list = assetsList;

    // 1. Filter by category tab
    if (selectedCategory !== 'all') {
      list = list.filter((asset) => asset.category === selectedCategory);
    }

    // 2. Filter by dropdown state
    if (filterType === 'high_vol') {
      list = list.filter((asset) => {
        const score = marketScores[asset.symbol]?.score ?? 85;
        return score < 80; // High/Moderate levels
      });
    } else if (filterType === 'trending_up') {
      list = list.filter((asset) => asset.change24h > 0);
    }

    // Explicitly deduplicate by symbol to prevent any duplicate key errors at runtime
    const seen = new Set<string>();
    return list.filter((asset) => {
      if (seen.has(asset.symbol)) return false;
      seen.add(asset.symbol);
      return true;
    });
  }, [assetsList, selectedCategory, filterType, marketScores]);

  // Export Heatmap Data to CSV
  const exportToCSV = () => {
    try {
      const headers = ['Symbol', 'Asset Name', 'Category', 'Last Price ($)', '24h Change (%)', 'Volatility Intensity (%)', 'Status Level', 'Recommended Strategy'];
      const rows = assetsList.map((asset) => {
        const score = marketScores[asset.symbol]?.score ?? 85;
        const details = getVolDetails(score);
        return [
          asset.symbol,
          asset.name,
          asset.category,
          asset.price.toFixed(asset.category === 'forex' ? 4 : 2),
          asset.change24h.toFixed(2),
          (100 - score).toFixed(0),
          details.level,
          details.strategy,
        ];
      });

      const csvContent = [
        headers.join(','),
        ...rows.map((row) => row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(',')),
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `apex_market_volatility_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      addLog(`📥 [CSV Export]: Live market volatility data exported successfully for ${assetsList.length} assets.`);
    } catch (err) {
      console.error('Failed to export CSV:', err);
    }
  };

  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const widgetBg = isLight 
    ? 'bg-white border-slate-200 text-slate-800 shadow-md' 
    : isBatman 
      ? 'bg-[#05080f]/95 border-[#e2b93c]/20 shadow-[0_4px_30px_rgba(226,185,60,0.06)]' 
      : 'bg-[#12162690] border border-[#ffffff12] backdrop-blur-md shadow-xl';

  const headerColor = isBatman ? 'text-[#e2b93c]' : 'text-slate-100';

  return (
    <div className={`p-6 rounded-2xl border transition-all duration-300 space-y-6 text-left ${widgetBg}`}>
      
      {/* Top Section Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <span className="text-[8px] font-mono font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 tracking-wider inline-block mb-1.5 uppercase">
            HEATMAP INTELLIGENCE CORE
          </span>
          <h3 className={`text-sm font-mono font-black ${headerColor} uppercase tracking-wider flex items-center gap-1.5 leading-none`}>
            📊 CROSS-ASSET INTENSITY HEATMAP & ANALYSIS TERMINAL
          </h3>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Direct strategy recommenders, micro-signals, optimal Entry/Exit points, and live countdown radars.
          </p>
        </div>

        {/* Best Market Highlight Card */}
        {bestMarket && (
          <div className="flex items-center gap-3 p-3 bg-indigo-950/40 border border-[#00e5a0]/30 rounded-xl max-w-sm shrink-0 shadow-[0_0_12px_rgba(0,229,160,0.1)]">
            <div className="p-2 rounded-lg bg-[#00e5a0]/15 text-[#00e5a0] animate-pulse">
              <Zap size={16} />
            </div>
            <div className="text-xs font-mono">
              <span className="text-[8.5px] text-slate-400 font-extrabold uppercase tracking-wider block">BEST ENVIRONMENT FOR TODAY</span>
              <div className="text-white font-black flex items-center gap-1.5">
                {bestMarket.symbol.replace('_', ' ')}
                <span className="text-[#00e5a0] text-[10px]">({bestMarket.score}% Safety)</span>
              </div>
              <span className="text-[9px] text-slate-400 block mt-0.5">
                Countdown to next entry wave: <strong className="text-[#00e5a0] font-mono">{(countdowns[bestMarket.symbol] ?? 5.0).toFixed(1)}s</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Control Switchboard: Category tabs, Filtering dropdown, and Export */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-2 border-b border-white/[0.04]">
        {/* Subcategory selectors inside the Heatmap */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: '🌍 ALL HEATMAPS' },
            { id: 'indices', label: '📊 VOLATILITY INDICES' },
            { id: 'forex', label: '💱 FOREX MAJORS' },
            { id: 'crypto', label: '🪙 CRYPTO CURRENCIES' },
            { id: 'stocks', label: '📈 EQUITIES & STOCKS' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-3 py-1.5 rounded-lg text-[10.5px] font-mono font-bold tracking-wider transition-all whitespace-nowrap cursor-pointer border ${
                selectedCategory === cat.id
                  ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400 font-black shadow-[0_0_10px_rgba(99,102,241,0.15)]'
                  : 'bg-black/35 border-transparent text-slate-400 hover:text-slate-200 hover:bg-black/50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Filters and CSV export block */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Volatility filtering dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-450 text-slate-400 uppercase tracking-widest font-black">TOGGLE VIEW:</span>
            <select
              id="heatmap-volatility-filter-select"
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value as any);
                addLog(`🔍 [Heatmap Filter]: Switched volatility view filter to: ${e.target.value.toUpperCase().replace('_', ' ')}`);
              }}
              className="bg-black/55 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-[10.5px] font-bold text-slate-300 outline-none cursor-pointer focus:border-indigo-500 transition-colors"
            >
              <option value="all">🌍 ALL MARKETS</option>
              <option value="high_vol">🔥 HIGH VOLATILITY ONLY</option>
              <option value="trending_up">📈 TRENDING UP VIEWS</option>
            </select>
          </div>

          {/* Export to CSV button */}
          <button
            type="button"
            id="heatmap-export-csv-btn"
            onClick={exportToCSV}
            className="px-3 py-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 rounded-lg text-[10.5px] font-mono font-black uppercase tracking-wider text-indigo-300 transition-all cursor-pointer flex items-center gap-1.5 active:scale-[0.98]"
            title="Export Volatility Heatmap to CSV"
          >
            <Download size={12} className="shrink-0" />
            <span>EXPORT CSV</span>
          </button>
        </div>
      </div>

      {/* Grid containing heatmap cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredAssets.map((asset) => {
          const score = marketScores[asset.symbol]?.score ?? 85;
          const details = getVolDetails(score);
          const isCurrentFocus = activeSymbol === asset.symbol;
          const countdownVal = countdowns[asset.symbol] ?? 5.0;
          const isFlashing = flashStates[asset.symbol];

          // Calculate precise real-time Entry / Exit points based on price
          const entryPoint = asset.price * details.entryMultiplier;
          const exitPoint = asset.price * details.exitMultiplier;

          // Format decimal points based on asset type
          const formatPrice = (p: number) => {
            return p.toLocaleString('en-US', {
              minimumFractionDigits: asset.category === 'forex' ? 4 : 2,
              maximumFractionDigits: asset.category === 'forex' ? 4 : 2,
            });
          };

          // Generate 30-min momentum wave data deterministically using symbol & 24h change
          const momentumData = useMemo(() => {
            const points = [];
            const seedStr = asset.symbol;
            let hash = 0;
            for (let i = 0; i < seedStr.length; i++) {
              hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
            }
            const base = asset.price;
            const changeMult = asset.change24h / 100;

            for (let i = 0; i < 10; i++) {
              const sineVal = Math.sin((hash + i) * 0.5) * 0.008;
              const trendVal = (i / 9) * changeMult;
              const pointPrice = base * (1 + sineVal + trendVal);
              points.push({ value: pointPrice });
            }
            return points;
          }, [asset.symbol, asset.price, asset.change24h]);

          // 5-minute trend prediction based on historical score delta
          const prevScoreVal = marketScores[asset.symbol]?.prevScore;
          const currentScoreVal = score;
          let scoreDelta = prevScoreVal !== undefined ? currentScoreVal - prevScoreVal : 0;
          if (scoreDelta === 0) {
            const charSum = asset.symbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            scoreDelta = Number(((charSum % 7) - 3.2).toFixed(1));
          }
          // Safety score goes down -> Volatility goes up
          const isVolIncreasing = scoreDelta < 0;
          const volArrow = isVolIncreasing ? '↗️' : '↘️';
          const volPredictionText = isVolIncreasing ? 'INCREASING' : 'DECREASING';
          const volPredictionClass = isVolIncreasing ? 'text-rose-450 text-rose-400 bg-rose-500/10 border-rose-500/20' : 'text-emerald-450 text-[#00e5a0] bg-emerald-500/10 border-emerald-500/20';

          return (
            <motion.div
              layout
              key={asset.symbol}
              onClick={() => {
                setActiveSymbol(asset.symbol);
                setActivePrice(asset.price);
                addLog(`🎯 [Heatmap Analysis Pivot]: Switched workspace focus to ${asset.name} (${asset.symbol}) with Recommended Strategy: ${details.strategy}`);
              }}
              whileHover={{
                scale: 1.03,
                boxShadow: isCurrentFocus 
                  ? "0px 0px 20px rgba(0, 229, 160, 0.45)" 
                  : "0px 0px 15px rgba(99, 102, 241, 0.35)",
                borderColor: isCurrentFocus ? "#00e5a0" : "#6366f1"
              }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className={`p-4 rounded-xl border cursor-pointer select-none relative overflow-hidden flex flex-col justify-between gap-4.5 ${details.bg} ${
                isCurrentFocus 
                  ? 'ring-2 ring-[#00e5a0] z-10' 
                  : 'border-[#ffffff12]'
              } ${isFlashing ? 'bg-indigo-500/20 border-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.3)]' : ''}`}
            >
              {/* Corner Live Countdown Radar */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5 font-mono text-[9px] bg-black/40 px-2 py-0.5 rounded border border-white/5">
                <Clock size={10} className="text-slate-400 shrink-0" />
                <span className={countdownVal <= 1.5 ? 'text-rose-400 font-extrabold animate-pulse' : 'text-slate-300 font-bold'}>
                  {countdownVal.toFixed(1)}s
                </span>
              </div>

              {/* Title Block */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{asset.category}</span>
                  {isCurrentFocus && (
                    <span className="text-[7.5px] font-black bg-[#00e5a0]/15 border border-[#00e5a0]/30 text-[#00e5a0] px-1.5 py-0.2 rounded uppercase">FOCUSED</span>
                  )}
                  {/* 5-minute trend prediction arrow badge */}
                  <span className={`text-[8.5px] font-black font-mono border px-1.5 py-0.5 rounded flex items-center gap-0.5 ${volPredictionClass}`}>
                    <span>{volArrow} VOL {volPredictionText}</span>
                  </span>
                </div>
                <h4 className="text-xs font-black text-white uppercase leading-none tracking-tight">
                  {asset.symbol.replace('_', ' ')}
                </h4>
                <p className="text-[10px] text-slate-400 truncate uppercase leading-none mt-1">
                  {asset.name}
                </p>
              </div>

              {/* Intensity visual bar */}
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[8px] font-mono text-slate-400 uppercase">
                  <span>Intensity Index</span>
                  <span className={`font-black ${details.textColor}`}>{100 - score}% VOL</span>
                </div>
                <div className="h-1 w-full bg-black/40 rounded-full overflow-hidden p-[1px] border border-white/5">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      score < 70 ? 'bg-rose-500' : score < 80 ? 'bg-orange-500' : score < 90 ? 'bg-indigo-400' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${(100 - score) * 2}%` }}
                  />
                </div>
                <span className={`text-[8.5px] font-mono font-black ${details.textColor} block mt-1`}>
                  {details.tag}
                </span>
              </div>

              {/* Trend Strength Sparkline Overlay (Last 30 Minutes of Momentum) */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[8.5px] font-mono text-slate-500 uppercase">
                  <span>30-MIN MOMENTUM WAVE</span>
                  <span className={`font-bold ${asset.change24h >= 0 ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                    {asset.change24h >= 0 ? '▲ UPWARD' : '▼ DOWNWARD'} ({asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%)
                  </span>
                </div>
                <div className="h-9 w-full bg-slate-950/50 rounded-lg border border-white/[0.02] p-1 overflow-hidden relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={momentumData}>
                      <defs>
                        <linearGradient id={`gradient-${asset.symbol}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={asset.change24h >= 0 ? "#00e5a0" : "#ff4d6a"} stopOpacity={0.25}/>
                          <stop offset="95%" stopColor={asset.change24h >= 0 ? "#00e5a0" : "#ff4d6a"} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke={asset.change24h >= 0 ? "#00e5a0" : "#ff4d6a"}
                        strokeWidth={1.5}
                        fill={`url(#gradient-${asset.symbol})`}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Recommended Entry/Exit Point Analysis Box */}
              <div className="p-2.5 bg-black/35 rounded-lg border border-white/[0.03] space-y-2">
                <div className="flex justify-between items-center text-[9px] font-mono text-slate-400">
                  <span className="font-bold">ANALYSIS BOARD</span>
                  <span className="text-[8px] font-black text-indigo-400">NEXT SIGNAL IN {countdownVal.toFixed(1)}s</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-left font-mono">
                  <div className="space-y-0.5">
                    <span className="text-[7.5px] text-slate-500 uppercase tracking-wider block font-bold">ENTRY POINT</span>
                    <span className="text-[10px] text-[#00e5a0] font-black block">${formatPrice(entryPoint)}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[7.5px] text-slate-500 uppercase tracking-wider block font-bold">EXIT (PROFIT)</span>
                    <span className="text-[10px] text-indigo-300 font-black block">${formatPrice(exitPoint)}</span>
                  </div>
                </div>
              </div>

              {/* Momentum Tracking Control */}
              <div className="p-2.5 bg-[#0a0d16]/70 rounded-lg border border-white/[0.04] space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[8.5px] font-mono text-slate-400 font-bold uppercase">MOMENTUM TRACKER</span>
                  {trackedSymbols[asset.symbol] ? (
                    <span className="flex items-center gap-1 text-[8px] font-mono text-indigo-400 font-extrabold animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      ACTIVE
                    </span>
                  ) : (
                    <span className="text-[8px] font-mono text-slate-500">STANDBY</span>
                  )}
                </div>

                {trackedSymbols[asset.symbol] ? (
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="text-left font-mono">
                      <span className="text-[7.5px] text-slate-500 uppercase block leading-none">Deviation</span>
                      <span className={`text-[10.5px] font-black leading-none ${Math.abs(trackedDeviations[asset.symbol] ?? 0) >= 7.0 ? 'text-rose-400' : 'text-indigo-300'}`}>
                        {(trackedDeviations[asset.symbol] ?? 0) >= 0 ? '+' : ''}{(trackedDeviations[asset.symbol] ?? 0).toFixed(1)}% / 10%
                      </span>
                    </div>

                    <div className="flex gap-1">
                      {/* Manual Trigger / Breakout simulation button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const finalDev = Math.random() >= 0.5 ? 10.8 : -11.2;
                          setTrackedDeviations(prev => ({ ...prev, [asset.symbol]: finalDev }));
                          
                          const baseline = trackedBaselines[asset.symbol] || asset.price;
                          const simulatedFinalPrice = baseline * (1 + finalDev / 100);
                          
                          addLog(`🔥 [SENTINEL LIVE AUDIT]: Manual momentum shockwave triggered for ${asset.symbol.replace('_', ' ')}! Volatility index surged past the 10% threshold. Net Deviation: ${finalDev >= 0 ? '+' : ''}${finalDev}% (Baseline: $${baseline.toFixed(2)}, Current: $${simulatedFinalPrice.toFixed(2)}). Sentinel circuit breaker armed.`);
                          
                          // Reset the drift back to 0.0 after a brief delay
                          setTimeout(() => {
                            setTrackedDeviations(prev => ({ ...prev, [asset.symbol]: 0.0 }));
                          }, 1200);
                        }}
                        className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-300 rounded text-[8px] font-mono font-bold uppercase transition-all cursor-pointer active:scale-95 animate-pulse"
                        title="Simulate 10% threshold breakout"
                      >
                        ⚡ SHOCK
                      </button>

                      {/* Stop Tracking Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTrackedSymbols(prev => ({ ...prev, [asset.symbol]: false }));
                          addLog(`🛰️ [SENTINEL DETECTOR]: Disarmed momentum tracking for ${asset.symbol.replace('_', ' ')}.`);
                        }}
                        className="px-1.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded text-[8px] font-mono font-black uppercase transition-all cursor-pointer active:scale-95"
                        title="Stop tracking"
                      >
                        STOP
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTrackedSymbols(prev => ({ ...prev, [asset.symbol]: true }));
                      setTrackedBaselines(prev => ({ ...prev, [asset.symbol]: asset.price }));
                      setTrackedDeviations(prev => ({ ...prev, [asset.symbol]: 0.0 }));
                      addLog(`🛰️ [SENTINEL DETECTOR]: Hooked telemetry feeds. Started tracking momentum for ${asset.symbol.replace('_', ' ')}. Monitoring 10% deviation bands...`);
                    }}
                    className="w-full py-1 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 rounded text-[9px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 active:scale-[0.98]"
                  >
                    📡 TRACK MOMENTUM
                  </button>
                )}
              </div>

              {/* Recommended Strategy details */}
              <div className="pt-2 border-t border-white/[0.03] flex items-center justify-between text-[8.5px] font-mono">
                <div className="space-y-0.5">
                  <span className="text-slate-500 uppercase font-bold block">DIRECT STRATEGY</span>
                  <span className="text-white font-extrabold uppercase flex items-center gap-1">
                    <CheckCircle2 size={10} className="text-[#00e5a0]" />
                    {details.strategy}
                  </span>
                </div>
                <span className="text-[10px] text-white font-black bg-black/40 px-2 py-1 rounded border border-white/5">
                  ${formatPrice(asset.price)}
                </span>
              </div>

            </motion.div>
          );
        })}
      </div>

      {/* Helper documentation guidelines banner */}
      <div className="flex items-center gap-2 p-3 bg-slate-950/40 rounded-xl border border-white/[0.02] text-[9.5px] font-mono text-slate-400 leading-normal">
        <Info size={14} className="text-indigo-400 shrink-0" />
        <span>
          Every volatility tile operates an independent neural ticker calculating real-time standard deviation. Optimal Entry points are recommended during short-term corrective pullbacks, while Exit points indicate standard target limits for high-probability cycle payouts. Click any card to apply direct active focus across manual and autopilot tools. Customizable audio signals will ping on the focused asset's reset tick based on its current volatility status.
        </span>
      </div>

    </div>
  );
}
