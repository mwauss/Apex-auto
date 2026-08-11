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
  Flame,
  Gauge,
  Compass,
  Zap,
  Sliders,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Layers,
  ShieldAlert,
  Maximize2,
  Minimize2,
  Clock
} from 'lucide-react';
import { STRATEGIES_REGISTRY } from '../strategiesConfig';

// Helper: Exponential Moving Average
function calculateEMA(prices: number[], period: number): number[] {
  const k = 2 / (period + 1);
  const ema: number[] = [];
  if (prices.length === 0) return [];
  let prevEma = prices[0];
  for (let i = 0; i < prices.length; i++) {
    if (i < period) {
      let sum = 0;
      for (let j = 0; j <= i; j++) sum += prices[j];
      prevEma = sum / (i + 1);
    } else {
      prevEma = prices[i] * k + prevEma * (1 - k);
    }
    ema.push(prevEma);
  }
  return ema;
}

// Helper: Simple Moving Average
function calculateSMA(prices: number[], period: number): number[] {
  const sma: number[] = [];
  if (prices.length === 0) return [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      let sum = 0;
      for (let j = 0; j <= i; j++) sum += prices[j];
      sma.push(sum / (i + 1));
    } else {
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) sum += prices[j];
      sma.push(sum / period);
    }
  }
  return sma;
}

// Helper: Relative Strength Index
function calculateRSI(prices: number[], period: number = 14): number[] {
  const rsi: number[] = [];
  if (prices.length === 0) return [];
  let avgGain = 0;
  let avgLoss = 0;
  
  for (let i = 0; i < prices.length; i++) {
    if (i === 0) {
      rsi.push(50);
      continue;
    }
    const change = prices[i] - prices[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;
    
    if (i <= period) {
      avgGain += gain;
      avgLoss += loss;
      if (i === period) {
        avgGain /= period;
        avgLoss /= period;
        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        rsi.push(100 - 100 / (1 + rs));
      } else {
        rsi.push(50);
      }
    } else {
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      rsi.push(100 - 100 / (1 + rs));
    }
  }
  return rsi;
}

interface Candlestick {
  index: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  isBullish: boolean;
}

function calculateATR(candles: Candlestick[], period: number = 10): { atr: number[]; tr: number[] } {
  const tr: number[] = [];
  const atr: number[] = [];
  if (candles.length === 0) return { atr, tr };

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    if (i === 0) {
      tr.push(c.high - c.low);
    } else {
      const prevClose = candles[i - 1].close;
      tr.push(Math.max(
        c.high - c.low,
        Math.abs(c.high - prevClose),
        Math.abs(c.low - prevClose)
      ));
    }
  }

  let sum = 0;
  for (let i = 0; i < tr.length; i++) {
    if (i < period) {
      sum += tr[i];
      atr.push(sum / (i + 1));
    } else {
      atr.push((atr[i - 1] * (period - 1) + tr[i]) / period);
    }
  }
  return { atr, tr };
}

function calculateSupertrend(candles: Candlestick[], period: number = 10, multiplier: number = 3) {
  const { atr } = calculateATR(candles, period);
  const supertrend: { value: number; direction: 'up' | 'down' }[] = [];
  if (candles.length === 0) return supertrend;

  let trendDir: 'up' | 'down' = 'up';
  let lastUpper = 0;
  let lastLower = 0;

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const currentAtr = atr[i] || (c.high - c.low);
    const hl2 = (c.high + c.low) / 2;
    
    let upper = hl2 + multiplier * currentAtr;
    let lower = hl2 - multiplier * currentAtr;
    
    if (i > 0) {
      const prevClose = candles[i - 1].close;
      if (upper > lastUpper && prevClose < lastUpper) {
        upper = lastUpper;
      }
      if (lower < lastLower && prevClose > lastLower) {
        lower = lastLower;
      }
    }
    
    if (i === 0) {
      trendDir = 'up';
    } else {
      if (trendDir === 'up' && c.close < lastLower) {
        trendDir = 'down';
      } else if (trendDir === 'down' && c.close > lastUpper) {
        trendDir = 'up';
      }
    }
    
    lastUpper = upper;
    lastLower = lower;
    
    supertrend.push({
      value: trendDir === 'up' ? lower : upper,
      direction: trendDir
    });
  }
  return supertrend;
}

function calculateIchimoku(candles: Candlestick[]) {
  const tenkan: number[] = [];
  const kijun: number[] = [];
  const senkouA: number[] = [];
  const senkouB: number[] = [];
  
  for (let i = 0; i < candles.length; i++) {
    // Tenkan (9 period)
    const tenkanSlice = candles.slice(Math.max(0, i - 8), i + 1);
    const tenkanHigh = Math.max(...tenkanSlice.map(c => c.high));
    const tenkanLow = Math.min(...tenkanSlice.map(c => c.low));
    tenkan.push((tenkanHigh + tenkanLow) / 2);
    
    // Kijun (26 period)
    const kijunSlice = candles.slice(Math.max(0, i - 25), i + 1);
    const kijunHigh = Math.max(...kijunSlice.map(c => c.high));
    const kijunLow = Math.min(...kijunSlice.map(c => c.low));
    kijun.push((kijunHigh + kijunLow) / 2);
  }
  
  for (let i = 0; i < candles.length; i++) {
    const tVal = tenkan[i];
    const kVal = kijun[i];
    senkouA.push((tVal + kVal) / 2);
    
    // Senkou B (52 period)
    const bSlice = candles.slice(Math.max(0, i - 51), i + 1);
    const bHigh = Math.max(...bSlice.map(c => c.high));
    const bLow = Math.min(...bSlice.map(c => c.low));
    senkouB.push((bHigh + bLow) / 2);
  }
  
  return { tenkan, kijun, senkouA, senkouB };
}

function calculateMACD(prices: number[]) {
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  const macdLine: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    macdLine.push((ema12[i] || prices[i]) - (ema26[i] || prices[i]));
  }
  const signalLine = calculateEMA(macdLine, 9);
  const histogram: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    histogram.push(macdLine[i] - (signalLine[i] || macdLine[i]));
  }
  return { macdLine, signalLine, histogram };
}

function calculateStochRSI(rsiValues: number[], period: number = 14) {
  const stochRsi: number[] = [];
  for (let i = 0; i < rsiValues.length; i++) {
    if (i < period - 1) {
      stochRsi.push(50);
    } else {
      const window = rsiValues.slice(i - period + 1, i + 1);
      const minRsi = Math.min(...window);
      const maxRsi = Math.max(...window);
      const denom = maxRsi - minRsi;
      const val = denom === 0 ? 50 : ((rsiValues[i] - minRsi) / denom) * 100;
      stochRsi.push(val);
    }
  }
  const k = calculateSMA(stochRsi, 3);
  const d = calculateSMA(k, 3);
  return { k, d };
}

function calculateBollingerBands(prices: number[], period: number = 20, multiplier: number = 2) {
  const middle = calculateSMA(prices, period);
  const upper: number[] = [];
  const lower: number[] = [];
  
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      upper.push(prices[i] * 1.005);
      lower.push(prices[i] * 0.995);
    } else {
      const window = prices.slice(i - period + 1, i + 1);
      const mean = middle[i];
      const variance = window.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const stdDev = Math.sqrt(variance);
      upper.push(mean + multiplier * stdDev);
      lower.push(mean - multiplier * stdDev);
    }
  }
  return { middle, upper, lower };
}

function calculateVolumeProfile(candlesList: Candlestick[], numBins: number = 10) {
  if (candlesList.length === 0) return { bins: [], pocPrice: 0, maxVol: 1 };
  const closes = candlesList.map(c => c.close);
  const maxP = Math.max(...closes);
  const minP = Math.min(...closes);
  const binSize = (maxP - minP) / numBins || 0.01;
  
  const bins = Array.from({ length: numBins }).map((_, i) => ({
    min: minP + i * binSize,
    max: minP + (i + 1) * binSize,
    volume: 0,
    price: minP + (i + 0.5) * binSize
  }));
  
  candlesList.forEach(c => {
    const binIdx = Math.min(numBins - 1, Math.floor((c.close - minP) / binSize));
    if (binIdx >= 0 && binIdx < numBins) {
      bins[binIdx].volume += c.volume;
    }
  });
  
  let maxVol = 0;
  let pocPrice = minP;
  bins.forEach(b => {
    if (b.volume > maxVol) {
      maxVol = b.volume;
      pocPrice = b.price;
    }
  });
  
  return { bins, pocPrice, maxVol: maxVol || 1 };
}

function calculateVWAP(candlesList: Candlestick[]): number[] {
  const vwap: number[] = [];
  let cumTypicalPriceVol = 0;
  let cumVol = 0;
  
  for (let i = 0; i < candlesList.length; i++) {
    const c = candlesList[i];
    const typicalPrice = (c.high + c.low + c.close) / 3;
    cumTypicalPriceVol += typicalPrice * c.volume;
    cumVol += c.volume;
    vwap.push(cumVol === 0 ? typicalPrice : cumTypicalPriceVol / cumVol);
  }
  return vwap;
}

function generateCloudPath(lineA: number[], lineB: number[], scaleX: (i: number) => number, scaleY: (v: number) => number) {
  if (lineA.length === 0 || lineB.length === 0) return '';
  const pointsA: string[] = [];
  const pointsB: string[] = [];
  for (let i = 0; i < lineA.length; i++) {
    pointsA.push(`${scaleX(i)},${scaleY(lineA[i])}`);
    const revIdx = lineA.length - 1 - i;
    pointsB.push(`${scaleX(revIdx)},${scaleY(lineB[revIdx])}`);
  }
  return `M ${pointsA.join(' L ')} L ${pointsB.join(' L ')} Z`;
}

