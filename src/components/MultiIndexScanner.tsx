import React, { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, ChevronUp, ChevronDown } from 'lucide-react';

interface IndexTicker {
  sym: string;
  name: string;
  price: number;
  change: number;
  isUp: boolean;
  tag: string;
  color: string;
}

interface MultiIndexScannerProps {
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  setActivePrice: (price: number) => void;
  isMinimized?: boolean;
  onMinimizeToggle?: () => void;
}

export default function MultiIndexScanner({
  activeSymbol,
  setActiveSymbol,
  setActivePrice,
  isMinimized,
  onMinimizeToggle,
}: MultiIndexScannerProps) {
  const [localMinimized, setLocalMinimized] = useState(false);
  const isWidgetMinimized = isMinimized !== undefined ? isMinimized : localMinimized;
  const toggleMinimize = onMinimizeToggle !== undefined ? onMinimizeToggle : () => setLocalMinimized(!localMinimized);

  const [tickers, setTickers] = useState<IndexTicker[]>([
    { sym: 'R_10', name: 'R 10 (Volatility 10 Index)', price: 16295.92, change: 19.8, isUp: true, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: 'R_25', name: 'R 25 (Volatility 25 Index)', price: 501.30, change: 4.5, isUp: true, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: 'R_50', name: 'R 50 (Volatility 50 Index)', price: 387.34, change: -12.1, isUp: false, tag: 'NO SPIKES', color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/20' },
    { sym: 'R_75', name: 'R 75 (Volatility 75 Index)', price: 8330.30, change: -24.4, isUp: false, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: 'R_100', name: 'R 100 (Volatility 100 Index)', price: 12746.47, change: 10.4, isUp: true, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: 'R_150', name: 'R 150 (Volatility 150 Index)', price: 14189.26, change: -18.7, isUp: false, tag: 'BARON OVR', color: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
    { sym: 'R_250', name: 'R 250 (Volatility 250 Index)', price: 20626.90, change: 45.2, isUp: true, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: '1HZ10V', name: '1HZ10V (Volatility 10 1s)', price: 113.90, change: 1.2, isUp: true, tag: 'NO SPIKES', color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/20' },
    { sym: '1HZ25V', name: '1HZ25V (Volatility 25 1s)', price: 201.79, change: -3.4, isUp: false, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: '1HZ50V', name: '1HZ50V (Volatility 50 1s)', price: 249.15, change: 1.1, isUp: true, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: '1HZ75V', name: '1HZ75V (Volatility 75 1s)', price: 356.81, change: -5.8, isUp: false, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: '1HZ100V', name: '1HZ100V (Volatility 100 1s)', price: 453.50, change: 15.6, isUp: true, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: '1HZ150V', name: '1HZ150V (Volatility 150 1s)', price: 675.80, change: -2.3, isUp: false, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: '1HZ250V', name: '1HZ250V (Volatility 250 1s)', price: 923.51, change: 8.9, isUp: true, tag: 'BARON OVR', color: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
    { sym: '2HZ10V', name: '2HZ10V (Volatility 10 2s)', price: 1261.74, change: -10.2, isUp: false, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' },
    { sym: '2HZ25V', name: '2HZ25V (Volatility 25 2s)', price: 1421.25, change: 22.1, isUp: true, tag: 'BARON OVR', color: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
    { sym: '2HZ50V', name: '2HZ50V (Volatility 50 2s)', price: 2173.50, change: -1.4, isUp: false, tag: 'DERIV ANA', color: 'bg-[#00e5a0]/15 text-[#00e5a0] border-[#00e5a0]/20' }
  ]);

  // High frequency simulation of live continuous scanning prices!
  useEffect(() => {
    const interval = setInterval(() => {
      setTickers(prevTickers => {
        return prevTickers.map(ticker => {
          const shift = (Math.random() - 0.5) * (ticker.price * 0.002);
          const newPrice = Number((ticker.price + shift).toFixed(2));
          const changePct = Number((ticker.change + (Math.random() - 0.5) * 1.5).toFixed(1));
          const isUp = shift >= 0;

          return {
            ...ticker,
            price: newPrice,
            change: changePct,
            isUp
          };
        });
      });
    }, 1300);

    return () => clearInterval(interval);
  }, []);

  return (
    <div id="multi-index-scanner shadow-lg" className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md">
      
      {/* HEADER BAR */}
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#ffffff12]">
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
          <div className="flex items-center gap-1.5 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00e5a0] animate-ping" />
            <h3 className="font-mono text-xs text-[#889dbe] uppercase tracking-widest">
              MULTI-INDEX SYNTHETIC VOLATILITY SCANNER (Continuous Scan)
            </h3>
          </div>
        </div>
        <span className="text-[10px] bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/20 px-2 py-0.5 rounded font-mono font-bold">
          SHOWING 17 MARKETS
        </span>
      </div>

      {!isWidgetMinimized && (
        <>
          {/* HORIZONTAL WRAPPED SCROLLING GRID OF ASSETS FROM FILE PRESETS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3 max-h-60 overflow-y-auto pr-1">
        {tickers.map((ticker) => {
          const isActive = ticker.sym === activeSymbol;
          return (
            <div 
              key={ticker.sym}
              onClick={() => {
                setActiveSymbol(ticker.sym);
                setActivePrice(ticker.price);
              }}
              className={`p-3 rounded-xl border transition-all duration-300 cursor-pointer select-none relative group ${
                isActive 
                  ? 'border-[#00e5a0]/60 bg-[#00e5a0]/5 shadow-md shadow-[#00e5a0]/10' 
                  : 'border-[#ffffff09] bg-[#0c0f1b] hover:border-[#ffffff1a] hover:bg-[#12162a]'
              }`}
            >
              {/* Hot indicator glow dot */}
              <span className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${ticker.isUp ? 'bg-[#00e5a0]' : 'bg-rose-500'}`} />

              <div className="font-mono text-[10.5px] font-black text-slate-100 flex items-center gap-1">
                <span className="text-slate-300">{ticker.sym.replace('_', ' ')}</span>
              </div>
              <div className="text-[9px] text-[#8891b0] truncate leading-tight my-1">
                {ticker.name.split(' (')[0]}
              </div>
              
              <div className="font-mono text-[11px] font-black tracking-tight text-white mt-1.5">
                ${ticker.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>

              {/* Tag and Change Badge */}
              <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#ffffff05]">
                <span className={`text-[8.5px] font-bold px-1 py-0.5 rounded-md border leading-none ${ticker.color}`}>
                  {ticker.tag}
                </span>

                <span className={`inline-flex items-center gap-0.5 text-[9px] font-mono font-bold leading-none ${
                  ticker.isUp ? 'text-[#00e5a0]' : 'text-rose-400'
                }`}>
                  {ticker.isUp ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                  {ticker.change > 0 ? `+${ticker.change}%` : `${ticker.change}%`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      </>
      )}

    </div>
  );
}
