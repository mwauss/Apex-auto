import React, { useState, useEffect } from 'react';
import { 
  Bell, BellRing, Plus, Trash2, CheckCircle2, AlertTriangle, 
  Volume2, VolumeX, Shield, Play, Pause, ChevronRight, Sparkles, X, 
  ArrowUpRight, ArrowDownLeft, Zap, RefreshCw, Send
} from 'lucide-react';

export interface PriceAlertRule {
  id: string;
  symbol: string;
  symbolLabel: string;
  condition: 'ABOVE' | 'BELOW' | 'EQUALS_DIGIT';
  targetValue: number;
  note: string;
  enabled: boolean;
  soundEnabled: boolean;
  pushEnabled: boolean;
  triggeredCount: number;
  lastTriggeredAt?: string;
}

interface PriceAlertsManagerProps {
  activeSymbol: string;
  activePrice: number;
  allMarketPrices?: Record<string, number>;
  onTriggerAlertNotification?: (title: string, message: string, symbol: string) => void;
  addLog?: (msg: string) => void;
}

const SYMBOL_LIST = [
  { id: '10HZ100V', name: 'Volatility 100 Index (1s)' },
  { id: '10HZ75V', name: 'Volatility 75 Index (1s)' },
  { id: '10HZ50V', name: 'Volatility 50 Index (1s)' },
  { id: '10HZ25V', name: 'Volatility 25 Index (1s)' },
  { id: '10HZ10V', name: 'Volatility 10 Index (1s)' },
  { id: 'R_100', name: 'Volatility 100 Index' },
  { id: 'R_75', name: 'Volatility 75 Index' },
  { id: 'R_50', name: 'Volatility 50 Index' },
  { id: 'R_25', name: 'Volatility 25 Index' },
  { id: 'R_10', name: 'Volatility 10 Index' },
  { id: 'cryBTCUSD', name: 'Bitcoin (BTC/USD)' },
  { id: 'cryETHUSD', name: 'Ethereum (ETH/USD)' },
];

