import React, { memo } from 'react';
import { 
  Flame, Radio, Activity, Database, Sliders, Cpu, Code, ChevronRight, Lock, Zap, Sun, Moon, Crown,
  TrendingUp, LayoutDashboard, Clock, User, Globe, Settings, ArrowUpDown, BarChart2, Camera, BookOpen, Columns, Wallet, ArrowDownLeft, ArrowUpRight
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  derivAuthorized: boolean;
  websocketActive?: boolean;
  accountMode?: string;
  superOverdrive: boolean;
  journalsCount: number;
  theme: 'dark' | 'light' | 'batman';
  setTheme: (theme: 'dark' | 'light' | 'batman') => void;
  isCollapsed?: boolean;
  setIsCollapsed?: (collapsed: boolean) => void;
  isPremium?: boolean;
  activeContractId?: number | null;
  onOpenCashier?: () => void;
}

function Sidebar({
  activeTab,
  setActiveTab,
  derivAuthorized,
  websocketActive = false,
  accountMode = 'demo',
  superOverdrive,
  journalsCount,
  theme,
  setTheme,
  isCollapsed = false,
  setIsCollapsed,
  isPremium = false,
  activeContractId = null,
  onOpenCashier,
}: SidebarProps) {
  const handleNavClick = (tab: string) => {
    setActiveTab(tab);
    if (setIsCollapsed && typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsCollapsed(true);
    }
  };

  return (
    <>
      {/* MOBILE OVERLAY BACKDROP */}
      {!isCollapsed && (
        <div 
          id="sidebar-mobile-backdrop"
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs z-[45] lg:hidden cursor-pointer transition-opacity duration-300 animate-fade-in"
          onClick={() => setIsCollapsed?.(true)}
        />
      )}

      <aside 
        id="sidebar-container" 
        className={`fixed inset-y-0 left-0 z-50 w-72 lg:static lg:w-66 bg-[#090d16] border-r border-[#ffffff0e] flex flex-col shrink-0 select-none transition-all duration-300 ease-in-out ${
          isCollapsed 
            ? '-translate-x-full lg:hidden lg:w-0' 
            : 'translate-x-0'
        }`}
      >
      
      {/* BRANDING SECTION */}
      <div id="brand-header" className="p-5 border-b border-[#ffffff0e] flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#00e5a0] to-[#00b87a] flex items-center justify-center text-[#05070e] font-black tracking-tighter shadow-lg shadow-[#00e5a0]/15">
          <Flame size={20} className="animate-pulse text-slate-950" />
        </div>
        <div>
          <div className="font-bold text-slate-50 tracking-wider text-sm font-mono flex items-center gap-1 leading-none">
            TITAN <span className="text-[#00e5a0] font-black font-sans">PRO</span>
            <span className="text-[9px] bg-[#00e5a0]/10 text-[#00e5a0] border border-[#00e5a0]/20 px-1 py-0.5 rounded ml-1 font-mono font-bold">V4.0</span>
          </div>
          <span className="text-[9px] text-[#889dbe] tracking-widest uppercase block mt-1 font-mono font-bold">QUANTUM CORE</span>
        </div>
      </div>

      {/* SIMULATOR STATUS CONTAINER */}
      <div id="simulator-status-card" className="p-4 mx-3 my-4 rounded-xl bg-[#0e1322] border border-[#ffffff09] space-y-3">
        <div className="flex justify-between items-center">
          {derivAuthorized && websocketActive ? (
            <span className="text-[10px] font-bold text-[#00e5a0] font-mono tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-ping inline-block" />
              ● DERIV LIVE ACTIVE
            </span>
          ) : derivAuthorized ? (
            <span className="text-[10px] font-bold text-amber-400 font-mono tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded bg-amber-400 animate-pulse inline-block" />
              ● SANDBOX SIMULATOR
            </span>
          ) : (
            <span className="text-[10px] font-bold text-rose-400 font-mono tracking-wider">● SIMULATOR IDLE</span>
          )}
          <span className="text-[10px] font-bold text-[#8891b0] font-mono bg-emerald-500/10 px-1.5 py-0.5 rounded">⚡ {derivAuthorized && websocketActive ? '45ms' : '240ms'}</span>
        </div>
        <p className="text-[10px] text-[#8891b0] font-mono leading-relaxed">
          {derivAuthorized && websocketActive 
            ? `Production HFT node synchronized (${accountMode.toUpperCase()}). Executing algorithmic cycle entries on active Deriv index.`
            : "Sandbox mode active. Generating high-fidelity synthetic volatility index trades..."}
        </p>
        <div className="flex justify-between items-center pt-1 border-t border-[#ffffff05]">
          <span className="text-[10px] font-bold text-[#8891b0] font-mono uppercase tracking-wider">Slippage Shield:</span>
          <span className="text-[10px] bg-[#00e5a0]/10 text-[#00e5a0] border border-[#00e5a0]/20 px-1.5 py-0.5 rounded font-mono font-bold uppercase">🛡️ Active</span>
        </div>
      </div>

      {/* HIGH-CONTRAST ACCESSIBILITY THEME SELECTOR CARD */}
      <div id="theme-toggle-box" className="px-3 pb-3">
        <button 
          id="btn-toggle-theme"
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : theme === 'light' ? 'batman' : 'dark')}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all border border-[#ffffff0e] bg-[#0e1322] hover:bg-slate-900 text-slate-350 hover:text-white cursor-pointer group"
        >
          <div className="flex items-center gap-2">
            {theme === 'light' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                <span className="tracking-wide">SILENT LIGHT</span>
              </>
            ) : theme === 'batman' ? (
              <>
                <Zap className="w-3.5 h-3.5 text-[#e2b93c] group-hover:scale-110 transition-transform animate-pulse" />
                <span className="tracking-wide text-[#e2b93c]">GOTHAM BATMAN</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-400 group-hover:scale-110 transition-transform" />
                <span className="tracking-wide">DARK SENTINEL</span>
              </>
            )}
          </div>
          <span className="text-[8.5px] px-2 py-0.5 rounded font-black font-sans uppercase bg-slate-850 text-slate-400 group-hover:text-[#e2b93c]">
            {theme}
          </span>
        </button>
      </div>

      {/* NAVIGATION MENU */}
      <nav id="sidebar-navigation" className="flex-1 px-3 py-1 space-y-4 font-sans overflow-y-auto">
        <div className="space-y-1">
          <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest block px-3 mb-1.5">CORE NAVIGATION</span>
          
          <button 
            id="btn-nav-cashier"
            onClick={() => {
              if (onOpenCashier) onOpenCashier();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/30 text-[#00e5a0] hover:border-emerald-400 hover:brightness-110 my-1 shadow-md"
          >
            <div className="flex items-center gap-2.5">
              <Wallet size={16} className="text-[#00e5a0] animate-pulse" />
              <span>DERIV CASHIER</span>
            </div>
            <span className="text-[9px] bg-[#00e5a0] text-slate-950 font-black px-1.5 py-0.5 rounded font-mono uppercase">
              DEPOSIT / WITHDRAW
            </span>
          </button>

          <button 
            id="btn-nav-markets"
            onClick={() => handleNavClick('markets')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'markets' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Globe size={16} />
              <span>MARKETS</span>
            </div>
            <span className="text-[9px] bg-indigo-500/10 text-indigo-400 font-mono font-bold px-1.5 py-0.5 rounded">WATCH</span>
          </button>

          <button 
            id="btn-nav-cockpit"
            onClick={() => handleNavClick('cockpit')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'cockpit' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard size={16} />
              <span>DASHBOARD / PORTFOLIO</span>
            </div>
            <span className="text-[9px] bg-[#00e5a0]/20 text-[#00e5a0] font-mono font-bold px-1.5 py-0.5 rounded">LIVE</span>
          </button>

          <button 
            id="btn-nav-split-analysis"
            onClick={() => handleNavClick('split-analysis')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'split-analysis' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Columns size={16} className="text-[#00e5a0]" />
              <span>SPLIT ANALYSIS DOCK</span>
            </div>
            <span className="text-[9px] bg-indigo-500/20 text-indigo-300 font-mono font-bold px-1.5 py-0.5 rounded animate-pulse">DERIV</span>
          </button>

          <button 
            id="btn-nav-positions"
            onClick={() => handleNavClick('positions')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'positions' 
                ? 'bg-rose-500/10 text-rose-400 border-l-2 border-rose-400' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Activity size={16} className={activeContractId ? "text-rose-400 animate-pulse" : "text-[#8891b0]"} />
              <span>ACTIVE POSITIONS</span>
            </div>
            {activeContractId ? (
              <span className="text-[9px] bg-rose-500/20 text-rose-400 font-mono font-bold px-1.5 py-0.5 rounded animate-pulse">1 LIVE</span>
            ) : (
              <span className="text-[9px] bg-slate-800 text-slate-500 font-mono font-bold px-1.5 py-0.5 rounded">0</span>
            )}
          </button>

          <button 
            id="btn-nav-trade"
            onClick={() => handleNavClick('trade')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'trade' 
                ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ArrowUpDown size={16} className="text-emerald-400" />
              <span>RAPID TRADE</span>
            </div>
            <span className="text-[9px] bg-emerald-500/20 text-emerald-400 font-mono font-bold px-1.5 py-0.5 rounded animate-pulse">EXEC</span>
          </button>

          <button 
            id="btn-nav-chart-analysis"
            onClick={() => handleNavClick('chart-analysis')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'chart-analysis' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Camera size={16} className="text-[#00e5a0]" />
              <span>AI CHART VISION</span>
            </div>
            <span className="text-[8px] bg-[#00e5a0]/20 text-[#00e5a0] font-mono font-bold px-1.5 py-0.5 rounded animate-pulse">NEW</span>
          </button>

          <button 
            id="btn-nav-journal"
            onClick={() => handleNavClick('journal')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'journal' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Clock size={16} />
              <span>ORDERS / ACTIVITY</span>
            </div>
            <span className="text-[10px] bg-slate-800 text-slate-400 font-mono font-bold px-1.5 py-0.5 rounded">{journalsCount}</span>
          </button>

          <button 
            id="btn-nav-auth"
            onClick={() => handleNavClick('auth')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'auth' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <User size={16} />
              <span>PROFILE / SETTINGS</span>
            </div>
            <span className="text-[8px] border border-emerald-500/30 text-emerald-400 font-mono font-bold px-1.5 py-0.5 rounded">🛡️ SECURE</span>
          </button>
        </div>

        <div className="space-y-1 pt-3 border-t border-[#ffffff05]">
          <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest block px-3 mb-1.5">ADVANCED SYSTEM TOOLS</span>

          <button 
            id="btn-nav-premium"
            onClick={() => handleNavClick('premium')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'premium' 
                ? 'bg-[#e2b93c]/15 text-[#e2b93c] border-l-2 border-[#e2b93c]' 
                : 'text-amber-500 hover:bg-[#ffffff05] hover:text-[#e2b93c]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Crown size={14} className={isPremium ? "text-[#e2b93c]" : "text-amber-400"} />
              <span>TITAN VIP ANALYSER</span>
            </div>
          </button>

          <button 
            id="btn-nav-diagnostics"
            onClick={() => handleNavClick('diagnostics')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'diagnostics' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Cpu size={14} />
              <span>DIAGNOSTICS HUB</span>
            </div>
          </button>

          <button 
            id="btn-nav-expert"
            onClick={() => handleNavClick('expert')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'expert' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Code size={14} />
              <span>EXPERT RULES BUILDER</span>
            </div>
          </button>

          <button 
            id="btn-nav-analyzer"
            onClick={() => handleNavClick('analyzer')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'analyzer' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2">
              <BarChart2 size={14} className="text-[#00e5a0]" />
              <span>📊 STRATEGY ANALYZER</span>
            </div>
          </button>

          <button 
            id="btn-nav-backtester"
            onClick={() => handleNavClick('backtester')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'backtester' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Database size={14} className="text-[#00e5a0]" />
              <span>SQLITE BACKTESTER</span>
            </div>
          </button>

          <button 
            id="btn-nav-nexus-trade"
            onClick={() => handleNavClick('nexus-trade')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'nexus-trade' 
                ? 'bg-[#00e5a0]/10 text-[#00e5a0] border-l-2 border-[#00e5a0]' 
                : 'text-[#8891b0] hover:bg-[#ffffff05] hover:text-[#e8eaf2]'
            }`}
          >
            <div className="flex items-center gap-2">
              <BookOpen size={14} className="text-[#00e5a0]" />
              <span>NEXUS-TRADE COGNITION</span>
            </div>
            <span className="text-[9px] bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/25 font-mono px-1.5 py-0.5 rounded font-bold uppercase animate-pulse">AI</span>
          </button>
        </div>
      </nav>

      {/* LOWER STATUS INFO FROM SCREENSHOT */}
      <div id="sidebar-telemetry-footer" className="p-4 border-t border-[#ffffff0e] space-y-3 mt-auto">
        <div className="flex items-center gap-2 text-[10px] font-mono text-[#8891b0]">
          <Radio size={12} className="text-[#00e5a0] animate-pulse" />
          <span>LATENCY STATS</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
          <div className="bg-[#0e1322] p-1.5 rounded text-center border border-[#ffffff05]">
            <span className="text-slate-500 block text-[8px] uppercase">Ping/Pong</span>
            <span className="text-[#00e5a0] font-bold">{superOverdrive ? '150ms' : '820ms'}</span>
          </div>
          <div className="bg-[#0e1322] p-1.5 rounded text-center border border-[#ffffff05]">
            <span className="text-slate-500 block text-[8px] uppercase">Frequency</span>
            <span className="text-slate-300 font-bold">{superOverdrive ? '6.68 check/s' : '1.25 check/s'}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#8891b0] pt-1.5 border-t border-[#ffffff05] justify-center">
          <Lock size={12} className="text-[#00e5a0]" />
          <span>SECURE KERNEL ATTACHED</span>
        </div>
      </div>

    </aside>
  </>
  );
}

export default memo(Sidebar);
