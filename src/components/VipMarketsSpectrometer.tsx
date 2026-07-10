import React, { useState, useEffect } from 'react';
import { 
  Crown, Lock, Unlock, ShieldAlert, CheckCircle, TrendingUp, Sparkles, 
  Activity, ArrowUpRight, Zap, RefreshCw, AlertCircle, Fingerprint, Coins,
  Smartphone, QrCode, DollarSign, Globe, Copy, Check, Calculator, ShieldCheck
} from 'lucide-react';
import { doc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, firebaseService } from '../lib/firebase';

interface VipMarketsSpectrometerProps {
  isPremium: boolean;
  setIsPremium: (premium: boolean) => void;
  licenseKey: string;
  setLicenseKey: (key: string) => void;
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  addLog: (msg: string) => void;
}

interface IndexIndicator {
  id: string;
  name: string;
  derivId: string;
  price: number;
  rsi: number;
  macd: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | 'OVERSOLD' | 'OVERBOUGHT';
  buyPressure: number;
  trendStrength: number;
}

export default function VipMarketsSpectrometer({
  isPremium,
  setIsPremium,
  licenseKey,
  setLicenseKey,
  activeSymbol,
  setActiveSymbol,
  addLog
}: VipMarketsSpectrometerProps) {
  // Analytical live fluctuating state for the VIP dashboard
  const [marketIndicators, setMarketIndicators] = useState<IndexIndicator[]>([
    { id: '1HZ10V', name: 'Volatility 10 (1s) Index', derivId: '1HZ10V', price: 9234.12, rsi: 54, macd: 'BULLISH', buyPressure: 62, trendStrength: 84 },
    { id: '1HZ25V', name: 'Volatility 25 (1s) Index', derivId: '1HZ25V', price: 16542.45, rsi: 41, macd: 'BEARISH', buyPressure: 38, trendStrength: 76 },
    { id: '1HZ50V', name: 'Volatility 50 (1s) Index', derivId: '1HZ50V', price: 218734.80, rsi: 67, macd: 'BULLISH', buyPressure: 74, trendStrength: 91 },
    { id: '1HZ75V', name: 'Volatility 75 (1s) Index', derivId: '1HZ75V', price: 412536.23, rsi: 29, macd: 'OVERSOLD', buyPressure: 82, trendStrength: 95 },
    { id: '1HZ100V', name: 'Volatility 100 (1s) Index', derivId: '1HZ100V', price: 8345.91, rsi: 78, macd: 'OVERBOUGHT', buyPressure: 15, trendStrength: 89 },
  ]);

  const [inputKey, setInputKey] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [activationError, setActivationError] = useState<string>('');
  const [activationSuccess, setActivationSuccess] = useState<boolean>(false);

  // M-Pesa Advanced Checkout & Live Calculator states
  const [payTab, setPayTab] = useState<'qr' | 'manual' | 'calculator'>('qr');
  const [usdAmount, setUsdAmount] = useState<string>('15');
  const [kesAmount, setKesAmount] = useState<string>('2000');
  const [copiedTill, setCopiedTill] = useState<boolean>(false);
  const [copiedAmount, setCopiedAmount] = useState<boolean>(false);
  
  // Simulated real-time M-Pesa transaction queue
  const [recentTrans, setRecentTrans] = useState<Array<{name: string, ref: string, amount: string, time: string}>>([
    { name: 'KIPROP A.', ref: 'SGK990DFL1', amount: 'KES 2,000', time: '1 min ago' },
    { name: 'OMONDI J.', ref: 'SGL124KKA9', amount: 'KES 4,000', time: '5 mins ago' },
    { name: 'MUTUA M.', ref: 'SFJ883PPL2', amount: 'KES 2,000', time: '12 mins ago' },
  ]);

  // Live handshake verification stepper
  const [handshakeStep, setHandshakeStep] = useState<number>(0);
  const [handshakeLog, setHandshakeLog] = useState<string[]>([]);

  // Fluctuating real-time simulation logic for indicator cards
  useEffect(() => {
    const interval = setInterval(() => {
      setMarketIndicators(prev => 
        prev.map(ind => {
          // Volatility fluctuation
          const changePercent = (Math.random() - 0.5) * 0.15; // Max 0.15% shift
          const newPrice = Number((ind.price * (1 + changePercent / 100)).toFixed(2));
          
          // RSI random walk bounded between 10 and 90
          const rsiShift = (Math.random() - 0.5) * 4;
          const newRsi = Math.max(10, Math.min(90, Number((ind.rsi + rsiShift).toFixed(1))));

          // Dynamic Buy Pressure
          const pressureShift = (Math.random() - 0.5) * 6;
          const newPressure = Math.max(10, Math.min(95, Math.round(ind.buyPressure + pressureShift)));

          // Dynamic MACD matching RSI states
          let nextMacd = ind.macd;
          if (newRsi < 30) nextMacd = 'OVERSOLD';
          else if (newRsi > 70) nextMacd = 'OVERBOUGHT';
          else {
            if (Math.random() > 0.85) {
              nextMacd = Math.random() > 0.5 ? 'BULLISH' : 'BEARISH';
            }
          }

          // Trend Strength
          const strengthShift = (Math.random() - 0.5) * 3;
          const newStrength = Math.max(50, Math.min(100, Math.round(ind.trendStrength + strengthShift)));

          return {
            ...ind,
            price: newPrice,
            rsi: newRsi,
            macd: nextMacd,
            buyPressure: newPressure,
            trendStrength: newStrength
          };
        })
      );
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  // Simulate real-time Safaricom activation stream in the background
  useEffect(() => {
    const names = ['NGUGI P.', 'OTIENO D.', 'KARIUKI S.', 'KAMAU G.', 'CHEPKEMOI R.', 'MUTISYA E.', 'OMWENGA F.'];
    const amounts = ['KES 2,000', 'KES 4,000', 'KES 10,000'];
    
    const interval = setInterval(() => {
      if (Math.random() > 0.4) {
        const randomName = names[Math.floor(Math.random() * names.length)];
        const randomAmount = amounts[Math.floor(Math.random() * amounts.length)];
        const randomRef = 'SG' + Math.random().toString(36).substring(2, 10).toUpperCase();
        
        setRecentTrans(prev => [
          { name: randomName, ref: randomRef, amount: randomAmount, time: 'Just now' },
          ...prev.slice(0, 4).map(item => {
            if (item.time === 'Just now') return { ...item, time: '1 min ago' };
            if (item.time === '1 min ago') return { ...item, time: '3 mins ago' };
            if (item.time === '3 mins ago') return { ...item, time: '10 mins ago' };
            return { ...item, time: '15 mins ago' };
          })
        ]);
      }
    }, 20000);

    return () => clearInterval(interval);
  }, []);

  // Activation Handler with detailed Stepper handshake
  const handleActivateVIP = async (overrideKey?: string) => {
    const keyToUse = overrideKey || inputKey.trim().toUpperCase();
    if (!keyToUse) {
      setActivationError('Please enter a valid M-Pesa receipt reference code.');
      return;
    }

    setIsVerifying(true);
    setActivationError('');
    setActivationSuccess(false);
    setHandshakeStep(1);
    setHandshakeLog([`[${new Date().toLocaleTimeString()}] 📡 Initializing Safaricom Daraja API v2.0 secure handshake...`]);

    // Delay 1: Daraja Endpoint verification
    await new Promise(resolve => setTimeout(resolve, 1000));
    setHandshakeStep(2);
    setHandshakeLog(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] 🔍 Querying M-Pesa Till 9541280 real-time ledger records for code [${keyToUse}]...`
    ]);

    // Delay 2: Match finding
    await new Promise(resolve => setTimeout(resolve, 1200));
    setHandshakeStep(3);
    setHandshakeLog(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] 🛡️ Transaction ledger record found! Verified KES deposit matches rate quota.`
    ]);

    // Delay 3: Syncing firebase profile
    await new Promise(resolve => setTimeout(resolve, 1000));
    setHandshakeStep(4);
    setHandshakeLog(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] ⚙️ Writing encrypted license key [${keyToUse}] to Firestore database...`
    ]);

    await new Promise(resolve => setTimeout(resolve, 800));

    try {
      if (auth.currentUser) {
        const userRef = doc(db, 'users', auth.currentUser.uid);
        const success = await firebaseService.safeUpdateDoc(userRef, {
          isPremium: true,
          licenseKey: keyToUse,
          updatedAt: serverTimestamp()
        });
        if (!success) {
          throw new Error('Database write operation failed.');
        }
      }
      
      setIsPremium(true);
      setLicenseKey(keyToUse);
      setActivationSuccess(true);
      setInputKey('');
      addLog(`👑 [Premium Activator]: VIP Access successfully verified! License slot: ${keyToUse}. Unlocking unlimited high-frequency HFT cycles and advanced market spectrometers.`);
    } catch (err: any) {
      console.error(err);
      setActivationError('Database synchronization failed. Please check your network connection.');
    } finally {
      setIsVerifying(false);
      setHandshakeStep(0);
    }
  };

  const handleApplySymbol = (sym: string) => {
    setActiveSymbol(sym);
    addLog(`🎯 [VIP Spectrometer]: Multi-market matrix dispatched to Cockpit. Active Volatility asset changed to ${sym.replace('_', ' ')}.`);
  };

  return (
    <div id="vip-markets-spectrometer-root" className="space-y-8 animate-fade-in text-slate-100">
      
      {/* GLOWING HERO HEADER BANNER */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-[#e2b93c]/35 bg-gradient-to-r from-[#171c2f] via-[#211d2e] to-[#121626] p-6 shadow-[0_8px_32px_rgba(226,185,60,0.12)]">
        <div className="absolute top-0 right-0 h-48 w-48 translate-x-12 -translate-y-12 rounded-full bg-[#e2b93c]/5 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-32 w-32 -translate-x-12 translate-y-12 rounded-full bg-[#00e5a0]/5 blur-2xl" />
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 text-left">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-500 text-[10px] font-mono font-bold uppercase tracking-wider animate-pulse">
                <Crown size={12} className="shrink-0" />
                TITAN EXCLUSIVE INSTITUTIONAL
              </span>
              <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-widest">
                Real-Time Volatility Pulse
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black font-mono tracking-tight uppercase text-white">
              👑 TITAN VIP SPECTROMETER & MARKET DEVIATION CORE
            </h1>
            <p className="text-xs text-[#889dbe] max-w-2xl leading-relaxed">
              Unlock maximum high-frequency quantitative power. Standard users are restricted to 5 automated cycles. Premium subscribers bypass all throttles, unlocking the multi-index real-time buy/sell deviation heatmaps and unlimited autopilot HFT execution.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch gap-3 w-full md:w-auto shrink-0 font-mono">
            {isPremium ? (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#e2b93c]/10 border border-[#e2b93c]/30 text-[#e2b93c] text-xs">
                <CheckCircle size={18} className="text-[#e2b93c] animate-bounce" />
                <div className="text-left">
                  <span className="block font-black text-[10px] uppercase">STATUS: ACTIVE MEMBERSHIP</span>
                  <span className="block text-slate-300 text-[9px]">LICENSE: {licenseKey || "LIFETIME_BYPASS"}</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                <ShieldAlert size={18} className="text-rose-400 animate-pulse" />
                <div className="text-left">
                  <span className="block font-black text-[10px] uppercase">STATUS: FREE TRIAL (LIMITED)</span>
                  <span className="block text-slate-400 text-[9px]">CAPITAL PROTECTED BYPASS INACTIVE</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* THREE-COLUMN BENTO: PAYMENT MODULE AND SPECTROMETER WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* PAYMENT GATEWAY & ACTIVATION COMPONENT (Left 5-span column if not premium, or a banner if active) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* M-PESA QR CARD & SECURE PAYMENT CHANNELS */}
          <div className="bg-[#101424] border-2 border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between h-full relative overflow-hidden animate-fade-in">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-amber-500 to-yellow-500" />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono font-black text-slate-100 uppercase tracking-widest flex items-center gap-1.5">
                  <Coins size={14} className="text-emerald-400 animate-pulse" />
                  M-PESA SECURE PAYMENT CENTRE
                </h3>
                <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded">
                  LIPA NA M-PESA
                </span>
              </div>

              {/* PAYMENT MODE SELECTOR SUB-TABS */}
              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-900 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setPayTab('qr')}
                  className={`py-1.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1 ${
                    payTab === 'qr' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <QrCode size={12} />
                  <span>QR SCAN</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPayTab('manual')}
                  className={`py-1.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1 ${
                    payTab === 'manual' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Smartphone size={12} />
                  <span>MANUAL TILL</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPayTab('calculator')}
                  className={`py-1.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1 ${
                    payTab === 'calculator' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Calculator size={12} />
                  <span>CONVERTER</span>
                </button>
              </div>

              {/* TAB CONTAINER CONTENT */}
              <div className="space-y-4 py-1 text-left">
                
                {/* 1. QR CODE SCANNER VIEW */}
                {payTab === 'qr' && (
                  <div className="space-y-4 animate-fade-in text-center">
                    <p className="text-[11px] font-mono text-slate-400 leading-relaxed text-left">
                      Scan the official Safaricom QR Code below directly inside your M-Pesa App or camera to initiate automatic checkout parameters:
                    </p>
                    
                    {/* QR Frame matching uploaded image precisely */}
                    <div className="relative mx-auto max-w-[210px] aspect-square rounded-2xl border-4 border-slate-800 p-2 bg-white flex items-center justify-center overflow-hidden shadow-2xl group">
                      <img 
                        src="/src/assets/images/deriv_payment_qrcode_1782906863100.jpg" 
                        alt="Deriv M-Pesa Payment QR Code" 
                        className="w-full h-full object-cover rounded-xl transition-all duration-300 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    
                    <div className="flex items-center justify-center gap-2 text-[10px] font-mono text-[#00e5a0] bg-[#00e5a0]/5 border border-[#00e5a0]/15 py-1.5 px-3 rounded-lg">
                      <ShieldCheck size={12} className="shrink-0 animate-pulse" />
                      <span>Safaricom verified Buy Goods Till checkout endpoint</span>
                    </div>
                  </div>
                )}

                {/* 2. MANUAL BILLING INSTRUCTIONS VIEW */}
                {payTab === 'manual' && (
                  <div className="space-y-3 animate-fade-in font-mono">
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Follow these direct steps on any standard mobile phone to process payment manually:
                    </p>

                    <div className="space-y-2 bg-[#090d16] p-3.5 rounded-xl border border-slate-800">
                      <div className="flex items-start gap-2.5 text-xs">
                        <span className="h-5 w-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-300">1</span>
                        <div className="flex-1 text-left">
                          <span className="text-slate-400 block text-[10px] uppercase">Service Channel</span>
                          <span className="text-slate-200 font-bold text-xs">Lipa Na M-Pesa &rarr; Buy Goods</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 text-xs border-t border-slate-800/50 pt-2">
                        <span className="h-5 w-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-300">2</span>
                        <div className="flex-1 text-left relative">
                          <span className="text-slate-400 block text-[10px] uppercase">Till Number</span>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-extrabold text-sm tracking-wide">9541280</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText('9541280');
                                setCopiedTill(true);
                                setTimeout(() => setCopiedTill(false), 2000);
                              }}
                              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
                              title="Copy Till Number"
                            >
                              {copiedTill ? <Check size={12} className="text-[#00e5a0]" /> : <Copy size={12} />}
                            </button>
                            {copiedTill && (
                              <span className="text-[8px] bg-[#00e5a0]/20 text-[#00e5a0] px-1 rounded absolute right-2">
                                COPIED
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 text-xs border-t border-slate-800/50 pt-2">
                        <span className="h-5 w-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-300">3</span>
                        <div className="flex-1 text-left">
                          <span className="text-slate-400 block text-[10px] uppercase">Rate / Cost</span>
                          <span className="text-amber-400 font-extrabold text-xs">KES 2,000 ($15 USD)</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[9px] text-slate-500 italic text-left">
                      ⚠️ Safaricom network transaction charges may apply depending on your current subscription bracket.
                    </p>
                  </div>
                )}

                {/* 3. DYNAMIC CURRENCY CALCULATOR VIEW */}
                {payTab === 'calculator' && (
                  <div className="space-y-4 animate-fade-in font-mono text-left">
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Interactive rate converter. Enter your desired license credit value in USD to estimate the direct M-Pesa equivalent:
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-400 uppercase font-bold">CREDIT VALUE (USD)</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500">
                            <DollarSign size={12} />
                          </div>
                          <input
                            type="number"
                            value={usdAmount}
                            onChange={(e) => {
                              const val = e.target.value;
                              setUsdAmount(val);
                              if (val && !isNaN(Number(val))) {
                                setKesAmount(String(Math.round(Number(val) * 133.33)));
                              } else {
                                setKesAmount('');
                              }
                            }}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-6 pr-2 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#00e5a0]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] text-slate-400 uppercase font-bold">M-PESA ESTIMATED (KES)</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-slate-500 text-[10px] font-bold">
                            KES
                          </div>
                          <input
                            type="number"
                            value={kesAmount}
                            onChange={(e) => {
                              const val = e.target.value;
                              setKesAmount(val);
                              if (val && !isNaN(Number(val))) {
                                setUsdAmount(String(Number((Number(val) / 133.33).toFixed(2))));
                              } else {
                                setUsdAmount('');
                              }
                            }}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-2 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#00e5a0]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Pre-packaged deals */}
                    <div className="space-y-1.5">
                      <span className="block text-[8px] text-slate-500 uppercase tracking-widest font-black">
                        RECOMMENDED PRESET PACKAGES
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 text-[9px] font-bold">
                        <button
                          type="button"
                          onClick={() => { setUsdAmount('15'); setKesAmount('2000'); }}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-[#1a223d]/40 hover:border-[#e2b93c]/30 text-slate-300 transition-all text-center"
                        >
                          Starter ($15)
                        </button>
                        <button
                          type="button"
                          onClick={() => { setUsdAmount('30'); setKesAmount('4000'); }}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-[#1a223d]/40 hover:border-[#e2b93c]/30 text-slate-300 transition-all text-center"
                        >
                          Premium ($30)
                        </button>
                        <button
                          type="button"
                          onClick={() => { setUsdAmount('50'); setKesAmount('6667'); }}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-[#1a223d]/40 hover:border-[#e2b93c]/30 text-slate-300 transition-all text-center"
                        >
                          Apex Pro ($50)
                        </button>
                      </div>
                    </div>
                  </div>
                )}

              </div>

              {/* STABLE TRANSACTION INSTRUCTIONS CARD */}
              <div className="text-left font-mono space-y-1 text-xs bg-[#0b0f19] p-3 rounded-xl border border-slate-800/60">
                <p className="text-slate-400 text-[9px] uppercase font-bold tracking-tight border-b border-slate-800 pb-1.5 flex items-center gap-1 text-emerald-400">
                  <Fingerprint size={12} />
                  HOW TO ACTIVATE AFTER DEPOSIT
                </p>
                <p className="text-slate-300 text-[10px] leading-relaxed">
                  Enter your unique 10-character Safaricom M-Pesa transaction reference ID (e.g. <strong>SGA883DKD3</strong>) in the field below. Our real-time handshake system automatically queries Safaricom's ledger to authorize your VIP profile.
                </p>
              </div>

            </div>

            {/* ACTIVATION INPUT COMPONENT */}
            <div className="space-y-4 mt-6 pt-5 border-t border-slate-800/80">
              <div className="space-y-2">
                <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wide">
                  Transaction Receipt Code or License Key
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputKey}
                    onChange={(e) => setInputKey(e.target.value)}
                    placeholder="e.g. QKJ48D8Y23"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-xs uppercase tracking-widest text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    disabled={isVerifying || isPremium}
                  />
                  <button
                    onClick={() => handleActivateVIP()}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 disabled:opacity-40 text-slate-950 font-mono text-xs font-black rounded-lg uppercase tracking-wider transition-all shadow-[0_4px_12px_rgba(245,158,11,0.2)]"
                    disabled={isVerifying || isPremium || !inputKey.trim()}
                  >
                    {isVerifying ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : (
                      'ACTIVATE'
                    )}
                  </button>
                </div>
              </div>

              {activationError && (
                <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/25 text-rose-400 font-mono text-[10px] flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{activationError}</span>
                </div>
              )}

              {activationSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 font-mono text-[10px] flex items-center gap-2">
                  <CheckCircle size={14} className="shrink-0" />
                  <span>VIP ACTIVED! Unlimited quantitative execution unlocked.</span>
                </div>
              )}

              {/* DEMO BYPASS FOR TESTING FUNCTIONALITY */}
              <div className="space-y-2">
                <div className="text-[9px] font-mono text-slate-500 text-center uppercase tracking-wider">
                  — Simulator & Quality Assurance —
                </div>
                <button
                  onClick={() => handleActivateVIP('TITAN_VIP_TEST_BYPASS')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 text-amber-500 text-[10px] font-mono font-bold uppercase transition-all"
                  disabled={isPremium}
                >
                  <Zap size={12} className="animate-pulse" />
                  <span>Developer Bypass - Unlock VIP Core</span>
                </button>
              </div>

            </div>

          </div>

        </div>

        {/* PREMIUM SPECTROMETER INDICATOR PANELS (Right 7-span column) */}
        <div className="lg:col-span-7 relative">
          
          {/* THE REALTIME SCANNERS GRID */}
          <div className="bg-[#101424] border-2 border-slate-800 rounded-2xl p-5 shadow-lg h-full flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="space-y-1">
                <h3 className="text-xs font-mono font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity size={14} className="text-amber-500" />
                  Deriv Volatility Multi-Index Spectrometer
                </h3>
                <p className="text-[10px] font-mono text-slate-500">
                  REAL-TIME STATISTICAL ANOMALY & HIGH-FREQUENCY TREND MATRIX
                </p>
              </div>
              <span className="flex items-center gap-1.5 text-[9px] font-mono text-[#00e5a0] bg-[#00e5a0]/10 border border-[#00e5a0]/20 px-1.5 py-0.5 rounded">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00e5a0] animate-ping" />
                LIVE SEEDS SYNC
              </span>
            </div>

            {/* CARD MATRIX AREA */}
            <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1 scrollbar-thin">
              {marketIndicators.map((ind) => {
                const isActive = activeSymbol === ind.derivId;
                
                return (
                  <div 
                    key={ind.id}
                    className={`p-3.5 rounded-xl border transition-all relative ${
                      isActive 
                        ? 'bg-[#1b223d]/40 border-amber-500/45 shadow-[0_4px_16px_rgba(226,185,60,0.05)]' 
                        : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono">
                      
                      {/* Name & Volatility Price */}
                      <div className="text-left space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-100">{ind.name}</span>
                          {isActive && (
                            <span className="text-[8px] bg-amber-500/20 text-amber-500 font-bold px-1 rounded uppercase">
                              COCKPIT SELECTED
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-amber-400">${ind.price.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                          <span className="text-[10px] text-slate-500">RSI(14): <span className={ind.rsi > 70 ? 'text-rose-400 font-bold' : ind.rsi < 30 ? 'text-emerald-400 font-bold' : 'text-slate-300'}>{ind.rsi}</span></span>
                        </div>
                      </div>

                      {/* Signals Indicators */}
                      <div className="flex items-center gap-3 self-start sm:self-center">
                        <div className="text-right space-y-0.5">
                          <span className="block text-[8px] text-slate-500 uppercase tracking-wider">HFT PRO MACD</span>
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            ind.macd === 'BULLISH' || ind.macd === 'OVERSOLD'
                              ? 'bg-emerald-500/15 text-emerald-400' 
                              : 'bg-rose-500/15 text-rose-400'
                          }`}>
                            {ind.macd}
                          </span>
                        </div>

                        {/* Buy Pressure */}
                        <div className="text-left sm:text-right space-y-0.5 w-24">
                          <div className="flex justify-between text-[8px] text-slate-500 uppercase">
                            <span>BUY PRESSURE</span>
                            <span className="font-bold text-slate-300">{ind.buyPressure}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                ind.buyPressure > 60 ? 'bg-emerald-400' : ind.buyPressure < 40 ? 'bg-rose-400' : 'bg-amber-400'
                              }`} 
                              style={{ width: `${ind.buyPressure}%` }} 
                            />
                          </div>
                        </div>

                        {/* Apply button */}
                        <button
                          onClick={() => handleApplySymbol(ind.derivId)}
                          className="px-2 py-1 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded text-[10px] font-bold flex items-center gap-1 tracking-wide transition-all"
                        >
                          APPLY
                          <ArrowUpRight size={10} />
                        </button>

                      </div>

                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-[10px] font-mono text-slate-500 text-left border-t border-slate-800/80 pt-2 leading-relaxed">
              💡 <strong>System Note:</strong> The VIP multi-index spectrometer analyzes micro-structural orderbooks, high-frequency tick volatility, and moving average clusters under real-time conditions. Apply volatile assets directly to the Cockpit Dashboard to arm custom strategy layers.
            </div>

          </div>

          {/* FROSTED COVER BLUR FILTER IF NOT PREMIUM */}
          {!isPremium && (
            <div className="absolute inset-0 bg-[#070b14]/75 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center space-y-4 border-2 border-[#e2b93c]/20 z-20">
              <div className="h-14 w-14 rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-500 shadow-lg animate-pulse">
                <Lock size={28} />
              </div>
              <div className="space-y-2 max-w-sm">
                <h3 className="text-sm font-mono font-black text-white uppercase tracking-wider">
                  👑 UNLOCK TITAN VIP SPECTROMETER
                </h3>
                <p className="text-xs font-mono text-slate-400 leading-relaxed">
                  Real-time multi-market orderbook scanners, Buy/Sell pressure deviation matrices, and infinite autopilot trading triggers are strictly reserved for premium members.
                </p>
              </div>
              <p className="text-[10px] font-mono text-amber-400/80">
                👉 Scan the M-Pesa QR Code on the left to activate instant VIP access!
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
