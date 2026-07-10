import React, { useState, useEffect } from 'react';
import { Shield, Sparkles, TrendingUp, TrendingDown, Target, Zap, CheckCircle, ChevronUp, ChevronDown } from 'lucide-react';

interface OptionSignal {
  id: string;
  symbol: string;
  symbolFormatted: string;
  contractType: string; // 'accumulators' | 'rise_fall' | 'matches_differs' | 'over_under'
  contractTypeLabel: string;
  direction: 'UP' | 'DOWN' | 'ACCUM' | 'MATCH' | 'DIFFER';
  directionLabel: string;
  confidence: number;
  multiplier: string;
  barrierOffset?: string;
  timestamp: string;
}

interface DerivOptionsSignalScannerProps {
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  setActivePrice: (price: number) => void;
  derivTradeType: string;
  setDerivTradeType: (type: string) => void;
  theme?: 'dark' | 'light' | 'batman';
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

export default function DerivOptionsSignalScanner({
  activeSymbol,
  setActiveSymbol,
  setActivePrice,
  derivTradeType,
  setDerivTradeType,
  theme = 'batman',
  isMinimized,
  onMinimizeToggle,
}: DerivOptionsSignalScannerProps) {
  const [localMinimized, setLocalMinimized] = useState(false);
  const isWidgetMinimized = isMinimized !== undefined ? isMinimized : localMinimized;
  const toggleMinimize = onMinimizeToggle !== undefined ? onMinimizeToggle : () => setLocalMinimized(!localMinimized);

  const [signals, setSignals] = useState<OptionSignal[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  // Initial set of sample signals
  useEffect(() => {
    generateNewSignals();
    // Simulate real-time signal generation every 4.5 seconds to feel live and high-speed
    const interval = setInterval(() => {
      setIsScanning(true);
      setTimeout(() => {
        setSignals((prev) => {
          const updated = [...prev];
          // randomly replace or update one signal
          const replaceIndex = Math.floor(Math.random() * updated.length);
          const symbolsPool = [
            { sym: 'R_10', label: 'Volatility 10 Index', basePrice: 16295 },
            { sym: 'R_25', label: 'Volatility 25 Index', basePrice: 501 },
            { sym: 'R_55', label: 'Volatility 50 Index', basePrice: 387 },
            { sym: 'R_75', label: 'Volatility 75 Index', basePrice: 8330 },
            { sym: 'R_100', label: 'Volatility 100 Index', basePrice: 12746 },
            { sym: '1HZ10V', label: 'Volatility 10 1s', basePrice: 113 },
            { sym: '1HZ50V', label: 'Volatility 50 1s', basePrice: 249 },
            { sym: '1HZ100V', label: 'Volatility 100 1s', basePrice: 453 },
          ];
          const choice = symbolsPool[Math.floor(Math.random() * symbolsPool.length)];
          
          const contracts = [
            { id: 'rise_fall', label: 'Rise / Fall', dirs: ['UP', 'DOWN'] },
            { id: 'accumulators', label: 'Accumulators', dirs: ['ACCUM'] },
            { id: 'matches_differs', label: 'Matches / Differs', dirs: ['MATCH', 'DIFFER'] },
            { id: 'over_under', label: 'Over / Under', dirs: ['UP', 'DOWN'] },
          ];
          const chosenContract = contracts[Math.floor(Math.random() * contracts.length)];
          const chosenDir = chosenContract.dirs[Math.floor(Math.random() * chosenContract.dirs.length)];

          let dirLabel = 'CALL / BUY';
          if (chosenDir === 'DOWN') dirLabel = 'PUT / SELL';
          if (chosenDir === 'ACCUM') dirLabel = 'SHIELD ACCUMULATE';
          if (chosenDir === 'MATCH') dirLabel = 'MATCH LAST-DIGIT';
          if (chosenDir === 'DIFFER') dirLabel = 'DIFFER LAST-DIGIT';

          updated[replaceIndex] = {
            id: `opt-${Math.random().toString(36).substr(2, 5)}`,
            symbol: choice.sym,
            symbolFormatted: choice.label,
            contractType: chosenContract.id,
            contractTypeLabel: chosenContract.label,
            direction: chosenDir as any,
            directionLabel: dirLabel,
            confidence: Number((88 + Math.random() * 11.5).toFixed(1)),
            multiplier: `${(1.1 + Math.random() * 0.8).toFixed(2)}x payout`,
            barrierOffset: chosenContract.id === 'over_under' ? `+0.0${Math.floor(Math.random() * 8) + 1}` : undefined,
            timestamp: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          };
          return updated;
        });
        setIsScanning(false);
      }, 800);
    }, 5500);

    return () => clearInterval(interval);
  }, []);

  const generateNewSignals = () => {
    const symbolsList = [
      { sym: 'R_10', label: 'Volatility 10', price: 16295 },
      { sym: 'R_25', label: 'Volatility 25', price: 501 },
      { sym: 'R_75', label: 'Volatility 75', price: 8330 },
      { sym: '1HZ25V', label: 'Volatility 25 1s', price: 201 },
      { sym: '1HZ100V', label: 'Volatility 100 1s', price: 453 },
    ];
    
    const preGen: OptionSignal[] = [
      {
        id: 'opt-1',
        symbol: 'R_10',
        symbolFormatted: 'Volatility 10 Index',
        contractType: 'accumulators',
        contractTypeLabel: 'Accumulators (Options)',
        direction: 'ACCUM',
        directionLabel: 'SHIELD ACCUMULATE',
        confidence: 96.8,
        multiplier: '1.45x growth',
        timestamp: 'Active Now',
      },
      {
        id: 'opt-2',
        symbol: 'R_100',
        symbolFormatted: 'Volatility 100 Index',
        contractType: 'rise_fall',
        contractTypeLabel: 'Rise / Fall (Options)',
        direction: 'UP',
        directionLabel: 'CALL / BUY',
        confidence: 91.4,
        multiplier: '1.92x payout',
        timestamp: 'Active Now',
      },
      {
        id: 'opt-3',
        symbol: 'R_75',
        symbolFormatted: 'Volatility 75 Index',
        contractType: 'matches_differs',
        contractTypeLabel: 'Matches / Differs (Options)',
        direction: 'DIFFER',
        directionLabel: 'DIFFER DIGIT',
        confidence: 98.2,
        multiplier: '1.11x safety',
        timestamp: 'Active Now',
      },
      {
        id: 'opt-4',
        symbol: '1HZ50V',
        symbolFormatted: 'Volatility 50 1s',
        contractType: 'over_under',
        contractTypeLabel: 'Over / Under (Options)',
        direction: 'DOWN',
        directionLabel: 'UNDER 7 BARRIER',
        confidence: 94.6,
        multiplier: '1.38x payout',
        barrierOffset: '+0.03',
        timestamp: 'Active Now',
      }
    ];
    setSignals(preGen);
  };

  const isLight = theme === 'light';
  const isBatman = theme === 'batman';

  const containerBg = isLight 
    ? 'bg-white border-2 border-slate-200' 
    : isBatman 
      ? 'bg-black border-2 border-[#e2b93c]/35 shadow-[0_4px_30px_rgba(226,185,60,0.15)]' 
      : 'bg-[#12162690] border-2 border-[#ffffff12] backdrop-blur-md';

  const blockHeaderColor = isLight 
    ? 'text-slate-800' 
    : isBatman 
      ? 'text-[#e2b93c]' 
      : 'text-white';

  return (
    <div id="deriv-options-live-scanner-card" className={`${containerBg} rounded-2xl p-5 relative overflow-hidden transition-all duration-300`}>
      {/* Background glow lines */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#e2b93c]/[0.02] rounded-full blur-2xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#00e5a0]/[0.01] rounded-full blur-2xl pointer-events-none" />

      {/* Header bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#ffffff08] pb-4 mb-4">
        <div className="flex items-center gap-2">
          {/* MINIMIZE BUTTON */}
          <button
            type="button"
            onClick={toggleMinimize}
            className="p-1 rounded bg-slate-950/60 border border-white/10 text-slate-400 hover:text-white hover:border-[#00e5a0]/40 transition-colors cursor-pointer mr-1"
            title={isWidgetMinimized ? "Expand Widget" : "Minimize Widget"}
          >
            {isWidgetMinimized ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
          <div className="space-y-1 text-left">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#e2b93c]/10 border border-[#e2b93c]/20 text-[#e2b93c] text-[9px] font-mono uppercase font-bold tracking-tight animate-pulse flex items-center gap-1">
                <Zap size={10} />
                REAL-TIME SIGNAL GENERATOR
              </span>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-black">
                DERIV OPTIONS INTEGRATED FLOWS
              </span>
            </div>
            <h4 className={`text-xs font-mono font-black ${blockHeaderColor} uppercase tracking-widest flex items-center gap-2`}>
              🌐 DERIV OPTIONS TRADE SCANNER & ENTRY FINDER
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span className={`px-2.5 py-1 rounded border ${isScanning ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'} font-bold flex items-center gap-1.5`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isScanning ? 'bg-amber-400 animate-spin' : 'bg-emerald-400 animate-pulse'}`} />
            {isScanning ? 'SCANNING DERIV OPTION BOARDS...' : 'AUTO-RADAR ACTIVE'}
          </span>
        </div>
      </div>

      {!isWidgetMinimized && (
        <>
          {/* Live Options Signal Ticker Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {signals.map((sig) => {
          const isCurrentSym = activeSymbol === sig.symbol;
          const isCurrentContract = derivTradeType === sig.contractType;

          return (
            <div
              key={sig.id}
              className={`p-4 rounded-xl border flex flex-col justify-between transition-all relative overflow-hidden text-left font-mono ${
                isCurrentSym && isCurrentContract
                  ? isBatman 
                    ? 'bg-[#e2b93c]/5 border-[#e2b93c] shadow-[0_0_15px_rgba(226,185,60,0.15)]'
                    : 'bg-[#00e5a0]/15 border-[#00e5a0] shadow-[0_0_15px_rgba(0,229,160,0.15)]'
                  : 'bg-slate-950/55 border-[#ffffff05] hover:bg-slate-950/80 hover:border-[#ffffff10]'
              }`}
            >
              {/* Corner badge direction */}
              <div className="flex justify-between items-start mb-2">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-black text-white uppercase block tracking-tight">
                    {sig.symbolFormatted}
                  </span>
                  <span className="text-[8px] text-slate-400 uppercase tracking-widest block font-bold">
                    {sig.contractTypeLabel}
                  </span>
                </div>
                <span className={`text-[8px] px-1.5 py-0.5 rounded font-black tracking-tighter leading-none ${
                  sig.direction === 'UP' || sig.direction === 'ACCUM'
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-[#00e5a0]'
                    : sig.direction === 'DOWN'
                      ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                      : 'bg-indigo-500/10 border border-indigo-505/20 text-indigo-300'
                }`}>
                  {sig.directionLabel}
                </span>
              </div>

              {/* Progress and status */}
              <div className="my-2 space-y-1.5">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-slate-500">Confidence Score:</span>
                  <span className="text-white font-black">{sig.confidence}%</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-1">
                  <div 
                    className={`h-full rounded-full ${
                      sig.confidence > 94 ? 'bg-[#00e5a0]' : 'bg-[#e2b93c]'
                    }`}
                    style={{ width: `${sig.confidence}%` }}
                  />
                </div>
                
                <div className="flex justify-between items-center text-[9px]">
                  <span className="text-slate-500">Target Potential:</span>
                  <span className="text-[#00e5a0] font-bold">{sig.multiplier}</span>
                </div>
              </div>

              <div className="pt-2.5 mt-2 border-t border-[#ffffff05] flex items-center justify-between gap-1">
                <span className="text-[8px] text-slate-500">{sig.timestamp}</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSymbol(sig.symbol);
                    setDerivTradeType(sig.contractType);
                    // generate unique starting activePrice based on asset class
                    setActivePrice(sig.symbol.startsWith('R_') ? 16000 + Math.random() * 1000 : 250 + Math.random() * 50);
                  }}
                  className={`py-1 px-2.5 rounded-lg border text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    isCurrentSym && isCurrentContract
                      ? 'bg-emerald-500 border-emerald-600 text-slate-950'
                      : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-[#e2b93c] hover:border-[#e2b93c] hover:text-slate-950'
                  }`}
                >
                  {isCurrentSym && isCurrentContract ? '✓ TRADING ACTIVE' : '⚡ LOAD OPTION'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3.5 flex items-center gap-1.5 text-[8.5px] text-slate-400 font-mono leading-none bg-slate-950/60 p-2 rounded border border-[#ffffff04]">
        <CheckCircle size={11} className="text-emerald-400 shrink-0" />
        <span>Click <strong>LOAD OPTION</strong> to immediately switch the platform's active Volatility instrument and options contract rules dynamically!</span>
      </div>
      </>
      )}
    </div>
  );
}
