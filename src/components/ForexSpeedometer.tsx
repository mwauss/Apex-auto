import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, Globe, ArrowUpRight, ArrowDownRight, Info, RefreshCw, 
  ChevronDown, BookOpen, Layers, Coins, Flame, Award, TrendingUp, TrendingDown,
  Play, StopCircle, ShoppingBag, CheckCircle, Clock, Percent, Zap, DollarSign, Activity, AlertTriangle, Share2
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
  const [keyboardSelectedSymbol, setKeyboardSelectedSymbol] = useState<string>('EUR/USD');
  const [copiedSignalSymbol, setCopiedSignalSymbol] = useState<{ symbol: string; direction: 'BUY' | 'SELL' } | null>(null);

  // Alpha Vantage real-time Forex connection states (persisted locally)
  const [alphaVantageKey, setAlphaVantageKey] = useState<string>(() => {
    return localStorage.getItem('ALPHA_VANTAGE_API_KEY') || '';
  });
  const [alphaVantageEnabled, setAlphaVantageEnabled] = useState<boolean>(() => {
    return localStorage.getItem('ALPHA_VANTAGE_ENABLED') === 'true';
  });
  const [alphaVantageStatus, setAlphaVantageStatus] = useState<string>('Idle');
  
  // TradingView & Auto-Focus states
  const [autoFocusEnabled, setAutoFocusEnabled] = useState<boolean>(true);
  const lastShiftTimeRef = useRef<number>(0);
  const [lastShiftMsg, setLastShiftMsg] = useState<string>('System scanning all 18 gauge feeds for strong buy or sell momentum...');
  const [tvInterval, setTvInterval] = useState<string>('15');
  const [showInCardChart, setShowInCardChart] = useState<Record<string, boolean>>({});

  const getTradingViewSymbol = (symbol: string) => {
    const mapping: Record<string, string> = {
      "EUR/USD": "FX:EURUSD",
      "GBP/USD": "FX:GBPUSD",
      "USD/JPY": "FX:USDJPY",
      "AUD/USD": "FX:AUDUSD",
      "USD/CAD": "FX:USDCAD",
      "NZD/USD": "FX:NZDUSD",
      "USD/CHF": "FX:USDCHF",
      "XAU/USD": "OANDA:XAUUSD",
      "XAG/USD": "OANDA:XAGUSD",
      "BTC/USD": "BINANCE:BTCUSDT",
      "ETH/USD": "BINANCE:ETHUSDT",
      "EUR/GBP": "FX:EURGBP",
      "EUR/JPY": "FX:EURJPY",
      "GBP/JPY": "FX:GBPJPY",
      "USD/TRY": "FX_IDC:USDTRY",
      "USD/ZAR": "FX_IDC:USDZAR",
      "USD/MXN": "FX_IDC:USDMXN",
      "USD/SGD": "FX_IDC:USDSGD"
    };
    return mapping[symbol] || "FX:EURUSD";
  };

  const copySpeedometerSignal = (symbol: string, direction: 'BUY' | 'SELL', data: any, entry: number, tp: number, sl: number) => {
    const formattedPrice = data.price.toFixed(data.decimals);
    const formattedEntry = entry.toFixed(data.decimals);
    const formattedTP = tp.toFixed(data.decimals);
    const formattedSL = sl.toFixed(data.decimals);
    const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    const text = `📣 *AI SPEEDOMETER SIGNAL ALERT* 📣\n` +
                 `======================================\n` +
                 `🎯 *Asset:* ${symbol}\n` +
                 `📊 *Category:* ${data.category}\n` +
                 `⚡️ *Action:* ${direction === 'BUY' ? '🟢 STRONG BUY' : '🔴 STRONG SELL'}\n` +
                 `💰 *Current Price:* ${formattedPrice}\n` +
                 `⏰ *Time Frame:* 5m - 15m Scalping\n\n` +
                 `======================================\n` +
                 `🔑 *SUGGESTED ENTRY:* ${formattedEntry}\n` +
                 `🎯 *TAKE PROFIT (TP):* ${formattedTP}\n` +
                 `🛑 *STOP LOSS (SL):* ${formattedSL}\n` +
                 `======================================\n\n` +
                 `⚠️ _Disclaimer: Analytical reference signal only. Connect with WhatsApp / Telegram API. Generated by Forex Speedometer Core at ${dateStr}_`;
                 
    navigator.clipboard.writeText(text).then(() => {
      setCopiedSignalSymbol({ symbol, direction });
      if (addLog) {
        addLog(`📲 [Speedometer Signal]: Copied ${direction} signal for ${symbol} to clipboard. Ready for Telegram/WhatsApp share!`);
      }
      setTimeout(() => setCopiedSignalSymbol(null), 2000);
    }).catch(err => {
      console.error('Failed to copy: ', err);
    });
  };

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

  // Auto-Focus / Auto-Change momentum trigger scanner
  useEffect(() => {
    if (!autoFocusEnabled) return;

    const strongSignals: { symbol: string; score: number; label: string; direction: 'BUY' | 'SELL'; intensity: number }[] = [];

    Object.entries(livePrices).forEach(([symbol, data]) => {
      const pct = data.pctChange;
      const score500 = Math.round(((pct + 5) / 10) * 500);
      const clampedScore500 = Math.max(0, Math.min(500, score500));
      
      if (clampedScore500 >= 400) {
        strongSignals.push({
          symbol,
          score: clampedScore500,
          label: clampedScore500 >= 440 ? "🔥 EXTREME STRONG BUY" : "🟢 STRONG BUY",
          direction: 'BUY',
          intensity: clampedScore500 - 250
        });
      } else if (clampedScore500 <= 100) {
        strongSignals.push({
          symbol,
          score: clampedScore500,
          label: clampedScore500 <= 60 ? "🔥 EXTREME STRONG SELL" : "🔴 STRONG SELL",
          direction: 'SELL',
          intensity: 250 - clampedScore500
        });
      }
    });

    if (strongSignals.length > 0) {
      // Find the absolute highest intensity signal
      const target = strongSignals.reduce((prev, curr) => curr.intensity > prev.intensity ? curr : prev, strongSignals[0]);
      
      const now = Date.now();
      // Only shift if it is different from current selection AND at least 8 seconds have passed since last shift
      if (target.symbol !== keyboardSelectedSymbol && (now - lastShiftTimeRef.current > 8000)) {
        setKeyboardSelectedSymbol(target.symbol);
        if (setActiveSymbol) {
          // Send matching format to main workspace, e.g. "EUR_USD"
          const targetFormatted = target.symbol.replace('/', '_');
          if (activeSymbol !== targetFormatted) {
            setActiveSymbol(targetFormatted);
          }
        }
        lastShiftTimeRef.current = now;
        const alertMsg = `🎯 Auto-focused ${target.symbol} due to ${target.label} signal (Score: ${target.score}/500)`;
        setLastShiftMsg(alertMsg);
        if (addLog) {
          addLog(`⚡ [Auto-Scanner Shift]: ${alertMsg}`);
        }
      }
    }
  }, [livePrices, autoFocusEnabled, keyboardSelectedSymbol, activeSymbol, setActiveSymbol, addLog]);

  // Sync selection from parent dashboard (convert "_" to "/")
  useEffect(() => {
    if (activeSymbol) {
      const formatted = activeSymbol.replace('_', '/');
      const isValid = TOP_PAIRS.some(p => p.symbol === formatted);
      if (isValid && formatted !== keyboardSelectedSymbol) {
        setKeyboardSelectedSymbol(formatted);
      }
    }
  }, [activeSymbol, keyboardSelectedSymbol]);

  // Ticking Engine - simulated fast wiggling across all markets simultaneously!
  useEffect(() => {
    const timer = setInterval(() => {
      setLivePrices(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(sym => {
          // If Alpha Vantage is active for the current selected symbol, let it be handled separately 
          // or just wiggle slightly around the live fetched price!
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

  // Alpha Vantage Live Pricing Engine Integration
  useEffect(() => {
    if (!alphaVantageEnabled || !alphaVantageKey) {
      setAlphaVantageStatus('Idle (Simulated Mode)');
      return;
    }

    let isMounted = true;
    const fetchRealRate = async () => {
      try {
        setAlphaVantageStatus('Syncing live exchange rate...');
        const parts = keyboardSelectedSymbol.split('/');
        const from_currency = parts[0];
        const to_currency = parts[1] || 'USD';

        const url = `https://www.alphavantage.co/query?function=CURRENCY_EXCHANGE_RATE&from_currency=${from_currency}&to_currency=${to_currency}&apikey=${alphaVantageKey}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
        const result = await response.json();

        if (result['Error Message']) {
          throw new Error(result['Error Message']);
        }
        if (result['Note']) {
          throw new Error('API Rate Limit Reached (Standard standard tier: 5 calls/min)');
        }

        const dataObj = result['Realtime Currency Exchange Rate'];
        if (!dataObj) {
          throw new Error('No exchange rate data returned in payload');
        }

        const rateStr = dataObj['5. Exchange Rate'];
        const rate = parseFloat(rateStr);
        if (isNaN(rate)) throw new Error('Invalid rate format');

        if (!isMounted) return;

        setLivePrices(prev => {
          const prevItem = prev[keyboardSelectedSymbol] || {
            decimals: 4,
            spread: 0.0008,
            category: 'Majors',
            high: rate,
            low: rate,
            pctChange: 0
          };
          
          // Calculate percentage change relative to basePrice
          const basePriceItem = TOP_PAIRS.find(p => p.symbol === keyboardSelectedSymbol);
          const basePrice = basePriceItem ? basePriceItem.basePrice : rate;
          const pctChange = ((rate - basePrice) / basePrice) * 100;

          return {
            ...prev,
            [keyboardSelectedSymbol]: {
              ...prevItem,
              price: rate,
              pctChange: parseFloat(pctChange.toFixed(2)),
              high: Math.max(prevItem.high, rate),
              low: Math.min(prevItem.low, rate)
            }
          };
        });

        setAlphaVantageStatus('Live (Synchronized)');
        if (addLog) {
          addLog(`📊 [Alpha Vantage Live]: Synchronized real-time rate for ${keyboardSelectedSymbol}: $${rate.toFixed(4)} USD`);
        }
      } catch (err: any) {
        if (!isMounted) return;
        setAlphaVantageStatus(`Failed: ${err.message || err}`);
        if (addLog) {
          addLog(`❌ [Alpha Vantage Sync Error]: ${err.message || err}`);
        }
      }
    };

    fetchRealRate();
    const interval = setInterval(fetchRealRate, 20000); // Poll every 20 seconds to be friendly to standard rate limits

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [keyboardSelectedSymbol, alphaVantageEnabled, alphaVantageKey, addLog]);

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
    const currentBalance = balance ?? 10000.00;
    if (currentBalance < rapidStake) {
      if (addLog) addLog(`❌ [RAPID HFT BLOCK]: Insufficient funds to allocate $${rapidStake.toFixed(2)} USD stake.`);
      alert("Insufficient Balance for this stake amount.");
      return;
    }

    const currentMarket = livePricesRef.current[pairSymbol] || livePrices[pairSymbol];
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

  // Listen for global keyboard shortcut triggers to enable rapid execution and navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const key = e.key.toLowerCase();

      // Navigation: ArrowUp/ArrowDown to switch selected shortcut pair
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const symbols = filteredPairs.map(([sym]) => sym);
        if (symbols.length === 0) return;
        const currentIndex = symbols.indexOf(keyboardSelectedSymbol);
        let nextIndex = currentIndex;
        if (e.key === 'ArrowUp') {
          nextIndex = currentIndex <= 0 ? symbols.length - 1 : currentIndex - 1;
        } else {
          nextIndex = currentIndex >= symbols.length - 1 ? 0 : currentIndex + 1;
        }
        setKeyboardSelectedSymbol(symbols[nextIndex]);
        // Delay automatic momentum scanner shifts for 15 seconds to allow manual inspection
        lastShiftTimeRef.current = Date.now() + 15000;
        setLastShiftMsg(`⏸️ Auto-scanner paused temporarily due to manual keyboard selection of ${symbols[nextIndex]}`);
        if (addLog) addLog(`⌨️ [Shortcut Navigation]: Selected ${symbols[nextIndex]} for quick trade execution.`);
      }

      // Action: 'b' for FAST BUY on selected pair
      if (key === 'b') {
        e.preventDefault();
        handleRapidExecute(keyboardSelectedSymbol, 'BUY');
      }

      // Action: 's' for FAST SELL on selected pair
      if (key === 's') {
        e.preventDefault();
        handleRapidExecute(keyboardSelectedSymbol, 'SELL');
      }

      // Sizing: '+' or '=' to increase Rapid Stake
      if (key === '+' || e.key === '=') {
        e.preventDefault();
        setRapidStake(prev => prev + 5);
        if (addLog) addLog(`⌨️ [Shortcut Sizing]: Increased Rapid Stake to $${(rapidStake + 5).toFixed(2)} USD.`);
      }

      // Sizing: '-' to decrease Rapid Stake
      if (key === '-') {
        e.preventDefault();
        setRapidStake(prev => Math.max(1, prev - 5));
        if (addLog) addLog(`⌨️ [Shortcut Sizing]: Decreased Rapid Stake to $${Math.max(1, rapidStake - 5).toFixed(2)} USD.`);
      }

      // Ledger: 'c' to clear completed trades ledger
      if (key === 'c') {
        e.preventDefault();
        setCompletedTrades([]);
        if (addLog) addLog(`⌨️ [Shortcut Clean]: Cleared rapid trading history ledger.`);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [keyboardSelectedSymbol, filteredPairs, rapidStake, addLog, balance]);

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
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 uppercase">SIGNAL CORE</span>
            </h3>
            <p className={`text-xs mt-0.5 ${secondaryText} max-w-3xl leading-relaxed`}>
              Every pair below contains its own dedicated real-time momentum speedometer gauge, continuous price action feeds, and auto-computed limits. Copy high-precision signals instantly formatted with emojis and risk brackets, optimized for rapid WhatsApp and Telegram channel broadcasts.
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

          {/* PLATFORM NOTIFIER */}
          <div className="flex items-center gap-2 bg-indigo-950/20 px-3.5 py-2 rounded-xl border border-indigo-500/10">
            <Share2 className="text-indigo-400" size={14} />
            <span className="text-[11px] font-mono font-bold text-indigo-300">
              📲 PLATFORM TARGET: TELEGRAM & WHATSAPP READY
            </span>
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

        {/* ALPHA VANTAGE CONNECTION CONTROLS */}
        <div className="p-3 bg-[#0a0d18] border border-white/[0.04] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            <span className="font-bold text-slate-300">ALPHA VANTAGE LIVE CONNECTION:</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded ${
              alphaVantageEnabled && alphaVantageKey ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
            }`}>
              {alphaVantageStatus}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <input 
              type="password"
              placeholder="Enter Alpha Vantage API Key..."
              value={alphaVantageKey}
              onChange={(e) => {
                const key = e.target.value;
                setAlphaVantageKey(key);
                localStorage.setItem('ALPHA_VANTAGE_API_KEY', key);
              }}
              className="px-2.5 py-1 bg-slate-900 border border-white/10 rounded-lg text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 w-full sm:w-48"
            />
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={alphaVantageEnabled}
                onChange={(e) => {
                  const val = e.target.checked;
                  setAlphaVantageEnabled(val);
                  localStorage.setItem('ALPHA_VANTAGE_ENABLED', String(val));
                }}
                className="rounded border-white/10 bg-slate-900 text-indigo-500 focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 font-bold uppercase">ENABLE LIVE API</span>
            </label>
          </div>
        </div>

        {/* COLLAPSIBLE KEYBOARD SHORTCUTS GUIDE */}
        <div className="pt-3 border-t border-[#ffffff04] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] font-mono text-slate-400">
          <span className="text-indigo-400 font-extrabold flex items-center gap-1">
            <Zap size={11} className="animate-pulse text-indigo-400" /> KEYBOARD HOTKEYS:
          </span>
          <span className="flex items-center gap-1.5 bg-slate-950/40 px-2 py-0.5 rounded border border-[#ffffff04]">
            <kbd className="bg-slate-800 text-slate-200 px-1 py-0.2 rounded font-black text-[9px] shadow">↑</kbd>
            <kbd className="bg-slate-800 text-slate-200 px-1 py-0.2 rounded font-black text-[9px] shadow">↓</kbd>
            <span>Change Asset Target</span>
          </span>
          <span className="flex items-center gap-1.5 bg-slate-950/40 px-2 py-0.5 rounded border border-[#ffffff04]">
            <kbd className="bg-emerald-500/20 text-emerald-400 px-1 py-0.2 rounded font-black text-[9px] shadow">B</kbd>
            <span>Copy BUY Signal</span>
          </span>
          <span className="flex items-center gap-1.5 bg-slate-950/40 px-2 py-0.5 rounded border border-[#ffffff04]">
            <kbd className="bg-rose-500/20 text-rose-400 px-1 py-0.2 rounded font-black text-[9px] shadow">S</kbd>
            <span>Copy SELL Signal</span>
          </span>
        </div>
      </div>

      {/* DYNAMIC INTEGRATED TRADINGVIEW REAL-TIME TERMINAL & SCANNER FEEDBACK */}
      {(() => {
        const activePairData = livePrices[keyboardSelectedSymbol] || {
          price: 1.0845,
          pctChange: 0.0,
          high: 1.09,
          low: 1.08,
          decimals: 4,
          spread: 0.8,
          category: "Majors"
        };

        const activePct = activePairData.pctChange;
        const activeScore500 = Math.round(((activePct + 5) / 10) * 500);
        const activeClampedScore500 = Math.max(0, Math.min(500, activeScore500));
        const isActiveBullish = activeClampedScore500 > 250;
        const isActiveBearish = activeClampedScore500 < 250;

        const activePipVal = activePairData.decimals === 5 ? 0.0001 : activePairData.decimals === 4 ? 0.0001 : activePairData.decimals === 2 ? 0.01 : 1.0;
        const activeBuyEntry = activePairData.price - (activePairData.spread * 0.45 * activePipVal);
        const activeBuyTP = activePairData.price + (activePairData.spread * 5.0 * activePipVal);
        const activeBuySL = activePairData.price - (activePairData.spread * 4.0 * activePipVal);

        const activeSellEntry = activePairData.price + (activePairData.spread * 0.45 * activePipVal);
        const activeSellTP = activePairData.price - (activePairData.spread * 5.0 * activePipVal);
        const activeSellSL = activePairData.price + (activePairData.spread * 4.0 * activePipVal);

        const activeResolvedEntry = isActiveBullish ? activeBuyEntry : activeSellEntry;
        const activeResolvedTP = isActiveBullish ? activeBuyTP : activeSellTP;
        const activeResolvedSL = isActiveBullish ? activeBuySL : activeSellSL;

        let activeSignalLabel = "NEUTRAL MOMENTUM";
        let activeSignalColor = "text-slate-400";
        let activeSignalBg = "bg-slate-500/10 border-slate-500/10 text-slate-400";

        if (activeClampedScore500 >= 400) {
          activeSignalLabel = "🚨 STRONG BUY SIGNAL";
          activeSignalColor = "text-emerald-400";
          activeSignalBg = "bg-emerald-500/15 border-emerald-500/25 text-emerald-400 animate-pulse";
        } else if (activeClampedScore500 >= 280) {
          activeSignalLabel = "🔼 BUY (BULLISH MOMENTUM)";
          activeSignalColor = "text-teal-400";
          activeSignalBg = "bg-teal-500/10 border-teal-500/20 text-teal-400";
        } else if (activeClampedScore500 <= 100) {
          activeSignalLabel = "🚨 STRONG SELL SIGNAL";
          activeSignalColor = "text-rose-500";
          activeSignalBg = "bg-rose-500/15 border-rose-500/25 text-rose-500 animate-pulse";
        } else if (activeClampedScore500 <= 220) {
          activeSignalLabel = "🔽 SELL (BEARISH MOMENTUM)";
          activeSignalColor = "text-orange-400";
          activeSignalBg = "bg-orange-500/10 border-orange-500/20 text-orange-400";
        }

        return (
          <div className={`border rounded-2xl p-5 ${cardBg} space-y-4 shadow-xl relative overflow-hidden`}>
            {autoFocusEnabled && (
              <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-emerald-500 via-indigo-500 to-emerald-500 animate-pulse" />
            )}

            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between border-b border-[#ffffff06] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                  <h3 className="text-sm font-black font-mono tracking-tight text-slate-200 uppercase flex items-center gap-2">
                    TradingView Multi-Market Terminal
                    <span className="text-[9px] bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-500/30 font-bold uppercase">
                      PRO FEED
                    </span>
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400 font-sans max-w-xl">
                  Analyze real-time candlesticks, volumes, and technical structures directly from the live TradingView exchange feed.
                </p>
              </div>

              {/* AUTOMATIC MOMENTUM SIGNAL FOCUS TOGGLE */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
                <div className="bg-slate-950/40 p-2 rounded-xl border border-[#ffffff05] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Activity className={`text-emerald-400 ${autoFocusEnabled ? 'animate-pulse' : 'opacity-45'}`} size={14} />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold font-mono text-slate-200 uppercase">AI Auto-Scanner Focus</span>
                      <span className="text-[8px] font-mono text-slate-500">Auto-changes to best buy/sell signals</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setAutoFocusEnabled(prev => !prev);
                      if (addLog) {
                        addLog(`⚙️ [Config Change]: AI Auto-Scanner Focus turned ${!autoFocusEnabled ? 'ON' : 'OFF'}.`);
                      }
                    }}
                    className={`px-3 py-1.5 text-[10px] font-mono font-black uppercase rounded-lg border transition-all cursor-pointer ${
                      autoFocusEnabled 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.15)]' 
                        : 'bg-slate-900 text-slate-400 border-transparent hover:bg-slate-800'
                    }`}
                  >
                    {autoFocusEnabled ? '🟢 ACTIVE' : '⚪ DISABLED'}
                  </button>
                </div>
              </div>
            </div>

            {/* ALERT BANNER SHOWING RECENT ACTION */}
            <div className={`p-3 rounded-xl border text-xs font-mono flex flex-col md:flex-row md:items-center justify-between gap-2.5 transition-all duration-300 ${
              autoFocusEnabled 
                ? 'bg-[#0a101d] border-[#ffffff04] text-slate-300' 
                : 'bg-slate-950/20 border-transparent text-slate-500'
            }`}>
              <div className="flex items-center gap-2">
                <span className="text-indigo-400">🤖 STATUS:</span>
                <span className="font-bold">{lastShiftMsg}</span>
              </div>
              {autoFocusEnabled && (
                <div className="text-[9px] text-slate-500 bg-slate-900/50 px-2 py-0.5 rounded shrink-0">
                  Debounced Scanning Rate: 350ms
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              
              {/* TRADINGVIEW CHART CONTAINER - 8 COLS */}
              <div className="lg:col-span-8 flex flex-col space-y-3 bg-slate-950/30 p-3 rounded-2xl border border-[#ffffff05]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-slate-400 flex items-center gap-1.5">
                    <Layers size={13} className="text-indigo-400" />
                    CHART INTERVAL:
                  </span>
                  
                  {/* CHART TIMEFRAME SELECTORS */}
                  <div className="flex gap-1">
                    {[
                      { label: '1M', value: '1' },
                      { label: '5M', value: '5' },
                      { label: '15M', value: '15' },
                      { label: '1H', value: '60' },
                      { label: 'DAILY', value: 'D' }
                    ].map(t => (
                      <button
                        key={t.value}
                        onClick={() => setTvInterval(t.value)}
                        className={`px-2 py-1 text-[9px] font-mono font-black rounded hover:bg-slate-800 transition-all ${
                          tvInterval === t.value 
                            ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shadow' 
                            : 'bg-slate-900 text-slate-500 border border-transparent'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* TRADINGVIEW EMBEDDED IFRAME */}
                <div className="w-full h-[360px] md:h-[450px] bg-slate-950/60 rounded-xl overflow-hidden border border-[#ffffff04] relative">
                  <iframe
                    id="tradingview-live-iframe"
                    name="tradingview-live-iframe"
                    title={`TradingView Live Chart for ${keyboardSelectedSymbol}`}
                    src={`https://s.tradingview.com/widgetembed/?symbol=${getTradingViewSymbol(keyboardSelectedSymbol)}&interval=${tvInterval}&hidesidetoolbar=0&symboledit=0&saveimage=1&toolbarbg=0c101d&studies=%5B%5D&theme=${theme === 'light' ? 'light' : 'dark'}&timezone=exchange`}
                    className="absolute inset-0 w-full h-full border-0"
                    allowFullScreen
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>

              {/* RADAR METRICS & EXPORT FOR SELECTED SYMBOL - 4 COLS */}
              <div className="lg:col-span-4 flex flex-col justify-between p-4 bg-slate-950/45 rounded-2xl border border-[#ffffff05] space-y-4">
                <div className="space-y-3.5">
                  <div className="border-b border-[#ffffff04] pb-2.5">
                    <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-wider block">FOCUSED GAUGE TARGET</span>
                    <h2 className="text-xl font-black font-mono text-slate-100 flex items-center justify-between mt-0.5">
                      {keyboardSelectedSymbol}
                      <span className="text-xs font-black font-mono text-emerald-400">
                        {activePairData.price.toFixed(activePairData.decimals)}
                      </span>
                    </h2>
                    <span className="text-[9px] font-mono text-slate-500 block uppercase mt-0.5">
                      {activePairData.category} · SPREAD {activePairData.spread.toFixed(1)} PIPS
                    </span>
                  </div>

                  {/* DYNAMIC FOCUS MOMENTUM SCORE CARD */}
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${activeSignalBg}`}>
                    <div className="space-y-0.5">
                      <span className="text-[8px] font-mono uppercase tracking-wider text-slate-400">RADAR SENTIMENT</span>
                      <div className="text-[11px] font-extrabold uppercase tracking-wide">
                        {activeSignalLabel}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[8px] font-mono uppercase text-slate-400">SCORE</span>
                      <div className="text-lg font-black font-mono tracking-tight text-white">
                        {activeClampedScore500} <span className="text-[9px] text-slate-500 font-bold">/500</span>
                      </div>
                    </div>
                  </div>

                  {/* HIGH-PRECISION COMPUTED ENTRY/EXIT DETAILS */}
                  <div className="space-y-2 bg-slate-900/35 p-3 rounded-xl border border-slate-800/40">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block border-b border-[#ffffff03] pb-1.5">
                      RISK-ADJUSTED LEVELS
                    </span>

                    <div className="grid grid-cols-1 gap-2">
                      <div className="flex justify-between items-center bg-slate-950/30 px-2.5 py-1.5 rounded border border-slate-900">
                        <span className="text-[9px] font-mono text-slate-500">🎯 SUGGESTED ENTRY</span>
                        <span className="text-xs font-black font-mono text-emerald-400">
                          {activeResolvedEntry.toFixed(activePairData.decimals)}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center bg-slate-950/30 px-2.5 py-1.5 rounded border border-slate-900">
                        <span className="text-[9px] font-mono text-slate-500">🏆 TAKE PROFIT (TP)</span>
                        <span className="text-xs font-black font-mono text-indigo-400">
                          {activeResolvedTP.toFixed(activePairData.decimals)}
                        </span>
                      </div>

                      <div className="flex justify-between items-center bg-slate-950/30 px-2.5 py-1.5 rounded border border-slate-900">
                        <span className="text-[9px] font-mono text-slate-500">🛑 STOP LOSS (SL)</span>
                        <span className="text-xs font-black font-mono text-rose-400">
                          {activeResolvedSL.toFixed(activePairData.decimals)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* QUICK COPY CHANNELS EXPORTER */}
                <div className="space-y-2.5 border-t border-[#ffffff04] pt-4 mt-auto">
                  <span className="text-[9px] font-mono font-bold text-indigo-300 uppercase tracking-wider block">
                    ⚡ SHARE TO PLATFORMS INSTANTLY
                  </span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => copySpeedometerSignal(keyboardSelectedSymbol, 'BUY', activePairData, activeResolvedEntry, activeResolvedTP, activeResolvedSL)}
                      className="w-full py-2 px-2.5 rounded-lg bg-gradient-to-r from-emerald-650 to-emerald-750 hover:from-emerald-600 hover:to-emerald-700 text-white font-mono font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Share2 size={11} className="shrink-0" />
                      {copiedSignalSymbol?.symbol === keyboardSelectedSymbol && copiedSignalSymbol?.direction === 'BUY' ? 'COPIED!' : 'COPY BUY'}
                    </button>

                    <button
                      onClick={() => copySpeedometerSignal(keyboardSelectedSymbol, 'SELL', activePairData, activeResolvedEntry, activeResolvedTP, activeResolvedSL)}
                      className="w-full py-2 px-2.5 rounded-lg bg-gradient-to-r from-rose-650 to-rose-750 hover:from-rose-600 hover:to-rose-700 text-white font-mono font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Share2 size={11} className="shrink-0" />
                      {copiedSignalSymbol?.symbol === keyboardSelectedSymbol && copiedSignalSymbol?.direction === 'SELL' ? 'COPIED!' : 'COPY SELL'}
                    </button>
                  </div>
                </div>

              </div>

            </div>
          </div>
        );
      })()}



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
              signalLabel = "🚨 STRONG BUY SIGNAL";
              signalColor = "text-emerald-400";
              signalBg = "bg-emerald-500/10 border-emerald-500/25 text-emerald-400";
              needleColor = "#10b981";
            } else if (clampedScore500 >= 280) {
              signalLabel = "🔼 BUY (BULLISH MOMENTUM)";
              signalColor = "text-teal-400";
              signalBg = "bg-teal-500/10 border-teal-500/20 text-teal-400";
              needleColor = "#00e5a0";
            } else if (clampedScore500 <= 100) {
              signalLabel = "🚨 STRONG SELL SIGNAL";
              signalColor = "text-rose-500";
              signalBg = "bg-rose-500/10 border-rose-500/25 text-rose-500";
              needleColor = "#f43f5e";
            } else if (clampedScore500 <= 220) {
              signalLabel = "🔽 SELL (BEARISH TREND)";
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

            const isKeyboardSelected = keyboardSelectedSymbol === symbol;
            return (
              <div 
                key={symbol}
                onClick={() => {
                  setKeyboardSelectedSymbol(symbol);
                  if (setActiveSymbol) {
                    setActiveSymbol(symbol.replace('/', '_'));
                  }
                  // Delay automatic momentum scanner shifts for 15 seconds to allow manual inspection
                  lastShiftTimeRef.current = Date.now() + 15000;
                  setLastShiftMsg(`⏸️ Auto-scanner paused temporarily due to manual inspection of ${symbol}`);
                }}
                className={`border rounded-2xl flex flex-col justify-between overflow-hidden relative group transition-all duration-300 hover:scale-[1.01] hover:shadow-lg cursor-pointer ${
                  isKeyboardSelected 
                    ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.15)]' 
                    : 'hover:border-indigo-500/30'
                } ${cardBg}`}
              >
                {/* CARD HEADER SECTION */}
                <div className={`p-3.5 border-b flex items-center justify-between ${
                  isKeyboardSelected ? 'bg-indigo-950/10 border-indigo-500/10' : headerBg
                }`}>
                  <div className="flex flex-col">
                    <span className={`text-sm font-black font-mono tracking-tight flex items-center gap-1.5 ${
                      isKeyboardSelected ? 'text-indigo-400' : textColor
                    }`}>
                      {symbol}
                      {isKeyboardSelected && (
                        <span className="text-[8px] bg-indigo-500/20 text-indigo-300 font-bold px-1.5 py-0.2 rounded border border-indigo-500/30 animate-pulse uppercase">
                          Target [B/S]
                        </span>
                      )}
                    </span>
                    <span className="text-[9px] font-mono text-slate-500 uppercase">
                      {data.category} · Spread {data.spread.toFixed(1)} pips
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* MINI CHART TOGGLE */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowInCardChart(prev => ({ ...prev, [symbol]: !prev[symbol] }));
                      }}
                      className={`px-2 py-1 rounded border transition-all cursor-pointer flex items-center gap-1 ${
                        showInCardChart[symbol]
                          ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400 font-bold'
                          : 'bg-slate-950/45 border-[#ffffff04] text-slate-500 hover:text-slate-300'
                      }`}
                      title="Toggle Mini TradingView Chart"
                    >
                      <Layers size={10} />
                      <span className="text-[8px] font-mono font-bold uppercase">CHART</span>
                    </button>

                    <span className={`text-xs font-bold font-mono flex items-center gap-1 ${
                      isBullish ? 'text-emerald-400' : isBearish ? 'text-rose-400' : 'text-slate-400'
                    }`}>
                      {isBullish ? <ArrowUpRight size={13} /> : isBearish ? <ArrowDownRight size={13} /> : null}
                      {isBullish ? `+${pct}` : pct}%
                    </span>
                  </div>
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

                      {/* Best Entry & Exit Point visually embedded directly inside the gauge */}
                      <text x="16" y="44" fill="#00e5a0" fontSize="4" fontFamily="monospace" fontWeight="extrabold" textAnchor="start">
                        ENTRY: {resolvedEntry.toFixed(data.decimals)}
                      </text>
                      <text x="84" y="44" fill="#f43f5e" fontSize="4" fontFamily="monospace" fontWeight="extrabold" textAnchor="end">
                        EXIT: {resolvedTP.toFixed(data.decimals)}
                      </text>

                      {/* Disclaimer text confirming this speedometer is for analysis only */}
                      <text x="50" y="59" fill="#475569" fontSize="3.5" fontFamily="monospace" fontWeight="bold" textAnchor="middle" letterSpacing="0.1">
                        ANALYTICAL REF — NOT FOR LIVE TRADING
                      </text>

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

                {/* CONDITIONAL MINI TRADINGVIEW CHART EMBED */}
                {showInCardChart[symbol] && (
                  <div className="w-full h-[200px] bg-slate-950/85 border-b border-[#ffffff05] relative overflow-hidden shrink-0">
                    <iframe
                      title={`Mini TV Chart for ${symbol}`}
                      src={`https://s.tradingview.com/widgetembed/?symbol=${getTradingViewSymbol(symbol)}&interval=15&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=0c101d&studies=%5B%5D&theme=${theme === 'light' ? 'light' : 'dark'}&timezone=exchange`}
                      className="absolute inset-0 w-full h-full border-0"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}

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

                {/* FAST EXPORT SIGNAL ACTION BUTTONS */}
                <div className="p-3 grid grid-cols-2 gap-2 bg-slate-950/40">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      copySpeedometerSignal(symbol, 'BUY', data, resolvedEntry, resolvedTP, resolvedSL);
                    }}
                    className="w-full py-2 px-2.5 rounded-lg bg-gradient-to-r from-emerald-650 to-emerald-700 hover:from-emerald-600 hover:to-emerald-650 text-white font-mono font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Share2 size={12} className="shrink-0" />
                    {copiedSignalSymbol?.symbol === symbol && copiedSignalSymbol?.direction === 'BUY' ? 'COPIED!' : 'COPY BUY'}
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      copySpeedometerSignal(symbol, 'SELL', data, resolvedEntry, resolvedTP, resolvedSL);
                    }}
                    className="w-full py-2 px-2.5 rounded-lg bg-gradient-to-r from-rose-650 to-rose-700 hover:from-rose-600 hover:to-rose-650 text-white font-mono font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Share2 size={12} className="shrink-0" />
                    {copiedSignalSymbol?.symbol === symbol && copiedSignalSymbol?.direction === 'SELL' ? 'COPIED!' : 'COPY SELL'}
                  </button>
                </div>

              </div>
            );
          })
        )}
      </div>



    </div>
  );
}
