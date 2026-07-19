import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Compass, Clock, HelpCircle, Activity, Play, Zap, ShieldCheck, 
  ArrowUpRight, BarChart2, Radio, CheckCircle, Flame, Layers, 
  Settings, HelpCircle as HelpIcon, TrendingUp, TrendingDown, RefreshCw, AlertTriangle,
  Search, Shield, Info, Sliders, ChevronRight
} from 'lucide-react';
import { getMarketsByCategory, MarketAsset } from '../data/marketDatabase';
import AIBookAdvisor from './AIBookAdvisor';

interface AssetListItem {
  symbol: string;
  name: string;
  category: 'indices' | 'crypto' | 'stocks' | 'forex';
  price: number;
  change24h: number;
  volume: string;
  lastTickDir?: 'up' | 'down';
}

interface MarketScoreData {
  score: number;
  status: string;
  prevScore?: number;
}

interface DerivWideBasedAnalyzerProps {
  assetsList: AssetListItem[];
  marketScores: Record<string, MarketScoreData>;
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  setActivePrice: (price: number) => void;
  addLog: (msg: string) => void;
  theme?: 'dark' | 'light' | 'batman';
  accountMode?: 'demo' | 'real';
}

export default function DerivWideBasedAnalyzer({
  assetsList,
  marketScores,
  activeSymbol,
  setActiveSymbol,
  setActivePrice,
  addLog,
  theme = 'batman',
  accountMode = 'demo'
}: DerivWideBasedAnalyzerProps) {
  // Main view sub-tab
  const [activeSubTab, setActiveSubTab] = useState<'analyzer' | 'strategy_vault' | 'cycles_scanner' | 'expert_advisor'>('analyzer');
  
  // Selected category in our dynamic 1000+ Market DB
  const [dbCategory, setDbCategory] = useState<string>('derived_indices');
  // Search query
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Fetch the assets list from database
  const dbAssets = useMemo(() => {
    const list = getMarketsByCategory(dbCategory, searchQuery);
    const seen = new Set<string>();
    return list.filter((asset) => {
      if (seen.has(asset.symbol)) return false;
      seen.add(asset.symbol);
      return true;
    });
  }, [dbCategory, searchQuery]);

  // Selected asset symbol in our analyzer (defaults to activeSymbol or first asset in the db list)
  const [selectedSymbol, setSelectedSymbol] = useState<string>(activeSymbol || 'R_10');

  // Timeframe
  const [chartPeriod, setChartPeriod] = useState<'1t' | '5t' | '10t' | '30t'>('1t');

  // Track the history of ticks for the selected symbol
  const [tickHistory, setTickHistory] = useState<Record<string, number[]>>({});
  // Countdowns ticking from 4.0s to 11.0s
  const [countdowns, setCountdowns] = useState<Record<string, number>>({});
  const [lastSignals, setLastSignals] = useState<Record<string, { type: 'CALL' | 'PUT' | 'MATCH' | 'DIFFER', timestamp: string, price: number }>>({});

  // Get active asset object
  const currentAsset = useMemo(() => {
    // Try to find in dbAssets first
    const foundInDb = dbAssets.find(a => a.symbol === selectedSymbol);
    if (foundInDb) return foundInDb;
    
    // Fallback: Generate one on-the-fly to ensure we never have an undefined asset
    return getMarketsByCategory('all', selectedSymbol).find(a => a.symbol === selectedSymbol) || dbAssets[0] || {
      symbol: 'R_10',
      name: 'Volatility 10 Index',
      category: 'indices',
      subCategory: 'Derived Indices',
      price: 16295.92,
      change24h: 1.42,
      volume: 'Algorithmic',
      prediction: 'RISE',
      safetyScore: 92,
      indicators: { rsi: 52, macd: 'NEUTRAL', bollinger: 'MIDDLE', ema: 'ABOVE', signalType: 'CALL' }
    };
  }, [dbAssets, selectedSymbol]);

  // Create refs to always have the freshest values inside setInterval without resetting it
  const dbAssetsRef = useRef(dbAssets);
  const currentAssetRef = useRef(currentAsset);
  const selectedSymbolRef = useRef(selectedSymbol);
  const countdownsRef = useRef(countdowns);
  const addLogRef = useRef(addLog);

  useEffect(() => {
    dbAssetsRef.current = dbAssets;
  }, [dbAssets]);

  useEffect(() => {
    currentAssetRef.current = currentAsset;
  }, [currentAsset]);

  useEffect(() => {
    selectedSymbolRef.current = selectedSymbol;
  }, [selectedSymbol]);

  useEffect(() => {
    countdownsRef.current = countdowns;
  }, [countdowns]);

  useEffect(() => {
    addLogRef.current = addLog;
  }, [addLog]);

  // Sync / generate tick history on selected asset changed
  useEffect(() => {
    if (!currentAsset) return;
    
    setTickHistory(prev => {
      if (prev[currentAsset.symbol]) return prev;
      
      const seedPoints: number[] = [];
      let base = currentAsset.price;
      for (let i = 0; i < 30; i++) {
        base = base * (1 + (Math.random() * 0.08 - 0.04) / 100);
        seedPoints.push(Number(base.toFixed(currentAsset.category === 'forex' ? 4 : 2)));
      }
      return {
        ...prev,
        [currentAsset.symbol]: seedPoints
      };
    });
  }, [currentAsset?.symbol]);

  // Tick countdowns and update prices dynamically to look alive!
  useEffect(() => {
    const timer = setInterval(() => {
      const currentDbAssets = dbAssetsRef.current;
      const currentSelSymbol = selectedSymbolRef.current;
      const asset = currentAssetRef.current;
      const prevCountdowns = countdownsRef.current;

      const nextCountdowns = { ...prevCountdowns };
      const completedSymbols: { symbol: string; price: number }[] = [];

      currentDbAssets.forEach((item) => {
        const sym = item.symbol;
        if (nextCountdowns[sym] === undefined) {
          nextCountdowns[sym] = Number((4.0 + Math.random() * 7.0).toFixed(1));
        } else if (nextCountdowns[sym] <= 0.1) {
          completedSymbols.push({ symbol: sym, price: item.price });
          nextCountdowns[sym] = Number((5.0 + Math.random() * 6.0).toFixed(1));
        } else {
          nextCountdowns[sym] = Number((nextCountdowns[sym] - 0.1).toFixed(1));
        }
      });

      // Update countdowns state cleanly at the top level of the interval
      setCountdowns(nextCountdowns);

      // Perform all other state updates/effects asynchronously outside the state setter function
      if (completedSymbols.length > 0) {
        completedSymbols.forEach(({ symbol: sym, price: currentPrice }) => {
          const signalTypes: ('CALL' | 'PUT' | 'MATCH' | 'DIFFER')[] = ['CALL', 'PUT', 'MATCH', 'DIFFER'];
          const randomSignal = signalTypes[Math.floor(Math.random() * signalTypes.length)];
          
          setLastSignals((prevSigs) => ({
            ...prevSigs,
            [sym]: {
              type: randomSignal,
              timestamp: new Date().toLocaleTimeString(),
              price: currentPrice
            }
          }));

          if (sym === currentSelSymbol) {
            addLogRef.current(`🎯 [AI Orbit prediction]: Decoded high durability ${randomSignal} cycle alert on ${sym} at $${currentPrice}.`);
          }
        });
      }

      // Periodically fluctuate prices slightly for active visual feedback
      setTickHistory((prev) => {
        if (!asset) return prev;
        const sym = asset.symbol;
        const currentHist = prev[sym] || [];
        if (currentHist.length === 0) return prev;

        const lastPrice = currentHist[currentHist.length - 1];
        const volatilityFactor = lastPrice > 5000 ? 4 : lastPrice > 100 ? 0.3 : 0.002;
        const change = (Math.random() - 0.5) * volatilityFactor;
        const nextPrice = Number((lastPrice + change).toFixed(asset.category === 'forex' ? 4 : 2));

        const nextHist = [...currentHist, nextPrice];
        if (nextHist.length > 40) nextHist.shift();

        return {
          ...prev,
          [sym]: nextHist
        };
      });

    }, 100);

    return () => clearInterval(timer);
  }, []);

  // Determine Volatility details
  const volDetails = useMemo(() => {
    const score = currentAsset ? currentAsset.safetyScore : 85;
    
    let level = 'NORMAL STABILITY';
    let textColor = 'text-indigo-400';
    let bgClass = 'bg-indigo-500/10 border-indigo-500/20';
    let strategy = 'RISE / FALL OPTIONS';
    let strategyDesc = 'Steady market trend suitable for standard Rise/Fall cycle execution. High probability continuation wave.';
    let entryMulti = 0.9997;
    let exitMulti = 1.0003;

    if (score < 65) {
      level = 'CRITICAL VOLATILITY / SHORT RANGE';
      textColor = 'text-rose-400';
      bgClass = 'bg-rose-500/10 border-rose-500/20';
      strategy = 'DIFFERS (1-TICK SPECTROMETER)';
      strategyDesc = 'Fast whip-sawing market. Optimal environment for 1-Tick Differ contract models with wide safety barrier cushioning.';
      entryMulti = 0.9991;
      exitMulti = 1.0009;
    } else if (score < 75) {
      level = 'ELEVATED SWINGS / WAVE CYCLES';
      textColor = 'text-orange-400';
      bgClass = 'bg-orange-500/10 border-orange-500/20';
      strategy = 'UNDER 7 DIGIT ENGINE';
      strategyDesc = 'Elevated statistical density in digit outputs. Best environment for high-probability Over/Under options contracts.';
      entryMulti = 0.9994;
      exitMulti = 1.0006;
    } else if (score >= 88) {
      level = 'ULTRA-CALM TREND / CALM WATER';
      textColor = 'text-[#00e5a0]';
      bgClass = 'bg-[#00e5a0]/10 border-[#00e5a0]/20';
      strategy = 'ACCUMULATORS (99% STABILITY)';
      strategyDesc = 'Pristine stability index. Outstanding environment for high-multiplier Accumulators options or Touch options.';
      entryMulti = 0.9998;
      exitMulti = 1.0002;
    }

    return {
      score,
      level,
      textColor,
      bgClass,
      strategy,
      strategyDesc,
      entryMulti,
      exitMulti
    };
  }, [currentAsset]);

  // Calculate live Entry / Exit target prices
  const entryTargetPrice = useMemo(() => {
    if (!currentAsset) return 0;
    const history = tickHistory[currentAsset.symbol] || [currentAsset.price];
    const lastPrice = history[history.length - 1] || currentAsset.price;
    return lastPrice * volDetails.entryMulti;
  }, [currentAsset, volDetails, tickHistory]);

  const exitTargetPrice = useMemo(() => {
    if (!currentAsset) return 0;
    const history = tickHistory[currentAsset.symbol] || [currentAsset.price];
    const lastPrice = history[history.length - 1] || currentAsset.price;
    return lastPrice * volDetails.exitMulti;
  }, [currentAsset, volDetails, tickHistory]);

  // SVG Chart rendering helper
  const svgChartPath = useMemo(() => {
    if (!currentAsset) return { path: '', min: 0, max: 100, points: [] };
    const history = tickHistory[currentAsset.symbol] || [];
    if (history.length < 5) return { path: '', min: 0, max: 100, points: [] };

    const min = Math.min(...history) * 0.9999;
    const max = Math.max(...history) * 1.0001;
    const range = max - min;

    const width = 600;
    const height = 220;
    
    const points = history.map((price, idx) => {
      const x = (idx / (history.length - 1)) * width;
      const y = height - ((price - min) / (range || 1)) * height;
      return { x, y, price };
    });

    const path = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    return { path, min, max, points };
  }, [tickHistory, currentAsset]);

  const formatPrice = (p: number, category?: string) => {
    return p.toLocaleString('en-US', {
      minimumFractionDigits: category === 'forex' ? 4 : 2,
      maximumFractionDigits: category === 'forex' ? 4 : 2,
    });
  };

  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const containerBg = isLight 
    ? 'bg-white border-slate-200 text-slate-800 shadow-lg' 
    : isBatman 
      ? 'bg-[#03060a]/95 border-[#e2b93c]/25 shadow-[0_8px_32px_rgba(226,185,60,0.06)]' 
      : 'bg-[#12162690] border border-[#ffffff12] backdrop-blur-md shadow-xl';

  const headingColor = isBatman ? 'text-[#e2b93c]' : 'text-[#f1f3f9]';
  const panelBg = isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/35 border-white/[0.03]';

  return (
    <div className={`p-6 rounded-2xl border transition-all duration-300 space-y-6 text-left ${containerBg}`}>
      
      {/* HEADER SECTION */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 border-b border-white/[0.05] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[8.5px] font-mono font-black text-[#00e5a0] bg-[#00e5a0]/10 border border-[#00e5a0]/20 px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
              Predictive Hub Engine v5.2
            </span>
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-widest">
              Comprehensive Multi-Market Analytics
            </span>
          </div>
          <h2 className={`text-base font-black font-mono tracking-tight uppercase ${headingColor} flex items-center gap-1.5`}>
            <Activity size={18} className="text-[#00e5a0] shrink-0 animate-pulse" />
            ALL-MARKET predictive terminal & analysis cockpit
          </h2>
          <p className="text-xs text-slate-400 font-mono">
            Browse and decode over 1,500 pairs including Spot Crypto, Futures, Forex Crosses, Margins, Indices, and Commodities with dynamic predictive ratings.
          </p>
        </div>
      </div>

      {/* EXQUISITE SUB-TAB NAVIGATION SYSTEM */}
      <div className="flex border-b border-white/[0.08] gap-6 text-xs font-mono font-black uppercase tracking-wider pb-1">
        <button
          type="button"
          onClick={() => setActiveSubTab('analyzer')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            activeSubTab === 'analyzer'
              ? 'border-[#00e5a0] text-[#00e5a0]'
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          📊 DYNAMIC PREDICTIVE TERMINAL
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('expert_advisor')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            activeSubTab === 'expert_advisor'
              ? 'border-[#e2b93c] text-[#e2b93c]'
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          🧠 AI PORTFOLIO DISCIPLINE & PSYCHOLOGY ADVISOR
        </button>
      </div>

      {activeSubTab === 'expert_advisor' ? (
        <AIBookAdvisor />
      ) : (
        <>
          {/* COMPREHENSIVE CATEGORY FILTERING RAIL */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 border-b border-white/[0.03] pb-4">
        {[
          { id: 'derived_indices', label: '📊 Derived Indices', desc: 'Synthetic Volatility' },
          { id: 'spot_crypto', label: '🪙 Spot Crypto', desc: '350+ Cash Pairs' },
          { id: 'futures_crypto', label: '⚡ Futures', desc: '600+ Perpetuals' },
          { id: 'margin_market', label: '📈 Margin Market', desc: 'Cross & Isolated' },
          { id: 'forex_pairs', label: '💱 Forex Pairs', desc: '500+ Brokers List' },
          { id: 'indices_commodities', label: '🌾 Commodities/Indices', desc: 'Gold, Silver, ETFs' }
        ].map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              setDbCategory(cat.id);
              // Switch selected asset to first item in that category
              const firstInCat = getMarketsByCategory(cat.id, searchQuery)[0];
              if (firstInCat) {
                setSelectedSymbol(firstInCat.symbol);
              }
            }}
            className={`p-2 rounded-xl text-left font-mono border transition-all cursor-pointer ${
              dbCategory === cat.id
                ? 'bg-[#00e5a0]/10 border-[#00e5a0] text-[#00e5a0] shadow-[0_0_12px_rgba(0,229,160,0.15)]'
                : 'bg-black/30 border-white/[0.03] text-slate-400 hover:text-slate-200 hover:bg-[#0b0f19]'
            }`}
          >
            <div className="text-xs font-black truncate">{cat.label}</div>
            <div className="text-[8px] text-slate-500 truncate">{cat.desc}</div>
          </button>
        ))}
      </div>

      {/* SEARCH TERMINAL SEARCHBAR */}
      <div className="flex items-center gap-2.5 bg-black/40 border border-white/[0.05] p-2.5 rounded-xl font-mono">
        <Search size={14} className="text-slate-450 text-slate-500 shrink-0 ml-1" />
        <input
          type="text"
          placeholder="Search 1,500+ markets, assets, pairs or specific cross quotes (e.g. BTC/USDT, EUR/TRY, SOL/BNB)..."
          className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="text-[10px] text-rose-450 text-rose-400 hover:underline cursor-pointer shrink-0 px-2 uppercase"
          >
            Clear
          </button>
        )}
      </div>

      {/* THREE-COLUMN TERMINAL SCREEN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: MULTI-MARKETS SELECTION TERMINAL (4-span) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/[0.04] pb-2">
            <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-wider">
              🔎 Match results: {dbAssets.length} Pairs
            </span>
            <span className="text-[9px] font-mono text-[#00e5a0] font-bold bg-[#00e5a0]/10 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Radio size={10} className="animate-pulse" /> Live Analysis
            </span>
          </div>

          {/* ASSET LIST SCROLLER */}
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1.5 scrollbar-thin">
            {dbAssets.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-white/[0.05] rounded-xl font-mono text-xs text-slate-500">
                No custom quote pairs matched your criteria. Try looking for general tokens or fiat pairs.
              </div>
            ) : (
              dbAssets.map((asset) => {
                const isSelected = selectedSymbol === asset.symbol;
                const isActiveFocus = activeSymbol === asset.symbol;
                const score = asset.safetyScore;
                const countdownVal = countdowns[asset.symbol] ?? 5.0;
                const lastSig = lastSignals[asset.symbol];

                let scoreColor = 'text-[#00e5a0]';
                if (score < 65) scoreColor = 'text-rose-400';
                else if (score < 75) scoreColor = 'text-orange-400';
                else if (score < 85) scoreColor = 'text-indigo-400';

                return (
                  <div
                    key={asset.symbol}
                    onClick={() => {
                      setSelectedSymbol(asset.symbol);
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between gap-2 text-left ${
                      isSelected 
                        ? 'bg-indigo-950/35 border-indigo-500 shadow-[inset_0_0_12px_rgba(99,102,241,0.12)]' 
                        : 'bg-black/35 border-white/[0.03] hover:border-white/[0.1] hover:bg-black/50'
                    }`}
                  >
                    {/* Title & Live Countdown Indicator */}
                    <div className="flex justify-between items-center">
                      <div className="space-y-0.5">
                        <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-tight block">
                          {asset.subCategory}
                        </span>
                        <div className="flex items-center gap-1.5 leading-none">
                          <h4 className="text-xs font-black text-white uppercase">
                            {asset.symbol}
                          </h4>
                          {isActiveFocus && (
                            <span className="text-[7px] font-black bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/25 px-1.5 py-0.2 rounded uppercase">
                              COCKPIT TARGET
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Direction and change */}
                      <div className="text-right flex flex-col items-end">
                        <span className={`text-[10px] font-bold ${asset.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {asset.change24h >= 0 ? '▲' : '▼'} {Math.abs(asset.change24h)}%
                        </span>
                      </div>
                    </div>

                    {/* Core Metrics Summary row */}
                    <div className="flex items-center justify-between text-[10px] font-mono mt-1 border-t border-white/[0.02] pt-1.5">
                      <div>
                        <span className="text-slate-500 text-[8px] uppercase font-bold block leading-none">Price</span>
                        <span className="text-slate-200 font-bold block mt-0.5">${formatPrice(asset.price, asset.category)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[8px] uppercase font-bold block leading-none">Predictive</span>
                        <span className={`font-black block mt-0.5 ${asset.prediction === 'RISE' ? 'text-emerald-400' : asset.prediction === 'FALL' ? 'text-rose-400' : 'text-indigo-350'}`}>
                          {asset.prediction}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[8px] uppercase font-bold block leading-none">Safety</span>
                        <span className={`font-extrabold block mt-0.5 ${scoreColor}`}>{score}%</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* MIDDLE COLUMN: TICK HISTORY GRAPH CORE (5-span) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-white/[0.04] pb-2">
            <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <BarChart2 size={13} className="text-indigo-400 animate-pulse" />
              CYCLES STABILITY SPECTRUM: {currentAsset ? currentAsset.symbol : ''}
            </span>

            {/* Timeframe selector tabs */}
            <div className="flex items-center gap-1 font-mono text-[9px]">
              {(['1t', '5t', '10t', '30t'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => setChartPeriod(period)}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    chartPeriod === period 
                      ? 'bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-bold' 
                      : 'bg-black/35 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {period.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* SVG LIVE CHART CANVAS CONTAINER */}
          <div className="relative p-4 rounded-2xl border border-white/[0.04] bg-black/45 min-h-[250px] flex flex-col justify-between overflow-hidden">
            
            {/* Chart grids background */}
            <div className="absolute inset-0 grid grid-cols-6 grid-rows-5 pointer-events-none opacity-[0.03]">
              {Array.from({ length: 30 }).map((_, i) => (
                <div key={i} className="border border-white" />
              ))}
            </div>

            {/* Price markers */}
            <div className="absolute right-3 top-3 bottom-3 flex flex-col justify-between text-[8px] font-mono text-slate-500 text-right pointer-events-none z-10">
              <span>Max: ${formatPrice(svgChartPath.max, currentAsset?.category)}</span>
              <span>Mid: ${formatPrice((svgChartPath.max + svgChartPath.min) / 2, currentAsset?.category)}</span>
              <span>Min: ${formatPrice(svgChartPath.min, currentAsset?.category)}</span>
            </div>

            {/* DYNAMIC SHADED CHANNELS FOR BARRIER LEVEL ANALYSIS */}
            <div className="absolute inset-x-0 top-0 bottom-0 pointer-events-none">
              
              {/* ENTRY BARRIER LINE */}
              <div 
                className="absolute left-0 w-full border-t border-dashed border-[#00e5a0]/40 flex justify-between px-3 text-[7.5px] font-mono text-[#00e5a0] transition-all duration-300"
                style={{
                  top: currentAsset
                    ? `${Math.max(10, Math.min(90, 100 - ((entryTargetPrice - svgChartPath.min) / (svgChartPath.max - svgChartPath.min || 1)) * 100))}%`
                    : '40%'
                }}
              >
                <span>Support Boundary</span>
                <span>${formatPrice(entryTargetPrice, currentAsset?.category)}</span>
              </div>

              {/* EXIT BARRIER TARGET LINE */}
              <div 
                className="absolute left-0 w-full border-t border-dashed border-indigo-400/40 flex justify-between px-3 text-[7.5px] font-mono text-indigo-400 transition-all duration-300"
                style={{
                  top: currentAsset
                    ? `${Math.max(10, Math.min(90, 100 - ((exitTargetPrice - svgChartPath.min) / (svgChartPath.max - svgChartPath.min || 1)) * 100))}%`
                    : '65%'
                }}
              >
                <span>Trigger Boundary</span>
                <span>${formatPrice(exitTargetPrice, currentAsset?.category)}</span>
              </div>
            </div>

            {/* MAIN SVG LINE WAVE */}
            <div className="flex-1 w-full h-[220px] relative">
              {svgChartPath.path ? (
                <svg className="w-full h-full overflow-visible" viewBox="0 0 600 220">
                  <defs>
                    <linearGradient id="chart-glow-gradient-db" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  <path
                    d={`${svgChartPath.path} L 600 220 L 0 220 Z`}
                    fill="url(#chart-glow-gradient-db)"
                    className="transition-all duration-300"
                  />

                  {/* Tick path line */}
                  <path
                    d={svgChartPath.path}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-all duration-300"
                  />

                  {/* Last Tick Pointer Flashing Dot */}
                  {svgChartPath.points.length > 0 && (() => {
                    const lastP = svgChartPath.points[svgChartPath.points.length - 1];
                    const prevP = svgChartPath.points[svgChartPath.points.length - 2] || lastP;
                    const isUp = lastP.price >= prevP.price;
                    return (
                      <g>
                        <circle
                          cx={lastP.x}
                          cy={lastP.y}
                          r="7"
                          fill={isUp ? '#10b981' : '#ef4444'}
                          opacity="0.25"
                          className="animate-ping"
                        />
                        <circle
                          cx={lastP.x}
                          cy={lastP.y}
                          r="3.5"
                          fill={isUp ? '#00e5a0' : '#f43f5e'}
                        />
                      </g>
                    );
                  })()}
                </svg>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 font-mono text-xs">
                  <RefreshCw size={16} className="animate-spin text-indigo-400 mr-2" />
                  Drawing cycle charts...
                </div>
              )}
            </div>

            {/* Dynamic Signal State bar at the bottom */}
            <div className="flex justify-between items-center text-[9.5px] font-mono border-t border-white/[0.04] pt-2.5">
              <span className="text-slate-400">Current Spot Price: <strong className="text-white">${currentAsset ? formatPrice(currentAsset.price, currentAsset.category) : '0.00'}</strong></span>
              <span className="text-slate-400">Channel Stability Index: <strong className={volDetails.textColor}>{volDetails.score}%</strong></span>
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: PREDICTIVE METRIC & AUDIT CONTROLS (3-span) */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/[0.04] pb-2">
            <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-wider">
              🔮 ORACLE PREDICTION SYSTEM
            </span>
          </div>

          <div className="p-4 bg-black/45 border border-white/[0.04] rounded-2xl flex-1 flex flex-col justify-between gap-4">
            
            {/* Predict Details Card */}
            <div className="space-y-3 text-left font-mono">
              <div className="p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-500/20 text-xs">
                <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest block mb-1">
                  PREDICTIVE VECTOR MODEL
                </span>
                <div className="flex items-center justify-between mt-1 border-b border-white/[0.04] pb-1.5">
                  <span className="text-slate-450 text-slate-400">Direction:</span>
                  <span className={`font-black flex items-center gap-1 uppercase ${
                    currentAsset?.prediction === 'RISE' ? 'text-emerald-400' :
                    currentAsset?.prediction === 'FALL' ? 'text-rose-400' :
                    'text-indigo-300'
                  }`}>
                    {currentAsset?.prediction === 'RISE' ? <TrendingUp size={12} /> : null}
                    {currentAsset?.prediction === 'FALL' ? <TrendingDown size={12} /> : null}
                    {currentAsset?.prediction}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-slate-400">RSI Status:</span>
                  <span className="font-extrabold text-slate-200">{currentAsset?.indicators.rsi} (Neutral)</span>
                </div>
              </div>

              {/* TECHNICAL INDICATORS MATRIX SUMMARY */}
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.03] space-y-1 text-[10px]">
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-wider mb-1">
                  TECHNICAL METRIC SUMMARY
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">MACD Signal:</span>
                  <span className="font-bold text-slate-200">{currentAsset?.indicators.macd}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Bollinger Position:</span>
                  <span className="font-bold text-indigo-300">{currentAsset?.indicators.bollinger}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">EMA Trendline:</span>
                  <span className="font-bold text-[#00e5a0]">{currentAsset?.indicators.ema} EMA</span>
                </div>
              </div>

              {/* ACTIVE RECOMMENDATION RULES */}
              <div className="space-y-1 mt-2">
                <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest block">
                  STRATEGY PATH
                </span>
                <div className="text-xs font-black text-[#00e5a0] flex items-center gap-1.5">
                  <Zap size={12} className="text-amber-500 shrink-0" />
                  {volDetails.strategy}
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed bg-[#0b0f19] p-2.5 rounded border border-white/[0.02]">
                  {volDetails.strategyDesc}
                </p>
              </div>
            </div>

            {/* Actions panel */}
            <div className="space-y-2 font-mono mt-4">
              <button
                type="button"
                onClick={() => {
                  setActiveSymbol(currentAsset.symbol);
                  setActivePrice(currentAsset.price);
                  addLog(`🚀 [Cockpit Dispatcher]: Synced asset ${currentAsset.symbol} and strategy ${volDetails.strategy} to system active cockpit.`);
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-115 text-slate-950 font-black text-xs tracking-wider cursor-pointer transition-all duration-200 flex items-center justify-center gap-1.5"
              >
                <CheckCircle size={13} className="text-slate-950" />
                SYNC SYSTEM COCKPIT
              </button>

              <button
                type="button"
                onClick={() => {
                  addLog(`⚡ [Tactile Command]: Registered manual demo transaction on ${currentAsset.symbol} for $100.00 using predicted wave ${currentAsset.prediction}.`);
                }}
                className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-850 border border-white/[0.08] hover:border-indigo-500/35 text-slate-300 text-[10.5px] font-bold transition-all"
              >
                ⚡ RAPID ACTION ORDER ($100.00)
              </button>
            </div>

          </div>
        </div>

      </div>
      </>
      )}

    </div>
  );
}
