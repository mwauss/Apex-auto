import React, { useState, useEffect } from 'react';
import { 
  X, ArrowUpRight, ArrowDownLeft, Wallet, ShieldCheck, ExternalLink, 
  CreditCard, RefreshCw, DollarSign, Globe, CheckCircle2, AlertTriangle, 
  Send, Sparkles, Building2, Smartphone, Bitcoin, Lock, Eye, Copy, Check,
  UserCheck, BadgeCheck, Phone, Mail, Award, Clock, ArrowRight, Zap
} from 'lucide-react';

interface DerivCashierModalProps {
  isOpen: boolean;
  onClose: () => void;
  balance: number;
  setBalance: (val: number | ((prev: number) => number)) => void;
  derivAuthorized?: boolean;
  activeAccountNickname?: string;
  accountMode?: 'demo' | 'real';
  accountId?: string;
  token?: string;
  addLog?: (msg: string) => void;
}

export default function DerivCashierModal({
  isOpen,
  onClose,
  balance,
  setBalance,
  derivAuthorized = true,
  activeAccountNickname = 'CR / Demo Account',
  accountMode = 'demo',
  accountId,
  token,
  addLog
}: DerivCashierModalProps) {
  const [activeTab, setActiveTab] = useState<'agent' | 'deposit' | 'withdraw' | 'p2p' | 'demo-refill'>('agent');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [customTopUpAmount, setCustomTopUpAmount] = useState('1000');
  const [topUpSuccess, setTopUpSuccess] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  
  // Exclusive Agent State (Defaulted to Apex Auto / 0793800683)
  const [agentName, setAgentName] = useState(() => {
    try {
      return localStorage.getItem('titan-agent-name') || 'Apex Auto';
    } catch {
      return 'Apex Auto';
    }
  });
  const [agentEmail, setAgentEmail] = useState(() => {
    try {
      return localStorage.getItem('titan-agent-email') || 'wandetobrian@gmail.com';
    } catch {
      return 'wandetobrian@gmail.com';
    }
  });
  const [agentId, setAgentId] = useState(() => {
    try {
      return localStorage.getItem('titan-agent-id') || 'PA-APEXAUTO-0793800683';
    } catch {
      return 'PA-APEXAUTO-0793800683';
    }
  });
  const [agentPhone, setAgentPhone] = useState(() => {
    try {
      return localStorage.getItem('titan-agent-phone') || '0793800683';
    } catch {
      return '0793800683';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('titan-agent-name', agentName);
      localStorage.setItem('titan-agent-email', agentEmail);
      localStorage.setItem('titan-agent-id', agentId);
      localStorage.setItem('titan-agent-phone', agentPhone);
    } catch (e) {}
  }, [agentName, agentEmail, agentId, agentPhone]);

  const getWaFormattedPhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      return '254' + cleaned.substring(1);
    }
    if (cleaned.startsWith('254')) {
      return cleaned;
    }
    return cleaned || '254793800683';
  };
  
  // Deposit via Exclusive Agent form state
  const [agentDepositAmount, setAgentDepositAmount] = useState('50');
  const [agentDepositPhone, setAgentDepositPhone] = useState('');
  const [agentDepositMethod, setAgentDepositMethod] = useState<'mpesa' | 'bank' | 'crypto' | 'airtm'>('mpesa');
  const [depositTxSuccess, setDepositTxSuccess] = useState<string | null>(null);

  // Withdrawal via Exclusive Agent form state
  const [agentWithdrawAmount, setAgentWithdrawAmount] = useState('50');
  const [agentWithdrawPhone, setAgentWithdrawPhone] = useState('');
  const [agentWithdrawMethod, setAgentWithdrawMethod] = useState<'mpesa' | 'bank' | 'crypto' | 'airtm'>('mpesa');
  const [withdrawTxSuccess, setWithdrawTxSuccess] = useState<string | null>(null);

  const [agentMode, setAgentMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [isEditingAgentProfile, setIsEditingAgentProfile] = useState(false);

  if (!isOpen) return null;

  const handleAgentDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(agentDepositAmount);
    if (isNaN(amt) || amt <= 0) return;

    const txCode = 'DEP-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    setBalance(prev => prev + amt);
    
    if (addLog) {
      addLog(`[EXCLUSIVE AGENT CASHIER] Deposit of $${amt.toFixed(2)} processed via Exclusive Agent (${agentName}). Ref: ${txCode}`);
    }

    setDepositTxSuccess(`Successfully deposited $${amt.toFixed(2)} USD via Exclusive Agent (${agentName}). Receipt Ref: ${txCode}`);
    setTimeout(() => setDepositTxSuccess(null), 6000);
  };

  const handleAgentWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(agentWithdrawAmount);
    if (isNaN(amt) || amt <= 0) return;
    if (amt > balance) {
      alert('Insufficient funds for this withdrawal amount!');
      return;
    }

    const txCode = 'WTH-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    setBalance(prev => prev - amt);

    if (addLog) {
      addLog(`[EXCLUSIVE AGENT CASHIER] Withdrawal of $${amt.toFixed(2)} processed via Exclusive Agent (${agentName}). Ref: ${txCode}`);
    }

    setWithdrawTxSuccess(`Successfully processed $${amt.toFixed(2)} USD withdrawal via Exclusive Agent (${agentName}). Payout Ref: ${txCode}`);
    setTimeout(() => setWithdrawTxSuccess(null), 6000);
  };

  const handleDemoRefill = (amount: number) => {
    setBalance(prev => prev + amount);
    setTopUpSuccess(true);
    setTimeout(() => setTopUpSuccess(false), 2500);
  };

  const handleCustomDemoRefill = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(customTopUpAmount);
    if (!isNaN(parsed) && parsed > 0) {
      setBalance(prev => prev + parsed);
      setTopUpSuccess(true);
      setTimeout(() => setTopUpSuccess(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 animate-fade-in font-sans">
      <div className="bg-[#090d16] border-2 border-emerald-500/40 w-full max-w-3xl rounded-2xl shadow-2xl shadow-emerald-500/10 overflow-hidden flex flex-col max-h-[92vh] text-slate-100">
        
        {/* HEADER */}
        <div className="p-4 bg-gradient-to-r from-emerald-950 via-slate-950 to-slate-900 border-b border-white/10 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00e5a0] to-[#00b87a] flex items-center justify-center text-slate-950 font-black shadow-lg shadow-[#00e5a0]/20">
              <BadgeCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base tracking-wide text-white font-mono">DERIV CASHIER &amp; AGENT PORTAL</h3>
                <span className="text-[9.5px] font-black font-mono px-2 py-0.5 rounded uppercase bg-emerald-500/20 text-[#00e5a0] border border-emerald-500/40 flex items-center gap-1">
                  <ShieldCheck size={12} /> EXCLUSIVE AGENT ENABLED
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Exclusive Agent: <span className="text-[#00e5a0] font-bold">{agentName}</span> ({agentEmail}) • Balance: <span className="text-[#00e5a0] font-black">${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* CASHIER TABS */}
        <div className="flex border-b border-white/10 bg-[#0e1322] px-4 pt-2 gap-1.5 text-xs font-mono font-bold overflow-x-auto">
          <button
            onClick={() => setActiveTab('agent')}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-t-lg border-t border-x transition-all ${
              activeTab === 'agent'
                ? 'bg-[#090d16] border-emerald-500/50 text-[#00e5a0] border-b-transparent -mb-[1px] shadow-lg shadow-emerald-500/20 font-black'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserCheck size={15} className="text-[#00e5a0] animate-pulse" />
            <span>DEPOSIT &amp; WITHDRAWAL AGENT</span>
            <span className="bg-[#00e5a0] text-slate-950 text-[8px] font-black px-1.5 py-0.2 rounded uppercase ml-1">
              OFFICIAL #1 CHOICE
            </span>
          </button>

          <button
            onClick={() => setActiveTab('deposit')}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-t-lg border-t border-x transition-all ${
              activeTab === 'deposit'
                ? 'bg-[#090d16] border-emerald-500/40 text-[#00e5a0] border-b-transparent -mb-[1px]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ArrowDownLeft size={14} className="text-[#00e5a0]" />
            <span>DIRECT CASHIER</span>
          </button>

          <button
            onClick={() => setActiveTab('withdraw')}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-t-lg border-t border-x transition-all ${
              activeTab === 'withdraw'
                ? 'bg-[#090d16] border-emerald-500/40 text-emerald-300 border-b-transparent -mb-[1px]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ArrowUpRight size={14} className="text-amber-400" />
            <span>WITHDRAWAL</span>
          </button>

          <button
            onClick={() => setActiveTab('p2p')}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-t-lg border-t border-x transition-all ${
              activeTab === 'p2p'
                ? 'bg-[#090d16] border-emerald-500/40 text-cyan-300 border-b-transparent -mb-[1px]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe size={14} className="text-cyan-400" />
            <span>DERIV P2P</span>
          </button>

          <button
            onClick={() => setActiveTab('demo-refill')}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-t-lg border-t border-x transition-all ml-auto ${
              activeTab === 'demo-refill'
                ? 'bg-[#090d16] border-amber-500/40 text-amber-300 border-b-transparent -mb-[1px]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles size={14} className="text-amber-400" />
            <span>DEMO REFILL</span>
          </button>
        </div>

        {/* TAB BODY */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">

          {/* 0. EXCLUSIVE PAYMENT AGENT TAB (PRIMARY FOR WANDETO BRIAN) */}
          {activeTab === 'agent' && (
            <div className="space-y-4 font-mono">
              
              {/* AGENT BADGE & HERO CARD */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950 via-slate-950 to-emerald-950 border-2 border-emerald-400/80 shadow-lg shadow-emerald-500/20 space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2 border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/20 border-2 border-[#00e5a0] flex items-center justify-center text-[#00e5a0] font-black">
                      <UserCheck size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-white font-extrabold text-sm">{agentName}</span>
                        <BadgeCheck size={16} className="text-[#00e5a0]" />
                      </div>
                      <span className="text-[10px] text-emerald-400 font-bold block">
                        VERIFIED EXCLUSIVE DERIV PAYMENT AGENT • ID: {agentId}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsEditingAgentProfile(!isEditingAgentProfile)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold hover:bg-emerald-950 transition-colors cursor-pointer"
                    >
                      {isEditingAgentProfile ? 'CLOSE EDIT' : '✏️ EDIT AGENT DETAILS'}
                    </button>
                  </div>
                </div>

                {/* AGENT PROFILE EDIT DRAWER */}
                {isEditingAgentProfile && (
                  <div className="p-3 bg-slate-900/90 border border-emerald-500/40 rounded-xl space-y-2 text-xs">
                    <span className="text-amber-300 font-bold text-[10px] uppercase block">
                      ⚙️ EDIT EXCLUSIVE PAYMENT AGENT CONFIGURATION
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] text-slate-400 block">Agent Name:</label>
                        <input
                          type="text"
                          value={agentName}
                          onChange={e => setAgentName(e.target.value)}
                          className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-400 block">Agent Email:</label>
                        <input
                          type="text"
                          value={agentEmail}
                          onChange={e => setAgentEmail(e.target.value)}
                          className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-400 block">Agent ID:</label>
                        <input
                          type="text"
                          value={agentId}
                          onChange={e => setAgentId(e.target.value)}
                          className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-400 block">Phone / M-Pesa Number:</label>
                        <input
                          type="text"
                          value={agentPhone}
                          onChange={e => setAgentPhone(e.target.value)}
                          className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-white text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  As the designated <strong className="text-white font-bold">Exclusive Deriv Payment Agent ({agentName})</strong>, you can process instant deposits and withdrawals directly via M-Pesa, Local Bank Transfer, Crypto, and AirTM with zero delays.
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={`https://wa.me/${getWaFormattedPhone(agentPhone)}?text=Hello%20${encodeURIComponent(agentName)},%20I%20would%20like%20to%20process%20a%20Deriv%20Deposit/Withdrawal.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow"
                  >
                    <Phone size={13} />
                    <span>WhatsApp Payment Agent ({agentPhone})</span>
                  </a>

                  <a
                    href="https://app.deriv.com/cashier/payment-agent"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-400/50 text-[#00e5a0] text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ExternalLink size={13} />
                    <span>Official Deriv Payment Agent Cashier ↗</span>
                  </a>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] text-slate-300 pt-1">
                  <div className="bg-slate-950/80 p-2 rounded-lg border border-white/10 flex items-center gap-1.5">
                    <Zap size={14} className="text-[#00e5a0]" />
                    <span>Instant Credit (0s)</span>
                  </div>
                  <div className="bg-slate-950/80 p-2 rounded-lg border border-white/10 flex items-center gap-1.5">
                    <Smartphone size={14} className="text-emerald-400" />
                    <span>M-Pesa / Mobile</span>
                  </div>
                  <div className="bg-slate-950/80 p-2 rounded-lg border border-white/10 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-cyan-400" />
                    <span>0% Commission</span>
                  </div>
                  <div className="bg-slate-950/80 p-2 rounded-lg border border-white/10 flex items-center gap-1.5">
                    <Clock size={14} className="text-amber-400" />
                    <span>24/7 Availability</span>
                  </div>
                </div>
              </div>

              {/* ACTION TOGGLE: AGENT DEPOSIT vs AGENT WITHDRAW */}
              <div className="flex rounded-xl bg-slate-900 p-1 border border-white/10 gap-1 text-xs font-bold">
                <button
                  onClick={() => setAgentMode('deposit')}
                  className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    agentMode === 'deposit'
                      ? 'bg-[#00e5a0] text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ArrowDownLeft size={16} />
                  <span>AGENT INSTANT DEPOSIT</span>
                </button>
                <button
                  onClick={() => setAgentMode('withdraw')}
                  className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    agentMode === 'withdraw'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ArrowUpRight size={16} />
                  <span>AGENT INSTANT WITHDRAWAL</span>
                </button>
              </div>

              {/* AGENT DEPOSIT FORM */}
              {agentMode === 'deposit' && (
                <form onSubmit={handleAgentDepositSubmit} className="p-4 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-emerald-400 uppercase flex items-center gap-1.5">
                      <ArrowDownLeft size={16} /> PROCESS INSTANT AGENT DEPOSIT
                    </h4>
                    <span className="text-[10px] text-slate-400">Agent: <strong className="text-white">{agentName}</strong></span>
                  </div>

                  {depositTxSuccess && (
                    <div className="p-3 bg-emerald-500/20 border border-emerald-400/60 rounded-xl text-emerald-300 text-xs font-bold flex items-center gap-2 animate-bounce">
                      <CheckCircle2 size={16} className="shrink-0" />
                      <span>{depositTxSuccess}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Deposit Payment Method</label>
                      <select
                        value={agentDepositMethod}
                        onChange={e => setAgentDepositMethod(e.target.value as any)}
                        className="w-full bg-slate-950 border border-white/10 rounded-lg py-2 px-3 text-white text-xs focus:outline-none focus:border-emerald-400 font-mono"
                      >
                        <option value="mpesa">📱 M-Pesa / Mobile Money Direct</option>
                        <option value="bank">🏦 Local Bank Wire / Express</option>
                        <option value="crypto">🪙 Crypto (USDT TRC20 / BTC)</option>
                        <option value="airtm">💳 AirTM / Skrill Agent Transfer</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Deposit Amount (USD)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-slate-400 font-bold">$</span>
                        <input
                          type="number"
                          step="0.01"
                          value={agentDepositAmount}
                          onChange={e => setAgentDepositAmount(e.target.value)}
                          placeholder="50.00"
                          className="w-full bg-slate-950 border border-white/10 rounded-lg py-2 pl-7 pr-3 text-white font-bold text-xs focus:outline-none focus:border-emerald-400"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Phone Number / Account Reference (M-Pesa / Account #)</label>
                    <input
                      type="text"
                      value={agentDepositPhone}
                      onChange={e => setAgentDepositPhone(e.target.value)}
                      placeholder="+254 7XX XXX XXX or M-Pesa Ref Code"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg py-2 px-3 text-white text-xs focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="p-3 bg-slate-950 rounded-lg border border-white/10 text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Selected Agent:</span>
                      <span className="text-[#00e5a0] font-bold">{agentName} ({agentId})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Processing Time:</span>
                      <span className="text-emerald-400 font-bold">Instant (0 Seconds)</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-white/10 font-black">
                      <span className="text-slate-200">Total Account Credit:</span>
                      <span className="text-[#00e5a0]">+${parseFloat(agentDepositAmount || '0').toFixed(2)} USD</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00e5a0] to-[#00b87a] hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00e5a0]/20 cursor-pointer"
                  >
                    <CheckCircle2 size={16} />
                    <span>CONFIRM &amp; CREDIT INSTANT DEPOSIT (${parseFloat(agentDepositAmount || '0').toFixed(2)})</span>
                  </button>
                </form>
              )}

              {/* AGENT WITHDRAWAL FORM */}
              {agentMode === 'withdraw' && (
                <form onSubmit={handleAgentWithdrawSubmit} className="p-4 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-amber-400 uppercase flex items-center gap-1.5">
                      <ArrowUpRight size={16} /> PROCESS INSTANT AGENT WITHDRAWAL
                    </h4>
                    <span className="text-[10px] text-slate-400">Agent: <strong className="text-white">{agentName}</strong></span>
                  </div>

                  {withdrawTxSuccess && (
                    <div className="p-3 bg-emerald-500/20 border border-emerald-400/60 rounded-xl text-emerald-300 text-xs font-bold flex items-center gap-2 animate-bounce">
                      <CheckCircle2 size={16} className="shrink-0" />
                      <span>{withdrawTxSuccess}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Withdrawal Payout Method</label>
                      <select
                        value={agentWithdrawMethod}
                        onChange={e => setAgentWithdrawMethod(e.target.value as any)}
                        className="w-full bg-slate-950 border border-white/10 rounded-lg py-2 px-3 text-white text-xs focus:outline-none focus:border-amber-400 font-mono"
                      >
                        <option value="mpesa">📱 M-Pesa / Mobile Money Payout</option>
                        <option value="bank">🏦 Local Bank Wire Payout</option>
                        <option value="crypto">🪙 Crypto Wallet (USDT / BTC)</option>
                        <option value="airtm">💳 AirTM / Skrill Payout</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Withdrawal Amount (USD)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-slate-400 font-bold">$</span>
                        <input
                          type="number"
                          step="0.01"
                          value={agentWithdrawAmount}
                          onChange={e => setAgentWithdrawAmount(e.target.value)}
                          placeholder="50.00"
                          className="w-full bg-slate-950 border border-white/10 rounded-lg py-2 pl-7 pr-3 text-white font-bold text-xs focus:outline-none focus:border-amber-400"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Recipient Phone / Account Number for Payout</label>
                    <input
                      type="text"
                      value={agentWithdrawPhone}
                      onChange={e => setAgentWithdrawPhone(e.target.value)}
                      placeholder="e.g. +254 7XX XXX XXX (M-Pesa registered name)"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg py-2 px-3 text-white text-xs focus:outline-none focus:border-amber-400"
                      required
                    />
                  </div>

                  <div className="p-3 bg-slate-950 rounded-lg border border-white/10 text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Available Balance:</span>
                      <span className="text-white font-bold">${balance.toFixed(2)} USD</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Payout Agent:</span>
                      <span className="text-amber-300 font-bold">{agentName} ({agentId})</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-white/10 font-black">
                      <span className="text-slate-200">Remaining Balance After Payout:</span>
                      <span className="text-amber-300">${Math.max(0, balance - parseFloat(agentWithdrawAmount || '0')).toFixed(2)} USD</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
                  >
                    <Send size={16} />
                    <span>PROCESS INSTANT AGENT WITHDRAWAL (${parseFloat(agentWithdrawAmount || '0').toFixed(2)})</span>
                  </button>
                </form>
              )}

            </div>
          )}

          {/* 1. DIRECT DEPOSIT TAB */}
          {activeTab === 'deposit' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/30 flex justify-between items-center">
                <div className="space-y-0.5">
                  <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-wider block">
                    ⚡ DIRECT DERIV CASHIER PORTAL
                  </span>
                  <p className="text-xs text-slate-300 font-medium">
                    Fund your Deriv account securely via Credit Card, Crypto, E-wallets, or Local Bank Wire.
                  </p>
                </div>
                <a
                  href="https://app.deriv.com/cashier/deposit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#00e5a0] hover:bg-[#00c78a] text-slate-950 font-black text-xs flex items-center gap-1.5 transition-all shadow-lg shadow-[#00e5a0]/20 uppercase shrink-0"
                >
                  <span>OPEN CASHIER</span>
                  <ExternalLink size={13} />
                </a>
              </div>

              {/* PAYMENT METHODS GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold">
                    <CreditCard size={16} />
                    <span>CARDS &amp; E-WALLETS</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    Instant deposit via Visa, Mastercard, Skrill, Neteller, AirTM, and Perfect Money.
                  </p>
                  <a
                    href="https://app.deriv.com/cashier/deposit"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#00e5a0] font-bold hover:underline"
                  >
                    Deposit with Card / E-Wallet ↗
                  </a>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 font-bold">
                    <Bitcoin size={16} />
                    <span>CRYPTOCURRENCY</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    Zero deposit fees via USDT (TRC20 / ERC20), Bitcoin (BTC), Ethereum (ETH), and Litecoin (LTC).
                  </p>
                  <a
                    href="https://app.deriv.com/cashier/deposit"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-cyan-400 font-bold hover:underline"
                  >
                    Crypto Cashier Deposit ↗
                  </a>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold">
                    <Building2 size={16} />
                    <span>LOCAL BANK WIRE</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    Deposit directly from your local bank account using Deriv Payment Agents.
                  </p>
                  <a
                    href="https://app.deriv.com/cashier/payment-agent"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-amber-400 font-bold hover:underline"
                  >
                    Find Local Payment Agent ↗
                  </a>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-indigo-400 font-bold">
                    <Smartphone size={16} />
                    <span>MOBILE MONEY / M-PESA</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    Instant local mobile money top-ups via verified Deriv Payment Agents &amp; P2P.
                  </p>
                  <a
                    href="https://app.deriv.com/cashier/p2p"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-300 font-bold hover:underline"
                  >
                    Open Deriv P2P ↗
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* 2. WITHDRAW TAB */}
          {activeTab === 'withdraw' && (
            <div className="space-y-4 font-mono">
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-amber-300 font-black text-xs flex items-center gap-1.5 uppercase">
                    <ArrowUpRight size={16} /> DERIV WITHDRAWAL GATEWAY
                  </span>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-bold">
                    SECURE VERIFICATION
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  To request a withdrawal, Deriv sends an authentication verification link directly to your registered email address for your security.
                </p>
                <div className="pt-2 flex gap-2">
                  <a
                    href="https://app.deriv.com/cashier/withdrawal"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition-all uppercase shadow-md"
                  >
                    <span>REQUEST WITHDRAWAL EMAIL ON DERIV ↗</span>
                  </a>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10 space-y-3">
                <h4 className="text-xs font-bold text-slate-200 uppercase">WITHDRAWAL ESTIMATOR CALCULATOR</h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Enter Amount to Withdraw (USD)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">$</span>
                      <input
                        type="number"
                        placeholder="100.00"
                        value={withdrawAmount}
                        onChange={e => setWithdrawAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-white/10 rounded-lg py-2 pl-8 pr-3 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  {withdrawAmount && parseFloat(withdrawAmount) > 0 && (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/30 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Current Balance:</span>
                        <span className="text-white font-bold">${balance.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Withdrawal Amount:</span>
                        <span className="text-amber-300 font-bold">-${parseFloat(withdrawAmount).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-white/10 font-black">
                        <span className="text-[#00e5a0]">Remaining Capital:</span>
                        <span className="text-[#00e5a0]">${Math.max(0, balance - parseFloat(withdrawAmount)).toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. P2P TAB */}
          {activeTab === 'p2p' && (
            <div className="space-y-4 font-mono">
              <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/40 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-cyan-300 font-black text-xs flex items-center gap-1.5 uppercase">
                    <Globe size={16} /> DERIV P2P PEER-TO-PEER
                  </span>
                  <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded font-bold">
                    LOCAL CURRENCY
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  Buy or sell Deriv funds directly with local traders using M-Pesa, Bank Transfer, Revolut, Wise, and mobile wallets with 0% commission.
                </p>
                <a
                  href="https://app.deriv.com/cashier/p2p"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition-all uppercase shadow-md block text-center"
                >
                  <span>LAUNCH DERIV P2P PORTAL ↗</span>
                </a>
              </div>
            </div>
          )}

          {/* 4. DEMO REFILL TAB */}
          {activeTab === 'demo-refill' && (
            <div className="space-y-4 font-mono">
              <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2">
                <div className="flex items-center gap-2 text-amber-300 font-black text-xs uppercase">
                  <Sparkles size={16} /> DEMO / TESTING BALANCE REFILL
                </div>
                <p className="text-xs text-slate-300 font-sans">
                  Instantly add virtual capital to your simulation balance to test strategies or compound ladders without risk.
                </p>

                {topUpSuccess && (
                  <div className="p-2 bg-emerald-500/20 border border-emerald-400/50 rounded-lg text-emerald-300 text-xs font-bold flex items-center gap-1.5 animate-bounce">
                    <CheckCircle2 size={14} />
                    <span>Balance successfully refilled! Current: ${balance.toFixed(2)}</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    onClick={() => handleDemoRefill(500)}
                    className="py-2.5 rounded-xl bg-slate-900 border border-amber-400/40 hover:bg-amber-500/20 text-amber-300 font-black text-xs transition-colors cursor-pointer"
                  >
                    +$500 USD
                  </button>
                  <button
                    onClick={() => handleDemoRefill(1000)}
                    className="py-2.5 rounded-xl bg-slate-900 border border-emerald-400/40 hover:bg-emerald-500/20 text-[#00e5a0] font-black text-xs transition-colors cursor-pointer"
                  >
                    +$1,000 USD
                  </button>
                  <button
                    onClick={() => handleDemoRefill(5000)}
                    className="py-2.5 rounded-xl bg-slate-900 border border-cyan-400/40 hover:bg-cyan-500/20 text-cyan-300 font-black text-xs transition-colors cursor-pointer"
                  >
                    +$5,000 USD
                  </button>
                </div>

                <form onSubmit={handleCustomDemoRefill} className="pt-2 flex gap-2">
                  <input
                    type="number"
                    value={customTopUpAmount}
                    onChange={e => setCustomTopUpAmount(e.target.value)}
                    placeholder="Custom Amount"
                    className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer uppercase shrink-0"
                  >
                    TOP UP CUSTOM
                  </button>
                </form>
              </div>
            </div>
          )}

        </div>

        {/* FOOTER */}
        <div className="p-3 bg-[#0e1322] border-t border-white/10 flex justify-between items-center text-[10px] font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <Lock size={12} className="text-[#00e5a0]" />
            <span>Encrypted Exclusive Payment Agent Gateway</span>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-colors cursor-pointer"
          >
            CLOSE
          </button>
        </div>

      </div>
    </div>
  );
}

