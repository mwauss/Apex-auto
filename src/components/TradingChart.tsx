import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Bell, Trash2, Volume2, VolumeX, Eye, EyeOff, Plus, Sparkles } from 'lucide-react';

interface ChartCandle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  isBuy?: boolean;
  isSell?: boolean;
}

interface TradingChartProps {
  candles: ChartCandle[];
  currentPrice: number;
  targetPrice: number;
  basePrice: number;
  symbol: string;
}

interface PriceAlert {
  id: string;
  price: number;
  direction: 'above' | 'below';
  isTriggered: boolean;
  symbol: string;
  visible: boolean;
  createdAt: string;
}

export default function TradingChart({
  candles,
  currentPrice,
  targetPrice,
  basePrice,
  symbol,
}: TradingChartProps) {
  // Local active persistent price alerts state loaded from localStorage
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => {
    try {
      const saved = localStorage.getItem('aeroviper_price_alerts');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Track the previous price to find crossing triggers accurately
  const prevPriceRef = useRef<number>(currentPrice);
  const [toastAlerts, setToastAlerts] = useState<{ id: string; message: string; timestamp: string }[]>([]);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Form states matching selected symbol
  const [inputPrice, setInputPrice] = useState<string>(currentPrice.toFixed(2));
  const [inputDirection, setInputDirection] = useState<'above' | 'below'>('above');

  // Load custom alerts into local storage on mutation
  useEffect(() => {
    try {
      localStorage.setItem('aeroviper_price_alerts', JSON.stringify(alerts));
    } catch (e) {}
  }, [alerts]);

  // Sync inputs on symbol load change
  const lastSymbolRef = useRef<string>(symbol);
  useEffect(() => {
    if (lastSymbolRef.current !== symbol) {
      setInputPrice(currentPrice.toFixed(2));
      lastSymbolRef.current = symbol;
    }
  }, [symbol, currentPrice]);

  // Auto dismiss toast alerts
  useEffect(() => {
    if (toastAlerts.length > 0) {
      const timer = setTimeout(() => {
        setToastAlerts(prev => prev.slice(1));
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [toastAlerts]);

  // Premium Web Audio synthesiser arpeggio chimer
  const playSynthAlertBeep = () => {
    if (isMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const playNote = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration - 0.01);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(start);
        osc.stop(start + duration);
      };
      
      const now = ctx.currentTime;
      // High frequency arpeggio sweep representing signal unlock!
      playNote(659.25, now, 0.08);       // E5
      playNote(880.00, now + 0.08, 0.08); // A5
      playNote(1046.50, now + 0.16, 0.22); // C6
    } catch (err) {}
  };

  // EVALUATE REAL-TIME TICK ALERTS ON EACH SPOT CHANGE
  useEffect(() => {
    const prevPrice = prevPriceRef.current;
    
    if (prevPrice !== currentPrice) {
      let anyTriggered = false;
      const triggeredMessages: string[] = [];
      
      setAlerts(prevAlerts => {
        return prevAlerts.map(alert => {
          if (alert.isTriggered || alert.symbol !== symbol) return alert;

          let hasCrossed = false;
          if (alert.direction === 'above') {
            if (prevPrice < alert.price && currentPrice >= alert.price) {
              hasCrossed = true;
            }
          } else { // 'below'
            if (prevPrice > alert.price && currentPrice <= alert.price) {
              hasCrossed = true;
            }
          }

          if (hasCrossed) {
            anyTriggered = true;
            triggeredMessages.push(
              `Target alert triggered! ${symbol} crossed ${alert.direction === 'above' ? 'ABOVE 📈' : 'BELOW 📉'} your set price boundaries of $${alert.price.toFixed(2)} with spot value $${currentPrice.toFixed(2)}.`
            );
            return { ...alert, isTriggered: true };
          }
          return alert;
        });
      });

      if (anyTriggered) {
        playSynthAlertBeep();
        triggeredMessages.forEach(msg => {
          setToastAlerts(prev => [
            ...prev,
            {
              id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
              message: msg,
              timestamp: new Date().toLocaleTimeString()
            }
          ]);
        });
      }

      prevPriceRef.current = currentPrice;
    }
  }, [currentPrice, symbol, isMuted]);

  // Compute chart coordinates
  const { minVal, maxVal, width, height, pads } = useMemo(() => {
    if (candles.length === 0) {
      return { minVal: 100, maxVal: 200, width: 700, height: 260, pads: 20 };
    }
    // Include visible custom alerts on chart scaling so lines are fully visible!
    const activeAlertPrices = alerts
      .filter((a) => a.symbol === symbol && a.visible)
      .map((a) => a.price);

    const prices = candles.flatMap((c) => [c.low, c.high, targetPrice, basePrice, ...activeAlertPrices]);
    const min = Math.min(...prices) * 0.999;
    const max = Math.max(...prices) * 1.001;
    return {
      minVal: min,
      maxVal: max,
      width: 700,
      height: 260,
      pads: 20,
    };
  }, [candles, targetPrice, basePrice, alerts, symbol]);

  const mapY = (val: number) => {
    const range = maxVal - minVal;
    if (range === 0) return height / 2;
    return height - pads - ((val - minVal) / range) * (height - 2 * pads);
  };

  const candlePoints = useMemo(() => {
    if (candles.length === 0) return [];
    const step = width / Math.max(candles.length, 10);
    return candles.map((c, i) => {
      const x = i * step + step / 2 + 10;
      const yOpen = mapY(c.open);
      const yClose = mapY(c.close);
      const yHigh = mapY(c.high);
      const yLow = mapY(c.low);
      const isGreen = c.close >= c.open;
      return {
        ...c,
        x,
        yOpen,
        yClose,
        yHigh,
        yLow,
        isGreen,
        width: Math.max(step * 0.6, 3),
      };
    });
  }, [candles, minVal, maxVal, width, height]);

  // SVG path for SMA/EMA line
  const emaPath = useMemo(() => {
    if (candlePoints.length < 2) return '';
    return candlePoints
      .map((p, i) => {
        const prefix = i === 0 ? 'M' : 'L';
        const yEma = (p.yOpen + p.yClose) / 2;
        return `${prefix} ${p.x} ${yEma}`;
      })
      .join(' ');
  }, [candlePoints]);

  const yTarget = mapY(targetPrice);
  const yBase = mapY(basePrice);
  const yCurrent = mapY(currentPrice);

  const pricePercentChange = ((currentPrice - basePrice) / basePrice) * 100;

  // Add customized threshold handlers
  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseFloat(inputPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) return;

    const newAlert: PriceAlert = {
      id: Math.random().toString(36).substring(2, 9) + Date.now().toString(),
      price: parsedPrice,
      direction: inputDirection,
      isTriggered: false,
      symbol,
      visible: true,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };

    setAlerts(prev => [newAlert, ...prev]);

    // Toast alert pop feedback logs
    setToastAlerts(prev => [
      ...prev,
      {
        id: `toast-config-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        message: `Alert configured: Monitor ${symbol} for crossing ${inputDirection === 'above' ? 'ABOVE' : 'BELOW'} $${parsedPrice.toFixed(2)}.`,
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
  };

  const handleDeleteAlert = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const handleToggleAlertVisible = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, visible: !a.visible } : a));
  };

  const handleResetTriggeredAlerts = () => {
    setAlerts(prev => prev.map(a => a.symbol === symbol ? { ...a, isTriggered: false } : a));
  };

  const handleClearAllSymbolAlerts = () => {
    setAlerts(prev => prev.filter(a => a.symbol !== symbol));
  };

  return (
    <div id="trading-chart-card" className="bg-dark-surface border border-dark-border/60 rounded-xl p-4 font-mono overflow-hidden relative">
      {/* Glow Effects */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-brand-green/5 blur-3xl pointer-events-none rounded-full" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-brand-cyan/5 blur-3xl pointer-events-none rounded-full" />

      {/* Floating alert toasts */}
      <div className="absolute top-16 right-4 z-40 max-w-sm flex flex-col gap-2 pointer-events-none">
        {toastAlerts.map((toast) => (
          <div
            key={toast.id}
            className="bg-[#0b0e17] border-2 border-amber-500/80 text-amber-100 p-3 rounded-lg shadow-2xl flex items-start gap-2.5 animate-pulse-glow pointer-events-auto"
          >
            <Bell className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
            <div className="flex-1 text-[11px] font-sans">
              <p className="font-bold text-amber-400">ALERT TARGET TRIGGERED</p>
              <p className="mt-0.5 font-mono leading-relaxed">{toast.message}</p>
              <p className="text-[9px] text-gray-500 mt-1 font-mono">{toast.timestamp}</p>
            </div>
            <button
              onClick={() => setToastAlerts(prev => prev.filter(t => t.id !== toast.id))}
              className="text-gray-400 hover:text-white shrink-0 text-xs px-1 hover:bg-slate-800 rounded font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Header Info */}
      <div className="flex items-center justify-between mb-3 border-b border-dark-border/40 pb-2">
        <div id="chart-pair-info" className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse" />
          <span className="text-white font-bold text-sm tracking-wider">{symbol} LIVE FEED</span>
          <span className="bg-brand-green/10 text-brand-green border border-brand-green/30 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded">
            Algorithmic Tick Rate: Fast
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="text-gray-400">
            BASE: <span className="text-gray-200">${basePrice.toFixed(2)}</span>
          </div>
          <div className="text-gray-400">
            LAST: <span className={pricePercentChange >= 0 ? 'text-brand-green' : 'text-brand-pink'}>
              ${currentPrice.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-1 bg-dark-bg px-2 py-1 rounded">
            {pricePercentChange >= 0 ? (
              <span className="text-brand-green flex items-center gap-0.5">
                <span className="text-[10px]">▲</span> +{pricePercentChange.toFixed(2)}%
              </span>
            ) : (
              <span className="text-brand-pink flex items-center gap-0.5">
                <span className="text-[10px]">▼</span> {pricePercentChange.toFixed(2)}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Chart Stage */}
      <div className="relative h-[260px] w-full bg-[#05090d]/60 rounded border border-dark-border/30 overflow-hidden">
        {/* Horizontal Guidelines */}
        <div className="absolute inset-0 flex flex-col justify-between py-5 pointer-events-none">
          <div className="border-b border-dark-border/20 w-full" />
          <div className="border-b border-dark-border/15 w-full" />
          <div className="border-b border-dark-border/15 w-full" />
          <div className="border-b border-dark-border/20 w-full" />
        </div>

        {/* Dynamic target text alert */}
        <div 
          className="absolute right-2 text-[10px] font-bold z-10 select-none bg-brand-green/20 text-brand-green px-1.5 py-0.5 rounded border border-brand-green/40 transition-all duration-300"
          style={{ top: `${Math.max(10, Math.min(yTarget - 10, height - 30))}px` }}
        >
          TARGET: +40% (${targetPrice.toFixed(2)})
        </div>

        {/* Dynamic baseline indicator */}
        <div 
          className="absolute left-2 text-[10px] font-bold z-10 select-none bg-gray-800/80 text-gray-400 px-1 py-0.5 rounded border border-gray-700 pointer-events-none transition-all duration-300"
          style={{ top: `${Math.max(10, Math.min(yBase - 10, height - 30))}px` }}
        >
          ENTRY LIMIT (${basePrice.toFixed(2)})
        </div>

        {/* Live SVG drawing layer */}
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="none">
          {/* Base baseline */}
          <line
            x1="0"
            y1={yBase}
            x2={width}
            y2={yBase}
            stroke="#475569"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Profit target line */}
          <line
            x1="0"
            y1={yTarget}
            x2={width}
            y2={yTarget}
            stroke="#00FF55"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            className="animate-pulse"
          />

          {/* Custom price alerts horizontal markers */}
          {alerts
            .filter((a) => a.symbol === symbol && a.visible)
            .map((alert) => {
              const yAlert = mapY(alert.price);
              const isCrossed = alert.isTriggered;
              const strokeColor = isCrossed ? '#F59E0B' : '#E2E8F0'; // yellow color vs slate-200
              const opacity = isCrossed ? '0.9' : '0.45';
              const directionIcon = alert.direction === 'above' ? '▲' : '▼';
              return (
                <g key={alert.id}>
                  {/* Outer pulse glow */}
                  {isCrossed && (
                    <line
                      x1="0"
                      y1={yAlert}
                      x2={width}
                      y2={yAlert}
                      stroke="#F59E0B"
                      strokeWidth="4"
                      opacity="0.25"
                      className="animate-pulse"
                    />
                  )}
                  {/* Center threshold line */}
                  <line
                    x1="0"
                    y1={yAlert}
                    x2={width}
                    y2={yAlert}
                    stroke={strokeColor}
                    strokeWidth={isCrossed ? '2' : '1.2'}
                    strokeDasharray={isCrossed ? '4 2' : '4 6'}
                    opacity={opacity}
                  />
                  {/* Alert visual text flag pinned directly on chart lines */}
                  <text
                    x="12"
                    y={Math.max(12, Math.min(yAlert - 5, height - 6))}
                    fill={strokeColor}
                    fontSize="9px"
                    fontWeight={isCrossed ? 'bold' : 'normal'}
                    opacity="0.85"
                    className="select-none fill-current font-mono tracking-wider"
                  >
                    ALERT {directionIcon} ${alert.price.toFixed(2)} {isCrossed ? '● CROSS TRIGGERED' : '● ACTIVE LOCK'}
                  </text>
                </g>
              );
            })}

          {/* Current price pointer line */}
          <line
            x1="0"
            y1={yCurrent}
            x2={width}
            y2={yCurrent}
            stroke={currentPrice >= basePrice ? '#00FF55' : '#FF007F'}
            strokeWidth="0.5"
            strokeOpacity="0.6"
          />

          {/* EMA line */}
          {emaPath && (
            <path
              d={emaPath}
              fill="none"
              stroke="#00E5FF"
              strokeWidth="2"
              strokeOpacity="0.75"
            />
          )}

          {/* Map candles */}
          {candlePoints.map((c, i) => {
            const upColor = '#00FF55';
            const downColor = '#FF007F';
            const color = c.isGreen ? upColor : downColor;

            return (
              <g key={i} className="hover:opacity-80 transition-opacity">
                {/* High-Low thin line */}
                <line
                  x1={c.x}
                  y1={c.yHigh}
                  x2={c.x}
                  y2={c.yLow}
                  stroke={color}
                  strokeWidth="1.5"
                />
                {/* Body candle rect */}
                <rect
                  x={c.x - c.width / 2}
                  y={Math.min(c.yOpen, c.yClose)}
                  width={c.width}
                  height={Math.max(Math.abs(c.yOpen - c.yClose), 2.5)}
                  fill={color}
                  opacity="0.85"
                />

                {/* Draw Trade markers if trigger was logged on this candle */}
                {c.isBuy && (
                  <circle
                    cx={c.x}
                    cy={c.yLow + 12}
                    r="4"
                    fill="#00E5FF"
                    id={`buy-mark-${i}`}
                    className="animate-ping"
                  />
                )}
                {c.isBuy && (
                  <polygon
                    points={`${c.x},${c.yLow + 8} ${c.x - 4},${c.yLow + 14} ${c.x + 4},${c.yLow + 14}`}
                    fill="#00E5FF"
                  />
                )}

                {c.isSell && (
                  <circle
                    cx={c.x}
                    cy={c.yHigh - 12}
                    r="4"
                    fill="#FF007F"
                    id={`sell-mark-${i}`}
                    className="animate-ping"
                  />
                )}
                {c.isSell && (
                  <polygon
                    points={`${c.x},${c.yHigh - 8} ${c.x - 4},${c.yHigh - 14} ${c.x + 4},${c.yHigh - 14}`}
                    fill="#FF007F"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Floating live badge status */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-dark-surface/90 border border-dark-border/80 px-2 py-0.5 rounded text-[10px] text-gray-400 font-mono select-none">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
          TICKS: {candles.length} SECS
        </div>
      </div>

      {/* PRICE ALERTS & THRESHOLD MANAGEMENT DASHBOARD PANEL */}
      <div className="mt-4 border-t border-dark-border/60 pt-4 grid grid-cols-1 md:grid-cols-12 gap-4">
        
        {/* Form panel to add custom price alert */}
        <div className="md:col-span-5 bg-[#05090d]/60 border border-dark-border/40 rounded-xl p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-dark-border/20">
            <span className="text-white text-[11px] font-bold tracking-wider flex items-center gap-1.5 uppercase">
              <Bell className="w-3.5 h-3.5 text-amber-500 animate-pulse" /> Add Price Alert
            </span>
            <button
              onClick={() => setIsMuted(m => !m)}
              className="text-[10px] text-gray-400 hover:text-white flex items-center gap-1 px-1.5 py-0.5 rounded bg-dark-bg border border-dark-border/80 cursor-pointer text-[10px]"
              title={isMuted ? "Unmute sound effects" : "Mute sound effects"}
            >
              {isMuted ? <VolumeX className="w-3 h-3 text-brand-pink" /> : <Volume2 className="w-3 h-3 text-brand-green" />}
              {isMuted ? "MUTED" : "SOUND: ON"}
            </button>
          </div>

          <form onSubmit={handleAddAlert} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Alert Price ($)</label>
                <div className="relative flex items-center bg-dark-bg border border-dark-border rounded px-2 text-xs">
                  <span className="text-gray-500 select-none mr-0.5">$</span>
                  <input
                    type="number"
                    step="0.0001"
                    className="bg-transparent border-none text-white outline-none w-full font-mono py-1.5"
                    placeholder="e.g. 153.50"
                    value={inputPrice}
                    onChange={(e) => setInputPrice(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Condition</label>
                <select
                  value={inputDirection}
                  onChange={(e) => setInputDirection(e.target.value as 'above' | 'below')}
                  className="bg-dark-bg border border-dark-border rounded px-2 py-1.5 text-xs text-white outline-none w-full focus:border-amber-500 font-mono cursor-pointer"
                >
                  <option value="above">Crosses Above (▲)</option>
                  <option value="below">Crosses Below (▼)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setInputPrice(currentPrice.toFixed(2))}
                className="text-[10px] bg-slate-800 hover:bg-slate-700 hover:text-white text-gray-300 border border-dark-border rounded px-2 py-1.5 transition-all font-mono font-medium flex-1 cursor-pointer"
              >
                Use Spot (${currentPrice.toFixed(2)})
              </button>
              
              <button
                type="submit"
                className="text-[10px] bg-amber-500 hover:bg-amber-400 hover:scale-[1.01] active:scale-[0.99] text-black font-extrabold rounded px-3 py-1.5 transition-all uppercase flex-1 flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3px]" /> Save Alert
              </button>
            </div>
          </form>
        </div>

        {/* List ledger of set threshold alerts */}
        <div className="md:col-span-7 bg-[#05090d]/60 border border-dark-border/40 rounded-xl p-3 flex flex-col">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-dark-border/20">
            <span className="text-white text-[11px] font-bold tracking-wider flex items-center gap-1.5 uppercase">
              <Sparkles className="w-3.5 h-3.5 text-brand-cyan" /> Threshold Ledger ({alerts.filter(a => a.symbol === symbol).length})
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={handleResetTriggeredAlerts}
                className="text-[9px] bg-slate-800 hover:bg-slate-700 hover:text-white text-gray-300 font-bold px-2 py-0.5 rounded border border-dark-border cursor-pointer transition-colors"
              >
                RESET TRIGS
              </button>
              <button
                onClick={handleClearAllSymbolAlerts}
                className="text-[9px] bg-brand-pink/10 hover:bg-brand-pink/20 hover:text-white text-brand-pink font-bold px-2 py-0.5 rounded border border-brand-pink/20 cursor-pointer transition-colors"
              >
                CLEAR ALL
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[110px] custom-scrollbar pr-1">
            {alerts.filter(a => a.symbol === symbol).length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-6 text-gray-500 font-sans text-[11px]">
                <Bell className="w-5 h-5 text-gray-600 mb-1 opacity-50" />
                <p>No price alerts setup on {symbol}.</p>
                <p className="text-[10px] text-gray-600 mt-0.5">Configure target thresholds above for live trigger check.</p>
              </div>
            ) : (
              <div className="space-y-1 font-mono text-[11px]">
                {alerts
                  .filter(a => a.symbol === symbol)
                  .map((alert) => (
                    <div
                      key={alert.id}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded border ${
                        alert.isTriggered
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                          : 'bg-dark-bg/60 text-gray-300 border-dark-border/60'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          alert.isTriggered 
                            ? 'bg-amber-500 animate-pulse' 
                            : 'bg-brand-green'
                        }`} />
                        <span className="font-bold text-gray-400">{alert.direction === 'above' ? '▲ ABOVE' : '▼ BELOW'}</span>
                        <span className="text-white font-extrabold">${alert.price.toFixed(2)}</span>
                        <span className="text-[9px] text-gray-500">at {alert.createdAt}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-bold uppercase tracking-wider ${alert.isTriggered ? 'text-amber-400' : 'text-gray-500'}`}>
                          {alert.isTriggered ? 'TRIGGERED' : 'MONITORING'}
                        </span>

                        <button
                          onClick={() => handleToggleAlertVisible(alert.id)}
                          className="text-gray-400 hover:text-white p-0.5 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                          title={alert.visible ? "Hide marker on chart" : "Display marker on chart"}
                        >
                          {alert.visible ? <Eye className="w-3.5 h-3.5 text-brand-cyan" /> : <EyeOff className="w-3.5 h-3.5 text-gray-500" />}
                        </button>

                        <button
                          onClick={() => handleDeleteAlert(alert.id)}
                          className="text-gray-500 hover:text-brand-pink p-0.5 hover:bg-[#ff007f0c] rounded transition-colors cursor-pointer"
                          title="Delete alert"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Footer statistics matching windows/android visual impact */}
      <div className="grid grid-cols-4 gap-2 mt-4 text-[11px] text-gray-500 border-t border-dark-border/30 pt-3">
        <div>
          SYMBOL: <span className="text-white font-semibold">{symbol}</span>
        </div>
        <div>
          VOLATILITY: <span className="text-brand-cyan font-semibold">HIGH (PRO)</span>
        </div>
        <div>
          TICK LATENCY: <span className="text-brand-green font-semibold">12ms</span>
        </div>
        <div className="text-right">
          STATUS: <span className="text-green-400 font-semibold uppercase">SECURE</span>
        </div>
      </div>
    </div>
  );
}