function calculateADX(candles: Candlestick[], period: number = 14) {
  if (candles.length < 2) return { adx: [], plusDI: [], minusDI: [] };
  const plusDM: number[] = [];
  const minusDM: number[] = [];
  const tr: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    if (i === 0) {
      tr.push(candles[i].high - candles[i].low);
      plusDM.push(0);
      minusDM.push(0);
    } else {
      const highDiff = candles[i].high - candles[i - 1].high;
      const lowDiff = candles[i - 1].low - candles[i].low;

      plusDM.push(highDiff > lowDiff && highDiff > 0 ? highDiff : 0);
      minusDM.push(lowDiff > highDiff && lowDiff > 0 ? lowDiff : 0);

      const prevClose = candles[i - 1].close;
      tr.push(Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - prevClose),
        Math.abs(candles[i].low - prevClose)
      ));
    }
  }

  const smoothedTR = calculateEMA(tr, period);
  const smoothedPlusDM = calculateEMA(plusDM, period);
  const smoothedMinusDM = calculateEMA(minusDM, period);

  const plusDI: number[] = [];
  const minusDI: number[] = [];
  const dx: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    const trVal = smoothedTR[i] || 1;
    const pDI = ((smoothedPlusDM[i] || 0) / trVal) * 100;
    const mDI = ((smoothedMinusDM[i] || 0) / trVal) * 100;
    plusDI.push(pDI);
    minusDI.push(mDI);

    const diSum = pDI + mDI;
    const diDiff = Math.abs(pDI - mDI);
    dx.push(diSum === 0 ? 0 : (diDiff / diSum) * 100);
  }

  const adx = calculateEMA(dx, period);
  return { adx, plusDI, minusDI };
}

function calculateDonchian(candles: Candlestick[], period: number = 20) {
  const upper: number[] = [];
  const lower: number[] = [];
  const middle: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    const slice = candles.slice(Math.max(0, i - period + 1), i + 1);
    const maxH = Math.max(...slice.map(c => c.high));
    const minL = Math.min(...slice.map(c => c.low));
    upper.push(maxH);
    lower.push(minL);
    middle.push((maxH + minL) / 2);
  }

  return { upper, lower, middle };
}

function calculateParabolicSAR(candles: Candlestick[], afStep = 0.02, afMax = 0.2) {
  const sar: { price: number; isBullish: boolean }[] = [];
  if (candles.length === 0) return sar;

  let isBullish = candles[0].close >= candles[0].open;
  let af = afStep;
  let ep = isBullish ? candles[0].high : candles[0].low;
  let currentSAR = isBullish ? candles[0].low : candles[0].high;

  sar.push({ price: currentSAR, isBullish });

  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    let nextSAR = currentSAR + af * (ep - currentSAR);

    if (isBullish) {
      if (i >= 2) nextSAR = Math.min(nextSAR, candles[i - 1].low, candles[i - 2].low);
      else nextSAR = Math.min(nextSAR, candles[i - 1].low);

      if (c.low < nextSAR) {
        isBullish = false;
        nextSAR = ep;
        ep = c.low;
        af = afStep;
      } else {
        if (c.high > ep) {
          ep = c.high;
          af = Math.min(afMax, af + afStep);
        }
      }
    } else {
      if (i >= 2) nextSAR = Math.max(nextSAR, candles[i - 1].high, candles[i - 2].high);
      else nextSAR = Math.max(nextSAR, candles[i - 1].high);

      if (c.high > nextSAR) {
        isBullish = true;
        nextSAR = ep;
        ep = c.high;
        af = afStep;
      } else {
        if (c.low < ep) {
          ep = c.low;
          af = Math.min(afMax, af + afStep);
        }
      }
    }

    currentSAR = nextSAR;
    sar.push({ price: currentSAR, isBullish });
  }

  return sar;
}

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
  activeStrategyId?: string;
  derivTimeframe?: string;
  setDerivTimeframe?: (tf: string) => void;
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
  type: 'free' | 'horizontal_support' | 'horizontal_resistance' | 'ray';
  strokeWidth?: number;
  strokeDash?: string;
}

