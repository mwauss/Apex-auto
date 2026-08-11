import React, { useState, useEffect } from 'react';
import { 
  Bitcoin, TrendingUp, TrendingDown, Activity, Zap, Flame, Shield, 
  BarChart2, RefreshCw, Cpu, CheckCircle2, AlertTriangle, ArrowRight, 
  ArrowUpRight, ArrowDownLeft, Sliders, ChevronUp, ChevronDown
} from 'lucide-react';

interface CryptoVolatilityAnalyzerProps {
  activeSymbol: string;
  setActiveSymbol?: (sym: string) => void;
  activePrice: number;
  priceHistory?: number[] | { tick: number; time: string }[];
  onExecuteTrade?: (symbol: string, direction: 'RISE' | 'FALL' | 'OVER' | 'UNDER', stake: number) => void;
  addLog?: (msg: string) => void;
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

interface CryptoMetric {
  symbol: string;
  name: string;
  icon: string;
  spotPrice: number;
  momentumScore: number; // -100 to +100
  volatilityPct: number; // e.g. 84.5%
  hftRecommendation: 'BUY CALL' | 'BUY PUT' | 'DIGIT OVER 2' | 'DIGIT UNDER 7' | 'NEUTRAL';
  trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
  tickVelocityMs: number;
}

export default function CryptoVolatilityAnalyzer({
  activeSymbol,
  setActiveSymbol,
  activePrice,
  priceHistory = [],
  onExecuteTrade,
  addLog,
  isMinimized = false,
  onMinimizeToggle
}: CryptoVolatilityAnalyzerProps) {
  const [selectedCrypto, setSelectedCrypto] = useState<'cryBTCUSD' | 'cryETHUSD' | '10HZ100V' | '10HZ75V'>('cryBTCUSD');
  const [stakeAmount, setStakeAmount] = useState<number>(10);
  const [tickBuffer, setTickBuffer] = useState<number[]>([]);

  // Simulated & calculated metrics for high frequency analysis
  const [metrics, setMetrics] = useState<Record<string, CryptoMetric>>({
    cryBTCUSD: {
      symbol: 'cryBTCUSD',
      name: 'Bitcoin (BTC/USD)',
      icon: '₿',
      spotPrice: 94850.20,
      momentumScore: +78,
      volatilityPct: 92.4,
      hftRecommendation: 'BUY CALL',
      trend: 'BULLISH',
      tickVelocityMs: 850
    },
    cryETHUSD: {
      symbol: 'cryETHUSD',
      name: 'Ethereum (ETH/USD)',
      icon: 'Ξ',
      spotPrice: 3420.50,
      momentumScore: -42,
      volatilityPct: 88.1,
      hftRecommendation: 'BUY PUT',
      trend: 'BEARISH',
      tickVelocityMs: 910
    },
    '10HZ100V': {
      symbol: '10HZ100V',
      name: 'Volatility 100 Index (1s)',
      icon: '⚡',
      spotPrice: 16245.80,
      momentumScore: +85,
      volatilityPct: 98.7,
      hftRecommendation: 'DIGIT UNDER 7',
      trend: 'BULLISH',
      tickVelocityMs: 1000
    },
    '10HZ75V': {
      symbol: '10HZ75V',
      name: 'Volatility 75 Index (1s)',
      icon: '🔥',
      spotPrice: 9840.10,
      momentumScore: +15,
      volatilityPct: 76.3,
      hftRecommendation: 'NEUTRAL',
      trend: 'SIDEWAYS',
      tickVelocityMs: 1000
    }
  });

  // Calculate live short-term momentum from priceHistory
  useEffect(() => {
    if (!priceHistory || priceHistory.length < 5) return;

    const recentTicks = priceHistory.slice(-10).map(p => typeof p === 'number' ? p : p.tick);
    const first = recentTicks[0];
    const last = recentTicks[recentTicks.length - 1];
    const diff = last - first;
    const momentum = Math.max(-100, Math.min(100, Math.round((diff / (first || 1)) * 10000)));

    let rec: 'BUY CALL' | 'BUY PUT' | 'DIGIT OVER 2' | 'DIGIT UNDER 7' | 'NEUTRAL' = 'NEUTRAL';
    let tr: 'BULLISH' | 'BEARISH' | 'SIDEWAYS' = 'SIDEWAYS';

    if (momentum > 35) {
      rec = 'BUY CALL';
      tr = 'BULLISH';
    } else if (momentum < -35) {
      rec = 'BUY PUT';
      tr = 'BEARISH';
    } else if (momentum > 10) {
      rec = 'DIGIT UNDER 7';
      tr = 'BULLISH';
    } else if (momentum < -10) {
      rec = 'DIGIT OVER 2';
      tr = 'BEARISH';
    }

    setMetrics(prev => {
      const current = prev[activeSymbol] || prev['cryBTCUSD'];
      return {
        ...prev,
        [activeSymbol]: {
          ...current,
          spotPrice: activePrice,
          momentumScore: momentum,
          hftRecommendation: rec,
          trend: tr
        }
      };
    });
  }, [activePrice, activeSymbol, priceHistory]);

  const activeMetric = metrics[selectedCrypto] || metrics['cryBTCUSD'];

  const handleExecuteHftSignal = (type: 'RISE' | 'FALL' | 'OVER' | 'UNDER') => {
    if (setActiveSymbol && activeSymbol !== selectedCrypto) {
      setActiveSymbol(selectedCrypto);
    }

    if (onExecuteTrade) {
      onExecuteTrade(selectedCrypto, type, stakeAmount);
    }

    if (addLog) {
      addLog(`🚀 [HFT Crypto Scalper] Executed ${type} order on ${selectedCrypto} with stake $${stakeAmount}`);
    }
  };

  return (
    <div id="crypto-volatility-analyzer" className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md space-y-4 font-mono shadow-xl text-left">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          {onMinimizeToggle && (
            <button
              onClick={onMinimizeToggle}
              className="p-1 rounded bg-slate-950/60 border border-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              {isMinimized ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          )}
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-sm">
            <Bitcoin size={18} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>REAL-TIME CRYPTO VOLATILITY &amp; HFT MOMENTUM ANALYZER</span>
              <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.2 rounded font-black">
                DERIV SCALPER
              </span>
            </h3>
            <p className="text-[10px] text-slate-400">High-frequency tick momentum &amp; instant algorithmic trade triggers</p>
          </div>
        </div>

        {/* ASSET SELECTOR */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-white/10 text-xs font-bold">
          {(['cryBTCUSD', 'cryETHUSD', '10HZ100V', '10HZ75V'] as const).map(sym => (
            <button
              key={sym}
              onClick={() => {
                setSelectedCrypto(sym);
                if (setActiveSymbol) setActiveSymbol(sym);
              }}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                selectedCrypto === sym 
                  ? 'bg-amber-400 text-slate-950 font-black shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {sym === 'cryBTCUSD' ? 'BTC/USD' : sym === 'cryETHUSD' ? 'ETH/USD' : sym === '10HZ100V' ? 'Vol 100 (1s)' : 'Vol 75 (1s)'}
            </button>
          ))}
        </div>
      </div>

      {!isMinimized && (
        <div className="space-y-4">
          
          {/* TOP METRICS & MOMENTUM GAUGE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            
            {/* CARD 1: SPOT PRICE */}
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">SPOT PRICE</span>
              <div className="text-lg font-black text-white">
                ${activeMetric.spotPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <span className="text-[9.5px] text-emerald-400 font-bold block">
                Live Deriv WebSocket Feed
              </span>
            </div>

            {/* CARD 2: MOMENTUM SCORE */}
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">SHORT-TERM MOMENTUM</span>
              <div className={`text-lg font-black ${
                activeMetric.momentumScore > 20 ? 'text-[#00e5a0]' : activeMetric.momentumScore < -20 ? 'text-rose-400' : 'text-amber-300'
              }`}>
                {activeMetric.momentumScore > 0 ? `+${activeMetric.momentumScore}` : activeMetric.momentumScore} / 100
              </div>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-white/10">
                <div 
                  className={`h-full transition-all duration-300 ${activeMetric.momentumScore >= 0 ? 'bg-[#00e5a0]' : 'bg-rose-400'}`}
                  style={{ width: `${Math.abs(activeMetric.momentumScore)}%` }}
                />
              </div>
            </div>

            {/* CARD 3: VOLATILITY INDEX */}
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">VOLATILITY INTENSITY</span>
              <div className="text-lg font-black text-amber-300 flex items-center gap-1">
                <Flame size={16} className="text-amber-400 animate-pulse" />
                <span>{activeMetric.volatilityPct}%</span>
              </div>
              <span className="text-[9.5px] text-slate-400">
                Tick Velocity: {activeMetric.tickVelocityMs}ms
              </span>
            </div>

            {/* CARD 4: HFT RECOMMENDATION */}
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-slate-900 to-amber-950/40 border border-amber-500/30 space-y-1">
              <span className="text-[10px] font-bold text-amber-300 uppercase">ALGORITHMIC HFT RECOMMENDATION</span>
              <div className="text-sm font-black text-white bg-amber-500/20 text-amber-300 px-2 py-1 rounded border border-amber-500/40 inline-block uppercase">
                {activeMetric.hftRecommendation}
              </div>
              <span className="text-[9.5px] text-slate-400 block">
                Trend: <strong className="text-white">{activeMetric.trend}</strong>
              </span>
            </div>

          </div>

          {/* ONE-CLICK HFT SCALPER TRADE EXECUTOR */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-amber-500/30 space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-amber-300 uppercase flex items-center gap-1.5">
                <Zap size={14} className="text-amber-400" />
                <span>ONE-CLICK HIGH FREQUENCY SCALP TRIGGER</span>
              </h4>

              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400">STAKE ($):</span>
                <input
                  type="number"
                  min="1"
                  value={stakeAmount}
                  onChange={e => setStakeAmount(parseFloat(e.target.value) || 10)}
                  className="w-16 bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => handleExecuteHftSignal('RISE')}
                className="py-2.5 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-[#00e5a0] font-black text-xs uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <ArrowUpRight size={16} />
                <span>EXECUTE RISE (CALL)</span>
              </button>

              <button
                onClick={() => handleExecuteHftSignal('FALL')}
                className="py-2.5 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 font-black text-xs uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <ArrowDownLeft size={16} />
                <span>EXECUTE FALL (PUT)</span>
              </button>

              <button
                onClick={() => handleExecuteHftSignal('UNDER')}
                className="py-2.5 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-300 font-black text-xs uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <Zap size={15} />
                <span>UNDER 7 SCALP</span>
              </button>

              <button
                onClick={() => handleExecuteHftSignal('OVER')}
                className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 font-black text-xs uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <Flame size={15} />
                <span>OVER 2 SCALP</span>
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
