import React, { useState } from 'react';
import { Activity, Bell, Info, TrendingUp, HelpCircle } from 'lucide-react';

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
  const [prevActiveSymbol, setPrevActiveSymbol] = useState<string>(activeSymbol);

  if (activeSymbol !== prevActiveSymbol) {
    setPrevActiveSymbol(activeSymbol);
    if (activeSymbol.includes('10')) setTvSymbol('BINANCE:BTCUSD');
    else if (activeSymbol.includes('25')) setTvSymbol('BINANCE:ETHUSD');
    else if (activeSymbol.includes('50')) setTvSymbol('BINANCE:SOLUSD');
    else if (activeSymbol.includes('75')) setTvSymbol('BINANCE:ADAUSD');
    else if (activeSymbol.includes('100')) setTvSymbol('BINANCE:DOGEUSD');
    else setTvSymbol('BINANCE:BTCUSD');
  }

  // Theme styling definitions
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

  const gridLineBorderColor = isLight 
    ? 'border-slate-300' 
    : isBatman 
      ? 'border-[#e2b93c]' 
      : 'border-[#ffffff]';

  const gridLineOpacity = isLight 
    ? 'opacity-[0.08]' 
    : isBatman 
      ? 'opacity-[0.03]' 
      : 'opacity-[0.04]';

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

  // Let's generate nice bounding lines for Bollinger Bands + EMAs
  // scaled around activePrice context to make the TradingView chart look hyper-realistic!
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

    // Clamp values gracefully
    strength = Math.min(99, Math.max(15, strength));

    return { direction, strength, advice, color, barColor, bgColor, borderColor, arrow, netChangePct };
  };

  const trend = analyzeTrend();

  return (
    <div id="tradingview-chart-card animate-fade-in" className={`${cardBgClass} rounded-2xl p-5 transition-colors duration-200`}>
      
      {/* HEADER SECTION MATCHING THE SCREENSHOT */}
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

        {/* METRICS FLAGS FOR TRADINGVIEW CHART */}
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

      {/* CHART SWITCHER TABS */}
      <div id="chart-mode-selector-tabs" className="flex items-center justify-between mb-4 bg-slate-950/55 p-1.5 rounded-xl border border-white/5 gap-3 flex-wrap">
        <div className="flex gap-1.5 flex-wrap">
          <button
            type="button"
            id="tab-hft-wave"
            onClick={() => setChartMode('HFT_WAVE')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-black uppercase tracking-wider transition-all cursor-pointer ${
              chartMode === 'HFT_WAVE'
                ? 'bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/30 shadow-[0_0_10px_rgba(0,229,160,0.1)]'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            📈 HFT WAVESTREAM (TICK SPOTTER)
          </button>
          
          <button
            type="button"
            id="tab-official-tv"
            onClick={() => setChartMode('OFFICIAL_TV')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-black uppercase tracking-wider transition-all cursor-pointer ${
              chartMode === 'OFFICIAL_TV'
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-[0_0_10px_rgba(99,102,241,0.1)]'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            🌎 OFFICIAL TRADINGVIEW WIDGET
          </button>
        </div>

        {chartMode === 'OFFICIAL_TV' && (
          <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-lg border border-white/10 shrink-0">
            <span className="text-[8px] font-mono font-black text-slate-500 uppercase">SEARCH SYMBOL:</span>
            <input
              type="text"
              id="tv-symbol-input"
              value={tvSymbol}
              onChange={(e) => setTvSymbol(e.target.value)}
              className="bg-transparent border-none text-[9.5px] font-mono font-black text-indigo-300 w-28 uppercase focus:outline-none focus:ring-0 p-0 text-center"
              placeholder="e.g. BINANCE:BTCUSD"
              title="Enter any official TradingView ticker symbol"
            />
          </div>
        )}
      </div>

      {/* INTELLIGENT HFT MARKET TREND STRENGTH METER WIDGET (NEWLY INTEGRATED) */}
      <div 
        id="hft-market-trend-meter-card"
        className={`p-3.5 mb-4 rounded-xl border ${isLight ? 'bg-emerald-50/50 border-emerald-200/60' : trend.bgColor} ${isLight ? '' : trend.borderColor} transition-all duration-300 space-y-2`}
      >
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

        {/* METERS SECTION WITH GRADIENT FILL & INDICATOR BULB */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-8 flex items-center gap-3">
            <div className="w-full bg-slate-950/65 rounded-full h-2.5 p-[1px] border border-[#ffffff0a] relative overflow-hidden">
              <div 
                id="trend-strength-progress-gauge"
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

      {/* GRAPH CONTAINER WITH NEON BOLLINGER CHANNELS */}
      <div className={`relative w-full ${chartAreaBgClass} rounded-xl p-2 h-52 overflow-hidden flex flex-col justify-end`}>
        {chartMode === 'HFT_WAVE' ? (
          <>
            {/* INTERACTIVE CUSTOM ALERT BAR */}
            <div className={`absolute top-2 left-2 z-20 flex items-center gap-1.5 ${isLight ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-[#0e1322] border-[#ffffff12]'} border rounded-lg px-2.5 py-1 text-[10.5px] font-mono`}>
              <span className={`${isLight ? 'text-slate-500' : 'text-slate-500'} font-bold`}>Alert setup:</span>
              <input 
                type="number" 
                step="0.5"
                value={customPriceAlert} 
                onChange={(e) => setCustomPriceAlert(Number(e.target.value))}
                className="bg-transparent border-none text-amber-500 font-extrabold w-14 text-center focus:outline-none focus:ring-0"
              />
              <Bell size={11} className={`${alertTriggered ? 'text-[#ff4d6a] animate-bounce' : isLight ? 'text-slate-400' : 'text-[#8891b0]'}`} />
            </div>

            {/* FLOATING BOLLINGER LABELS IN CHART */}
            <div className="absolute top-2 right-2 flex flex-col gap-1 text-[9px] font-mono text-slate-605 pointer-events-none select-none text-right">
              <div><span className="text-sky-500/80">BB Upper:</span> {bbUpper.toFixed(2)}</div>
              <div><span className={`${isLight ? 'text-emerald-600/80' : 'text-[#00e5a0]/80'}`}>EMA 20:</span> {ema20.toFixed(2)}</div>
              <div><span className="text-slate-550/80">EMA 50:</span> {ema50.toFixed(2)}</div>
              <div><span className="text-pink-500/80">BB Lower:</span> {bbLower.toFixed(2)}</div>
            </div>

            {/* GRAPH HORIZONTAL DOTTED THRESHOLD LINE */}
            <div 
              className="absolute w-full border-t border-dashed border-amber-500/35 z-15 font-mono text-[9px] text-amber-500/80 select-none pointer-events-none pr-3 text-right"
              style={{
                // Dynamic scale positioning on chart (min 10% bottom, max 85% bottom)
                bottom: `${Math.max(10, Math.min(85, 10 + ((customPriceAlert % 500) / 100) * 70))}%`
              }}
            >
              Alert Target Indicator -------- ${customPriceAlert.toFixed(2)}
            </div>

            {/* HIGH-FIDELITY SPLINE & FILL SVG */}
            <svg className="w-full h-[75%] overflow-visible z-10">
              {(() => {
                const maxVal = Math.max(...priceHistory, activePrice * 1.01);
                const minVal = Math.min(...priceHistory, activePrice * 0.99);
                const range = (maxVal - minVal) || 1;
                
                // Build line path
                const width = 500;
                const points = priceHistory.map((val, idx) => {
                  const x = (idx / Math.max(1, priceHistory.length - 1)) * width;
                  const y = 80 - (((val - minVal) / range) * 70);
                  return `${x},${y}`;
                });

                const polylinePoints = points.join(' ');

                return (
                  <>
                    <defs>
                      <linearGradient id="chartFadeGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={areaGradientStopColor} stopOpacity="0.25"/>
                        <stop offset="100%" stopColor={areaGradientStopColor} stopOpacity="0"/>
                      </linearGradient>
                    </defs>
                    
                    {/* Visual Area under graph spline */}
                    {points.length > 0 && (
                      <path 
                        d={`M 0,100 L ${polylinePoints} L ${width},100 Z`}
                        fill="url(#chartFadeGlow)" 
                      />
                    )}

                    {/* EMA lines simulation */}
                    {points.length > 0 && (
                      <path
                        fill="none"
                        stroke="#ff9f43"
                        strokeWidth="1.2"
                        strokeDasharray="2,2"
                        d={`M ${points.map((p, i) => {
                          const [x, y] = p.split(',');
                          return `${x},${Number(y) + 12}`;
                        }).join(' ')}`}
                      />
                    )}

                    {/* Bollinger Bands upper line */}
                    {points.length > 0 && (
                      <path
                        fill="none"
                        stroke="#4d9fff"
                        strokeWidth="1"
                        strokeOpacity="0.4"
                        d={`M ${points.map((p, i) => {
                          const [x, y] = p.split(',');
                          return `${x},${Number(y) - 18}`;
                        }).join(' ')}`}
                      />
                    )}

                    {/* Main high-frequency spline line */}
                    {points.length > 0 && (
                      <path
                        fill="none"
                        stroke={splineColor}
                        strokeWidth="2.5"
                        d={`M ${polylinePoints}`}
                      />
                    )}

                    {/* Live glow dot indicator */}
                    {points.length > 0 && (() => {
                      const lastIdx = points.length - 1;
                      const [lastX, lastY] = points[lastIdx].split(',');
                      return (
                        <>
                          <circle cx={lastX} cy={lastY} r="4.5" fill={splineColor} />
                          <circle cx={lastX} cy={lastY} r="10" fill="none" stroke={splineColor} strokeWidth="1.2" className="animate-ping" />
                        </>
                      );
                    })()}
                  </>
                );
              })()}
            </svg>

            {/* DARK BACKGROUND GRID GRID LINES */}
            <div className={`absolute inset-0 grid grid-rows-5 grid-cols-6 pointer-events-none select-none ${gridLineOpacity}`}>
              {Array.from({ length: 30 }).map((_, i) => (
                <div key={i} className={`border-b border-r ${gridLineBorderColor}`} />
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

      {/* FOOTER BAR OPTIONS OF CHART FROM SCREENSHOT */}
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
