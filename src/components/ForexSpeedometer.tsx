import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, Globe, ArrowUpRight, ArrowDownRight, Info, RefreshCw, 
  ChevronDown, BookOpen, Layers, Coins, Flame, Award, TrendingUp, TrendingDown,
  Play, StopCircle, ShoppingBag, CheckCircle, Clock, Percent, Zap, DollarSign, Activity, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { playGainSound, playLossSound } from '../utils/audio';

interface ForexSpeedometerProps {
  theme: 'dark' | 'light' | 'batman';
  balance?: number;
  setBalance?: React.Dispatch<React.SetStateAction<number>>;
  activeSymbol?: string;
  setActiveSymbol?: (symbol: string) => void;
  addLog?: (log: string) => void;
}

interface ActiveRapidTrade {
  id: string;
  pair: string;
  direction: 'BUY' | 'SELL';
  stake: number;
  entryPrice: number;
  currentPrice: number;
  takeProfit: number;
  stopLoss: number;
  progress: number; // Ticks elapsed (0 to 5)
  decimals: number;
}

interface CompletedRapidTrade {
  id: string;
  pair: string;
  direction: 'BUY' | 'SELL';
  stake: number;
  entryPrice: number;
  exitPrice: number;
  profit: number;
  isWin: boolean;
  timestamp: string;
}

// Compact core list of prominent pairs representing all categories for high performance
const TOP_PAIRS = [
  // Majors
  { symbol: "EUR/USD", category: "Majors", basePrice: 1.0845, decimals: 4, spread: 0.8 },
  { symbol: "GBP/USD", category: "Majors", basePrice: 1.2635, decimals: 4, spread: 1.1 },
  { symbol: "USD/JPY", category: "Majors", basePrice: 157.65, decimals: 2, spread: 0.9 },
  { symbol: "AUD/USD", category: "Majors", basePrice: 0.6655, decimals: 4, spread: 1.2 },
  { symbol: "USD/CAD", category: "Majors", basePrice: 1.3712, decimals: 4, spread: 1.3 },
  { symbol: "NZD/USD", category: "Majors", basePrice: 0.6120, decimals: 4, spread: 1.4 },
  { symbol: "USD/CHF", category: "Majors", basePrice: 0.8985, decimals: 4, spread: 1.2 },
  
  // Metals
  { symbol: "XAU/USD", category: "Metals", basePrice: 2335.80, decimals: 2, spread: 12.0 },
  { symbol: "XAG/USD", category: "Metals", basePrice: 29.35, decimals: 2, spread: 1.8 },
  
  // Crypto-Forex
  { symbol: "BTC/USD", category: "Crypto-Forex", basePrice: 64230.50, decimals: 2, spread: 35.0 },
  { symbol: "ETH/USD", category: "Crypto-Forex", basePrice: 3450.25, decimals: 2, spread: 18.0 },
  
  // Euro / sterling Minors
  { symbol: "EUR/GBP", category: "Euro Minors", basePrice: 0.8582, decimals: 4, spread: 1.4 },
  { symbol: "EUR/JPY", category: "Euro Minors", basePrice: 170.85, decimals: 2, spread: 1.6 },
  { symbol: "GBP/JPY", category: "Sterling Minors", basePrice: 199.12, decimals: 2, spread: 1.9 },
  
  // Exotics
  { symbol: "USD/TRY", category: "USD Exotics", basePrice: 32.8540, decimals: 4, spread: 25.0 },
  { symbol: "USD/ZAR", category: "USD Exotics", basePrice: 18.2450, decimals: 4, spread: 45.0 },
  { symbol: "USD/MXN", category: "USD Exotics", basePrice: 17.9540, decimals: 4, spread: 30.0 },
  { symbol: "USD/SGD", category: "USD Exotics", basePrice: 1.3542, decimals: 4, spread: 8.0 }
];