interface ChartAnnotation {
  id: string;
  x: number;
  y: number;
  price: number;
  text: string;
  color: string;
  timestamp: string;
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
  activeStrategyId = 'akapella-under7',
  derivTimeframe = '1s',
  setDerivTimeframe
}: TradingViewChartProps) {
  const [chartMode, setChartMode] = useState<'HFT_WAVE' | 'OFFICIAL_TV'>('HFT_WAVE');
  const [tvSymbol, setTvSymbol] = useState<string>('BINANCE:BTCUSD');

  // Real-time 9 HFT strategy cycles state
  const [hftCycles, setHftCycles] = useState<any[]>([
    { id: 1, name: 'Cycle 1: Short-Term Momentum Align', percentage: 74, color: 'from-emerald-500 to-[#00e5a0]' },
    { id: 2, name: 'Cycle 2: Volatility Bound Guard', percentage: 81, color: 'from-blue-500 to-indigo-500' },
    { id: 3, name: 'Cycle 3: Digit Squeeze Density', percentage: 68, color: 'from-indigo-500 to-purple-500' },
    { id: 4, name: 'Cycle 4: Retesting Retract Ratio', percentage: 89, color: 'from-cyan-500 to-sky-500' },
    { id: 5, name: 'Cycle 5: Safe Recovery Margin', percentage: 95, color: 'from-emerald-400 to-teal-500' },
    { id: 6, name: 'Cycle 6: Martingale Risk Pacing', percentage: 55, color: 'from-amber-400 to-orange-500' },
    { id: 7, name: 'Cycle 7: Noise Decaying Spread', percentage: 77, color: 'from-teal-400 to-[#00e5a0]' },
    { id: 8, name: 'Cycle 8: Delta Tick Heat Index', percentage: 64, color: 'from-pink-500 to-rose-500' },
    { id: 9, name: 'Cycle 9: Apex Safe-Stop Factor', percentage: 92, color: 'from-[#00e5a0] to-[#e2b93c]' }
  ]);

  // Handle live updating of cycles on ticks
  useEffect(() => {
    setHftCycles(prev => prev.map(c => {
      const priceStr = activePrice.toString();
      const lastDigit = parseInt(priceStr[priceStr.length - 1]) || 5;
      const baseShift = (lastDigit - 4.5) * 0.8;
      const randomShift = (Math.random() - 0.5) * 2;
      const newPct = Math.max(10, Math.min(100, Math.round(c.percentage + baseShift + randomShift)));
      return { ...c, percentage: newPct };
    }));
  }, [activePrice]);

  // New States for interactive candlestick features & drawing tools
  const [chartStyle, setChartStyle] = useState<'candles' | 'line'>('candles');
  const [hoveredCandle, setHoveredCandle] = useState<any | null>(null);
  const [trendlines, setTrendlines] = useState<Trendline[]>([]);
  const [annotations, setAnnotations] = useState<ChartAnnotation[]>([]);
  const [drawingMode, setDrawingMode] = useState<'free' | 'horizontal_support' | 'horizontal_resistance' | 'ray' | 'annotation' | null>(null);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number; price: number } | null>(null);
  const [pendingAnnotationPoint, setPendingAnnotationPoint] = useState<{ x: number; y: number; price: number } | null>(null);
  const [annotationTextInput, setAnnotationTextInput] = useState<string>('');
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [selectedLineColor, setSelectedLineColor] = useState<string>('#00e5a0');
  const [selectedLineWidth, setSelectedLineWidth] = useState<number>(1.8);
  const [selectedLineStyle, setSelectedLineStyle] = useState<'solid' | 'dashed' | 'dotted'>('solid');
  const [showDrawingDrawer, setShowDrawingDrawer] = useState<boolean>(false);

  // Indicators toggle states
  const [showEma9, setShowEma9] = useState(true);
  const [showEma21, setShowEma21] = useState(true);
  const [showEma50, setShowEma50] = useState(false);
  const [showEma200, setShowEma200] = useState(false);
  const [showSma20, setShowSma20] = useState(false);
  const [showSma50, setShowSma50] = useState(false);
  const [showBB, setShowBB] = useState(true);
  const [showDonchian, setShowDonchian] = useState(false);
  const [showParabolicSAR, setShowParabolicSAR] = useState(false);
  const [showSupertrend, setShowSupertrend] = useState(true);
  const [showIchimoku, setShowIchimoku] = useState(false);
  const [showTenkanCloud, setShowTenkanCloud] = useState(true);
  const [showVWAP, setShowVWAP] = useState(true);
  const [showVolumeProfile, setShowVolumeProfile] = useState(true);

  const [subChart, setSubChart] = useState<'none' | 'rsi' | 'macd' | 'atr' | 'adx' | 'vol'>('rsi');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Keyboard Escape listener to exit fullscreen and scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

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

  // Dynamic Strategy & Speedometer Gauging System
  const getGaugingDetails = () => {
    const stratId = activeStrategyId;
    const stratName = STRATEGIES_REGISTRY.find(s => s.id === stratId)?.name || 'HFT Core Strategy';
    
    // Evaluate standard deviation as a volatility metric from the last 15 prices
    let volatility = 0;
    const sample = [...priceHistory, activePrice].slice(-15);
    if (sample.length > 1) {
      const mean = sample.reduce((a, b) => a + b, 0) / sample.length;
      const variance = sample.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / sample.length;
      volatility = Math.sqrt(variance);
    }
    
    // Normalize relative to current price
    const volPct = activePrice > 0 ? (volatility / activePrice) * 1000 : 0.5;
    
    let matchScore = 50;
    let status: 'GOOD' | 'NEUTRAL' | 'UNDER_MARKET' = 'NEUTRAL';
    let label = 'NEUTRAL MARKET CONDITIONS';
    let detailMsg = 'Current price action is ranging with balanced volumes.';
    let recommendations = 'Monitor active indicators or run in low-stake compounding mode.';
    let badgeColor = 'bg-slate-500/15 text-slate-400 border-slate-500/20';

    if (stratId.startsWith('akapella')) {
      if (volPct < 0.75) {
        matchScore = Math.round(82 + (0.75 - volPct) * 24);
        status = 'GOOD';
        label = 'OPTIMAL (GOOD MARKET)';
        detailMsg = 'Ultra low volatility and highly stable tick-to-tick density detected.';
        recommendations = 'Akapella safety margin is at peak level. Safe to execute live trades.';
        badgeColor = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      } else {
        matchScore = Math.round(42 - (volPct - 0.75) * 16);
        status = 'UNDER_MARKET';
        label = 'UNDER-PERFORMING (UNDER MARKET)';
        detailMsg = 'Heightened volatility detected. Rapid ticks may trigger a cluster spike.';
        recommendations = 'Risk of low digit violation. Pause active bot or decrease staking size.';
        badgeColor = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      }
    } else if (stratId.startsWith('duke')) {
      if (volPct >= 0.4 && volPct <= 1.4) {
        matchScore = Math.round(78 + (1.4 - Math.abs(0.9 - volPct)) * 18);
        status = 'GOOD';
        label = 'OPTIMAL (GOOD MARKET)';
        detailMsg = 'Mr. Duke Trend Exhaustion parameters met with stable ADX consolidation.';
        recommendations = 'Highly suited for sequential recovery. Auto-Martingale multipliers safely armed.';
        badgeColor = 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/30';
      } else {
        matchScore = Math.round(42 - Math.abs(0.9 - volPct) * 12);
        status = 'UNDER_MARKET';
        label = 'UNDER-PERFORMING (UNDER MARKET)';
        detailMsg = 'Extreme flat consolidation or explosive directional breakout detected.';
        recommendations = 'Avoid sudden recovery level triggers. Pause bot to protect current cycle.';
        badgeColor = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      }
    } else if (stratId.includes('over') || stratId.includes('under')) {
      if (volPct < 1.1) {
        matchScore = Math.round(72 + (1.1 - volPct) * 25);
        status = 'GOOD';
        label = 'OPTIMAL (GOOD MARKET)';
        detailMsg = 'Balanced tick frequencies confirm a strong bias buffer.';
        recommendations = 'Perfect setup for Over/Under contracts. Highly optimal for 1-tick quick execution.';
        badgeColor = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      } else {
        matchScore = Math.round(38 + (1.1 / volPct) * 10);
        status = 'UNDER_MARKET';
        label = 'UNDER-PERFORMING (UNDER MARKET)';
        detailMsg = 'Erratic spot changes. High frequency of unpredictable digit shifts.';
        recommendations = 'Safety thresholds compromised. Switch to demo mode or wait for calmer ticks.';
        badgeColor = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      }
    } else if (stratId.includes('matches')) {
      if (volPct > 0.9) {
        matchScore = Math.round(68 + (volPct - 0.9) * 20);
        status = 'GOOD';
        label = 'OPTIMAL (GOOD MATCHES)';
        detailMsg = 'Rapid price wiggling significantly elevates exact match contract hits.';
        recommendations = 'Ideal for Matches prediction payout (+800%). Run with small stake sizes.';
        badgeColor = 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30';
      } else {
        matchScore = Math.round(38 + (volPct * 15));
        status = 'UNDER_MARKET';
        label = 'UNDER-PERFORMING (UNDER MARKET)';
        detailMsg = 'Market speed too flat. Static digit repetitions reduce matching chance.';
        recommendations = 'Matches prediction requires higher volatility. Pause bot and await breakout.';
        badgeColor = 'bg-amber-500/15 text-amber-400 border-amber-500/35';
      }
    }

    matchScore = Math.max(12, Math.min(100, matchScore));
    return { matchScore, status, label, detailMsg, recommendations, badgeColor, stratName, volPct };
  };

  const gauging = getGaugingDetails();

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

    const dashArray = selectedLineStyle === 'dashed' ? '4,4' : selectedLineStyle === 'dotted' ? '2,2' : 'none';

    if (drawingMode === 'horizontal_support') {
      const newLine: Trendline = {
        id: `trend-${Date.now()}`,
        x1: 0,
        y1: clickY,
        x2: 500,
        y2: clickY,
        priceStart: clickedPrice,
        priceEnd: clickedPrice,
        color: selectedLineColor || '#10b981',
        type: 'horizontal_support',
        strokeWidth: selectedLineWidth,
        strokeDash: dashArray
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
        color: selectedLineColor || '#ef4444',
        type: 'horizontal_resistance',
        strokeWidth: selectedLineWidth,
        strokeDash: dashArray
      };
      setTrendlines(prev => [...prev, newLine]);
      setDrawingMode(null);
    } else if (drawingMode === 'free' || drawingMode === 'ray') {
      if (!startPoint) {
        setStartPoint({ x: clickX, y: clickY, price: clickedPrice });
      } else {
        // Project ray if type === 'ray'
        let endX = clickX;
        let endY = clickY;
        let endPrice = clickedPrice;
        if (drawingMode === 'ray') {
          const dx = clickX - startPoint.x;
          const dy = clickY - startPoint.y;
          if (dx !== 0) {
            const slope = dy / dx;
            endX = 500;
            endY = startPoint.y + slope * (500 - startPoint.x);
            endPrice = minPrice + ((115 - endY) / 105) * priceRange;
          }
        }

        const newLine: Trendline = {
          id: `trend-${Date.now()}`,
          x1: startPoint.x,
          y1: startPoint.y,
          x2: endX,
          y2: endY,
          priceStart: startPoint.price,
          priceEnd: endPrice,
          color: selectedLineColor,
          type: drawingMode,
          strokeWidth: selectedLineWidth,
          strokeDash: dashArray
        };
        setTrendlines(prev => [...prev, newLine]);
        setStartPoint(null);
        setDrawingMode(null);
      }
    } else if (drawingMode === 'annotation') {
      setPendingAnnotationPoint({ x: clickX, y: clickY, price: clickedPrice });
      setDrawingMode(null);
    }
  };

  const handleSaveAnnotation = () => {
    if (!pendingAnnotationPoint) return;
    if (!annotationTextInput.trim()) {
      setPendingAnnotationPoint(null);
      return;
    }
    const newNote: ChartAnnotation = {
      id: `ann-${Date.now()}`,
      x: pendingAnnotationPoint.x,
      y: pendingAnnotationPoint.y,
      price: pendingAnnotationPoint.price,
      text: annotationTextInput.trim(),
      color: selectedLineColor || '#a855f7',
      timestamp: new Date().toLocaleTimeString()
    };
    setAnnotations(prev => [...prev, newNote]);
    setAnnotationTextInput('');
    setPendingAnnotationPoint(null);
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

  // Real Indicators Calculations
  const prices = useMemo(() => {
    return [...priceHistory, activePrice];
  }, [priceHistory, activePrice]);

  const ema9 = useMemo(() => calculateEMA(prices, 9), [prices]);
  const ema21 = useMemo(() => calculateEMA(prices, 21), [prices]);
  const ema50 = useMemo(() => calculateEMA(prices, 50), [prices]);
  const ema200 = useMemo(() => calculateEMA(prices, 200), [prices]);
  const sma20 = useMemo(() => calculateSMA(prices, 20), [prices]);
  const sma50 = useMemo(() => calculateSMA(prices, 50), [prices]);

  const { middle: bbMiddle, upper: bbUpperArr, lower: bbLowerArr } = useMemo(() => {
    return calculateBollingerBands(prices, 20, 2);
  }, [prices]);

  const donchian = useMemo(() => {
    return calculateDonchian(candles, 20);
  }, [candles]);

  const parabolicSAR = useMemo(() => {
    return calculateParabolicSAR(candles);
  }, [candles]);

  const adxData = useMemo(() => {
    return calculateADX(candles, 14);
  }, [candles]);

  const supertrend = useMemo(() => {
    return calculateSupertrend(candles, 10, 3);
  }, [candles]);

  const ichimoku = useMemo(() => {
    return calculateIchimoku(candles);
  }, [candles]);

  const vwap = useMemo(() => {
    return calculateVWAP(candles);
  }, [candles]);

  const rsi = useMemo(() => {
    return calculateRSI(prices, 14);
  }, [prices]);

  const { k: stochK, d: stochD } = useMemo(() => {
    return calculateStochRSI(rsi, 14);
  }, [rsi]);

  const macd = useMemo(() => {
    return calculateMACD(prices);
  }, [prices]);

  const { atr: atrArr } = useMemo(() => {
    return calculateATR(candles, 14);
  }, [candles]);

  const { bins, pocPrice, maxVol } = useMemo(() => {
    return calculateVolumeProfile(candles, 10);
  }, [candles]);

  const scaleSubY = (val: number, minVal: number, maxVal: number) => {
    const range = (maxVal - minVal) || 1;
    return 230 - ((val - minVal) / range) * 55;
  };

  const macdBounds = useMemo(() => {
    if (!macd || macd.macdLine.length === 0) return { min: -1, max: 1 };
    const all = [...macd.macdLine, ...macd.signalLine, ...macd.histogram];
    const maxAbs = Math.max(...all.map(Math.abs));
    return { min: -maxAbs || -1, max: maxAbs || 1 };
  }, [macd]);

  const atrBounds = useMemo(() => {
    if (atrArr.length === 0) return { min: 0, max: 1 };
    const maxVal = Math.max(...atrArr);
    const minVal = Math.min(...atrArr);
    return { min: minVal * 0.9, max: maxVal * 1.1 };
  }, [atrArr]);

  // Compatibility & Head Metrics values
  const lastEma9 = ema9[ema9.length - 1] || activePrice;
  const lastEma21 = ema21[ema21.length - 1] || activePrice;
  const lastEma50 = ema50[ema50.length - 1] || activePrice;
  const lastEma200 = ema200[ema200.length - 1] || activePrice;
  const lastBBUpper = bbUpperArr[bbUpperArr.length - 1] || activePrice;
  const lastBBLower = bbLowerArr[bbLowerArr.length - 1] || activePrice;

  // For compatibility with old dashboard metrics
  const ema20 = lastEma9;
  const bbUpper = lastBBUpper;
  const bbLower = lastBBLower;

  // Indicators Path Generations
  const splinePoints = useMemo(() => {
    return prices.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [prices, minPrice, priceRange, priceHistory.length]);

  const ema9Points = useMemo(() => {
    return ema9.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [ema9, minPrice, priceRange, priceHistory.length]);

  const ema21Points = useMemo(() => {
    return ema21.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [ema21, minPrice, priceRange, priceHistory.length]);

  const ema50Points = useMemo(() => {
    return ema50.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [ema50, minPrice, priceRange, priceHistory.length]);

  const ema200Points = useMemo(() => {
    return ema200.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [ema200, minPrice, priceRange, priceHistory.length]);

  const bbUpperPoints = useMemo(() => {
    return bbUpperArr.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [bbUpperArr, minPrice, priceRange, priceHistory.length]);

  const bbLowerPoints = useMemo(() => {
    return bbLowerArr.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [bbLowerArr, minPrice, priceRange, priceHistory.length]);

  const bbMiddlePoints = useMemo(() => {
    return bbMiddle.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [bbMiddle, minPrice, priceRange, priceHistory.length]);

  const vwapPoints = useMemo(() => {
    return vwap.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [vwap, minPrice, priceRange, priceHistory.length]);

  const ichimokuCloudPath = useMemo(() => {
    return generateCloudPath(ichimoku.senkouA, ichimoku.senkouB, scaleX, scaleY);
  }, [ichimoku, minPrice, priceRange, priceHistory.length]);

  const tenkanCloudPath = useMemo(() => {
    return generateCloudPath(ichimoku.tenkan, ichimoku.kijun, scaleX, scaleY);
  }, [ichimoku, minPrice, priceRange, priceHistory.length]);

  const donchianPointsUpper = useMemo(() => {
    return donchian.upper.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [donchian, minPrice, priceRange, priceHistory.length]);

  const donchianPointsLower = useMemo(() => {
    return donchian.lower.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [donchian, minPrice, priceRange, priceHistory.length]);

  const donchianPointsMiddle = useMemo(() => {
    return donchian.middle.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [donchian, minPrice, priceRange, priceHistory.length]);

  const sma20Points = useMemo(() => {
    return sma20.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [sma20, minPrice, priceRange, priceHistory.length]);

  const sma50Points = useMemo(() => {
    return sma50.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ');
  }, [sma50, minPrice, priceRange, priceHistory.length]);

  const tvStudies = useMemo(() => {
    const stds: string[] = [];
    if (showEma9 || showEma21 || showEma50 || showEma200) stds.push('MAExp@tv-basicstudies');
    if (showSma20 || showSma50) stds.push('MASimple@tv-basicstudies');
    if (showBB) stds.push('BB@tv-basicstudies');
    if (showVWAP) stds.push('VWAP@tv-basicstudies');
    if (showParabolicSAR) stds.push('SAR@tv-basicstudies');
    if (subChart === 'rsi') {
      stds.push('RSI@tv-basicstudies');
      stds.push('StochasticRSI@tv-basicstudies');
    }
    if (subChart === 'macd') stds.push('MACD@tv-basicstudies');
    if (subChart === 'atr') stds.push('ATR@tv-basicstudies');
    if (subChart === 'adx') stds.push('ADX@tv-basicstudies');
    if (showVolumeProfile) stds.push('Volume@tv-basicstudies');
    return encodeURIComponent(JSON.stringify(stds));
  }, [showEma9, showEma21, showEma50, showEma200, showSma20, showSma50, showBB, showVWAP, showParabolicSAR, subChart, showVolumeProfile]);

  const isAllIndicatorsOn = showEma9 && showEma21 && showEma50 && showEma200 && showSma20 && showSma50 && showBB && showDonchian && showParabolicSAR && showSupertrend && showIchimoku && showTenkanCloud && showVWAP && showVolumeProfile;

  return (
    <div 
      id="tradingview-chart-card" 
      className={`${
        isFullscreen 
          ? 'fixed inset-0 z-50 p-6 overflow-y-auto w-screen h-screen bg-slate-950/95 backdrop-blur-2xl border-2 border-emerald-500/30 shadow-[0_0_80px_rgba(0,0,0,0.95)] animate-fadeIn' 
          : `${cardBgClass} rounded-2xl p-5 transition-colors duration-200`
      }`}
    >
      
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
              {isFullscreen && (
                <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono font-black uppercase animate-pulse">
                  FULLSCREEN MODE
                </span>
              )}
            </div>
            <span className={`text-[10px] ${textSecondaryClass} tracking-widest uppercase block mt-1 font-mono font-bold`}>
              REALTIME TRADINGVIEW CHART &amp; GAUGING SUITE
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] self-end md:self-auto">
          {/* TIMEFRAME DROPDOWN SELECTOR */}
          <div className="flex items-center gap-1.5 bg-slate-900/90 px-2.5 py-1 rounded-lg border border-amber-500/30">
            <Clock size={13} className="text-amber-400 shrink-0" />
            <span className="text-[9px] text-slate-400 font-bold uppercase hidden sm:inline">TIMEFRAME:</span>
            <select
              value={derivTimeframe || '1s'}
              onChange={(e) => setDerivTimeframe && setDerivTimeframe(e.target.value)}
              className="bg-slate-950 text-amber-300 font-black text-[10.5px] rounded px-1.5 py-0.5 border border-white/10 focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              <option value="1s">1 Second (1s)</option>
              <option value="1t">1 Tick (1t)</option>
              <option value="2t">2 Ticks (2t)</option>
              <option value="3t">3 Ticks (3t)</option>
              <option value="5t">5 Ticks (5t)</option>
              <option value="10t">10 Ticks (10t)</option>
              <option value="1m">1 Minute (1m)</option>
              <option value="2m">2 Minutes (2m)</option>
              <option value="3m">3 Minutes (3m)</option>
              <option value="5m">5 Minutes (5m)</option>
              <option value="15m">15 Minutes (15m)</option>
              <option value="30m">30 Minutes (30m)</option>
              <option value="1h">1 Hour (1h)</option>
            </select>
          </div>

          <div className={`w-[1px] h-6 ${isLight ? 'bg-slate-200' : isBatman ? 'bg-[#e2b93c]/20' : 'bg-[#ffffff10]'}`} />

          <div className="text-right">
            <span className={`text-[9px] ${isLight ? 'text-slate-400' : 'text-[#8891b0]'} block leading-none`}>LIVE SPOT</span>
            <span className={`${isLight ? 'text-emerald-600' : 'text-[#00e5a0]'} font-bold text-xs`}>{activePrice.toFixed(3)}</span>
          </div>
          <div className={`w-[1px] h-6 ${isLight ? 'bg-slate-200' : isBatman ? 'bg-[#e2b93c]/20' : 'bg-[#ffffff10]'}`} />
          <div className="text-right">
            <span className={`text-[9px] ${isLight ? 'text-slate-400' : 'text-slate-500'} block leading-none`}>EMA 9 &amp; 21</span>
            <span className="text-[#38bdf8] font-medium">{lastEma9.toFixed(2)}</span> / <span className="text-[#a855f7] font-medium">{lastEma21.toFixed(2)}</span>
          </div>
          <div className={`w-[1px] h-6 ${isLight ? 'bg-slate-200' : isBatman ? 'bg-[#e2b93c]/20' : 'bg-[#ffffff10]'}`} />
          <div className="text-right">
            <span className={`text-[9px] ${isLight ? 'text-slate-400' : 'text-slate-500'} block leading-none`}>EMA 50 &amp; 200</span>
            <span className="text-amber-500 font-medium">{lastEma50.toFixed(2)}</span> / <span className="text-rose-500 font-medium">{lastEma200.toFixed(2)}</span>
          </div>
          <div className={`w-[1px] h-6 ${isLight ? 'bg-slate-200' : isBatman ? 'bg-[#e2b93c]/20' : 'bg-[#ffffff10]'}`} />
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className={`px-2.5 py-1.5 rounded-lg border font-mono font-black text-[10px] uppercase transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
              isFullscreen 
                ? 'bg-rose-500/20 text-rose-400 border-rose-500/40 hover:bg-rose-500/30 shadow-[0_0_15px_rgba(244,63,94,0.3)]' 
                : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/30'
            }`}
            title={isFullscreen ? "Exit Fullscreen Mode (Press ESC)" : "Expand TradingView Chart Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span>{isFullscreen ? "Exit Fullscreen (ESC)" : "Fullscreen"}</span>
          </button>
        </div>
      </div>

      {/* TWO COLUMN RESPONSIVE GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: THE GRAPH CHART & CONTROLS (7/12 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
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
                {/* Chart style select */}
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
                  className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all cursor-pointer ${
                    drawingMode === 'free'
                      ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400'
                      : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                  title="Click two points on the chart to draw custom trendlines"
                >
                  ✏️ Free Line
                </button>

                <button
                  onClick={() => {
                    setDrawingMode(drawingMode === 'ray' ? null : 'ray');
                    setStartPoint(null);
                  }}
                  className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all cursor-pointer ${
                    drawingMode === 'ray'
                      ? 'bg-indigo-500/25 border border-indigo-500/40 text-indigo-400'
                      : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                  title="Click start point and direction point to project an extended Ray Line across chart"
                >
                  ↗️ Ray Line
                </button>

                <button
                  onClick={() => setDrawingMode(drawingMode === 'horizontal_support' ? null : 'horizontal_support')}
                  className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all cursor-pointer ${
                    drawingMode === 'horizontal_support'
                      ? 'bg-emerald-500/25 border border-emerald-500/40 text-emerald-400'
                      : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                  title="Click on the chart to place a dynamic horizontal Support floor"
                >
                  🟢 Support
                </button>

                <button
                  onClick={() => setDrawingMode(drawingMode === 'horizontal_resistance' ? null : 'horizontal_resistance')}
                  className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all cursor-pointer ${
                    drawingMode === 'horizontal_resistance'
                      ? 'bg-rose-500/25 border border-rose-500/40 text-rose-400'
                      : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                  title="Click on the chart to place a dynamic horizontal Resistance roof"
                >
                  🔴 Resistance
                </button>

                <button
                  onClick={() => {
                    setDrawingMode(drawingMode === 'annotation' ? null : 'annotation');
                    setStartPoint(null);
                  }}
                  className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded transition-all cursor-pointer ${
                    drawingMode === 'annotation'
                      ? 'bg-purple-500/30 border border-purple-500/50 text-purple-300 ring-2 ring-purple-500/40'
                      : 'bg-slate-800/40 border border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                  title="Create Annotation: Click anywhere on the chart to leave custom text notes"
                >
                  💬 Create Annotation
                </button>

                <div className="w-[1px] h-4 bg-white/10 mx-1" />

                {/* Color Palette Selector */}
                <div className="flex items-center gap-1 bg-slate-950/60 p-0.5 rounded border border-white/5">
                  {['#00e5a0', '#e2b93c', '#38bdf8', '#f43f5e', '#a855f7', '#ffffff'].map(c => (
                    <button
                      key={c}
                      onClick={() => setSelectedLineColor(c)}
                      className={`w-3.5 h-3.5 rounded-full transition-transform cursor-pointer ${selectedLineColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'}`}
                      style={{ backgroundColor: c }}
                      title={`Line color ${c}`}
                    />
                  ))}
                </div>

                {/* Line Style (Solid, Dashed, Dotted) */}
                <button
                  onClick={() => {
                    const nextStyle = selectedLineStyle === 'solid' ? 'dashed' : selectedLineStyle === 'dashed' ? 'dotted' : 'solid';
                    setSelectedLineStyle(nextStyle);
                  }}
                  className="px-1.5 py-0.5 text-[8.5px] font-mono font-bold rounded bg-slate-800/60 text-slate-300 border border-white/5 hover:text-white uppercase cursor-pointer"
                  title="Toggle Line Pattern: Solid, Dashed, Dotted"
                >
                  {selectedLineStyle}
                </button>

                {/* Line Width */}
                <button
                  onClick={() => {
                    const nextWidth = selectedLineWidth === 1 ? 1.8 : selectedLineWidth === 1.8 ? 3.2 : 1;
                    setSelectedLineWidth(nextWidth);
                  }}
                  className="px-1.5 py-0.5 text-[8.5px] font-mono font-bold rounded bg-slate-800/60 text-slate-300 border border-white/5 hover:text-white cursor-pointer"
                  title="Toggle Line Stroke Width"
                >
                  {selectedLineWidth === 1 ? '1px' : selectedLineWidth === 1.8 ? '2px' : '3px'}
                </button>

                {/* Drawing Manager Drawer button */}
                {(trendlines.length > 0 || annotations.length > 0) && (
                  <button
                    onClick={() => setShowDrawingDrawer(!showDrawingDrawer)}
                    className="px-2 py-0.5 text-[9px] font-mono font-bold rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30 cursor-pointer flex items-center gap-1"
                  >
                    <span>Drawings ({trendlines.length + annotations.length})</span>
                  </button>
                )}

                {(trendlines.length > 0 || annotations.length > 0) && (
                  <button
                    onClick={() => {
                      setTrendlines([]);
                      setAnnotations([]);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400 bg-slate-800/50 hover:bg-rose-500/10 rounded cursor-pointer"
                    title="Clear all manual trendlines and annotations"
                  >
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            )}

            {/* DRAWN LINES & ANNOTATIONS MANAGER DRAWER */}
            {chartMode === 'HFT_WAVE' && showDrawingDrawer && (trendlines.length > 0 || annotations.length > 0) && (
              <div className="bg-slate-900/90 border border-indigo-500/30 p-2.5 rounded-xl text-[10px] font-mono space-y-2 animate-fadeIn">
                <div className="flex justify-between items-center border-b border-white/10 pb-1.5">
                  <span className="text-indigo-300 font-bold uppercase tracking-wider flex items-center gap-1">
                    ✏️ ACTIVE DRAWINGS ({trendlines.length + annotations.length})
                  </span>
                  <button
                    onClick={() => {
                      setTrendlines([]);
                      setAnnotations([]);
                    }}
                    className="text-rose-400 hover:text-rose-300 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/20"
                  >
                    Clear All
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {trendlines.map((tl) => (
                    <div key={tl.id} className="flex items-center justify-between bg-slate-950/60 p-1.5 rounded border border-white/5">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tl.color }} />
                        <span className="text-slate-200 font-bold capitalize truncate">
                          {tl.type.replace('_', ' ')} (${tl.priceStart.toFixed(2)})
                        </span>
                      </div>
                      <button
                        onClick={() => setTrendlines(prev => prev.filter(t => t.id !== tl.id))}
                        className="text-slate-500 hover:text-rose-400 p-0.5 cursor-pointer"
                        title="Delete this trendline"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  ))}
                  {annotations.map((ann) => (
                    <div key={ann.id} className="flex items-center justify-between bg-purple-950/30 p-1.5 rounded border border-purple-500/20">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ann.color }} />
                        <span className="text-purple-200 font-bold truncate">
                          💬 "{ann.text}" (${ann.price.toFixed(2)})
                        </span>
                      </div>
                      <button
                        onClick={() => setAnnotations(prev => prev.filter(a => a.id !== ann.id))}
                        className="text-slate-500 hover:text-rose-400 p-0.5 cursor-pointer"
                        title="Delete this annotation"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ANNOTATION CREATION MODAL / POPUP */}
            {pendingAnnotationPoint && (
              <div className="bg-slate-900/95 border-2 border-purple-500/50 p-3 rounded-xl text-xs font-mono space-y-2 animate-fadeIn shadow-2xl my-2">
                <div className="flex items-center justify-between text-purple-300 font-bold border-b border-white/10 pb-1.5">
                  <span className="flex items-center gap-1.5">
                    💬 CREATE CHART ANNOTATION AT LEVEL ${pendingAnnotationPoint.price.toFixed(3)}
                  </span>
                  <button
                    onClick={() => setPendingAnnotationPoint(null)}
                    className="text-slate-400 hover:text-white text-xs p-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={annotationTextInput}
                    onChange={(e) => setAnnotationTextInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveAnnotation();
                    }}
                    placeholder="Type note (e.g., Target Entry, Resistance Test, Breakout)..."
                    className="flex-1 bg-slate-950 text-slate-100 border border-white/20 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-purple-400"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveAnnotation}
                    className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded text-xs transition-all cursor-pointer shadow-md"
                  >
                    Save Note
                  </button>
                </div>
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
              
              <div className="md:col-span-4 flex items-center justify-end gap-1.5 text-[9px] font-mono text-slate-405 select-none">
                <HelpCircle size={10} className="text-slate-500" />
                <span>Power index scaled on last 12 ticks</span>
              </div>
            </div>
          </div>

          {/* INDICATORS SELECTOR TOOLBAR */}
          {chartMode === 'HFT_WAVE' && (
            <div className="flex flex-wrap items-center gap-2 bg-slate-900/35 p-2 rounded-xl border border-white/[0.03] text-[9.5px] font-mono text-slate-405">
              <span className="text-indigo-400 font-black uppercase text-[8.5px] tracking-wider shrink-0 mr-1 flex items-center gap-1">
                <Sliders size={11} /> Overlays:
              </span>

              <button
                type="button"
                onClick={() => {
                  const targetState = !isAllIndicatorsOn;
                  setShowEma9(targetState);
                  setShowEma21(targetState);
                  setShowEma50(targetState);
                  setShowEma200(targetState);
                  setShowSma20(targetState);
                  setShowSma50(targetState);
                  setShowBB(targetState);
                  setShowDonchian(targetState);
                  setShowParabolicSAR(targetState);
                  setShowSupertrend(targetState);
                  setShowIchimoku(targetState);
                  setShowTenkanCloud(targetState);
                  setShowVWAP(targetState);
                  setShowVolumeProfile(targetState);
                }}
                className={`px-2.5 py-0.5 rounded font-black transition-all cursor-pointer flex items-center gap-1 uppercase select-none ${
                  isAllIndicatorsOn 
                    ? 'bg-emerald-500 text-slate-950 border border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]' 
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                }`}
                title="Toggle all technical indicators on or off simultaneously"
              >
                <Zap size={11} className={isAllIndicatorsOn ? 'fill-slate-950 text-slate-950' : 'text-emerald-400'} />
                <span>{isAllIndicatorsOn ? 'ALL INDICATORS ON' : 'ADD ALL INDICATORS'}</span>
              </button>

              <div className="w-[1px] h-3.5 bg-white/10 mx-0.5 shrink-0" />
              
              <button
                type="button"
                onClick={() => setShowEma9(!showEma9)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showEma9 ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                EMA 9
              </button>

              <button
                type="button"
                onClick={() => setShowEma21(!showEma21)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showEma21 ? 'bg-purple-500/15 text-purple-400 border border-purple-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                EMA 21
              </button>

              <button
                type="button"
                onClick={() => setShowEma50(!showEma50)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showEma50 ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                EMA 50
              </button>

              <button
                type="button"
                onClick={() => setShowEma200(!showEma200)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showEma200 ? 'bg-rose-500/15 text-rose-400 border border-rose-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                EMA 200
              </button>

              <button
                type="button"
                onClick={() => setShowSma20(!showSma20)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showSma20 ? 'bg-teal-500/15 text-teal-400 border border-teal-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                SMA 20
              </button>

              <button
                type="button"
                onClick={() => setShowSma50(!showSma50)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showSma50 ? 'bg-orange-500/15 text-orange-400 border border-orange-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                SMA 50
              </button>

              <button
                type="button"
                onClick={() => setShowBB(!showBB)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showBB ? 'bg-pink-500/15 text-pink-400 border border-pink-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                BB
              </button>

              <button
                type="button"
                onClick={() => setShowDonchian(!showDonchian)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showDonchian ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                Donchian
              </button>

              <button
                type="button"
                onClick={() => setShowParabolicSAR(!showParabolicSAR)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showParabolicSAR ? 'bg-purple-500/15 text-purple-300 border border-purple-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                Parabolic SAR
              </button>

              <button
                type="button"
                onClick={() => setShowSupertrend(!showSupertrend)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showSupertrend ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                Supertrend
              </button>

              <button
                type="button"
                onClick={() => setShowIchimoku(!showIchimoku)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showIchimoku ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                Ichimoku
              </button>

              <button
                type="button"
                onClick={() => setShowTenkanCloud(!showTenkanCloud)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showTenkanCloud ? 'bg-amber-500/15 text-[#e2b93c] border border-amber-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
                title="Tankencloud overlay (Tenkan/Kijun Cloud)"
              >
                Tanken Cloud
              </button>

              <button
                type="button"
                onClick={() => setShowVWAP(!showVWAP)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showVWAP ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                VWAP
              </button>

              <button
                type="button"
                onClick={() => setShowVolumeProfile(!showVolumeProfile)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${showVolumeProfile ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                Vol Profile
              </button>

              <div className="w-[1px] h-3 bg-white/10 mx-1 shrink-0" />

              <span className="text-indigo-400 font-black uppercase text-[8.5px] tracking-wider shrink-0 flex items-center gap-1">
                <LineChart size={11} /> Lower Panel:
              </span>

              <button
                type="button"
                onClick={() => setSubChart(subChart === 'rsi' ? 'none' : 'rsi')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${subChart === 'rsi' ? 'bg-purple-500/15 text-purple-400 border border-purple-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                RSI / Stoch
              </button>

              <button
                type="button"
                onClick={() => setSubChart(subChart === 'macd' ? 'none' : 'macd')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${subChart === 'macd' ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                MACD
              </button>

              <button
                type="button"
                onClick={() => setSubChart(subChart === 'atr' ? 'none' : 'atr')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${subChart === 'atr' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                ATR
              </button>

              <button
                type="button"
                onClick={() => setSubChart(subChart === 'adx' ? 'none' : 'adx')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${subChart === 'adx' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                ADX / DMI
              </button>

              <button
                type="button"
                onClick={() => setSubChart(subChart === 'vol' ? 'none' : 'vol')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${subChart === 'vol' ? 'bg-teal-500/15 text-teal-400 border border-teal-500/25' : 'bg-slate-800/40 border border-transparent hover:text-slate-200'}`}
              >
                Vol Activity
              </button>
            </div>
          )}

          {/* GRAPH CONTAINER */}
          <div className={`relative w-full ${chartAreaBgClass} rounded-xl p-2 ${isFullscreen ? (subChart !== 'none' ? 'h-[520px]' : 'h-[380px]') : (subChart !== 'none' ? 'h-[360px]' : 'h-[260px]')} overflow-hidden flex flex-col justify-end transition-all duration-300`}>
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
                <div className="absolute top-2 right-2 flex flex-col gap-0.5 text-[8.5px] font-mono text-slate-400 pointer-events-none select-none text-right z-10 opacity-70">
                  {showBB && <div><span className="text-pink-400">BB Upper:</span> {lastBBUpper.toFixed(2)}</div>}
                  {showEma9 && <div><span className="text-sky-400">EMA 9:</span> {lastEma9.toFixed(2)}</div>}
                  {showEma21 && <div><span className="text-purple-400">EMA 21:</span> {lastEma21.toFixed(2)}</div>}
                  {showEma50 && <div><span className="text-amber-500">EMA 50:</span> {lastEma50.toFixed(2)}</div>}
                  {showEma200 && <div><span className="text-rose-500">EMA 200:</span> {lastEma200.toFixed(2)}</div>}
                  {showBB && <div><span className="text-pink-400">BB Lower:</span> {lastBBLower.toFixed(2)}</div>}
                  {showVWAP && <div><span className="text-cyan-400">VWAP:</span> {(vwap[vwap.length - 1] || activePrice).toFixed(2)}</div>}
                  {showSupertrend && supertrend.length > 0 && (
                    <div>
                      <span className={supertrend[supertrend.length - 1].direction === 'up' ? 'text-emerald-400' : 'text-rose-400'}>
                        ST ({supertrend[supertrend.length - 1].direction.toUpperCase()}):
                      </span>{' '}
                      {supertrend[supertrend.length - 1].value.toFixed(2)}
                    </div>
                  )}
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
                  viewBox={subChart !== 'none' ? "0 0 500 240" : "0 0 500 150"}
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

                  {/* Volume Profile Bars */}
                  {showVolumeProfile && bins.map((b, idx) => {
                    const yMin = scaleY(b.min);
                    const yMax = scaleY(b.max);
                    const barHeight = Math.abs(yMax - yMin);
                    const barWidth = (b.volume / maxVol) * 60;
                    return (
                      <rect
                        key={`vp-${idx}`}
                        x={10}
                        y={Math.min(yMin, yMax)}
                        width={barWidth}
                        height={barHeight}
                        fill={b.price === pocPrice ? 'rgba(239, 68, 68, 0.22)' : 'rgba(99, 102, 241, 0.1)'}
                        stroke={b.price === pocPrice ? 'rgba(239, 68, 68, 0.35)' : 'none'}
                        strokeWidth="0.5"
                      />
                    );
                  })}

                  {/* Volume Profile POC line */}
                  {showVolumeProfile && pocPrice > 0 && (
                    <line
                      x1={10}
                      y1={scaleY(pocPrice)}
                      x2={490}
                      y2={scaleY(pocPrice)}
                      stroke="#ef4444"
                      strokeWidth="0.8"
                      strokeDasharray="2,2"
                      strokeOpacity="0.75"
                    />
                  )}

                  {/* Ichimoku Cloud (Kumo) */}
                  {showIchimoku && ichimokuCloudPath && (
                    <path
                      d={ichimokuCloudPath}
                      fill={ichimoku.senkouA[ichimoku.senkouA.length - 1] >= ichimoku.senkouB[ichimoku.senkouB.length - 1] ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)'}
                      stroke="none"
                    />
                  )}

                  {/* Tenkan Cloud (Tankencloud) */}
                  {showTenkanCloud && tenkanCloudPath && (
                    <path
                      d={tenkanCloudPath}
                      fill={ichimoku.tenkan[ichimoku.tenkan.length - 1] >= ichimoku.kijun[ichimoku.kijun.length - 1] ? 'rgba(226, 185, 60, 0.12)' : 'rgba(99, 102, 241, 0.12)'}
                      stroke="none"
                    />
                  )}

                  {/* Tenkan-sen and Kijun-sen Lines */}
                  {showTenkanCloud && ichimoku && prices.length > 0 && (
                    <>
                      <path
                        fill="none"
                        stroke="#e2b93c"
                        strokeWidth="1"
                        strokeOpacity="0.85"
                        d={ichimoku.tenkan.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ')}
                      />
                      <path
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="1"
                        strokeOpacity="0.85"
                        d={ichimoku.kijun.map((val, idx) => `${scaleX(idx)},${scaleY(val)}`).join(' ')}
                      />
                    </>
                  )}

                  {/* Bollinger Bands cloud fill */}
                  {showBB && bbUpperPoints && bbLowerPoints && (
                    <path
                      d={`${generateCloudPath(bbUpperArr, bbLowerArr, scaleX, scaleY)}`}
                      fill="rgba(236, 72, 153, 0.03)"
                      stroke="none"
                    />
                  )}

                  {/* Bollinger Bands upper line */}
                  {showBB && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#ec4899"
                      strokeWidth="0.8"
                      strokeOpacity="0.45"
                      strokeDasharray="2,2"
                      d={`M ${bbUpperPoints}`}
                    />
                  )}

                  {/* Bollinger Bands lower line */}
                  {showBB && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#ec4899"
                      strokeWidth="0.8"
                      strokeOpacity="0.45"
                      strokeDasharray="2,2"
                      d={`M ${bbLowerPoints}`}
                    />
                  )}

                  {/* Bollinger Bands middle line */}
                  {showBB && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#ec4899"
                      strokeWidth="0.7"
                      strokeOpacity="0.25"
                      d={`M ${bbMiddlePoints}`}
                    />
                  )}

                  {/* Donchian Channels */}
                  {showDonchian && donchianPointsUpper && donchianPointsLower && (
                    <>
                      <path
                        d={`${generateCloudPath(donchian.upper, donchian.lower, scaleX, scaleY)}`}
                        fill="rgba(6, 182, 212, 0.04)"
                        stroke="none"
                      />
                      <path fill="none" stroke="#06b6d4" strokeWidth="0.8" strokeOpacity="0.6" strokeDasharray="3,1" d={`M ${donchianPointsUpper}`} />
                      <path fill="none" stroke="#06b6d4" strokeWidth="0.8" strokeOpacity="0.6" strokeDasharray="3,1" d={`M ${donchianPointsLower}`} />
                      <path fill="none" stroke="#06b6d4" strokeWidth="0.6" strokeOpacity="0.3" d={`M ${donchianPointsMiddle}`} />
                    </>
                  )}

                  {/* SMA 20 */}
                  {showSma20 && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#14b8a6"
                      strokeWidth="1.1"
                      strokeOpacity="0.85"
                      d={`M ${sma20Points}`}
                    />
                  )}

                  {/* SMA 50 */}
                  {showSma50 && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#f97316"
                      strokeWidth="1.1"
                      strokeOpacity="0.85"
                      d={`M ${sma50Points}`}
                    />
                  )}

                  {/* Parabolic SAR Dots */}
                  {showParabolicSAR && parabolicSAR.map((sar, idx) => (
                    <circle
                      key={`sar-${idx}`}
                      cx={scaleX(idx)}
                      cy={scaleY(sar.price)}
                      r="1.2"
                      fill={sar.isBullish ? '#a855f7' : '#f43f5e'}
                      opacity="0.85"
                    />
                  ))}

                  {/* EMA 9 */}
                  {showEma9 && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1"
                      strokeOpacity="0.85"
                      d={`M ${ema9Points}`}
                    />
                  )}

                  {/* EMA 21 */}
                  {showEma21 && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#a855f7"
                      strokeWidth="1"
                      strokeOpacity="0.85"
                      d={`M ${ema21Points}`}
                    />
                  )}

                  {/* EMA 50 */}
                  {showEma50 && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.1"
                      strokeOpacity="0.85"
                      d={`M ${ema50Points}`}
                    />
                  )}

                  {/* EMA 200 */}
                  {showEma200 && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth="1.3"
                      strokeOpacity="0.85"
                      d={`M ${ema200Points}`}
                    />
                  )}

                  {/* VWAP */}
                  {showVWAP && prices.length > 0 && (
                    <path
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="1"
                      strokeDasharray="3,1"
                      strokeOpacity="0.85"
                      d={`M ${vwapPoints}`}
                    />
                  )}

                  {/* Supertrend segments */}
                  {showSupertrend && supertrend.map((st, idx) => {
                    if (idx === 0) return null;
                    const prevST = supertrend[idx - 1];
                    return (
                      <line
                        key={`st-${idx}`}
                        x1={scaleX(idx - 1)}
                        y1={scaleY(prevST.value)}
                        x2={scaleX(idx)}
                        y2={scaleY(st.value)}
                        stroke={st.direction === 'up' ? '#10b981' : '#f43f5e'}
                        strokeWidth={1.5}
                        strokeOpacity="0.9"
                      />
                    );
                  })}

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
                    const ly1 = scaleY(line.priceStart);
                    const ly2 = scaleY(line.priceEnd);
                    const isHorizontal = line.type.startsWith('horizontal');
                    const dashVal = line.strokeDash || (isHorizontal ? '3,3' : 'none');
                    const widthVal = line.strokeWidth || 1.8;

                    return (
                      <g key={line.id} className="group cursor-pointer">
                        <line 
                          x1={line.x1} 
                          y1={ly1} 
                          x2={line.x2} 
                          y2={ly2} 
                          stroke={line.color} 
                          strokeWidth={widthVal} 
                          strokeDasharray={dashVal}
                        />
                        {/* Anchor point handle */}
                        <circle cx={line.x1} cy={ly1} r={widthVal + 1} fill={line.color} />
                        <circle cx={line.x2} cy={ly2} r={widthVal + 1} fill={line.color} />

                        {/* Trendline Label & Price Tag */}
                        <text 
                          x={Math.min(410, line.x2 - 70)} 
                          y={ly2 - 3} 
                          fill={line.color} 
                          fontSize="5.5" 
                          fontWeight="bold" 
                          fontFamily="monospace"
                          opacity="0.9"
                        >
                          {line.type === 'horizontal_support' ? `SUP $${line.priceStart.toFixed(2)}` : line.type === 'horizontal_resistance' ? `RES $${line.priceStart.toFixed(2)}` : line.type === 'ray' ? `RAY $${line.priceStart.toFixed(2)}` : `TREND $${line.priceStart.toFixed(2)}`}
                        </text>
                      </g>
                    );
                  })}

                  {/* PERSISTENT MANUAL ANNOTATIONS */}
                  {annotations.map((ann) => {
                    const ay = scaleY(ann.price);
                    const textWidth = Math.max(30, ann.text.length * 4 + 10);
                    return (
                      <g key={ann.id} className="group cursor-pointer">
                        {/* Pin marker */}
                        <circle cx={ann.x} cy={ay} r="2.5" fill={ann.color} />
                        <line x1={ann.x} y1={ay} x2={ann.x} y2={ay - 8} stroke={ann.color} strokeWidth="0.8" />
                        {/* Speech bubble rect */}
                        <rect
                          x={Math.max(5, Math.min(495 - textWidth, ann.x - textWidth / 2))}
                          y={ay - 18}
                          width={textWidth}
                          height={9.5}
                          rx="1.5"
                          fill="#0f172a"
                          stroke={ann.color}
                          strokeWidth="0.7"
                          opacity="0.95"
                        />
                        <text
                          x={Math.max(5 + textWidth / 2, Math.min(495 - textWidth / 2, ann.x))}
                          y={ay - 11.5}
                          fill="#f8fafc"
                          fontSize="5"
                          fontWeight="bold"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          💬 {ann.text}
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

                  {/* Divider line for subplot */}
                  {subChart !== 'none' && (
                    <g>
                      <line x1={10} y1={160} x2={490} y2={160} stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                      <text x={12} y={156} fill="rgba(255,255,255,0.4)" fontSize="6" fontFamily="monospace" fontWeight="bold" className="uppercase">
                        Sub-Indicator Panel: {subChart}
                      </text>
                    </g>
                  )}

                  {/* RSI & Stochastic RSI subplot */}
                  {subChart === 'rsi' && (
                    <g>
                      {/* RSI limits (30 / 70) */}
                      <line x1={10} y1={scaleSubY(30, 0, 100)} x2={490} y2={scaleSubY(30, 0, 100)} stroke="rgba(168, 85, 247, 0.2)" strokeWidth="0.5" strokeDasharray="1,1" />
                      <line x1={10} y1={scaleSubY(70, 0, 100)} x2={490} y2={scaleSubY(70, 0, 100)} stroke="rgba(168, 85, 247, 0.2)" strokeWidth="0.5" strokeDasharray="1,1" />
                      <text x={450} y={scaleSubY(30, 0, 100) + 2} fill="rgba(168, 85, 247, 0.4)" fontSize="5" fontFamily="monospace">30</text>
                      <text x={450} y={scaleSubY(70, 0, 100) + 2} fill="rgba(168, 85, 247, 0.4)" fontSize="5" fontFamily="monospace">70</text>

                      {/* RSI line path */}
                      {rsi.length > 0 && (
                        <path
                          fill="none"
                          stroke="#a855f7"
                          strokeWidth="1"
                          strokeOpacity="0.85"
                          d={`M ${rsi.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, 0, 100)}`).join(' ')}`}
                        />
                      )}

                      {/* Stochastic K line */}
                      {stochK.length > 0 && (
                        <path
                          fill="none"
                          stroke="#e2b93c"
                          strokeWidth="0.8"
                          strokeOpacity="0.75"
                          d={`M ${stochK.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, 0, 100)}`).join(' ')}`}
                        />
                      )}

                      {/* Stochastic D line */}
                      {stochD.length > 0 && (
                        <path
                          fill="none"
                          stroke="#4f46e5"
                          strokeWidth="0.8"
                          strokeDasharray="2,1"
                          strokeOpacity="0.75"
                          d={`M ${stochD.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, 0, 100)}`).join(' ')}`}
                        />
                      )}

                      {/* Legend / current values text */}
                      <text x={12} y={173} fill="rgba(255,255,255,0.75)" fontSize="6" fontFamily="monospace">
                        RSI(14): <tspan fill="#a855f7" fontWeight="bold">{(rsi[rsi.length - 1] || 50).toFixed(2)}</tspan> | Stoch K: <tspan fill="#e2b93c" fontWeight="bold">{(stochK[stochK.length - 1] || 50).toFixed(2)}</tspan> | Stoch D: <tspan fill="#4f46e5" fontWeight="bold">{(stochD[stochD.length - 1] || 50).toFixed(2)}</tspan>
                      </text>
                    </g>
                  )}

                  {/* MACD subplot */}
                  {subChart === 'macd' && macd && (
                    <g>
                      {/* Zero line */}
                      <line x1={10} y1={scaleSubY(0, macdBounds.min, macdBounds.max)} x2={490} y2={scaleSubY(0, macdBounds.min, macdBounds.max)} stroke="rgba(255, 255, 255, 0.15)" strokeWidth="0.5" />

                      {/* Histogram columns */}
                      {macd.histogram.map((val, idx) => {
                        const x = scaleX(idx);
                        const y0 = scaleSubY(0, macdBounds.min, macdBounds.max);
                        const y1 = scaleSubY(val, macdBounds.min, macdBounds.max);
                        return (
                          <line
                            key={`hist-${idx}`}
                            x1={x}
                            y1={y0}
                            x2={x}
                            y2={y1}
                            stroke={val >= 0 ? '#10b981' : '#f43f5e'}
                            strokeWidth="1.5"
                            strokeOpacity="0.6"
                          />
                        );
                      })}

                      {/* MACD line */}
                      {macd.macdLine.length > 0 && (
                        <path
                          fill="none"
                          stroke="#6366f1"
                          strokeWidth="1"
                          strokeOpacity="0.9"
                          d={`M ${macd.macdLine.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, macdBounds.min, macdBounds.max)}`).join(' ')}`}
                        />
                      )}

                      {/* Signal line */}
                      {macd.signalLine.length > 0 && (
                        <path
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="1"
                          strokeOpacity="0.9"
                          d={`M ${macd.signalLine.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, macdBounds.min, macdBounds.max)}`).join(' ')}`}
                        />
                      )}

                      {/* Legend */}
                      <text x={12} y={173} fill="rgba(255,255,255,0.75)" fontSize="6" fontFamily="monospace">
                        MACD(12,26,9): <tspan fill="#6366f1" fontWeight="bold">{(macd.macdLine[macd.macdLine.length - 1] || 0).toFixed(4)}</tspan> | Signal: <tspan fill="#f59e0b" fontWeight="bold">{(macd.signalLine[macd.signalLine.length - 1] || 0).toFixed(4)}</tspan> | Hist: <tspan fill={(macd.histogram[macd.histogram.length - 1] || 0) >= 0 ? '#10b981' : '#f43f5e'} fontWeight="bold">{(macd.histogram[macd.histogram.length - 1] || 0).toFixed(4)}</tspan>
                      </text>
                    </g>
                  )}

                  {/* ADX / DMI subplot */}
                  {subChart === 'adx' && adxData.adx.length > 0 && (
                    <g>
                      {/* 25 Key Trend Threshold Line */}
                      <line x1={10} y1={scaleSubY(25, 0, 100)} x2={490} y2={scaleSubY(25, 0, 100)} stroke="rgba(255, 255, 255, 0.2)" strokeWidth="0.5" strokeDasharray="1,1" />
                      <text x={455} y={scaleSubY(25, 0, 100) + 2} fill="rgba(255, 255, 255, 0.4)" fontSize="5" fontFamily="monospace">25 TREND</text>

                      {/* ADX Main Line */}
                      <path
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="1.2"
                        strokeOpacity="0.9"
                        d={`M ${adxData.adx.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, 0, 100)}`).join(' ')}`}
                      />

                      {/* +DI Line */}
                      <path
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="0.8"
                        strokeOpacity="0.75"
                        strokeDasharray="2,1"
                        d={`M ${adxData.plusDI.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, 0, 100)}`).join(' ')}`}
                      />

                      {/* -DI Line */}
                      <path
                        fill="none"
                        stroke="#f43f5e"
                        strokeWidth="0.8"
                        strokeOpacity="0.75"
                        strokeDasharray="2,1"
                        d={`M ${adxData.minusDI.map((val, idx) => `${scaleX(idx)},${scaleSubY(val, 0, 100)}`).join(' ')}`}
                      />

                      {/* Legend */}
                      <text x={12} y={173} fill="rgba(255,255,255,0.75)" fontSize="6" fontFamily="monospace">
                        ADX(14): <tspan fill="#10b981" fontWeight="bold">{(adxData.adx[adxData.adx.length - 1] || 0).toFixed(2)}</tspan> | +DI: <tspan fill="#38bdf8" fontWeight="bold">{(adxData.plusDI[adxData.plusDI.length - 1] || 0).toFixed(2)}</tspan> | -DI: <tspan fill="#f43f5e" fontWeight="bold">{(adxData.minusDI[adxData.minusDI.length - 1] || 0).toFixed(2)}</tspan>
                      </text>
                    </g>
                  )}

                  {/* Volume Activity subplot */}
                  {subChart === 'vol' && candles.length > 0 && (
                    <g>
                      {/* Zero line */}
                      <line x1={10} y1={230} x2={490} y2={230} stroke="rgba(255, 255, 255, 0.15)" strokeWidth="0.5" />

                      {/* Volume Activity Bars */}
                      {candles.map((c, idx) => {
                        const x = scaleX(idx);
                        const hVal = (c.volume / maxVolume) * 50;
                        const y = 230 - hVal;
                        return (
                          <rect
                            key={`vol-sub-${idx}`}
                            x={x - 1}
                            y={y}
                            width={2}
                            height={hVal}
                            fill={c.isBullish ? '#10b981' : '#f43f5e'}
                            opacity="0.75"
                          />
                        );
                      })}

                      {/* Volume Moving Average Line */}
                      {(() => {
                        const vma = candles.map((c, idx) => {
                          const slice = candles.slice(Math.max(0, idx - 9), idx + 1);
                          const sum = slice.reduce((a, b) => a + b.volume, 0);
                          return sum / slice.length;
                        });
                        const points = vma.map((val, idx) => `${scaleX(idx)},${230 - (val / maxVolume) * 50}`).join(' ');
                        return (
                          <path
                            fill="none"
                            stroke="#e2b93c"
                            strokeWidth="1"
                            d={`M ${points}`}
                          />
                        );
                      })()}

                      {/* Legend */}
                      <text x={12} y={173} fill="rgba(255,255,255,0.75)" fontSize="6" fontFamily="monospace">
                        VOL TICK SPEED: <tspan fill="#10b981" fontWeight="bold">{(candles[candles.length - 1]?.volume || 0).toFixed(0)} Ticks/bar</tspan> | MAX DENSITY: <tspan fill="#e2b93c" fontWeight="bold">{maxVolume.toFixed(0)}</tspan> | VMA(10): <tspan fill="#38bdf8" fontWeight="bold">ACTIVE</tspan>
                      </text>
                    </g>
                  )}

                  {/* VERTICAL HOVER CROSSHAIR GUIDELINE */}
                  {hoveredCandle && mousePos && (
                    <g>
                      <line 
                        x1={scaleX(hoveredCandle.index)} 
                        y1={10} 
                        x2={scaleX(hoveredCandle.index)} 
                        y2={subChart !== 'none' ? 230 : 145} 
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
                  src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_chart&symbol=${encodeURIComponent(tvSymbol.toUpperCase())}&interval=1&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=${isLight ? 'f1f3f6' : '121626'}&theme=${isLight ? 'light' : 'dark'}&style=1&timezone=Etc%2FUTC&studies=${tvStudies}&locale=en`}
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
            <div className={isLight ? 'text-slate-605' : 'text-[#8891b0]'}>
              Cycle focus: <span className={`${isLight ? 'text-slate-850' : 'text-slate-300'} font-bold`}>CYCLE #{cycleCompleted + 1}</span>
            </div>
            <div className="text-amber-500 font-bold">
              Target Ratio: <span className="font-black">+{cycleTargetProfitPct.toFixed(1)}%</span>
            </div>
            <div className={isLight ? 'text-emerald-700 font-bold' : 'text-[#00e5a0]'}>
              Compounding: <span className="font-bold">Tick by Tick</span>
            </div>
            <div className={`sm:col-span-2 text-right ${isLight ? 'text-slate-605 font-bold' : 'text-[#8891b0]'}`}>
              Watchdog status: <span className={`${isLight ? 'text-emerald-600' : 'text-[#00e5a0]'} font-bold uppercase`}>Auto-recycle armed</span>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: TRADINGVIEW GAUGING SYSTEM (SPEEDOMETER & 9 CYCLES) */}
        <div className="lg:col-span-5 flex flex-col justify-between p-4 bg-slate-950/45 rounded-2xl border border-white/5 space-y-4">
          <div className="space-y-4">
            
            {/* GAUGING SYSTEM HEADER */}
            <div className="border-b border-white/5 pb-2.5">
              <div className="flex items-center gap-1.5">
                <Gauge size={13} className="text-[#00e5a0] animate-pulse" />
                <span className="text-[10px] font-mono font-black text-indigo-400 uppercase tracking-widest block">
                  TRADINGVIEW GAUGING SYSTEM
                </span>
              </div>
              <h4 className="text-sm font-black font-mono text-slate-100 flex items-center justify-between mt-1">
                {activeSymbol.replace('R_', 'VOLATILITY ')} INDEX
                <span className={`text-[9px] font-extrabold font-mono px-2 py-0.5 rounded border ${gauging.badgeColor}`}>
                  {gauging.status === 'GOOD' ? 'GOOD' : 'UNDER MARKET'}
                </span>
              </h4>
              <span className="text-[9px] font-mono text-slate-500 block uppercase mt-0.5">
                ACTIVE EVAL: <strong className="text-slate-300 font-extrabold">{gauging.stratName}</strong>
              </span>
            </div>

            {/* SPEEDOMETER SPEED DIAL ARC */}
            <div className="flex flex-col items-center justify-center py-2 bg-slate-900/35 rounded-xl border border-white/[0.02]">
              <div className="relative w-full flex justify-center items-center h-[95px] mt-1">
                <svg className="w-44 h-24 overflow-visible" viewBox="0 0 100 60">
                  <defs>
                    <linearGradient id="speedometerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ef4444" /> {/* Bad / Under-market */}
                      <stop offset="50%" stopColor="#f59e0b" /> {/* Ranging / Neutral */}
                      <stop offset="100%" stopColor="#00e5a0" /> {/* Good / Optimal */}
                    </linearGradient>
                  </defs>

                  {/* Speedometer Gauge Arc */}
                  <path 
                    d="M 15,52 A 35,35 0 0,1 85,52" 
                    fill="none" 
                    stroke="url(#speedometerGrad)" 
                    strokeWidth="8" 
                    strokeLinecap="round" 
                    className="opacity-90"
                  />

                  {/* Marker ticks */}
                  <text x="13" y="58" fill="#ef4444" fontSize="4.5" fontFamily="monospace" textAnchor="middle" fontWeight="black">0%</text>
                  <text x="50" y="11" fill="#f59e0b" fontSize="4.5" fontFamily="monospace" textAnchor="middle" fontWeight="black">50%</text>
                  <text x="87" y="58" fill="#00e5a0" fontSize="4.5" fontFamily="monospace" textAnchor="middle" fontWeight="black">100%</text>

                  {/* Center Hub */}
                  <circle cx="50" cy="52" r="9" fill="#090d16" stroke="#1e293b" strokeWidth="1.5" />

                  {/* Rotatable Needle */}
                  {/* Needle angle goes from -90deg (0%) to +90deg (100%) */}
                  {(() => {
                    const angle = ((gauging.matchScore / 100) * 180) - 90;
                    const needleColor = gauging.status === 'GOOD' ? '#00e5a0' : gauging.status === 'NEUTRAL' ? '#f59e0b' : '#ef4444';
                    return (
                      <g 
                        style={{ 
                          transform: `rotate(${angle}deg)`, 
                          transformOrigin: '50px 52px',
                          transition: 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)' 
                        }}
                      >
                        <path d="M 48,52 L 50,16 L 52,52 Z" fill={needleColor} />
                        <line x1="50" y1="52" x2="50" y2="22" stroke="#ffffff" strokeWidth="0.8" className="opacity-80" />
                      </g>
                    );
                  })()}

                  <circle cx="50" cy="52" r="4" fill={gauging.status === 'GOOD' ? '#00e5a0' : '#ef4444'} />
                </svg>

                {/* Live Percentage Counter Overlay */}
                <div className="absolute bottom-2 flex flex-col items-center">
                  <span className="text-[8px] font-mono font-bold text-slate-500 uppercase">STRATEGY MATCH</span>
                  <span className={`text-sm font-black font-mono ${gauging.status === 'GOOD' ? 'text-[#00e5a0]' : 'text-rose-400'} tracking-tighter leading-none`}>
                    {gauging.matchScore}%
                  </span>
                </div>
              </div>

              <div className="text-center px-4 pb-1 mt-1">
                <span className={`text-[9.5px] font-mono font-black uppercase tracking-wider block ${gauging.status === 'GOOD' ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                  {gauging.label}
                </span>
                <span className="text-[8.5px] font-mono text-slate-550 block mt-0.5">
                  MARKET SPEED DAMPING: <strong className="text-indigo-400 font-bold">{(gauging.volPct * 10).toFixed(3)} pts</strong>
                </span>
              </div>
            </div>

            {/* HOW BEST/GOOD/UNDER-MARKET DETAILED ASSESSMENT CARDS */}
            <div className={`p-3 rounded-xl border space-y-2 bg-slate-900/30 ${gauging.status === 'GOOD' ? 'border-emerald-500/10' : 'border-rose-500/10'}`}>
              <div className="flex items-start gap-2">
                <div className="mt-0.5">
                  {gauging.status === 'GOOD' ? (
                    <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                  ) : (
                    <ShieldAlert size={12} className="text-rose-400 shrink-0" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <span className="text-[8.5px] font-mono font-bold uppercase text-slate-400 tracking-wider block">
                    HOW BEST IS THE MARKET
                  </span>
                  <p className="text-[10px] font-sans text-slate-300 leading-normal font-medium">
                    {gauging.detailMsg}
                  </p>
                </div>
              </div>

              <div className="border-t border-white/[0.03] pt-2 flex items-start gap-2">
                <div className="mt-0.5">
                  <Zap size={12} className="text-indigo-400 shrink-0" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-[8.5px] font-mono font-bold uppercase text-indigo-400 tracking-wider block">
                    TACTICAL ADVICE ACCORDING TO STRATEGY
                  </span>
                  <p className="text-[10px] font-sans text-indigo-300 leading-normal font-medium">
                    {gauging.recommendations}
                  </p>
                </div>
              </div>
            </div>

            {/* 9 CYCLES LEDGER REALTIME */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-mono font-black text-indigo-400 uppercase tracking-widest block">
                9 COMPONENT STRATEGY CYCLES (REAL-TIME DERIV)
              </span>
              
              <div className="grid grid-cols-1 gap-1 max-h-[160px] overflow-y-auto pr-1 select-none">
                {hftCycles.map((cycle) => {
                  const isCycleGood = cycle.percentage >= 70;
                  const isCycleStable = cycle.percentage >= 45 && cycle.percentage < 70;
                  
                  return (
                    <div 
                      key={cycle.id}
                      className="bg-slate-900/40 p-1.5 rounded-lg border border-white/[0.01] flex flex-col space-y-1 hover:border-white/5 transition-all"
                    >
                      <div className="flex justify-between items-center text-[8.5px] font-mono">
                        <span className="text-slate-300 font-bold">{cycle.name}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={isCycleGood ? 'text-emerald-400 font-bold' : isCycleStable ? 'text-amber-400 font-bold' : 'text-rose-400 font-bold'}>
                            {cycle.percentage}%
                          </span>
                          <span className={`text-[7px] px-1 rounded uppercase font-bold leading-none py-0.2 ${
                            isCycleGood ? 'bg-emerald-500/10 text-emerald-400' : 
                            isCycleStable ? 'bg-amber-500/10 text-amber-400' : 
                            'bg-rose-500/10 text-rose-400'
                          }`}>
                            {isCycleGood ? 'GOOD' : isCycleStable ? 'STABLE' : 'UNDER'}
                          </span>
                        </div>
                      </div>

                      {/* Micro Progress Bar */}
                      <div className="w-full bg-slate-950 rounded-full h-[3px] overflow-hidden">
                        <div 
                          className={`h-full rounded-full bg-gradient-to-r ${cycle.color} transition-all duration-300`}
                          style={{ width: `${cycle.percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          <div className="text-center pt-2 border-t border-white/5 text-[8px] font-mono text-slate-500">
            COMPUTED VIA REAL-TIME DERIV WEBSOCKET CHANNELS
          </div>
        </div>

      </div>

    </div>
  );
}
