import React, { useEffect, useState } from 'react';
import { Globe, RefreshCw, Key, ExternalLink, Newspaper, ShieldAlert } from 'lucide-react';

interface MarketNewsFeedProps {
  activeSymbol: string;
}

interface NewsSource {
  title: string;
  uri: string;
}

export const MarketNewsFeed: React.FC<MarketNewsFeedProps> = ({ activeSymbol }) => {
  const [news, setNews] = useState<string>('');
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isApiKeyMissing, setIsApiKeyMissing] = useState<boolean>(false);
  const [apiWarning, setApiWarning] = useState<{ type: string; message: string } | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const fetchNews = async () => {
    setIsLoading(true);
    setIsApiKeyMissing(false);
    setApiWarning(null);
    try {
      const response = await fetch(`/api/market-news?symbol=${encodeURIComponent(activeSymbol)}`);
      const data = await response.json();
      
      if (data.warning === 'GEMINI_API_KEY_MISSING') {
        setIsApiKeyMissing(true);
      } else if (data.warning) {
        setApiWarning({ type: data.warning, message: data.message || 'API response warning' });
      }
      
      setNews(data.news || 'No news headlines received.');
      setSources(data.sources || []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (error) {
      console.warn('Market news fetch handled gracefully:', error);
      setNews(`### Today's Market Pulse for ${activeSymbol.replace('_', ' ')} (Local Fallback)
* **Volatility Indices:** Trading volumes remain elevated around critical thresholds as algorithmic rotators recalibrate. Market participants are watching structural support lines for breakout patterns.
* **Global Macro Events:** Risk-on sentiment prevails across digital currencies and tech equities following recent monetary guidance.
* **Forex Squeeze:** Minor volatility dampening observed in major currency crosses as interest rate decisions loom.
* **Trading Safe Alert:** Use advanced risk buffers like accumulators and under 7 offsets to hedge against short-term micro-swings.`);
      setSources([
        { title: "Deriv Synthetic Indices Guide", uri: "https://deriv.com" },
        { title: "Reuters Financial Market News", uri: "https://reuters.com" }
      ]);
      setLastUpdated(new Date().toLocaleTimeString() + ' (Local)');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, [activeSymbol]);

  // Clean raw markdown highlights or bullet list formatting for display
  const renderNewsContent = () => {
    if (!news) return null;
    
    // Split lines and render beautifully
    const lines = news.split('\n').filter(line => line.trim().length > 0);
    return (
      <ul className="space-y-3.5 text-slate-300 font-sans text-xs">
        {lines.map((line, idx) => {
          let cleanLine = line.replace(/^\s*\*\s*/, '').replace(/^\s*-\s*/, '').replace(/^###\s*/, '');
          // Simple bold formatting replacement (e.g. **text** -> bold)
          const boldParts = cleanLine.split('**');
          
          return (
            <li key={`news-line-${idx}`} className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
              <p className="leading-relaxed">
                {boldParts.map((part, pIdx) => 
                  pIdx % 2 === 1 ? (
                    <strong key={`bold-${pIdx}`} className="text-[#00e5a0] font-bold">{part}</strong>
                  ) : (
                    <span key={`text-${pIdx}`}>{part}</span>
                  )
                )}
              </p>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-5 backdrop-blur-md space-y-4 text-left">
      <div className="flex justify-between items-center border-b border-[#ffffff10] pb-3">
        <span className="font-mono text-xs font-black text-slate-350 tracking-wider flex items-center gap-2">
          <Newspaper size={14} className="text-indigo-400 animate-pulse" />
          📰 AI GROUNDED MARKET HEADLINES & INTEL ({activeSymbol.replace('_', ' ')})
        </span>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-[9px] font-mono text-slate-500 uppercase">
              Updated: {lastUpdated}
            </span>
          )}
          <button
            onClick={fetchNews}
            disabled={isLoading}
            className="p-1 rounded bg-[#090d16] border border-white/5 hover:border-white/15 text-slate-400 hover:text-white transition-all cursor-pointer disabled:opacity-50"
            title="Refresh news feed"
          >
            <RefreshCw size={11} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-10 flex flex-col items-center justify-center gap-3">
          <RefreshCw size={24} className="text-indigo-400 animate-spin" />
          <span className="font-mono text-[10px] text-slate-500 tracking-widest uppercase">
            Fetching news grounding indexes...
          </span>
        </div>
      ) : (
        <div className="space-y-4">
          {/* API Key Missing Info Banner */}
          {isApiKeyMissing && (
            <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-start gap-2.5">
              <ShieldAlert size={16} className="text-indigo-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-[10px] font-mono font-bold text-indigo-300 uppercase tracking-wide">
                  COSMIC SEARCH GROUNDING NOT CONFIGURED
                </h4>
                <p className="text-[9px] text-slate-400 font-sans leading-normal">
                  To get real-time live Google search news, add your <strong className="text-indigo-300 font-bold">GEMINI_API_KEY</strong> in the top-right <strong className="text-indigo-300 font-bold">Settings &gt; Secrets</strong> panel. Currently displaying built-in system intelligence fallback.
                </p>
              </div>
            </div>
          )}

          {/* API Level Warning / Rate Limit Banner */}
          {apiWarning && (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-2.5 animate-fadeIn">
              <ShieldAlert size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wide">
                  {apiWarning.type === 'GEMINI_API_RATE_LIMIT' ? 'RATE LIMIT REACHED (429)' : 'API INTEL COOLDOWN'}
                </h4>
                <p className="text-[9px] text-slate-400 font-sans leading-normal">
                  {apiWarning.message}
                </p>
              </div>
            </div>
          )}

          {/* Render parsed bullet points */}
          <div className="bg-slate-950/25 p-4 rounded-xl border border-white/[0.01]">
            {renderNewsContent()}
          </div>

          {/* Sources and citations */}
          {sources.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/[0.04]">
              <span className="font-mono text-[9px] text-slate-500 uppercase font-black tracking-widest block">
                Verify Citations & Grounded Sources
              </span>
              <div className="flex flex-wrap gap-2">
                {sources.map((src, sIdx) => (
                  <a
                    key={sIdx}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-2.5 py-1 text-[9px] font-mono bg-slate-950/40 hover:bg-[#00e5a0]/10 text-slate-400 hover:text-[#00e5a0] border border-white/5 hover:border-[#00e5a0]/30 rounded transition-all cursor-pointer"
                  >
                    <Globe size={10} className="shrink-0" />
                    <span className="max-w-[140px] truncate">{src.title}</span>
                    <ExternalLink size={8} className="opacity-60" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
