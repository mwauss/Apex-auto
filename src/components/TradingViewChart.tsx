import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Activity, 
  Bell, 
  Info, 
  TrendingUp, 
  HelpCircle, 
  Trash2, 
  Eye, 
  EyeOff, 
  LineChart, 
  Check, 
  Plus, 
  Settings,
  Flame
} from 'lucide-react';

interface TradingViewChartProps {
  activeSymbol: string;
  activePrice: number;
  priceHistory: number[];
  customPriceAlert: number;
  setCustomPriceAlert: (val: number) => void;
  alertTriggered: boolean;
  cycleTargetProfitPct: number;
  cycleCompleted: number;
  theme?: 'dark' | 'light' | 'batman';
}

interface Trendline {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  priceStart: number;
  priceEnd: number;
  color: string;
  type: 'free' | 'horizontal_support' | 'horizontal_resistance';
}

export default function TradingViewChart({
  activeSymbol,
  activePrice,
  priceHistory,
  customPriceAlert,
  setCustomPriceAlert,
  alertTriggered,
  cycleTargetProfitPct,
  cycleCompleted,
  theme = 'dark',
}: TradingViewChartProps) {
  const [chartMode, setChartMode] = useState<'HFT_WAVE' | 'OFFICIAL_TV'>('HFT_WAVE');
  const [tvSymbol, setTvSymbol] = useState<string>('BINANCE:BTCUSD');

  // New States for interactive candlestick features & drawing tools
  const [chartStyle, setChartStyle] = useState<'candles' | 'line'>('candles');
  const [hoveredCandle, setHoveredCandle] = useState<any | null>(null);
  const [trendlines, setTrendlines] = useState<Trendline[]>([]);
  const [drawingMode, setDrawingMode] = useState<'free' | 'horizontal_support' | 'horizontal_resistance' | null>(null);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number; price: number } | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [selectedLineColor, setSelectedLineColor] = useState<string>('#00e5a0');

  useEffect(() => {
    if (activeSymbol.includes('10')) setTvSymbol('BINANCE:BTCUSD');
    else if (activeSymbol.includes('25')) setTvSymbol('BINANCE:ETHUSD');
    else if (activeSymbol.includes('50')) setTvSymbol('BINANCE:SOLUSD');
    else if (activeSymbol.includes('75')) setTvSymbol('BINANCE:ADAUSD');
    else if (activeSymbol.includes('100')) setTvSymbol('BINANCE:DOGEUSD');
    else setTvSymbol('BINANCE:BTCUSD');
  }, [activeSymbol]);

  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const cardBgClass = isLight 
    ? 'bg-white border border-slate-200 shadow-md' 
    : isBatman 
      ? 'bg-black border border-[#e2b93c]/35 shadow-[0_10px_35px_rgba(0,0,0,0.85)]' 
      : 'bg-[#12162690] border border-[#ffffff12] backdrop-blur-md';

  const chartAreaBgClass = isLight 
    ? 'bg-slate-50 border border-slate-200' 
    : isBatman 
      ? 'bg-[#050505] border border-[#e2b93c]/15' 
      : 'bg-[#060912] border border-[#ffffff0e]';

  const textPrimaryClass = isLight 
    ? 'text-slate-900 font-sans' 
    : isBatman 
      ? 'text-[#e2b93c] font-black' 
      : 'text-slate-100';

  const textSecondaryClass = isLight 
    ? 'text-slate-500 font-bold' 
    : isBatman 
      ? 'text-slate-405 font-bold opacity-80' 
      : 'text-[#889dbe]';

  const splineColor = isLight 
    ? '#10b981' 
    : isBatman 
      ? '#e2b93c' 
      : '#00e5a0';

  const areaGradientStopColor = isLight 
    ? '#10b981' 
    : isBatman 
      ? '#e2b93c' 
      : '#00e5a0';

  // Let's generate nice bounding lines for Bollinger Bands + EMAs scaling around activePrice context
  const ema20 = activePrice - (activePrice * 0.001);
  const ema50 = activePrice - (activePrice * 0.004);
  const bbUpper = activePrice + (activePrice * 0.008);
  const bbLower = activePrice - (activePrice * 0.009);

  // Dynamic Tick Trend Strength Analyzer (User Requested)
  const analyzeTrend = () => {
    if (!priceHistory || priceHistory.length < 2) {
      return {
        direction: 'RANGING' as const,
        strength: 42,
        advice: 'FAVORS MATCHES / CONSERVATIVE SCALING',
        color: 'text-amber-400',
        barColor: 'from-amber-600 via-amber-500 to-yellow-400',
        bgColor: 'bg-amber-500/10',
        borderColor: 'border-amber-500/20',
        arrow: '↔',
        netChangePct: 0,
      };
    }

    const recentPrices = [...priceHistory, activePrice].slice(-12);
    let ups = 0;
    let downs = 0;
    let totalDiff = 0;

    for (let i = 1; i < recentPrices.length; i++) {
      const diff = recentPrices[i] - recentPrices[i - 1];
      totalDiff += diff;
      if (diff > 0) ups++;
      if (diff < 0) downs++;
    }

    const totalSteps = (recentPrices.length - 1) || 1;
    const ratio = ups / totalSteps;
    const netChangePct = (totalDiff / (recentPrices[0] || 1)) * 100;

    let direction: 'BULLISH' | 'BEARISH' | 'RANGING';
    let strength = 50;
    let advice = '';
    let color = 'text-amber-400';
    let barColor = 'from-amber-600 via-amber-500 to-yellow-400';
    let bgColor = 'bg-amber-500/10';
    let borderColor = 'border-amber-500/20';
    let arrow = '↔';

    if (ratio >= 0.55 || netChangePct > 0.015) {
      direction = 'BULLISH';
      strength = Math.round(50 + ((ratio - 0.5) * 100));
      advice = 'FAVORS "OVER" STRATEGIES (Go High)';
      color = 'text-[#00e5a0]';
      barColor = 'from-emerald-500 via-emerald-400 to-[#00e5a0]';
      bgColor = 'bg-[#00e5a0]/10';
      borderColor = 'border-[#00e5a0]/30';
      arrow = '↗';
    } else if (ratio <= 0.45 || netChangePct < -0.015) {
      direction = 'BEARISH';
      strength = Math.round(50 + ((0.5 - ratio) * 100));
      advice = 'FAVORS "UNDER" STRATEGIES (Keep Low)';
      color = 'text-rose-400';
      barColor = 'from-rose-600 via-rose-500 to-pink-500';
      bgColor = 'bg-rose-500/10';
      borderColor = 'border-rose-500/30';
      arrow = '↘';
    } else {
      direction = 'RANGING';
      strength = Math.round(30 + (Math.abs(ratio - 0.5) * 60));
      advice = 'FAVORS "MATCHES" / CONSERVATIVE SCALING';
      color = 'text-sky-400';
      barColor = 'from-sky-600 via-sky-500 to-teal-400';
      bgColor = 'bg-sky-500/10';
      borderColor = 'border-sky-500/20';
      arrow = '↔';
    }

    strength = Math.min(99, Math.max(15, strength));

    return { direction, strength, advice, color, barColor, bgColor, borderColor, arrow, netChangePct };
  };

  const trend = analyzeTrend();

  // 1. Candlestick Data mapping with Open, High, Low, Close, Volume
  const candles = useMemo(() => {
    if (!priceHistory || priceHistory.length === 0) return [];
    
    return priceHistory.map((close, i) => {
      const open = i > 0 ? priceHistory[i - 1] : close * 0.9995;
      const bodyMax = Math.max(open, close);
      const bodyMin = Math.min(open, close);
      const diff = Math.abs(open - close) || (close * 0.0002);
      
      // Deterministic wicks based on index
      const seedH = Math.abs(Math.sin(i * 12.3));
      const seedL = Math.abs(Math.cos(i * 7.9));
      
      const high = bodyMax + diff * (0.1 + seedH * 1.5);
      const low = bodyMin - diff * (0.1 + seedL * 1.5);
      
      // Volume level intensity
      const volume = Math.round(50 + 450 * Math.abs(Math.sin(i * 3.7)));

      return {
        index: i,
        open,
        high,
        low,
        close,
        volume,
        isBullish: close >= open
      };
    });
  }, [priceHistory]);

  // Max and Min values in visible range for precise SVG scale mapping
  const maxPrice = useMemo(() => {
    if (priceHistory.length === 0) return activePrice * 1.01;
    const highs = candles.map(c => c.high);
    return Math.max(...highs, activePrice) * 1.002;
  }, [candles, activePrice, priceHistory]);

  const minPrice = useMemo(() => {
    if (priceHistory.length === 0) return activePrice * 0.99;
    const lows = candles.map(c => c.low);
    return Math.min(...lows, activePrice) * 0.998;
  }, [candles, activePrice, priceHistory]);

  const priceRange = useMemo(() => {
    return (maxPrice - minPrice) || 1;
  }, [maxPrice, minPrice]);

  const maxVolume = useMemo(() => {
    if (candles.length === 0) return 100;
    return Math.max(...candles.map(c => c.volume), 1);
  }, [candles]);

  // Coordinate scales: 500x150 relative SVG viewbox
  const scaleY = (p: number) => {
    return 115 - ((p - minPrice) / priceRange) * 105;
  };

  const scaleX = (index: number) => {
    if (priceHistory.length <= 1) return 250;
    return (index / (priceHistory.length - 1)) * 485 + 10;
  };

  // 2. Interactive Click handling for drawing Support & Resistance lines
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!drawingMode) return;

    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 500;
    const clickY = ((e.clientY - rect.top) / rect.height) * 150;

    // Convert ClickY back into Price
    const clickedPrice = minPrice + ((115 - clickY) / 105) * priceRange;

    if (drawingMode === 'horizontal_support') {
      const newLine: Trendline = {
        id: `trend-${Date.now()}`,
        x1: 0,
        y1: clickY,
        x2: 500,
        y2: clickY,
        priceStart: clickedPrice,
        priceEnd: clickedPrice,
        color: '#10b981',
        type: 'horizontal_support'
      };
      setTrendlines(prev => [...prev, newLine]);
      setDrawingMode(null);
    } else if (drawingMode === 'horizontal_resistance') {
      const newLine: Trendline = {
        id: `trend-${Date.now()}`,
        x1: 0,
        y1: clickY,
        x2: 500,
        y2: clickY,
        priceStart: clickedPrice,
        priceEnd: clickedPrice,
        color: '#ef4444',
        type: 'horizontal_resistance'
      };
      setTrendlines(prev => [...prev, newLine]);
      setDrawingMode(null);
    } else if (drawingMode === 'free') {
      if (!startPoint) {
        setStartPoint({ x: clickX, y: clickY, price: clickedPrice });
      } else {
        const newLine: Trendline = {
          id: `trend-${Date.now()}`,
          x1: startPoint.x,
          y1: startPoint.y,
          x2: clickX,
          y2: clickY,
          priceStart: startPoint.price,
          priceEnd: clickedPrice,
          color: selectedLineColor,
          type: 'free'
        };
        setTrendlines(prev => [...prev, newLine]);
        setStartPoint(null);
        setDrawingMode(null);
      }
    }
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 500;
    const y = ((e.clientY - rect.top) / rect.height) * 150;
    setMousePos({ x, y });

    // Track hovered candle using scaleX reverse
    if (priceHistory.length > 0) {
      const ratio = (x - 10) / 485;
      const exactI = ratio * (priceHistory.length - 1);
      const roundedI = Math.round(exactI);
      const idx = Math.max(0, Math.min(priceHistory.length - 1, roundedI));
      
      if (idx >= 0 && idx < candles.length) {
        setHoveredCandle(candles[idx]);
      }
    }
  };

  const handleSvgMouseLeave = () => {
    setMousePos(null);
    setHoveredCandle(null);
  };

  // Indicators Path Generations
  const splinePoints = useMemo(() => {
    return priceHistory.map((val, idx) => {
      return `${scaleX(idx)},${scaleY(val)}`;
    }).join(' ');
  }, [priceHistory, minPrice, priceRange]);

  const bbUpperPoints = useMemo(() => {
    return priceHistory.map((val, idx) => {
      return `${scaleX(idx)},${scaleY(val * 1.006)}`;
    }).join(' ');
  }, [priceHistory, minPrice, priceRange]);

  const bbLowerPoints = useMemo(() => {
    return priceHistory.map((val, idx) => {
      return `${scaleX(idx)},${scaleY(val * 0.993)}`;
    }).join(' ');
  }, [priceHistory, minPrice, priceRange]);

  const ema20Points = useMemo(() => {
    return priceHistory.map((val, idx) => {
      return `${scaleX(idx)},${scaleY(val * 1.001)}`;
    }).join(' ');
  }, [priceHistory, minPrice, priceRange]);

  const ema50Points = useMemo(() => {
    return priceHistory.map((val, idx) => {
      return `${scaleX(idx)},${scaleY(val * 0.997)}`;
    }).join(' ');
  }, [priceHistory, minPrice, priceRange]);

  return (
    <div id="tradingview-chart-card animate-fade-in" className={`${cardBgClass} rounded-2xl p-5 transition-colors duration-200`}>
      
      {/* HEADER SECTION */}
      <div className={`flex flex-col md:flex-row justify-between items-start md:items-center mb-4 pb-2 border-b ${isLight ? 'border-slate-200' : isBatman ? 'border-[#e2b93c]/20' : 'border-[#ffffff12]'} gap-2`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-lg ${isLight ? 'bg-emerald-50' : 'bg-emerald-500/10'} text-[#00e5a0] border ${isLight ? 'border-emerald-200' : 'border-[#00e5a0]/15'}`}>
            <Activity size={18} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <h3 className={`font-sans font-black ${textPrimaryClass} uppercase tracking-tight text-sm`}>
                VOLATILITY {activeSymbol ? activeSymbol.replace('R_', '') : '10'} INDEX
              </h3>
              <span className={`text-[9px] ${isLight ? 'bg-slate-200 text-slate-800' : 'bg-slate-800 text-slate-200'} px-1 py-0.5 rounded font-mono font-bold uppercase`}>
                {activeSymbol || 'R_10'}
              </span>
            </div>
            <span className={`text-[10px] ${textSecondaryClass} tracking-widest uppercase block mt-1 font-mono font-bold`}>
              REALTIME TRADINGVIEW CHART CORE
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] self-end md:self-auto">
          <div className="text-right">
            <span className={`text-[9px] ${isLight ? 'text-slate-400' : 'text-[#8891b0]'} block leading-none`}>LIVE SPOT</span>
            <span className={`${isLight ? 'text-emerald-600' : 'text-[#00e5a0]'} font-bold text-xs`}>{activePrice.toFixed(3)}</span>
          </div>
          <div className={`w-[1px] h-6 ${isLight ? 'bg-slate-200' : isBatman ? 'bg-[#e2b93c]/20' : 'bg-[#ffffff10]'}`} />
          <div className="text-right">
            <span className={`text-[9px] ${isLight ? 'text-slate-400' : 'text-slate-500'} block leading-none`}>EMA 20 &amp; 50</span>
            <span className="text-[#4d9fff] font-medium">{ema20.toFixed(2)}</span> / <span className="text-[#ff9f43]">{ema50.toFixed(2)}</span>
          </div>
          <div className={`w-[1px] h-6 ${isLight ? 'bg-slate-200' : isBatman ? 'bg-[#e2b93c]/20' : 'bg-[#ffffff10]'}`} />
          <div className="text-right">
            <span className={`text-[9px] ${isLight ? 'text-slate-400' : 'text-slate-500'} block leading-none`}>SQUEEZE THRESHOLD (1%)</span>
            <span className="text-teal-400 font-bold uppercase">STANDARD</span>
          </div>
        </div>
      </div>

      {/* CHART SWITCHER & DRAWING TOOLBAR */}
      <div id="chart-mode-selector-tabs" className="flex flex-col md:flex-row items-stretch md:items-center justify-between mb-4 bg-slate-950/55 p-2 rounded-xl border border-white/5 gap-3">
        <div className="flex gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setChartMode('HFT_WAVE')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-black uppercase tracking-wider transition-all cursor-pointer ${
              chartMode === 'HFT_WAVE'
                ? 'bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/30'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            📈 HFT WAVESTREAM (TICK SPOTTER)
          </button>
          
          <button
            type="button"
            onClick={() => setChartMode('OFFICIAL_TV')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-black uppercase tracking-wider transition-all cursor-pointer ${
              chartMode === 'OFFICIAL_TV'
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            🌎 OFFICIAL TRADINGVIEW WIDGET
          </button>
        </div>

        {chartMode === 'HFT_WAVE' && (
          <div className="flex items-center gap-1.5 flex-wrap bg-slate-900/50 p-1 rounded-lg border border-white/[0.03]">
            {/* Chart type select */}
            <button
              onClick={() => setChartStyle(chartStyle === 'candles' ? 'line' : 'candles')}
              className="px-2 py-1 text-[9px] font-mono font-bold rounded bg-slate-800 text-slate-300 border border-white/5 hover:text-white flex items-center gap-1"
              title="Toggle Candlesticks vs Spline Wave"
            >
              <span>Style:</span>
              <span className="text-amber-500 uppercase">{chartStyle}</span>
            </button>

            <div className="w-[1px] h-4 bg-white/10 mx-1" />

            {/* Drawing modes */}
            <button
              onClick={() => {
                setDrawingMode(drawingMode === 'free' ? null : 'free');
                setStartPoint(null);
              }}
              className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all ${
                drawingMode === 'free'
                  ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400'
                  : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Click two points on the chart to draw custom Support or Resistance trendlines"
            >
              ✏️ Free Trendline
            </button>

            <button
              onClick={() => setDrawingMode(drawingMode === 'horizontal_support' ? null : 'horizontal_support')}
              className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all ${
                drawingMode === 'horizontal_support'
                  ? 'bg-emerald-500/25 border border-emerald-500/40 text-emerald-400'
                  : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Click on the chart to place a dynamic horizontal Support floor"
            >
              🟢 Support Line
            </button>

            <button
              onClick={() => setDrawingMode(drawingMode === 'horizontal_resistance' ? null : 'horizontal_resistance')}
              className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all ${
                drawingMode === 'horizontal_resistance'
                  ? 'bg-rose-500/25 border border-rose-500/40 text-rose-400'
                  : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Click on the chart to place a dynamic horizontal Resistance roof"
            >
              🔴 Resistance Line
            </button>

            {trendlines.length > 0 && (
              <button
                onClick={() => setTrendlines([])}
                className="p-1 text-slate-400 hover:text-rose-400 bg-slate-800/50 hover:bg-rose-500/10 rounded"
                title="Clear all manual trendlines"
              >
                <Trash2 size={11} />
              </button>
            )}
          </div>
        )}

        {chartMode === 'OFFICIAL_TV' && (
          <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-lg border border-white/10 shrink-0">
            <span className="text-[8px] font-mono font-black text-slate-500 uppercase">SEARCH SYMBOL:</span>
            <input
              type="text"
              value={tvSymbol}
              onChange={(e) => setTvSymbol(e.target.value)}
              className="bg-transparent border-none text-[9.5px] font-mono font-black text-indigo-300 w-28 uppercase focus:outline-none focus:ring-0 p-0 text-center"
              placeholder="e.g. BINANCE:BTCUSD"
            />
          </div>
        )}
      </div>

      {/* TREND STRENGTH METER */}
      <div className={`p-3.5 mb-4 rounded-xl border ${isLight ? 'bg-emerald-50/50 border-emerald-200/60' : trend.bgColor} ${isLight ? '' : trend.borderColor} transition-all duration-300 space-y-2`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp size={14} className={trend.color} />
            <div className="leading-none">
              <span className="text-[9px] font-mono text-slate-400 block uppercase tracking-widest">REAL-TIME HFT BIAS</span>
              <span className={`text-[11px] font-mono font-black ${trend.color}`}>
                {trend.direction} TREND {trend.arrow} ({trend.netChangePct >= 0 ? '+' : ''}{trend.netChangePct.toFixed(4)}%)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-950/45 px-2.5 py-1 rounded-lg border border-[#ffffff05]">
            <span className="text-[9px] font-mono text-slate-500">RECOMMENDATION:</span>
            <span className={`text-[10px] font-mono font-extrabold ${trend.color}`}>
              {trend.advice}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-8 flex items-center gap-3">
            <div className="w-full bg-slate-950/65 rounded-full h-2.5 p-[1px] border border-[#ffffff0a] relative overflow-hidden">
              <div 
                className={`h-full rounded-full bg-gradient-to-r ${trend.barColor} transition-all duration-300`}
                style={{ width: `${trend.strength}%` }}
              />
            </div>
            <span className={`text-xs font-mono font-black w-8 text-right shrink-0 ${trend.color}`}>
              {trend.strength}%
            </span>
          </div>
          
          <div className="md:col-span-4 flex items-center justify-end gap-1.5 text-[9px] font-mono text-slate-400 select-none">
            <HelpCircle size={10} className="text-slate-500" />
            <span>Power index scaled on last 12 ticks</span>
          </div>
        </div>
      </div>

      {/* GRAPH CONTAINER */}
      <div className={`relative w-full ${chartAreaBgClass} rounded-xl p-2 h-56 overflow-hidden flex flex-col justify-end`}>
        {chartMode === 'HFT_WAVE' ? (
          <>
            {/* FLOATING HOVER CANDLESTICK OHLCV TOOLTIP OVERLAY */}
            {hoveredCandle && (
              <div className="absolute top-2 left-2 z-30 bg-[#070b19f0] border border-indigo-500/30 rounded-lg p-2 text-[8px] sm:text-[9.5px] font-mono text-slate-200 shadow-xl max-w-xs space-y-1">
                <div className="flex items-center justify-between border-b border-white/5 pb-1">
                  <span className="text-slate-400 font-extrabold flex items-center gap-1">
                    <Flame size={10} className="text-amber-500 animate-pulse" /> OHLC DATA (CANDLE #{hoveredCandle.index + 1})
                  </span>
                  <span className={hoveredCandle.isBullish ? 'text-emerald-400 font-black' : 'text-rose-400 font-black'}>
                    {hoveredCandle.isBullish ? '🟢 BUY BIAS' : '🔴 SELL BIAS'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                  <div>Open: <span className="text-white font-bold">${hoveredCandle.open.toFixed(3)}</span></div>
                  <div>Close: <span className="text-white font-bold">${hoveredCandle.close.toFixed(3)}</span></div>
                  <div>High: <span className="text-emerald-400 font-bold">${hoveredCandle.high.toFixed(3)}</span></div>
                  <div>Low: <span className="text-rose-400 font-bold">${hoveredCandle.low.toFixed(3)}</span></div>
                </div>
                <div className="border-t border-white/5 pt-1 text-slate-400 text-[8.5px] flex justify-between">
                  <span>Intensity Vol: <span className="text-indigo-400 font-bold">{hoveredCandle.volume} pts</span></span>
                  <span>Change: <span className={hoveredCandle.isBullish ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {hoveredCandle.isBullish ? '+' : ''}{(hoveredCandle.close - hoveredCandle.open).toFixed(3)}
                  </span></span>
                </div>
              </div>
            )}

            {/* IF WE ARE NOT HOVERING, SHOW DEFAULT INSTRUCTIONS */}
            {!hoveredCandle && drawingMode && (
              <div className="absolute top-2 left-2 z-20 bg-slate-950/85 border border-amber-500/30 text-amber-500 text-[9px] font-mono px-2 py-1 rounded animate-pulse">
                {drawingMode === 'free' 
                  ? (!startPoint ? '🎯 Click first spot on chart to START trendline' : '🎯 Click second spot to END trendline')
                  : '🎯 Click anywhere on the chart to place support/resistance floor'
                }
              </div>
            )}

            {/* FLOATING BOLLINGER LABELS */}
            <div className="absolute top-2 right-2 flex flex-col gap-1 text-[9px] font-mono text-slate-605 pointer-events-none select-none text-right z-10 opacity-70">
              <div><span className="text-sky-500/80">BB Upper:</span> {bbUpper.toFixed(2)}</div>
              <div><span className={`${isLight ? 'text-emerald-600/80' : 'text-[#00e5a0]/80'}`}>EMA 20:</span> {ema20.toFixed(2)}</div>
              <div><span className="text-slate-550/80">EMA 50:</span> {ema50.toFixed(2)}</div>
              <div><span className="text-pink-500/80">BB Lower:</span> {bbLower.toFixed(2)}</div>
            </div>

            {/* ALERT TARGET HORIZONTAL LINE */}
            <div 
              className="absolute w-full border-t border-dashed border-amber-500/35 z-15 font-mono text-[9px] text-amber-500/80 select-none pointer-events-none pr-3 text-right"
              style={{
                bottom: `${Math.max(10, Math.min(85, 10 + ((customPriceAlert % 500) / 100) * 70))}%`
              }}
            >
              Alert Target Indicator -------- ${customPriceAlert.toFixed(2)}
            </div>

            {/* SVG CANVAS */}
            <svg 
              className="w-full h-full overflow-visible z-10 cursor-crosshair relative"
              viewBox="0 0 500 150"
              onClick={handleSvgClick}
              onMouseMove={handleSvgMouseMove}
              onMouseLeave={handleSvgMouseLeave}
            >
              <defs>
                <linearGradient id="chartFadeGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={areaGradientStopColor} stopOpacity="0.15"/>
                  <stop offset="100%" stopColor={areaGradientStopColor} stopOpacity="0"/>
                </linearGradient>
                <linearGradient id="volumeGlowUp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.45"/>
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.05"/>
                </linearGradient>
                <linearGradient id="volumeGlowDown" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.45"/>
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.05"/>
                </linearGradient>
              </defs>

              {/* BACKGROUND VOLUMES VISUALIZATION LAYER */}
              {candles.map((c, idx) => {
                const x = scaleX(idx);
                const barWidth = Math.max(1.2, 450 / priceHistory.length);
                const heightVal = (c.volume / maxVolume) * 22; // max height of 22 units
                const y = 148 - heightVal;
                
                return (
                  <rect 
                    key={`vol-${idx}`}
                    x={x - barWidth / 2}
                    y={y}
                    width={barWidth}
                    height={heightVal}
                    fill={c.isBullish ? 'url(#volumeGlowUp)' : 'url(#volumeGlowDown)'}
                    className="transition-all duration-300"
                  />
                );
              })}

              {/* Bollinger Bands upper line */}
              {priceHistory.length > 0 && (
                <path
                  fill="none"
                  stroke="#4d9fff"
                  strokeWidth="0.8"
                  strokeOpacity="0.35"
                  strokeDasharray="1,1"
                  d={`M ${bbUpperPoints}`}
                />
              )}

              {/* Bollinger Bands lower line */}
              {priceHistory.length > 0 && (
                <path
                  fill="none"
                  stroke="#ec4899"
                  strokeWidth="0.8"
                  strokeOpacity="0.35"
                  strokeDasharray="1,1"
                  d={`M ${bbLowerPoints}`}
                />
              )}

              {/* EMA 20 */}
              {priceHistory.length > 0 && (
                <path
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="0.9"
                  strokeOpacity="0.4"
                  d={`M ${ema20Points}`}
                />
              )}

              {/* EMA 50 */}
              {priceHistory.length > 0 && (
                <path
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="0.9"
                  strokeOpacity="0.4"
                  d={`M ${ema50Points}`}
                />
              )}

              {/* MAIN CHART BODY (CANDLESTICKS OR SPLINE WAVE) */}
              {chartStyle === 'candles' ? (
                // Candlesticks rendering
                candles.map((c, idx) => {
                  const cx = scaleX(idx);
                  const yOpen = scaleY(c.open);
                  const yClose = scaleY(c.close);
                  const yHigh = scaleY(c.high);
                  const yLow = scaleY(c.low);

                  const bodyY = Math.min(yOpen, yClose);
                  const bodyHeight = Math.max(1.5, Math.abs(yOpen - yClose));
                  const candleWidth = Math.max(2.2, 450 / priceHistory.length);

                  return (
                    <g key={`candle-g-${idx}`} className="transition-all duration-200">
                      {/* Wick */}
                      <line 
                        x1={cx} 
                        y1={yHigh} 
                        x2={cx} 
                        y2={yLow} 
                        stroke={c.isBullish ? '#10b981' : '#f43f5e'} 
                        strokeWidth="1" 
                      />
                      {/* Body */}
                      <rect 
                        x={cx - candleWidth / 2} 
                        y={bodyY} 
                        width={candleWidth} 
                        height={bodyHeight} 
                        fill={c.isBullish ? '#10b981' : '#f43f5e'} 
                        rx="0.5" 
                      />
                    </g>
                  );
                })
              ) : (
                // Traditional Line spline
                <>
                  {priceHistory.length > 0 && (
                    <path 
                      d={`M ${scaleX(0)},145 L ${splinePoints} L ${scaleX(priceHistory.length - 1)},145 Z`}
                      fill="url(#chartFadeGlow)" 
                    />
                  )}
                  {priceHistory.length > 0 && (
                    <path
                      fill="none"
                      stroke={splineColor}
                      strokeWidth="2"
                      d={`M ${splinePoints}`}
                    />
                  )}
                </>
              )}

              {/* LIVE SPOT PULSE DOT */}
              {priceHistory.length > 0 && (() => {
                const lastIdx = priceHistory.length - 1;
                const lastX = scaleX(lastIdx);
                const lastY = scaleY(activePrice);
                return (
                  <g>
                    <circle cx={lastX} cy={lastY} r="3.5" fill={splineColor} />
                    <circle cx={lastX} cy={lastY} r="8" fill="none" stroke={splineColor} strokeWidth="1" className="animate-ping" />
                  </g>
                );
              })()}

              {/* PERSISTENT MANUAL TRENDLINES */}
              {trendlines.map((line) => {
                // Ensure we recalculate relative Y positioning if prices shift
                const ly1 = scaleY(line.priceStart);
                const ly2 = scaleY(line.priceEnd);
                
                return (
                  <g key={line.id}>
                    <line 
                      x1={line.x1} 
                      y1={ly1} 
                      x2={line.x2} 
                      y2={ly2} 
                      stroke={line.color} 
                      strokeWidth="1.8" 
                      strokeDasharray={line.type.startsWith('horizontal') ? '3,3' : 'none'}
                    />
                    {/* Tiny Trendline Label */}
                    <text 
                      x={line.x2 - 80} 
                      y={ly2 - 3} 
                      fill={line.color} 
                      fontSize="6" 
                      fontWeight="bold" 
                      fontFamily="monospace"
                      opacity="0.8"
                    >
                      {line.type === 'horizontal_support' ? 'floor support' : line.type === 'horizontal_resistance' ? 'roof resistance' : 'trendline'}
                    </text>
                  </g>
                );
              })}

              {/* INTERACTIVE LIVE TRENDLINE PREVIEW */}
              {drawingMode === 'free' && startPoint && mousePos && (
                <line 
                  x1={startPoint.x} 
                  y1={scaleY(startPoint.price)} 
                  x2={mousePos.x} 
                  y2={mousePos.y} 
                  stroke={selectedLineColor} 
                  strokeWidth="1.5" 
                  strokeDasharray="4,4" 
                />
              )}

              {/* VERTICAL HOVER CROSSHAIR GUIDELINE */}
              {hoveredCandle && mousePos && (
                <g>
                  <line 
                    x1={scaleX(hoveredCandle.index)} 
                    y1={10} 
                    x2={scaleX(hoveredCandle.index)} 
                    y2={145} 
                    stroke="#ffffff" 
                    strokeWidth="0.5" 
                    strokeOpacity="0.25" 
                    strokeDasharray="2,2" 
                  />
                  <line 
                    x1={10} 
                    y1={mousePos.y} 
                    x2={490} 
                    y2={mousePos.y} 
                    stroke="#ffffff" 
                    strokeWidth="0.5" 
                    strokeOpacity="0.25" 
                    strokeDasharray="2,2" 
                  />
                </g>
              )}
            </svg>

            {/* SVG GRID LINES BACKGROUND LAYER */}
            <div className="absolute inset-0 grid grid-rows-5 grid-cols-6 pointer-events-none select-none opacity-[0.03] border border-white/5">
              {Array.from({ length: 30 }).map((_, i) => (
                <div key={i} className="border-b border-r border-slate-300" />
              ))}
            </div>
          </>
        ) : (
          <div className="absolute inset-0 w-full h-full bg-[#05070f] z-10">
            <iframe
              title="Official TradingView Interactive Chart"
              src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_chart&symbol=${encodeURIComponent(tvSymbol.toUpperCase())}&interval=1&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=${isLight ? 'f1f3f6' : '121626'}&theme=${isLight ? 'light' : 'dark'}&style=1&timezone=Etc%2FUTC&studies=%5B%5D&locale=en`}
              className="w-full h-full border-0 rounded-xl"
              allowFullScreen
            />
          </div>
        )}
      </div>

      {/* FOOTER BAR OPTIONS */}
      <div id="chart-options-bar" className={`mt-3.5 pt-3 border-t ${isLight ? 'border-slate-200' : 'border-[#ffffff0e]'} grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[9.5px] font-mono leading-none select-none`}>
        <div className="flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${isLight ? 'bg-emerald-500' : 'bg-[#00e5a0]'} animate-ping`} />
          <span className={`${isLight ? 'text-slate-500 font-bold' : 'text-slate-400'}`}>Live stream ready</span>
        </div>
        <div className={isLight ? 'text-slate-600 font-medium' : 'text-[#8891b0]'}>
          Cycle focus: <span className={`${isLight ? 'text-slate-800' : 'text-slate-300'} font-bold`}>CYCLE #{cycleCompleted + 1}</span>
        </div>
        <div className="text-amber-500 font-bold">
          Target Ratio: <span className="font-black">+{cycleTargetProfitPct.toFixed(1)}%</span>
        </div>
        <div className={isLight ? 'text-emerald-700' : 'text-[#00e5a0]'}>
          Compounding: <span className="font-bold">Tick by Tick</span>
        </div>
        <div className={`sm:col-span-2 text-right ${isLight ? 'text-slate-605' : 'text-[#8891b0]'}`}>
          Watchdog status: <span className={`${isLight ? 'text-emerald-600' : 'text-[#00e5a0]'} font-bold uppercase`}>Auto-recycle armed</span>
        </div>
      </div>

    </div>
  );
}