export default function PriceAlertsManager({
  activeSymbol,
  activePrice,
  allMarketPrices = {},
  onTriggerAlertNotification,
  addLog
}: PriceAlertsManagerProps) {
  const [alerts, setAlerts] = useState<PriceAlertRule[]>(() => {
    const saved = localStorage.getItem('titan-price-alert-rules');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return [
      {
        id: 'rule-1',
        symbol: '10HZ100V',
        symbolLabel: 'Volatility 100 Index (1s)',
        condition: 'ABOVE',
        targetValue: 16500.00,
        note: 'High Volatility Spike Threshold',
        enabled: true,
        soundEnabled: true,
        pushEnabled: true,
        triggeredCount: 0
      },
      {
        id: 'rule-2',
        symbol: '10HZ75V',
        symbolLabel: 'Volatility 75 Index (1s)',
        condition: 'BELOW',
        targetValue: 9800.00,
        note: 'Dip Buying Opportunity Alert',
        enabled: true,
        soundEnabled: true,
        pushEnabled: true,
        triggeredCount: 0
      },
      {
        id: 'rule-3',
        symbol: 'cryBTCUSD',
        symbolLabel: 'Bitcoin (BTC/USD)',
        condition: 'ABOVE',
        targetValue: 95000.00,
        note: 'Crypto High Frequency Momentum',
        enabled: true,
        soundEnabled: true,
        pushEnabled: true,
        triggeredCount: 0
      }
    ];
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newSymbol, setNewSymbol] = useState('10HZ100V');
  const [newCondition, setNewCondition] = useState<'ABOVE' | 'BELOW' | 'EQUALS_DIGIT'>('ABOVE');
  const [newTargetValue, setNewTargetValue] = useState<string>('16250');
  const [newNote, setNewNote] = useState('');
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('titan-price-alert-rules', JSON.stringify(alerts));
  }, [alerts]);

  // Check browser notification permissions
  useEffect(() => {
    if ('Notification' in window) {
      setPermissionStatus(Notification.permission);
    }
  }, []);

  const requestPushPermission = async () => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      setPermissionStatus(perm);
      if (addLog) addLog(`🔔 Browser push notification status: ${perm.toUpperCase()}`);
    }
  };

  // Evaluate alerts when active price or allMarketPrices update
  useEffect(() => {
    if (!alerts || alerts.length === 0) return;

    alerts.forEach(rule => {
      if (!rule.enabled) return;

      const currentSpot = rule.symbol === activeSymbol ? activePrice : allMarketPrices[rule.symbol];
      if (!currentSpot || currentSpot <= 0) return;

      let triggered = false;
      const lastDigit = Math.floor(currentSpot * 100) % 10;

      if (rule.condition === 'ABOVE' && currentSpot >= rule.targetValue) {
        triggered = true;
      } else if (rule.condition === 'BELOW' && currentSpot <= rule.targetValue) {
        triggered = true;
      } else if (rule.condition === 'EQUALS_DIGIT' && lastDigit === Math.floor(rule.targetValue)) {
        triggered = true;
      }

      if (triggered) {
        const timeNow = new Date().toLocaleTimeString();
        
        // Cooldown check (don't trigger more than once every 10s per rule)
        if (rule.lastTriggeredAt) {
          const lastTime = new Date(rule.lastTriggeredAt).getTime();
          if (Date.now() - lastTime < 10000) return;
        }

        // Update rule state
        setAlerts(prev => prev.map(r => r.id === rule.id ? {
          ...r,
          triggeredCount: r.triggeredCount + 1,
          lastTriggeredAt: new Date().toISOString()
        } : r));

        const title = `🚨 PRICE ALERT: ${rule.symbolLabel}`;
        const msg = `Spot $${currentSpot.toFixed(2)} reached threshold (${rule.condition} $${rule.targetValue}). ${rule.note ? `Note: ${rule.note}` : ''}`;

        if (addLog) addLog(`🔔 [Price Alert Triggered] ${rule.symbolLabel} spot $${currentSpot.toFixed(2)} ${rule.condition} $${rule.targetValue}`);

        // Trigger callback notification in App
        if (onTriggerAlertNotification) {
          onTriggerAlertNotification(title, msg, rule.symbol);
        }

        // Trigger native desktop push notification if enabled
        if (rule.pushEnabled && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(title, {
            body: msg,
            icon: '/icon.png'
          });
        }
      }
    });
  }, [activePrice, activeSymbol, allMarketPrices, alerts]);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newTargetValue);
    if (isNaN(val)) return;

    const selectedSymObj = SYMBOL_LIST.find(s => s.id === newSymbol);

    const newRule: PriceAlertRule = {
      id: 'rule-' + Date.now(),
      symbol: newSymbol,
      symbolLabel: selectedSymObj ? selectedSymObj.name : newSymbol,
      condition: newCondition,
      targetValue: val,
      note: newNote.trim() || `Custom ${newCondition} threshold`,
      enabled: true,
      soundEnabled: true,
      pushEnabled: true,
      triggeredCount: 0
    };

    setAlerts(prev => [newRule, ...prev]);
    setIsModalOpen(false);
    setNewNote('');
    if (addLog) addLog(`🔔 Created new price alert for ${newRule.symbolLabel} (${newCondition} $${val})`);
  };

  const toggleRuleEnabled = (id: string) => {
    setAlerts(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  };

  const deleteRule = (id: string) => {
    setAlerts(prev => prev.filter(r => r.id !== id));
  };

  return (
    <div id="price-alerts-manager" className="bg-[#12162690] border border-[#ffffff12] rounded-2xl p-4 backdrop-blur-md space-y-4 font-mono shadow-xl text-left">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
            <BellRing size={18} className="animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>REAL-TIME MULTI-ASSET PRICE ALERTS</span>
              <span className="text-[9px] bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 px-1.5 py-0.2 rounded font-black">
                {alerts.filter(a => a.enabled).length} ACTIVE
              </span>
            </h3>
            <p className="text-[10px] text-slate-400">Instant push-notifications and sound alerts upon price crossing thresholds</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {permissionStatus !== 'granted' && (
            <button
              onClick={requestPushPermission}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-bold hover:bg-amber-500/25 transition-colors cursor-pointer flex items-center gap-1"
              title="Enable Desktop Push Notifications"
            >
              <Bell size={12} />
              <span>ENABLE BROWSER PUSH</span>
            </button>
          )}

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-slate-950 font-black text-xs uppercase flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
          >
            <Plus size={14} />
            <span>ADD NEW ALERT</span>
          </button>
        </div>
      </div>

      {/* ALERT RULES LIST */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {alerts.map(rule => {
          const isCurrentActive = rule.symbol === activeSymbol;
          const currentPrice = isCurrentActive ? activePrice : allMarketPrices[rule.symbol];

          return (
            <div 
              key={rule.id}
              className={`p-3.5 rounded-xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                rule.enabled 
                  ? 'bg-slate-900/90 border-cyan-500/30 hover:border-cyan-400' 
                  : 'bg-slate-950/60 border-white/5 opacity-60'
              }`}
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1">
                    {rule.symbolLabel}
                  </span>
                  <button
                    onClick={() => toggleRuleEnabled(rule.id)}
                    className={`text-[9px] font-black px-2 py-0.5 rounded uppercase border cursor-pointer ${
                      rule.enabled 
                        ? 'bg-emerald-500/20 text-[#00e5a0] border-emerald-500/40' 
                        : 'bg-slate-800 text-slate-400 border-white/10'
                    }`}
                  >
                    {rule.enabled ? '● ACTIVE' : 'PAUSED'}
                  </button>
                </div>

                <div className="flex items-center justify-between my-1 text-xs">
                  <span className="text-slate-400 text-[11px]">Condition:</span>
                  <span className="font-bold text-cyan-300">
                    {rule.condition === 'ABOVE' ? '📈 Crossing Above' : rule.condition === 'BELOW' ? '📉 Falling Below' : '🔢 Last Digit Equals'} ${rule.targetValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {currentPrice && currentPrice > 0 ? (
                  <div className="text-[10px] text-slate-400 flex justify-between items-center bg-slate-950/80 p-1.5 rounded border border-white/5 my-1.5">
                    <span>Current Spot:</span>
                    <span className="font-bold text-white">${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                ) : null}

                {rule.note && (
                  <p className="text-[10px] text-slate-400 italic mt-1 line-clamp-1">
                    "{rule.note}"
                  </p>
                )}
              </div>

              <div className="flex justify-between items-center pt-2 mt-2 border-t border-white/10 text-[10px]">
                <span className="text-slate-400">
                  Triggered: <strong className="text-white">{rule.triggeredCount}x</strong>
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => deleteRule(rule.id)}
                    className="p-1 text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 rounded transition-colors cursor-pointer"
                    title="Delete Alert Rule"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE ALERT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4 animate-fade-in">
          <form onSubmit={handleAddRule} className="bg-[#090d16] border-2 border-cyan-500/40 w-full max-w-md rounded-2xl p-5 shadow-2xl space-y-4 text-slate-100">
            <div className="flex justify-between items-center pb-2 border-b border-white/10">
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wide flex items-center gap-2">
                <BellRing size={16} /> CREATE NEW PRICE ALERT
              </h4>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Target Asset / Volatility Index</label>
              <select
                value={newSymbol}
                onChange={e => setNewSymbol(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                {SYMBOL_LIST.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Alert Condition</label>
                <select
                  value={newCondition}
                  onChange={e => setNewCondition(e.target.value as any)}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="ABOVE">📈 Spot Price &gt; Target</option>
                  <option value="BELOW">📉 Spot Price &lt; Target</option>
                  <option value="EQUALS_DIGIT">🔢 Last Digit Matches</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Threshold Value ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={newTargetValue}
                  onChange={e => setNewTargetValue(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-bold focus:border-cyan-400 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Custom Note / Label</label>
              <input
                type="text"
                placeholder="e.g. Breakout Confirmation Level"
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
            >
              <CheckCircle2 size={16} />
              <span>SAVE &amp; ACTIVATE PRICE ALERT</span>
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