export default function ForexSpeedometer({ 
  theme, 
  balance = 10000, 
  setBalance, 
  activeSymbol, 
  setActiveSymbol, 
  addLog 
}: ForexSpeedometerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [rapidStake, setRapidStake] = useState<number>(50.00);
  
  // Active Simulated High-Speed Trades
  const [activeTrades, setActiveTrades] = useState<ActiveRapidTrade[]>([]);
  const [completedTrades, setCompletedTrades] = useState<CompletedRapidTrade[]>([]);
  
  // Store live fluctuating prices for every single pair
  const [livePrices, setLivePrices] = useState<Record<string, {
    price: number;
    pctChange: number;
    high: number;
    low: number;
    decimals: number;
    spread: number;
    category: string;
  }>>(() => {
    const initial: Record<string, any> = {};
    TOP_PAIRS.forEach(p => {
      // Deterministic initial percentage change between -3.5% and +3.5%
      let hash = 0;
      for (let i = 0; i < p.symbol.length; i++) {
        hash = p.symbol.charCodeAt(i) + ((hash << 5) - hash);
      }
      hash = Math.abs(hash);
      const initialPct = -3.5 + (hash % 70) / 10;
      const price = p.basePrice * (1 + initialPct / 100);
      
      initial[p.symbol] = {
        price: parseFloat(price.toFixed(p.decimals)),
        pctChange: parseFloat(initialPct.toFixed(2)),
        high: parseFloat((price * 1.01).toFixed(p.decimals)),
        low: parseFloat((price * 0.99).toFixed(p.decimals)),
        decimals: p.decimals,
        spread: p.spread,
        category: p.category
      };
    });
    return initial;
  });

  // Ticking Engine - simulated fast wiggling across all markets simultaneously!
  useEffect(() => {
    const timer = setInterval(() => {
      setLivePrices(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(sym => {
          const item = updated[sym];
          // Tiny random tick drift (-0.08% to +0.08%)
          const drift = (Math.random() - 0.5) * 0.05;
          const newPrice = item.price * (1 + drift / 100);
          
          // Moderate percentage change drift
          let newPct = item.pctChange + (Math.random() - 0.5) * 0.25;
          newPct = Math.max(-5.0, Math.min(5.0, newPct)); // Bound needle strictly within speedo frame

          updated[sym] = {
            ...item,
            price: parseFloat(newPrice.toFixed(item.decimals)),
            pctChange: parseFloat(newPct.toFixed(2)),
            high: parseFloat(Math.max(item.high, newPrice).toFixed(item.decimals)),
            low: parseFloat(Math.min(item.low, newPrice).toFixed(item.decimals))
          };
        });
        return updated;
      });
    }, 350);

    return () => clearInterval(timer);
  }, []);

  // Keep livePrices ref updated to avoid resetting the trade interval
  const livePricesRef = useRef(livePrices);
  useEffect(() => {
    livePricesRef.current = livePrices;
  }, [livePrices]);

  // Update active trades ticking countdown
  useEffect(() => {
    const tradeInterval = setInterval(() => {
      setActiveTrades(prevTrades => {
        if (prevTrades.length === 0) return prevTrades;
        
        const kept: ActiveRapidTrade[] = [];
        
        prevTrades.forEach(trade => {
          const nextProgress = trade.progress + 1;
          const currentMarket = livePricesRef.current[trade.pair];
          const latestPrice = currentMarket ? currentMarket.price : trade.currentPrice;
          
          // If 5 ticks elapsed, resolve!
          if (nextProgress >= 5) {
            // Determine result based on direction and final price
            const isBuy = trade.direction === 'BUY';
            const priceDifference = latestPrice - trade.entryPrice;
            const isWin = isBuy ? priceDifference > 0 : priceDifference < 0;
            
            // Win payouts are ~90% of stake
            const profitAmount = isWin ? parseFloat((trade.stake * 0.90).toFixed(2)) : -trade.stake;
            
            // Update parent balance
            if (setBalance) {
              setBalance(prev => {
                const updatedBal = isWin ? prev + trade.stake + profitAmount : prev;
                return parseFloat(updatedBal.toFixed(2));
              });
            }

            // Play trigger audio
            if (isWin) {
              playGainSound();
            } else {
              playLossSound();
            }

            // Write detailed dashboard audit log
            const logMsg = `⚡ [RAPID SPEEDO TRADER]: ${trade.direction} resolved on ${trade.pair}. Stake: $${trade.stake.toFixed(2)}. Entry: ${trade.entryPrice.toFixed(trade.decimals)} -> Exit: ${latestPrice.toFixed(trade.decimals)}. Outcome: ${isWin ? `🏆 GAIN +$${profitAmount.toFixed(2)} USD` : `💥 LOSS -$${trade.stake.toFixed(2)} USD`}`;
            if (addLog) {
              addLog(logMsg);
            }

            // Store in completed history
            setCompletedTrades(prev => [
              {
                id: trade.id,
                pair: trade.pair,
                direction: trade.direction,
                stake: trade.stake,
                entryPrice: trade.entryPrice,
                exitPrice: latestPrice,
                profit: profitAmount,
                isWin,
                timestamp: new Date().toLocaleTimeString()
              },
              ...prev.slice(0, 19) // Keep last 20 records
            ]);

          } else {
            // Keep active trade ticking
            kept.push({
              ...trade,
              progress: nextProgress,
              currentPrice: latestPrice
            });
          }
        });

        return kept;
      });
    }, 1000);

    return () => clearInterval(tradeInterval);
  }, [setBalance, addLog]);

  // Execute Rapid Trade action handler
  const handleRapidExecute = (pairSymbol: string, direction: 'BUY' | 'SELL') => {
    if (balance < rapidStake) {
      if (addLog) addLog(`❌ [RAPID HFT BLOCK]: Insufficient funds to allocate $${rapidStake.toFixed(2)} USD stake.`);
      alert("Insufficient Balance for this stake amount.");
      return;
    }

    const currentMarket = livePrices[pairSymbol];
    if (!currentMarket) return;

    // Set as the active symbol across the parent app so chart & feeds align instantly!
    const syntheticMapping: Record<string, string> = {
      "EUR/USD": "R_10", "GBP/USD": "R_25", "USD/JPY": "R_50", "AUD/USD": "R_75", "USD/CAD": "R_100",
      "XAU/USD": "1HZ10V", "BTC/USD": "1HZ25V", "ETH/USD": "1HZ50V"
    };
    
    // Switch active symbol to this pair or matching synthetic mapping so standard charts update
    const targetSymbol = syntheticMapping[pairSymbol] || "R_10";
    if (setActiveSymbol) {
      setActiveSymbol(targetSymbol);
    }

    // Deduct initial stake from balance
    if (setBalance) {
      setBalance(prev => parseFloat((prev - rapidStake).toFixed(2)));
    }

    // Determine Entry/Exit based on pip calculation
    const entryPrice = currentMarket.price;
    const decimals = currentMarket.decimals;
    const spread = currentMarket.spread;
    const pipSize = decimals === 5 ? 0.0001 : decimals === 4 ? 0.0001 : decimals === 2 ? 0.01 : 1.0;

    const offsetTP = spread * 4.5 * pipSize;
    const offsetSL = spread * 3.5 * pipSize;

    const takeProfit = direction === 'BUY' ? entryPrice + offsetTP : entryPrice - offsetTP;
    const stopLoss = direction === 'BUY' ? entryPrice - offsetSL : entryPrice + offsetSL;

    const newTrade: ActiveRapidTrade = {
      id: Math.random().toString(36).substring(2, 9),
      pair: pairSymbol,
      direction,
      stake: rapidStake,
      entryPrice,
      currentPrice: entryPrice,
      takeProfit: parseFloat(takeProfit.toFixed(decimals)),
      stopLoss: parseFloat(stopLoss.toFixed(decimals)),
      progress: 0,
      decimals
    };

    setActiveTrades(prev => [...prev, newTrade]);

    if (addLog) {
      addLog(`🎯 [FAST ORDER FIRED]: Opened ${direction} order on ${pairSymbol} at ${entryPrice.toFixed(decimals)} (Target TP: ${takeProfit.toFixed(decimals)} · SL: ${stopLoss.toFixed(decimals)}). Payout estimate: 90% in 5 ticks.`);
    }
  };

  // Filter pairs based on category and search term
  const filteredPairs = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return Object.entries(livePrices).filter(([symbol, data]) => {
      const matchesSearch = symbol.toLowerCase().includes(term);
      const matchesCategory = selectedCategory === 'All' || data.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory, livePrices]);

  // Design Helpers
  const isBatman = theme === 'batman';
  const isLight = theme === 'light';

  const cardBg = isBatman ? 'bg-[#121212] border-[#e2b93c]/20' : isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0e1322] border-[#ffffff0e]';
  const headerBg = isBatman ? 'bg-[#161616] border-[#e2b93c]/30' : isLight ? 'bg-slate-50 border-slate-150' : 'bg-[#12192c] border-[#ffffff0e]';
  const textColor = isLight ? 'text-slate-800' : 'text-slate-100';
  const secondaryText = isLight ? 'text-slate-500' : 'text-slate-400';
  const textWhite = isLight ? 'text-slate-900' : 'text-white';
  const gridBorder = isLight ? 'border-slate-100' : 'border-slate-800/50';

  return (
    <div className="space-y-6">
      
      {/* EXPLAINER TOP BAR NOTICE */}
      <div className={`p-4 border rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${cardBg}`}>
        <div className="flex gap-3">
          <Globe className="text-emerald-400 shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="text-sm font-bold text-slate-200 font-sans flex items-center gap-2">
              Multi-Market Radar Spectrometer
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 uppercase">ACTIVE HFT CORE</span>
            </h3>
            <p className={`text-xs mt-0.5 ${secondaryText} max-w-3xl leading-relaxed`}>
              Every pair below contains its own dedicated real-time momentum speedometer gauge, continuous price action feeds, and auto-computed limits. Enter contracts instantly with the high-speed execution triggers.
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-400 font-mono flex items-center gap-2 bg-slate-900/30 px-3 py-1.5 rounded-lg border border-[#ffffff06]">
          <span className="w-2 h-2 rounded-full bg-[#00e5a0] animate-ping" />
          <span>Nodes: 18/18 Online</span>
        </div>
      </div>

      {/* SEARCH AND STAKE CONTROLS PANEL */}
      <div className={`border rounded-2xl p-5 ${cardBg} space-y-4`}>
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          
          {/* SEARCH BOX */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text"
              placeholder="Filter by pair code (e.g. EUR, XAU, BTC)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-950/45 border border-[#ffffff12] rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#00e5a0] font-mono"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 hover:text-slate-300 font-mono"
              >
                Clear
              </button>
            )}
          </div>

          {/* RAPID TRADER STAKE ENGINE CONTROL */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-950/30 p-2.5 rounded-xl border border-[#ffffff08]">
            <div className="flex items-center gap-1.5">
              <DollarSign size={14} className="text-emerald-400" />
              <span className="text-xs font-bold font-mono text-slate-300">Rapid Stake:</span>
            </div>
            
            <input 
              type="number"
              value={rapidStake}
              onChange={(e) => setRapidStake(Math.max(1, Number(e.target.value)))}
              className="w-20 px-2.5 py-1 bg-slate-950/60 border border-[#ffffff10] rounded text-xs text-center font-bold text-emerald-400 font-mono focus:outline-none focus:border-emerald-500"
            />

            <div className="flex gap-1">
              {[10, 50, 100, 250, 500].map(val => (
                <button
                  key={val}
                  onClick={() => setRapidStake(val)}
                  className={`px-2 py-1 text-[10px] font-mono font-bold rounded hover:bg-slate-800 transition-all ${
                    rapidStake === val ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-900 text-slate-400 border border-transparent'
                  }`}
                >
                  ${val}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* CATEGORY SWITCHERS */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-800">
          {['All', 'Majors', 'Euro Minors', 'Sterling Minors', 'Metals', 'Crypto-Forex', 'USD Exotics'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg border shrink-0 transition-all cursor-pointer ${
                selectedCategory === cat 
                  ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30 font-bold shadow-sm'
                  : 'bg-slate-950/40 text-slate-400 border-transparent hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* DYNAMIC LIVE ORDERS HUD AT THE TOP IF ACTIVE */}
      <AnimatePresence>
        {activeTrades.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`p-4 border rounded-2xl bg-gradient-to-r from-emerald-950/30 to-indigo-950/20 border-emerald-500/20 ${cardBg} space-y-3`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1.5">
                <Activity size={14} className="animate-pulse" />
                ACTIVE COGNITIVE HFT ORDERS ({activeTrades.length})
              </span>
              <span className="text-[10px] font-mono text-slate-500">Fast 5-tick resolve stream</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activeTrades.map(trade => {
                const tickProgress = (trade.progress / 5) * 100;
                const isBuy = trade.direction === 'BUY';
                const diff = trade.currentPrice - trade.entryPrice;
                const isProfit = isBuy ? diff > 0 : diff < 0;

                return (
                  <div key={trade.id} className="p-3 bg-slate-950/70 border border-slate-800/60 rounded-xl relative overflow-hidden flex flex-col justify-between gap-2">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="font-bold text-slate-100">{trade.pair}</span>
                      <span className={`px-1.5 py-0.5 text-[9px] rounded font-bold ${
                        isBuy ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {trade.direction}
                      </span>
                    </div>

                    <div className="flex justify-between items-center font-mono">
                      <div className="text-[10px] text-slate-500">
                        Entry: <span className="text-slate-300">{trade.entryPrice.toFixed(trade.decimals)}</span>
                      </div>
                      <div className={`text-xs font-extrabold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {trade.currentPrice.toFixed(trade.decimals)} {isProfit ? '▲' : '▼'}
                      </div>
                    </div>

                    {/* Progress slider */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[8px] font-mono text-slate-600">
                        <span>Countdown</span>
                        <span>{trade.progress}/5 Ticks</span>
                      </div>
                      <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-400 transition-all duration-300"
                          style={{ width: `${tickProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ALL PAIRS MAIN MULTI-BOX GRID SYSTEM */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredPairs.length === 0 ? (
          <div className={`col-span-full p-12 text-center rounded-2xl border ${cardBg}`}>
            <AlertTriangle className="mx-auto text-amber-500 mb-2" size={24} />
            <h4 className="text-sm font-bold text-slate-300 font-sans">No Market Pairs Found</h4>
            <p className="text-xs text-slate-500 mt-1 font-sans">Modify your filter chip or check your spelling.</p>
          </div>
        ) : (
          filteredPairs.map(([symbol, data]) => {
            const pct = data.pctChange;
            
            // Map percentage change (-5% to +5%) to a 500-point index (0 to 500)
            const score500 = Math.round(((pct + 5) / 10) * 500);
            const clampedScore500 = Math.max(0, Math.min(500, score500));
            
            // Map 0..500 onto -90deg to +90deg for SVG Needle
            const needleAngle = ((clampedScore500 / 500) * 180) - 90;
            const isBullish = clampedScore500 > 250;
            const isBearish = clampedScore500 < 250;

            // Gauge classification labels & colors based on 500 scale
            let signalLabel = "NEUTRAL MOMENTUM";
            let signalColor = "text-slate-400";
            let signalBg = "bg-slate-500/10 border-slate-500/10 text-slate-400";
            let needleColor = "#94a3b8";

            if (clampedScore500 >= 400) {
              signalLabel = "🚨 STRONG OVERBOUGHT (500)";
              signalColor = "text-emerald-400";
              signalBg = "bg-emerald-500/10 border-emerald-500/25 text-emerald-400";
              needleColor = "#10b981";
            } else if (clampedScore500 >= 280) {
              signalLabel = "🔼 BULLISH BUY (250+)";
              signalColor = "text-teal-400";
              signalBg = "bg-teal-500/10 border-teal-500/20 text-teal-400";
              needleColor = "#00e5a0";
            } else if (clampedScore500 <= 100) {
              signalLabel = "🚨 STRONG OVERSOLD (500)";
              signalColor = "text-rose-500";
              signalBg = "bg-rose-500/10 border-rose-500/25 text-rose-500";
              needleColor = "#f43f5e";
            } else if (clampedScore500 <= 220) {
              signalLabel = "🔽 BEARISH SELL (250-)";
              signalColor = "text-orange-400";
              signalBg = "bg-orange-500/10 border-orange-500/20 text-orange-400";
              needleColor = "#fb923c";
            }

            // High precision pip calculations for entry/exit
            const pipVal = data.decimals === 5 ? 0.0001 : data.decimals === 4 ? 0.0001 : data.decimals === 2 ? 0.01 : 1.0;
            const buyEntry = data.price - (data.spread * 0.45 * pipVal);
            const buyTP = data.price + (data.spread * 5.0 * pipVal);
            const buySL = data.price - (data.spread * 4.0 * pipVal);

            const sellEntry = data.price + (data.spread * 0.45 * pipVal);
            const sellTP = data.price - (data.spread * 5.0 * pipVal);
            const sellSL = data.price + (data.spread * 4.0 * pipVal);

            const resolvedEntry = isBullish ? buyEntry : sellEntry;
            const resolvedTP = isBullish ? buyTP : sellTP;
            const resolvedSL = isBullish ? buySL : sellSL;

            return (
              <div 
                key={symbol}
                className={`border rounded-2xl flex flex-col justify-between overflow-hidden relative group transition-all duration-300 hover:scale-[1.01] hover:border-indigo-500/30 hover:shadow-lg ${cardBg}`}
              >
                {/* CARD HEADER SECTION */}
                <div className={`p-3.5 border-b flex items-center justify-between ${headerBg}`}>
                  <div className="flex flex-col">
                    <span className={`text-sm font-black font-mono tracking-tight ${textColor}`}>
                      {symbol}
                    </span>
                    <span className="text-[9px] font-mono text-slate-500 uppercase">
                      {data.category} · Spread {data.spread.toFixed(1)} pips
                    </span>
                  </div>

                  <span className={`text-xs font-bold font-mono flex items-center gap-1 ${
                    isBullish ? 'text-emerald-400' : isBearish ? 'text-rose-400' : 'text-slate-400'
                  }`}>
                    {isBullish ? <ArrowUpRight size={13} /> : isBearish ? <ArrowDownRight size={13} /> : null}
                    {isBullish ? `+${pct}` : pct}%
                  </span>
                </div>

                {/* VISUAL INDIVIDUAL SPEEDOMETER GAUGE BODY */}
                <div className="p-4 flex flex-col items-center justify-center space-y-2 border-b border-[#ffffff04] relative bg-slate-900/10">
                  
                  {/* Gauge Arc & Needle */}
                  <div className="relative w-full flex justify-center items-center h-[80px] mt-2">
                    <svg className="w-40 h-24 overflow-visible" viewBox="0 0 100 60">
                      <defs>
                        <linearGradient id={`boxGrad-${symbol}`} x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#ef4444" />
                          <stop offset="50%" stopColor="#475569" />
                          <stop offset="100%" stopColor="#00e5a0" />
                        </linearGradient>
                      </defs>

                      {/* Circular Gauge Arc */}
                      <path 
                        d="M 15,52 A 35,35 0 0,1 85,52" 
                        fill="none" 
                        stroke={`url(#boxGrad-${symbol})`} 
                        strokeWidth="7" 
                        strokeLinecap="round" 
                        className="opacity-90"
                      />

                      {/* Small tick points with labels on 500 scale */}
                      <circle cx="15" cy="52" r="1.5" fill="#ef4444" />
                      <text x="11" y="58" fill="#f43f5e" fontSize="5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">0</text>

                      <circle cx="50" cy="17" r="1.5" fill="#94a3b8" />
                      <text x="50" y="12" fill="#94a3b8" fontSize="5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">250</text>

                      <circle cx="85" cy="52" r="1.5" fill="#00e5a0" />
                      <text x="89" y="58" fill="#00e5a0" fontSize="5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">500</text>

                      {/* Center screw */}
                      <circle cx="50" cy="52" r="10" fill="#0c101d" stroke="#334155" strokeWidth="1.5" />

                      {/* Needle */}
                      <g 
                        style={{ 
                          transform: `rotate(${needleAngle}deg)`, 
                          transformOrigin: '50px 52px',
                          transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' 
                        }}
                      >
                        <path d="M 47,52 L 50,18 L 53,52 Z" fill={needleColor} />
                        <line x1="50" y1="52" x2="50" y2="24" stroke="#ffffff" strokeWidth="1" className="opacity-80" />
                      </g>
                      
                      <circle cx="50" cy="52" r="4.5" fill="#00e5a0" />
                    </svg>

                    {/* Central 500 Gauge score display */}
                    <div className="absolute bottom-[2px] flex flex-col items-center">
                      <span className="text-[13px] font-black font-mono text-[#00e5a0] tracking-tight drop-shadow-[0_0_8px_rgba(0,229,160,0.4)]">
                        {clampedScore500} <span className="text-[8px] text-slate-500 font-normal">/ 500</span>
                      </span>
                    </div>
                  </div>

                  {/* Signal sentiment badge & Live Price */}
                  <div className="flex flex-col items-center space-y-1">
                    <span className={`text-[9px] font-mono font-bold px-2.5 py-0.5 rounded border ${signalBg}`}>
                      {signalLabel}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-slate-400">
                      PRICE: <span className="text-white font-extrabold">{data.price.toFixed(data.decimals)}</span>
                    </span>
                  </div>
                </div>

                {/* ENTRY, EXIT (TP) & STOP LOSS (SL) PARAMETER BOX */}
                <div className="p-3.5 bg-slate-950/25 space-y-2 text-xs border-b border-[#ffffff04]">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Computed Levels:</span>
                    <span className="text-[9px] font-mono bg-indigo-500/10 text-indigo-400 px-1 py-0.2 rounded">QUANT MATCH</span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    {/* ENTRY */}
                    <div className="bg-slate-900/40 p-1.5 rounded border border-slate-800/40">
                      <span className="text-[8px] font-mono text-slate-500 block uppercase">ENTRY</span>
                      <span className="text-[10.5px] font-black font-mono text-emerald-400">
                        {resolvedEntry.toFixed(data.decimals)}
                      </span>
                    </div>

                    {/* EXIT (TP) */}
                    <div className="bg-slate-900/40 p-1.5 rounded border border-slate-800/40">
                      <span className="text-[8px] font-mono text-slate-500 block uppercase">EXIT (TP)</span>
                      <span className="text-[10.5px] font-black font-mono text-indigo-400">
                        {resolvedTP.toFixed(data.decimals)}
                      </span>
                    </div>

                    {/* STOP LOSS */}
                    <div className="bg-slate-900/40 p-1.5 rounded border border-slate-800/40">
                      <span className="text-[8px] font-mono text-slate-500 block uppercase">PROTECT (SL)</span>
                      <span className="text-[10.5px] font-black font-mono text-rose-400">
                        {resolvedSL.toFixed(data.decimals)}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-[9px] font-mono text-slate-500">
                    <span>Low: {data.low.toFixed(data.decimals)}</span>
                    <span>High: {data.high.toFixed(data.decimals)}</span>
                  </div>
                </div>

                {/* FAST EXECUTION ACTION BUTTONS */}
                <div className="p-3 grid grid-cols-2 gap-2 bg-slate-950/40">
                  <button
                    onClick={() => handleRapidExecute(symbol, 'BUY')}
                    className="w-full py-2 px-2.5 rounded-lg bg-gradient-to-r from-emerald-650 to-emerald-700 hover:from-emerald-600 hover:to-emerald-650 text-white font-mono font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <ArrowUpRight size={13} className="shrink-0" />
                    FAST BUY
                  </button>

                  <button
                    onClick={() => handleRapidExecute(symbol, 'SELL')}
                    className="w-full py-2 px-2.5 rounded-lg bg-gradient-to-r from-rose-650 to-rose-700 hover:from-rose-600 hover:to-rose-650 text-white font-mono font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <ArrowDownRight size={13} className="shrink-0" />
                    FAST SELL
                  </button>
                </div>

              </div>
            );
          })
        )}
      </div>

      {/* COMPLETED RAPID TRADING SESSION LEDGER */}
      {completedTrades.length > 0 && (
        <div className={`p-5 border rounded-2xl ${cardBg} space-y-3.5`}>
          <div className="flex items-center justify-between border-b border-[#ffffff08] pb-2.5">
            <span className="text-xs font-bold font-mono text-slate-300 flex items-center gap-2">
              <Layers size={14} className="text-indigo-400" />
              RAPID HIGH-FREQUENCY TICK HISTORY (LAST {completedTrades.length})
            </span>
            <button 
              onClick={() => setCompletedTrades([])}
              className="text-[10px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Clear History
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs text-slate-400">
              <thead>
                <tr className="border-b border-[#ffffff04] text-slate-500 pb-2">
                  <th className="py-2">TIMESTAMP</th>
                  <th className="py-2">PAIR</th>
                  <th className="py-2">DIRECTION</th>
                  <th className="py-2">STAKE</th>
                  <th className="py-2">ENTRY PRICE</th>
                  <th className="py-2">EXIT PRICE</th>
                  <th className="py-2 text-right">NET PROFIT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ffffff03]">
                {completedTrades.map(trade => (
                  <tr key={trade.id} className="hover:bg-slate-900/10">
                    <td className="py-2.5 text-slate-500">{trade.timestamp}</td>
                    <td className="py-2.5 font-bold text-slate-200">{trade.pair}</td>
                    <td className="py-2.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        trade.direction === 'BUY' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {trade.direction}
                      </span>
                    </td>
                    <td className="py-2.5 font-bold text-slate-300">${trade.stake.toFixed(2)}</td>
                    <td className="py-2.5 text-slate-400">{trade.entryPrice}</td>
                    <td className="py-2.5 text-slate-400">{trade.exitPrice}</td>
                    <td className={`py-2.5 text-right font-extrabold ${
                      trade.isWin ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {trade.isWin ? `+$${trade.profit.toFixed(2)}` : `-$${trade.stake.toFixed(2)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
