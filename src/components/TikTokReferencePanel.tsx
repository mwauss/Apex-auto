import React from 'react';
import { TikTokReference } from '../types';
import { Link2, Sparkles, TrendingUp, HelpCircle, ExternalLink } from 'lucide-react';

interface TikTokReferencePanelProps {
  references: TikTokReference[];
  selectedReferenceId: string | null;
  onSelectReference: (id: string) => void;
}

export default function TikTokReferencePanel({
  references,
  selectedReferenceId,
  onSelectReference,
}: TikTokReferencePanelProps) {
  // Map ids to custom signal boost descriptions
  const getBoostDescription = (category: string) => {
    switch (category) {
      case 'Arbitrage Tutorial':
        return '+12% Algorithmic Arbitrage Spread Yield';
      case 'Risk Settings':
        return '+15% Crash Prevention Buffer Rating';
      case 'High-Speed Grid':
        return '-22ms Suppressed Thread Latency Latch';
      default:
        return '+10% Speed & Efficiency Execution Boost';
    }
  };

  return (
    <div id="tiktok-signals-panel" className="bg-dark-surface border border-dark-border/60 rounded-xl p-5 relative overflow-hidden flex flex-col justify-between">
      {/* Glow highlight */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-brand-cyan/5 blur-2xl rounded-full pointer-events-none" />

      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-400 font-mono text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-brand-cyan animate-pulse" /> Linked Strategy Signal Feeds
          </span>
          <span className="text-[9px] bg-brand-cyan/15 text-brand-cyan px-2 py-0.5 rounded font-mono border border-brand-cyan/30">
            TikTok Community Core
          </span>
        </div>

        <p className="text-xs text-gray-400 mb-3 font-mono leading-relaxed">
          Select an imported social media strategy link below. Activating a signal injection alters the neural network weights, granting custom performance boosters to your active bot simulation.
        </p>

        {/* References List */}
        <div className="space-y-2.5 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
          {references.map((ref) => {
            const isSelected = ref.id === selectedReferenceId;
            return (
              <div
                key={ref.id}
                id={`signal-feed-card-${ref.id}`}
                onClick={() => onSelectReference(ref.id)}
                className={`group p-2.5 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between font-mono ${
                  isSelected
                    ? 'bg-brand-cyan/10 border-brand-cyan/60 shadow-[0_0_8px_rgba(0,229,255,0.25)]'
                    : 'bg-[#05090d]/60 border-dark-border hover:border-gray-600 hover:bg-dark-bg/40'
                }`}
              >
                <div className="space-y-1 flex-1 min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-brand-cyan animate-pulse' : 'bg-gray-600'
                    }`} />
                    <h4 className="text-white text-xs font-bold truncate tracking-tight">
                      {ref.title}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="text-brand-cyan/80 bg-brand-cyan/5 px-1 py-0.2 rounded border border-brand-cyan/20">
                      {ref.category}
                    </span>
                    <span className="text-gray-500 font-semibold truncate hover:text-gray-300 flex items-center gap-0.5">
                      {getBoostDescription(ref.category)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isSelected && (
                    <span className="text-[10px] bg-brand-green/10 text-brand-green border border-brand-green/30 px-1 py-0.5 rounded font-extrabold flex items-center gap-0.5 animate-pulse">
                      <Sparkles className="w-2.5 h-2.5" /> ACTIVE BOOST
                    </span>
                  )}
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-gray-500 hover:text-brand-cyan p-1 rounded hover:bg-dark-border"
                    title="Open Strategy Source Video"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* active signal status banner */}
      <div className="mt-4 pt-3 border-t border-dark-border/40 text-[10px] text-gray-500 font-mono flex items-center justify-between">
        <span>INJECTED SIGNAL:</span>
        <span className="text-white font-bold uppercase truncate max-w-[170px]">
          {selectedReferenceId 
            ? references.find(r => r.id === selectedReferenceId)?.title 
            : 'No community signal selected'}
        </span>
      </div>
    </div>
  );
}
