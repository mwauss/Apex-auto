import React, { memo } from 'react';
import { ShieldAlert } from 'lucide-react';

function StatusFooter() {
  return (
    <footer 
      id="status-bar-container" 
      className="bg-[#05070e] border-t border-[#ffffff0e] px-4 py-2.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-[9.5px] font-mono text-[#889dbe] select-none uppercase font-bold"
    >
      <div className="flex items-center gap-1.5 justify-center md:justify-start">
        <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-ping" />
        <span>Platform Core:</span>
        <span className="text-slate-300">Multi-engine Windows / Android Node.js</span>
      </div>

      <div className="flex items-center gap-1.5 justify-center md:justify-start">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
        <span>Watchdog:</span>
        <span className="text-slate-300">24H ARMED COUNTDOWN WATCHDOG (23:56:15)</span>
      </div>

      <div className="flex items-center gap-1.5 justify-center md:justify-start">
        <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-pulse" />
        <span>Execution State:</span>
        <span className="text-slate-300 font-extrabold text-[#00e5a0]">Armed High Precision</span>
      </div>

      <div className="flex items-center gap-1.5 justify-center lg:justify-end">
        <ShieldAlert size={12} className="text-[#00e5a0]" />
        <span>Titan Quantum Core:</span>
        <span className="text-slate-300">AES-256 Virtual Encryption Active // 200ms</span>
      </div>
    </footer>
  );
}

export default memo(StatusFooter);
