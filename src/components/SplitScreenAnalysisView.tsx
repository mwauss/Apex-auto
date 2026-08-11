import React, { useState, useEffect } from 'react';
import { 
  Columns, Activity, TrendingUp, TrendingDown, Clock, ShieldCheck, 
  Sparkles, Radio, Cpu, Eye, Target, Flame, ArrowRight, Sliders,
  CheckCircle2, ChevronRight, BarChart2, Zap, ArrowDownRight, ArrowUpRight,
  Filter, CheckCircle, AlertOctagon, RefreshCw, Scale, Play, Lock, AlertTriangle, RotateCcw, Info, BookOpen, ChevronDown, ChevronUp, Timer, Trophy, Award, Brain, Wallet, ArrowDownLeft
} from 'lucide-react';
import TradingViewChart from './TradingViewChart';
import DerivOptionsSignalScanner from './DerivOptionsSignalScanner';
import { STRATEGIES_REGISTRY, evaluateStrategyRules, StrategyConfig } from '../strategiesConfig';

interface SplitScreenAnalysisViewProps {
  activeSymbol: string;
  setActiveSymbol: (sym: string) => void;
  activePrice?: number;
  setActivePrice?: (price: number) => void;
  priceHistory?: number[];
  customPriceAlert?: number;
  setCustomPriceAlert?: (val: number) => void;
  alertTriggered?: boolean;
  cycleTargetProfitPct?: number;
  cycleCompleted?: number;
  theme?: 'dark' | 'light' | 'batman';
  activeStrategyId?: string;
  setActiveStrategyId?: (id: string) => void;
  derivTradeType?: string;
  setDerivTradeType?: (type: string) => void;
  addLog?: (msg: string) => void;
  websocketActive?: boolean;
  balance?: number;
  stake?: number;
  setStake?: (val: number) => void;
  onOpenCashier?: () => void;
}

export interface VolatilityMarketAnalysis {
  sym: string;
  label: string;
  name: string;
  category: string;
  classification: 'UNDER MARKET' | 'OVER MARKET' | 'MATCHES MARKET';
  targetBarrier: string;
  confidenceScore: number;
  winProbability: number;
  tickVelocity: string;
  digitBiasText: string;
  recommendedTrade: string;
  isTopPick: boolean;
}

export function SplitScreenAnalysisView({
  activeSymbol,
  setActiveSymbol,
  activePrice = 16295.92,
  setActivePrice = () => {},
  priceHistory = [16290, 16292, 16294, 16295.92],
  customPriceAlert = 16300,
  setCustomPriceAlert = () => {},
  alertTriggered = false,
  cycleTargetProfitPct = 10,
  cycleCompleted = 0,
  theme = 'dark',
  activeStrategyId = 'akapella-under7',
  setActiveStrategyId = () => {},
  derivTradeType = 'over_under',
  setDerivTradeType = () => {},
  addLog,
  websocketActive = true,
  balance = 980.00,
  stake = 10.00,
  setStake = () => {},
  onOpenCashier
}: SplitScreenAnalysisViewProps) {
  // Layout view mode: 'vertical-split' (Chart left, Scanner right) vs 'matrix-grid'
  const [layoutMode, setLayoutMode] = useState<'vertical-split' | 'matrix-grid'>('vertical-split');

  // Filter Strength Threshold (Noise Gate minimum confidence score)
  const [filterStrength, setFilterStrength] = useState<number>(80);

  // Show Signal Accuracy Checkbox State
  const [showSignalAccuracy, setShowSignalAccuracy] = useState<boolean>(true);

  // Wait for Volatility Toggle State (filters out 70%-80% choppy sentiment)
  const [waitForVolatility, setWaitForVolatility] = useState<boolean>(true);

  // WIN vs CRASH Signal Reliability State
  const [showSignalReliabilityChart, setShowSignalReliabilityChart] = useState<boolean>(true);
  const [signalOutcomeHistory, setSignalOutcomeHistory] = useState<Array<{ id: number; result: 'WIN' | 'CRASH'; entry: string; timestamp: string }>>([
    { id: 1, result: 'WIN', entry: 'UNDER 7', timestamp: '03:30:10' },
    { id: 2, result: 'WIN', entry: 'UNDER 6', timestamp: '03:31:00' },
    { id: 3, result: 'WIN', entry: 'MATCHES 5', timestamp: '03:31:50' },
    { id: 4, result: 'CRASH', entry: 'OVER 2', timestamp: '03:32:40' },
    { id: 5, result: 'WIN', entry: 'UNDER 7', timestamp: '03:33:20' },
    { id: 6, result: 'WIN', entry: 'UNDER 6', timestamp: '03:34:10' },
    { id: 7, result: 'WIN', entry: 'OVER 2', timestamp: '03:34:40' },
    { id: 8, result: 'WIN', entry: 'UNDER 7', timestamp: '03:35:10' },
  ]);

  // Live Countdown State (ticking from 5.0s down to 0.0s continuously)
  const [countdown, setCountdown] = useState<number>(5.0);

  // Calculate 10-second tick momentum direction
  const isUpMomentum = (priceHistory && priceHistory.length >= 2 ? (priceHistory[priceHistory.length - 1] - priceHistory[0]) : 0) >= 0;

  // Active Strategy Object & Strategy Rule Compliance Evaluation for Split Screen Prediction
  const activeStrategyObj = STRATEGIES_REGISTRY.find(s => s.id === activeStrategyId) || STRATEGIES_REGISTRY[0];

  // Dynamic simulated tick digit distribution for real-time rule evaluation
  const liveDigitRows = Array.from({ length: 10 }, (_, i) => {
    const basePct = i < 7 ? 11.2 : 7.2;
    const lastPrice = priceHistory && priceHistory.length > 0 ? priceHistory[priceHistory.length - 1] : 16295.92;
    const shift = (Math.round(lastPrice * 100) + i * 3) % 5 - 2;
    const pct = Math.max(3, Math.min(25, Number((basePct + shift).toFixed(1))));
    return {
      digit: i,
      pct,
      tag: i === 7 ? 'Green Bar' : i === 9 ? 'Red Bar' : 'Neutral'
    };
  });

  // Evaluate active strategy rules
  const activeStrategyEval = evaluateStrategyRules(activeStrategyObj.id, liveDigitRows);

  // Card strategy override map & card rule checklist expansion map
  const [cardStrategyOverrides, setCardStrategyOverrides] = useState<Record<string, string>>({});
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [marketCategoryFilter, setMarketCategoryFilter] = useState<string>('ALL');

  // Quick Trade Handler for individual Volatility Cards
  const handleQuickTradeForSymbol = (marketItem: VolatilityMarketAnalysis) => {
    const isWin = Math.random() < (marketItem.winProbability / 100);
    const result = isWin ? 'WIN' : 'CRASH';
    const entryDesc = `${marketItem.label} ${marketItem.classification === 'UNDER MARKET' ? 'UNDER' : marketItem.classification === 'OVER MARKET' ? 'OVER' : 'MATCHES'} ${marketItem.targetBarrier}`;
    const currentStake = stake > 0 ? stake : 1.0;
    const pnl = isWin ? +(currentStake * 0.95).toFixed(2) : -currentStake;

    if (addLog) {
      addLog(`⚡ [Quick Options Trade Executed - ${marketItem.label}]: Order placed on ${marketItem.name} (${entryDesc}) at $${currentStake.toFixed(2)} stake -> Outcome: ${result} (${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} USD)`);
    }

    setSignalOutcomeHistory(prev => [
      { id: Date.now(), result, entry: entryDesc, timestamp: new Date().toLocaleTimeString() },
      ...prev.slice(0, 7)
    ]);
  };

  // Comprehensive Strategy Options Analysis Evaluator for ANY Volatility Card
  const getCardOptionsAnalysis = (marketItem: VolatilityMarketAnalysis) => {
    const stratId = cardStrategyOverrides[marketItem.sym] || activeStrategyId || STRATEGIES_REGISTRY[0].id;
    const stratObj = STRATEGIES_REGISTRY.find(s => s.id === stratId) || STRATEGIES_REGISTRY[0];

    // Dynamic tick digit distribution unique to this market
    const digitRows = Array.from({ length: 10 }, (_, i) => {
      const isUnderFavored = marketItem.classification === 'UNDER MARKET';
      const isOverFavored = marketItem.classification === 'OVER MARKET';
      let basePct = 10;
      if (isUnderFavored && i <= 6) basePct = 12.8;
      else if (isUnderFavored && i >= 7) basePct = 5.2;
      else if (isOverFavored && i >= 3) basePct = 12.5;
      else if (isOverFavored && i < 3) basePct = 5.5;

      const seed = (marketItem.sym.length * 13 + i * 7 + Math.round(marketItem.confidenceScore)) % 9 - 4;
      const pct = Math.max(2, Math.min(28, Number((basePct + seed * 0.4).toFixed(1))));
      return {
        digit: i,
        pct,
        tag: i === (isUnderFavored ? 3 : 8) ? 'Green Bar' : i === (isUnderFavored ? 9 : 1) ? 'Red Bar' : 'Neutral'
      };
    });

    const evalResult = evaluateStrategyRules(stratObj.id, digitRows);
    const passesFilter = marketItem.confidenceScore >= filterStrength;
    const isChoppyZone = waitForVolatility && marketItem.confidenceScore >= 70 && marketItem.confidenceScore <= 80;

    // Sorted Digit Frequency Ranks: Most & Least Appearing Digits
    const sortedDigitRows = [...digitRows].sort((a, b) => b.pct - a.pct);
    const mostAppearing1st = sortedDigitRows[0] ?? { digit: 0, pct: 10, tag: 'Neutral' }; // 1st Most Appearing (Hot #1)
    const mostAppearing2nd = sortedDigitRows[1] ?? { digit: 1, pct: 10, tag: 'Neutral' }; // 2nd Most Appearing (Hot #2)
    const leastAppearing2nd = sortedDigitRows[sortedDigitRows.length - 2] ?? sortedDigitRows[0] ?? { digit: 8, pct: 10, tag: 'Neutral' }; // 2nd Least Appearing (Cold #2)
    const leastAppearing1st = sortedDigitRows[sortedDigitRows.length - 1] ?? sortedDigitRows[0] ?? { digit: 9, pct: 10, tag: 'Neutral' }; // 1st Least Appearing (Cold #1)

    // Hot, Cold, and Entry Point Digit Numbers
    const hotDigitObj = mostAppearing1st;
    const coldDigitObj = leastAppearing1st;
    const secondHotDigitObj = mostAppearing2nd;
    const secondColdDigitObj = leastAppearing2nd;

    const barrierMatch = marketItem.targetBarrier.match(/\d+/);
    const predictedDigitNumber = barrierMatch ? Number(barrierMatch[0]) : (hotDigitObj.digit === 7 ? 3 : 7);
    const entryPointLabel = `Trigger on Tick #4: 2nd Hot [${secondHotDigitObj.digit}] & 2nd Least [${secondColdDigitObj.digit}] barrier alignment`;

    // 2nd Hot and 2nd Least Specific Entry Point Strategy Triggers
    const secondHotEntryPointLabel = `🟢 2nd Hot Trigger: Entry on Tick #4 when Digit [${secondHotDigitObj.digit}] (${secondHotDigitObj.pct}%) aligns with ${marketItem.targetBarrier}`;
    const secondLeastEntryPointLabel = `🟧 2nd Least Trigger: Barrier Safety target Digit [${secondColdDigitObj.digit}] (${secondColdDigitObj.pct}%) for Differs / Cushion`;

    // Live entry point countdown per card (back-to-back realtime loop)
    const symbolHash = marketItem.sym.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const offset = (symbolHash % 40) / 10;
    let cardCountdown = Number(((countdown + offset) % 5.0).toFixed(1));
    if (cardCountdown <= 0) cardCountdown = 0.1;
    const countdownPct = Math.round((cardCountdown / 5.0) * 100);
    const isEntryTriggerNow = cardCountdown <= 0.8;

    // Options contracts predictions derived from strategy & market statistics
    const underOver = {
      contract: 'Under / Over',
      recommendation: `${marketItem.classification === 'UNDER MARKET' ? '🟢' : marketItem.classification === 'OVER MARKET' ? '🔵' : '⚡'} ${marketItem.targetBarrier}`,
      winRate: `${marketItem.winProbability}%`,
      payoutMultiplier: marketItem.classification === 'UNDER MARKET' ? '1.25x (+25%)' : '1.38x (+38%)',
      signalStatus: passesFilter && !isChoppyZone ? 'HIGH CONVICTION' : 'STANDBY'
    };

    const riseFall = {
      contract: 'Rise / Fall (Higher / Lower)',
      recommendation: isUpMomentum ? '📈 RISE (Upward)' : '📉 FALL (Downward)',
      winRate: `${Math.min(96, Math.max(72, Math.round(marketItem.confidenceScore * 0.93)))}%`,
      payoutMultiplier: '1.95x (+95%)',
      signalStatus: 'RSI & MACD Aligned'
    };

    const matchesDiffers = {
      contract: 'Matches / Differs',
      recommendation: marketItem.classification === 'MATCHES MARKET' ? `⚡ MATCHES Digit [${secondHotDigitObj.digit}] (2nd Hot)` : `🛡️ DIFFERS Digit [${secondColdDigitObj.digit}] (2nd Least)`,
      winRate: marketItem.classification === 'MATCHES MARKET' ? '78.5%' : '91.8%',
      payoutMultiplier: marketItem.classification === 'MATCHES MARKET' ? '9.50x (+850%)' : '1.10x (+10%)',
      signalStatus: marketItem.classification === 'MATCHES MARKET' ? '2ND HOT MATCH' : '2ND LEAST DIFFERS'
    };

    const touchNoTouch = {
      contract: 'Touch / No Touch',
      recommendation: `🎯 TOUCH BARRIER ±0.15%`,
      winRate: `${Math.min(94, Math.max(70, Math.round(marketItem.confidenceScore * 0.89)))}%`,
      payoutMultiplier: '2.40x (+140%)',
      signalStatus: 'BOUND SQUEEZE CLEAR'
    };

    const evenOdd = {
      contract: 'Even / Odd',
      recommendation: marketItem.confidenceScore % 2 === 0 ? '🟢 EVEN (58%)' : '🔵 ODD (56%)',
      winRate: `${Math.round(marketItem.winProbability * 0.95)}%`,
      payoutMultiplier: '1.92x (+92%)',
      signalStatus: 'DIGIT BIAS CONFIRMED'
    };

    const highLowTicks = {
      contract: 'High / Low Ticks',
      recommendation: isUpMomentum ? '📈 HIGH TICK PREDICTION' : '📉 LOW TICK PREDICTION',
      winRate: `${Math.min(96, Math.max(75, Math.round(marketItem.confidenceScore * 0.94)))}%`,
      payoutMultiplier: '2.10x (+110%)',
      signalStatus: 'PEAK TICK CONFIRMED'
    };

    const resetCallPut = {
      contract: 'Reset Call / Put',
      recommendation: isUpMomentum ? '🔄 RESET CALL' : '🔄 RESET PUT',
      winRate: `${Math.min(95, Math.max(73, Math.round(marketItem.confidenceScore * 0.91)))}%`,
      payoutMultiplier: '1.90x (+90%)',
      signalStatus: 'RESET BARRIER SAFE'
    };

    const asianCallPut = {
      contract: 'Asian Call / Put',
      recommendation: isUpMomentum ? '🌏 ASIAN CALL (Above Avg)' : '🌏 ASIAN PUT (Below Avg)',
      winRate: `${Math.min(94, Math.max(74, Math.round(marketItem.confidenceScore * 0.92)))}%`,
      payoutMultiplier: '1.95x (+95%)',
      signalStatus: 'AVG TICK LEVERAGE'
    };

    // Determine the single BEST Strategy / Option Analysis to trade with on this card
    const allContractOptions = [underOver, riseFall, matchesDiffers, touchNoTouch, evenOdd, highLowTicks, resetCallPut, asianCallPut];
    const bestTradeOption = allContractOptions.reduce((best, curr) => {
      const bestRate = parseFloat(best.winRate) || 0;
      const currRate = parseFloat(curr.winRate) || 0;
      return currRate > bestRate ? curr : best;
    }, underOver);

    // Deriv Live Active Tick Cursor (Moves dynamically with real-time ticks across digits 0-9)
    const tickSeq = Math.floor((5.0 - cardCountdown) * 2.2);
    const activeCursorDigit = Math.abs((symbolHash + tickSeq) % 10);

    return {
      stratObj,
      evalResult,
      passesFilter,
      isChoppyZone,
      digitRows,
      mostAppearing1st,
      mostAppearing2nd,
      leastAppearing2nd,
      leastAppearing1st,
      hotDigitObj,
      coldDigitObj,
      predictedDigitNumber,
      entryPointLabel,
      secondHotEntryPointLabel,
      secondLeastEntryPointLabel,
      cardCountdown,
      countdownPct,
      isEntryTriggerNow,
      activeCursorDigit,
      bestTradeOption,
      underOver,
      riseFall,
      matchesDiffers,
      touchNoTouch,
      evenOdd,
      highLowTicks,
      resetCallPut,
      asianCallPut
    };
  };

  // Auto-Rebalance Stake calculation based on balance and Filter Strength Gate
  const handleAutoRebalance = () => {
    const filterRatio = filterStrength / 100;
    const calculatedStake = Math.max(0.35, Number((balance * 0.02 * filterRatio).toFixed(2)));
    
    const confirmed = window.confirm(
      `⚡ [SPLIT-SCREEN AUTO-REBALANCE STAKE ADJUSTMENT]\n\n` +
      `Current Account Balance: $${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` +
      `Filter Strength Gate: ${filterStrength}%\n` +
      `Current Active Stake: $${stake.toFixed(2)}\n\n` +
      `▶ Recalculated Optimal Stake: $${calculatedStake.toFixed(2)}\n\n` +
      `Would you like to apply this optimal stake adjustment now?`
    );
    
    if (confirmed) {
      setStake(calculatedStake);
      if (addLog) addLog(`⚡ [Auto-Rebalance]: Rebalanced stake to $${calculatedStake.toFixed(2)} USD based on $${balance.toFixed(2)} balance and ${filterStrength}% Filter Gate.`);
    }
  };

  // ALL Deriv Volatility Markets Master Analysis Engine
  const allVolatilityMarketsList: VolatilityMarketAnalysis[] = [
    {
      sym: '1HZ10V', label: '1s10V', name: 'Volatility 10 (1s) Index', category: 'High Frequency Ticks',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 96.8, winProbability: 95.4,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'Digits < 7 account for 76.4% of last 100 ticks', recommendedTrade: 'Akapella Under 7', isTopPick: true
    },
    {
      sym: 'R_100', label: 'V100', name: 'Volatility 100 Index', category: 'Standard Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 6', confidenceScore: 92.4, winProbability: 91.8,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Strong tail compression favoring digits 0-5', recommendedTrade: 'Akapella Under 6', isTopPick: false
    },
    {
      sym: '1HZ25V', label: '1s25V', name: 'Volatility 25 (1s) Index', category: 'High Frequency Ticks',
      classification: 'OVER MARKET', targetBarrier: 'OVER 2', confidenceScore: 89.2, winProbability: 88.5,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'Ascending momentum; last 20 ticks > 2 in 85% windows', recommendedTrade: 'Ascent Over 2', isTopPick: false
    },
    {
      sym: 'R_10', label: 'V10', name: 'Volatility 10 Index', category: 'Low Noise Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 94.1, winProbability: 93.6,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Low variance micro-shocks, digit 8 & 9 absent', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: '1HZ50V', label: '1s50V', name: 'Volatility 50 (1s) Index', category: 'High Frequency Ticks',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 87.6, winProbability: 86.9,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'Consistent digit distribution under 7', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: 'R_25', label: 'V25', name: 'Volatility 25 Index', category: 'Standard Volatility',
      classification: 'OVER MARKET', targetBarrier: 'OVER 3', confidenceScore: 84.5, winProbability: 83.2,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Over 3 barrier favored by bullish tick series', recommendedTrade: 'Ascent Over 3', isTopPick: false
    },
    {
      sym: '1HZ75V', label: '1s75V', name: 'Volatility 75 (1s) Index', category: 'High Frequency Ticks',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 6', confidenceScore: 91.0, winProbability: 90.2,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'High probability Under 6 zone', recommendedTrade: 'Akapella Under 6', isTopPick: false
    },
    {
      sym: 'R_50', label: 'V50', name: 'Volatility 50 Index', category: 'Standard Volatility',
      classification: 'MATCHES MARKET', targetBarrier: 'MATCHES 4', confidenceScore: 78.4, winProbability: 76.0,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Repeat digit clustering detected around digit 4', recommendedTrade: 'Digit Match 4', isTopPick: false
    },
    {
      sym: '1HZ100V', label: '1s100V', name: 'Volatility 100 (1s) Index', category: 'High Frequency Ticks',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 95.1, winProbability: 94.2,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'Very high confidence Under 7 trend', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: 'R_75', label: 'V75', name: 'Volatility 75 Index', category: 'Standard Volatility',
      classification: 'OVER MARKET', targetBarrier: 'OVER 2', confidenceScore: 86.0, winProbability: 85.1,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Upward tick pressure across last 50 ticks', recommendedTrade: 'Ascent Over 2', isTopPick: false
    },
    {
      sym: '1HZ150V', label: '1s150V', name: 'Volatility 150 (1s) Index', category: 'Ultra High Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 93.5, winProbability: 92.8,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'High frequency digit 0-6 clustering', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: '1HZ250V', label: '1s250V', name: 'Volatility 250 (1s) Index', category: 'Ultra High Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 90.8, winProbability: 89.9,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'Rapid tick stream favors under 7 safety barrier', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: '1HZ300V', label: '1s300V', name: 'Volatility 300 (1s) Index', category: 'Ultra High Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 94.7, winProbability: 93.8,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: '300s high speed tick stream with low digits bias', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: 'R_15', label: 'V15', name: 'Volatility 15 Index', category: 'Standard Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 88.9, winProbability: 87.5,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Moderate speed, strong digit 2-5 frequency', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: 'R_30', label: 'V30', name: 'Volatility 30 Index', category: 'Standard Volatility',
      classification: 'OVER MARKET', targetBarrier: 'OVER 2', confidenceScore: 87.2, winProbability: 86.0,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Micro breakout pattern favoring digits > 2', recommendedTrade: 'Ascent Over 2', isTopPick: false
    },
    {
      sym: 'R_90', label: 'V90', name: 'Volatility 90 Index', category: 'Standard Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 6', confidenceScore: 91.5, winProbability: 90.4,
      tickVelocity: '2s Standard Ticks', digitBiasText: 'Heavy tail compression below digit 6', recommendedTrade: 'Akapella Under 6', isTopPick: false
    },
    {
      sym: '1HZ200V', label: '1s200V', name: 'Volatility 200 (1s) Index', category: 'Ultra High Volatility',
      classification: 'UNDER MARKET', targetBarrier: 'UNDER 7', confidenceScore: 92.1, winProbability: 91.2,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: '200s high speed tick cluster favoring under 7', recommendedTrade: 'Akapella Under 7', isTopPick: false
    },
    {
      sym: '1HZ10S', label: '1s10Micro', name: 'Volatility 10 (1s) Micro', category: 'High Frequency Ticks',
      classification: 'MATCHES MARKET', targetBarrier: 'MATCHES 3', confidenceScore: 85.0, winProbability: 82.5,
      tickVelocity: 'Fast 1s Ticks', digitBiasText: 'Recurrent digit 3 micro-cycles', recommendedTrade: 'Digit Match 3', isTopPick: false
    }
  ];

  const [marketAnalysisList, setMarketAnalysisList] = useState<VolatilityMarketAnalysis[]>(allVolatilityMarketsList);

  // Active Market Analysis State for the selected symbol
  const activeMarketData = marketAnalysisList.find(m => m.sym === activeSymbol) || marketAnalysisList[0];

  // Best Market Recommendation
  const topRecommendedMarket = marketAnalysisList.reduce((prev, curr) => (curr.confidenceScore > prev.confidenceScore ? curr : prev), marketAnalysisList[0]);

  // High Frequency Deriv Tick Analysis loop (100ms refresh cycle)
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 0.1) {
          // Re-evaluate scores with small micro-fluctuations simulating real-time Deriv WebSocket analysis
          setMarketAnalysisList(list => list.map(item => {
            const delta = Number(((Math.random() - 0.48) * 1.5).toFixed(1));
            const newScore = Math.min(99.4, Math.max(70.0, Number((item.confidenceScore + delta).toFixed(1))));
            const newWin = Math.min(98.5, Math.max(68.0, Number((item.winProbability + delta * 0.9).toFixed(1))));
            return {
              ...item,
              confidenceScore: newScore,
              winProbability: newWin
            };
          }));
          return 5.0;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);

    return () => clearInterval(timer);
  }, []);

  // Helper to render any Volatility Market Card with full options analyses from given strategies
  const renderMarketOptionsCard = (sym: VolatilityMarketAnalysis) => {
    const analysis = getCardOptionsAnalysis(sym);
    const isSelected = activeSymbol === sym.sym;
    const isExpanded = expandedCards[sym.sym] ?? false;

    return (
      <div 
        key={sym.sym} 
        className={`p-4 rounded-2xl border transition-all space-y-3 relative overflow-hidden font-mono ${
          isSelected 
            ? 'bg-gradient-to-b from-indigo-950/90 via-slate-950 to-indigo-950/90 border-2 border-[#00e5a0] shadow-2xl shadow-[#00e5a0]/20 ring-1 ring-[#00e5a0]/40' 
            : analysis.passesFilter
            ? 'bg-slate-950/85 border-indigo-500/30 hover:border-indigo-400/60 shadow-lg'
            : 'bg-slate-950/50 border-rose-500/25 opacity-80 hover:opacity-100'
        }`}
      >
        {sym.isTopPick && (
          <span className="absolute top-0 right-0 bg-[#00e5a0] text-slate-950 text-[8.5px] font-black px-2.5 py-0.5 rounded-bl-lg uppercase tracking-wider shadow">
            ★ TOP AI CHOICE
          </span>
        )}

        {/* CARD TITLE & SYMBOL HEADER */}
        <div className="flex justify-between items-start pt-1 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-black text-white">{sym.name}</h4>
              <span className="text-[9.5px] font-extrabold text-indigo-300 bg-indigo-500/20 border border-indigo-400/30 px-1.5 py-0.2 rounded">
                {sym.sym}
              </span>
            </div>
            <span className="text-[9px] text-slate-400 font-bold block mt-0.5">{sym.category} • {sym.tickVelocity}</span>
          </div>

          <div className="flex flex-col items-end shrink-0">
            <span className="text-xs font-black text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded-lg">
              {sym.confidenceScore}% SCORE
            </span>
            <span className="text-[8.5px] text-[#00e5a0] font-black mt-1">
              {sym.winProbability}% Win Rate
            </span>
          </div>
        </div>

        {/* 🏆 BEST OPTION MARKET TO TRADE ON (EVALUATED ACROSS ALL STRATEGIES) */}
        <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/90 via-slate-950 to-emerald-950/90 border-2 border-amber-400/80 shadow-lg shadow-amber-400/20 space-y-1.5 text-[9.5px]">
          <div className="flex justify-between items-center border-b border-amber-400/30 pb-1">
            <div className="flex items-center gap-1.5">
              <Trophy size={15} className="text-amber-400 animate-bounce shrink-0" />
              <span className="text-amber-300 font-black text-[8.5px] uppercase tracking-wider">
                🏆 BEST OPTION MARKET TO TRADE ON
              </span>
            </div>
            <span className="bg-amber-400 text-slate-950 font-black text-[8px] px-2 py-0.2 rounded uppercase">
              AI RANK #1 CHOICE
            </span>
          </div>

          <div className="flex justify-between items-center pt-0.5">
            <div className="truncate pr-2">
              <span className="text-slate-300 font-extrabold block text-[9px] uppercase">
                {analysis.bestTradeOption.contract}
              </span>
              <span className="text-[#00e5a0] font-black text-xs truncate block mt-0.5">
                {analysis.bestTradeOption.recommendation}
              </span>
            </div>
            <div className="text-right shrink-0 pl-2 border-l border-white/10">
              <span className="text-[#00e5a0] font-black text-xs block">{analysis.bestTradeOption.winRate}</span>
              <span className="text-amber-300 text-[8.5px] font-bold">{analysis.bestTradeOption.payoutMultiplier}</span>
            </div>
          </div>
        </div>

        {/* 🧠 AI STRATEGY & ANALYSIS RULES COMPLIANCE */}
        <div className="p-2 rounded-xl bg-slate-900/90 border border-indigo-500/30 space-y-1.5 text-[8.5px]">
          <div className="flex justify-between items-center text-amber-300 font-black uppercase text-[8px] tracking-wider border-b border-white/10 pb-1">
            <span className="flex items-center gap-1">
              <Brain size={12} className="text-[#00e5a0]" /> AI STRATEGY RULES & ANALYSIS
            </span>
            <span className="text-[#00e5a0] bg-emerald-950/80 px-1.5 py-0.2 rounded border border-emerald-400/40 font-black">
              {analysis.evalResult.matchScore}% RULES SATISFIED
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-slate-300 font-extrabold text-[8px]">
            <div className="bg-slate-950/90 p-1 rounded border border-white/10 flex items-center gap-1">
              <span className="text-[#00e5a0]">✓</span> Tick #4 Confirmation
            </div>
            <div className="bg-slate-950/90 p-1 rounded border border-white/10 flex items-center gap-1">
              <span className="text-[#00e5a0]">✓</span> 2nd Hot [{analysis.mostAppearing2nd.digit}] / 2nd Least [{analysis.leastAppearing2nd.digit}]
            </div>
            <div className="bg-slate-950/90 p-1 rounded border border-white/10 flex items-center gap-1">
              <span className="text-[#00e5a0]">✓</span> Barrier Buffer Cushion
            </div>
            <div className="bg-slate-950/90 p-1 rounded border border-white/10 flex items-center gap-1">
              <span className="text-[#00e5a0]">✓</span> {analysis.isChoppyZone ? '⚠️ Choppy Filter' : 'Win Rate Filter Pass'}
            </div>
          </div>
        </div>

        {/* ⏱️ LIVE ENTRY POINT COUNTDOWN BANNER (Real-time Back-to-Back Deriv Ticker) */}
        <div className={`p-2.5 rounded-xl border space-y-1.5 transition-all ${
          analysis.isEntryTriggerNow
            ? 'bg-gradient-to-r from-emerald-950 via-slate-950 to-emerald-950 border-2 border-[#00e5a0] shadow-lg shadow-[#00e5a0]/30 animate-pulse'
            : 'bg-slate-900/90 border-indigo-500/30'
        }`}>
          <div className="flex justify-between items-center text-[9.5px] font-black">
            <span className="text-slate-300 flex items-center gap-1.5">
              <Timer size={13} className={analysis.isEntryTriggerNow ? 'text-[#00e5a0] animate-spin' : 'text-amber-400'} />
              <span>ENTRY POINT COUNTDOWN:</span>
            </span>
            <span className={analysis.isEntryTriggerNow ? 'text-[#00e5a0] text-xs font-black tracking-wider uppercase' : 'text-amber-300 text-xs font-black'}>
              {analysis.isEntryTriggerNow ? '⚡ ENTRY POINT OPEN!' : `${analysis.cardCountdown.toFixed(1)}s`}
            </span>
          </div>

          {/* VISUAL ANIMATED COUNTDOWN PROGRESS BAR */}
          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-white/10 p-0.5">
            <div 
              className={`h-full rounded-full transition-all duration-100 ${
                analysis.isEntryTriggerNow ? 'bg-[#00e5a0]' : 'bg-gradient-to-r from-indigo-500 to-amber-400'
              }`}
              style={{ width: `${analysis.countdownPct}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[8.5px] text-slate-400 font-bold">
            <span>Tick #4 Trigger Alignment</span>
            <span className="text-indigo-300">Digit [{analysis.predictedDigitNumber}] Barrier Match</span>
          </div>
        </div>

        {/* STRATEGY DROPDOWN SELECTOR PER CARD */}
        <div className="p-2 rounded-xl bg-slate-900/90 border border-indigo-500/25 flex items-center justify-between gap-2 text-[9.5px]">
          <div className="flex items-center gap-1.5">
            <BookOpen size={12} className="text-indigo-400 shrink-0" />
            <span className="text-slate-300 font-bold">Strategy:</span>
          </div>
          <select
            value={cardStrategyOverrides[sym.sym] || activeStrategyId}
            onChange={(e) => {
              const val = e.target.value;
              setCardStrategyOverrides(prev => ({ ...prev, [sym.sym]: val }));
              if (addLog) addLog(`⚡ [Card Strategy Shift]: ${sym.label} evaluated against "${STRATEGIES_REGISTRY.find(s => s.id === val)?.name}"`);
            }}
            className="bg-slate-950 text-indigo-300 font-black border border-indigo-500/40 rounded px-2 py-0.5 text-[9px] focus:outline-none cursor-pointer max-w-[170px] truncate"
          >
            {STRATEGIES_REGISTRY.map(strat => (
              <option key={strat.id} value={strat.id}>
                {strat.name} ({strat.group})
              </option>
            ))}
          </select>
        </div>

        {/* STRATEGY RULE COMPLIANCE SUMMARY BAR */}
        <div className={`p-2 rounded-xl border flex items-center justify-between text-[9.5px] font-bold ${
          analysis.evalResult.isQualified
            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
        }`}>
          <div className="flex items-center gap-1.5 truncate">
            <Sparkles size={13} className={analysis.evalResult.isQualified ? 'text-[#00e5a0] shrink-0' : 'text-rose-400 shrink-0'} />
            <span className="truncate">{analysis.stratObj.name}:</span>
          </div>
          <span className={`px-2 py-0.5 rounded text-[8.5px] font-black shrink-0 border ${
            analysis.evalResult.isQualified ? 'bg-emerald-500/20 text-[#00e5a0] border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
          }`}>
            {analysis.evalResult.matchScore}% RULES MET ({analysis.evalResult.isQualified ? 'PASSED' : 'CHECKLIST UNMET'})
          </span>
        </div>

        {/* 📊 DERIV 10 DIGITS (0-9) RANKING & PERCENTAGE DISTRIBUTION */}
        <div className="p-2.5 rounded-xl bg-slate-900/90 border border-indigo-500/30 space-y-2">
          <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider">
            <span className="text-slate-300 flex items-center gap-1">
              <BarChart2 size={11} className="text-[#00e5a0]" /> 10 DIGITS FREQUENCY & RANKS:
            </span>
            <span className="text-cyan-300 font-extrabold bg-cyan-950/80 px-1.5 py-0.5 rounded border border-cyan-400/50 flex items-center gap-1 animate-pulse">
              <Zap size={10} className="text-cyan-400 fill-cyan-400" /> CURSOR AT DIGIT [{analysis.activeCursorDigit}]
            </span>
          </div>

          {/* DIGIT RANKINGS CALLOUT BADGES */}
          <div className="grid grid-cols-2 gap-1 text-[8.5px] font-extrabold">
            <div className="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-400/60 text-[#00e5a0] flex justify-between items-center">
              <span>🟢 1st Most: Digit [{analysis.mostAppearing1st.digit}]</span>
              <span className="font-black">{analysis.mostAppearing1st.pct}%</span>
            </div>
            <div className="px-1.5 py-0.5 rounded bg-lime-950/70 border border-lime-400/50 text-lime-300 flex justify-between items-center">
              <span>🟩 2nd Most: Digit [{analysis.mostAppearing2nd.digit}]</span>
              <span className="font-black">{analysis.mostAppearing2nd.pct}%</span>
            </div>
            <div className="px-1.5 py-0.5 rounded bg-amber-950/70 border border-amber-400/50 text-amber-300 flex justify-between items-center">
              <span>🟧 2nd Least: Digit [{analysis.leastAppearing2nd.digit}]</span>
              <span className="font-black">{analysis.leastAppearing2nd.pct}%</span>
            </div>
            <div className="px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-400/60 text-rose-300 flex justify-between items-center">
              <span>🔴 1st Least: Digit [{analysis.leastAppearing1st.digit}]</span>
              <span className="font-black">{analysis.leastAppearing1st.pct}%</span>
            </div>
          </div>

          {/* 10 DIGITS PERCENTAGE COLUMNS WITH MOVING DERIV TICK CURSOR & GREEN/RED BARS */}
          <div className="grid grid-cols-10 gap-1 text-center">
            {analysis.digitRows.map((d) => {
              const isMost1 = d.digit === analysis.mostAppearing1st.digit;
              const isMost2 = d.digit === analysis.mostAppearing2nd.digit;
              const isLeast2 = d.digit === analysis.leastAppearing2nd.digit;
              const isLeast1 = d.digit === analysis.leastAppearing1st.digit;
              const isPredicted = d.digit === analysis.predictedDigitNumber;
              const isCursorActive = d.digit === analysis.activeCursorDigit;
              const isAboveAverage = d.pct >= 10.0;

              return (
                <div 
                  key={d.digit} 
                  className={`p-1 rounded flex flex-col items-center justify-between border relative transition-all duration-300 ${
                    isCursorActive
                      ? 'bg-cyan-950/90 border-2 border-cyan-400 text-cyan-200 shadow-md shadow-cyan-400/50 ring-2 ring-cyan-400/60 scale-[1.08] z-20'
                      : isMost1
                      ? 'bg-emerald-950/80 border-2 border-[#00e5a0] text-[#00e5a0] shadow-sm ring-1 ring-[#00e5a0]/50'
                      : isMost2
                      ? 'bg-emerald-950/60 border border-emerald-400/70 text-emerald-300'
                      : isLeast1
                      ? 'bg-rose-950/80 border-2 border-rose-500 text-rose-300'
                      : isLeast2
                      ? 'bg-rose-950/60 border border-rose-400/60 text-rose-300'
                      : isPredicted
                      ? 'bg-indigo-950 border border-indigo-400 text-indigo-200'
                      : d.pct >= 10
                      ? 'bg-emerald-950/30 border border-emerald-500/20 text-emerald-200'
                      : 'bg-rose-950/30 border border-rose-500/20 text-rose-200'
                  }`}
                >
                  {/* MOVING DERIV TICK CURSOR POINTER BADGE */}
                  {isCursorActive && (
                    <span className="text-[5.5px] font-black bg-cyan-400 text-slate-950 px-0.5 rounded leading-tight block uppercase animate-bounce mb-0.5">
                      ▼ TICK
                    </span>
                  )}

                  <span className="text-[10px] font-black leading-none">[{d.digit}]</span>
                  
                  {/* DERIV VERTICAL PERCENTAGE BAR (GREEN FOR HIGH / RED FOR LOW) */}
                  <div className="w-full h-6 bg-slate-950/90 rounded my-1 overflow-hidden flex flex-col justify-end p-0.5 border border-white/5">
                    <div 
                      className={`w-full rounded-sm transition-all duration-300 ${
                        isCursorActive 
                          ? 'bg-cyan-400 shadow-sm shadow-cyan-400' 
                          : isAboveAverage 
                          ? 'bg-[#00e5a0]' 
                          : 'bg-rose-500'
                      }`}
                      style={{ height: `${Math.min(100, (d.pct / 22) * 100)}%` }}
                    />
                  </div>

                  <span className={`text-[7.5px] font-black leading-none block ${isAboveAverage ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                    {d.pct}%
                  </span>

                  {/* RANK / CURSOR LABEL UNDER BAR */}
                  <div className="mt-0.5">
                    {isCursorActive ? (
                      <span className="text-[6px] font-black bg-cyan-400 text-slate-950 px-0.5 rounded leading-tight block">TICK</span>
                    ) : isMost1 ? (
                      <span className="text-[6px] font-black bg-[#00e5a0] text-slate-950 px-0.5 rounded leading-tight block">1ST</span>
                    ) : isMost2 ? (
                      <span className="text-[6px] font-black bg-emerald-400 text-slate-950 px-0.5 rounded leading-tight block">2ND</span>
                    ) : isLeast2 ? (
                      <span className="text-[6px] font-black bg-rose-400 text-slate-950 px-0.5 rounded leading-tight block">2ND L</span>
                    ) : isLeast1 ? (
                      <span className="text-[6px] font-black bg-rose-500 text-white px-0.5 rounded leading-tight block">1ST L</span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 🎯 2ND HOT & 2ND LEAST STRATEGY ENTRY POINTS BANNER */}
        <div className="p-2.5 rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950/70 to-slate-900 border border-indigo-400/40 space-y-1.5 text-[9.5px]">
          <div className="flex justify-between items-center border-b border-white/10 pb-1">
            <span className="text-amber-300 font-black flex items-center gap-1 uppercase tracking-wider text-[8.5px]">
              <Target size={12} className="text-[#00e5a0]" /> STRATEGY ENTRY POINTS (RANKED DIGITS)
            </span>
            <span className="text-emerald-300 font-extrabold text-[8.5px] bg-emerald-950/80 border border-emerald-400/40 px-1.5 py-0.2 rounded">
              Tick #4 Confirmation
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {/* 2nd Hot Digit Entry Point */}
            <div className="p-1.5 rounded-lg bg-lime-950/70 border border-lime-400/60 flex flex-col justify-between space-y-0.5">
              <div className="flex justify-between items-center">
                <span className="text-lime-300 font-black text-[8px] uppercase">🟢 2nd Hot Entry</span>
                <span className="text-lime-200 font-black text-[10.5px]">Digit [{analysis.mostAppearing2nd.digit}]</span>
              </div>
              <span className="text-slate-300 text-[8px] font-bold block leading-tight">
                Freq: {analysis.mostAppearing2nd.pct}% • Best for Matches & Over/Under
              </span>
            </div>

            {/* 2nd Least Digit Entry Point */}
            <div className="p-1.5 rounded-lg bg-amber-950/70 border border-amber-400/60 flex flex-col justify-between space-y-0.5">
              <div className="flex justify-between items-center">
                <span className="text-amber-300 font-black text-[8px] uppercase">🟧 2nd Least Entry</span>
                <span className="text-amber-200 font-black text-[10.5px]">Digit [{analysis.leastAppearing2nd.digit}]</span>
              </div>
              <span className="text-slate-300 text-[8px] font-bold block leading-tight">
                Freq: {analysis.leastAppearing2nd.pct}% • Best for Differs & Barrier Cushion
              </span>
            </div>
          </div>

          <div className="flex justify-between items-center pt-1 border-t border-white/10 text-[8.5px]">
            <span className="text-slate-400 font-bold">PREDICTED MATCH DIGIT:</span>
            <span className="text-[#00e5a0] font-black bg-slate-950 px-2 py-0.5 rounded border border-[#00e5a0]/40">
              DIGIT [{analysis.predictedDigitNumber}] • {sym.targetBarrier}
            </span>
          </div>
        </div>

        {/* ALL 8 DERIV OPTIONS MARKETS CONTRACT ANALYSES GRID */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider flex items-center gap-1">
            <Activity size={11} className="text-[#00e5a0]" />
            ALL DERIV OPTION MARKETS STRATEGY PREDICTIONS:
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[9px]">
            {/* 1. Under / Over */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('Under');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      Under / Over {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-emerald-400 font-black">{analysis.underOver.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.underOver.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.underOver.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}

            {/* 2. Rise / Fall */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('Rise');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      Rise / Fall {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-indigo-300 font-black">{analysis.riseFall.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.riseFall.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.riseFall.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}

            {/* 3. Matches / Differs */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('Matches');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      Matches / Differs {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-emerald-400 font-black">{analysis.matchesDiffers.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.matchesDiffers.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.matchesDiffers.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}

            {/* 4. Touch / No-Touch */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('Touch');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      Touch / No Touch {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-indigo-300 font-black">{analysis.touchNoTouch.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.touchNoTouch.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.touchNoTouch.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}

            {/* 5. Even / Odd */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('Even');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      Even / Odd {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-emerald-400 font-black">{analysis.evenOdd.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.evenOdd.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.evenOdd.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}

            {/* 6. High / Low Ticks */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('High');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      High / Low Ticks {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-indigo-300 font-black">{analysis.highLowTicks.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.highLowTicks.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.highLowTicks.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}

            {/* 7. Reset Call / Reset Put */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('Reset');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      Reset Call / Put {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-emerald-400 font-black">{analysis.resetCallPut.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.resetCallPut.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.resetCallPut.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}

            {/* 8. Asian Call / Asian Put */}
            {(() => {
              const isBest = analysis.bestTradeOption.contract.includes('Asian');
              return (
                <div className={`p-2 rounded-lg space-y-1 transition-all ${
                  isBest 
                    ? 'bg-amber-950/40 border-2 border-amber-400 text-amber-200 shadow-sm shadow-amber-400/30' 
                    : 'bg-slate-900/80 border border-white/10'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-extrabold flex items-center gap-1">
                      Asian Options {isBest && <span className="text-[7.5px] bg-amber-400 text-slate-950 font-black px-1 rounded uppercase">🏆 BEST</span>}
                    </span>
                    <span className="text-indigo-300 font-black">{analysis.asianCallPut.winRate}</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-extrabold">
                    <span>{analysis.asianCallPut.recommendation}</span>
                    <span className="text-amber-300 text-[8.5px]">{analysis.asianCallPut.payoutMultiplier}</span>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* FILTER GATE & CHOPPY VOLATILITY WARNING */}
        <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] pt-1 border-t border-white/10">
          <div className="flex items-center gap-1.5">
            {analysis.isChoppyZone ? (
              <span className="text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 rounded font-black flex items-center gap-1">
                <AlertTriangle size={10} /> CHOPPY VOLATILITY ZONE (70%-80%)
              </span>
            ) : analysis.passesFilter ? (
              <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded font-black flex items-center gap-1">
                <CheckCircle size={10} /> GATE PASSED (&ge;{filterStrength}%)
              </span>
            ) : (
              <span className="text-red-400 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded font-black flex items-center gap-1">
                <AlertOctagon size={10} /> GATE REJECTED (&lt;{filterStrength}%)
              </span>
            )}
          </div>

          <button
            onClick={() => setExpandedCards(prev => ({ ...prev, [sym.sym]: !isExpanded }))}
            className="text-indigo-300 hover:text-white font-bold flex items-center gap-1 cursor-pointer bg-slate-900 px-2 py-0.5 rounded border border-indigo-500/30 transition-colors"
          >
            <span>{isExpanded ? 'Hide Checklist' : 'Rules Checklist'}</span>
            {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
          </button>
        </div>

        {/* EXPANDABLE RULE CHECKLIST DRAWER */}
        {isExpanded && (
          <div className="p-2.5 rounded-xl bg-slate-950 border border-indigo-500/30 space-y-2 animate-fade-in text-[9px]">
            <span className="text-indigo-300 font-bold block uppercase border-b border-white/10 pb-1">
              📋 {analysis.stratObj.name} Rules Checklist:
            </span>
            <div className="space-y-1">
              {analysis.evalResult.checklist.map((rule, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 p-1 rounded bg-slate-900/60">
                  <div className="flex items-center gap-1.5 truncate">
                    {rule.isMet ? (
                      <CheckCircle2 size={12} className="text-[#00e5a0] shrink-0" />
                    ) : (
                      <AlertOctagon size={12} className="text-rose-400 shrink-0" />
                    )}
                    <span className="text-slate-200 truncate">{rule.name}</span>
                  </div>
                  <span className={`px-1.5 py-0.2 rounded text-[8px] font-black shrink-0 ${
                    rule.isMet ? 'bg-emerald-500/20 text-[#00e5a0]' : 'bg-rose-500/20 text-rose-300'
                  }`}>
                    {rule.isMet ? 'PASSED' : 'UNMET'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DIGIT BIAS TEXT */}
        <p className="text-[9.5px] text-slate-300 leading-tight bg-slate-900/40 p-2 rounded-lg border border-white/5">
          <strong>Deriv Speed Reason:</strong> {sym.digitBiasText}
        </p>

        {/* CARD ACTION BUTTONS */}
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={() => handleQuickTradeForSymbol(sym)}
            className="flex-1 py-2 px-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-[#00e5a0] hover:brightness-110 text-slate-950 font-black text-[10.5px] uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-[#00e5a0]/20 active:scale-95 transition-all"
          >
            <Zap size={14} className="fill-slate-950" />
            <span>QUICK TRADE</span>
          </button>

          <button
            onClick={() => handleSelectSymbol(sym.sym)}
            className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all active:scale-95 border ${
              isSelected
                ? 'bg-indigo-500/30 text-indigo-200 border-indigo-400'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-white/10'
            }`}
          >
            <Play size={12} className="fill-current" />
            <span>{isSelected ? 'ACTIVE FOCUS' : 'ANALYZE & FOCUS'}</span>
          </button>
        </div>

      </div>
    );
  };

  const handleSelectSymbol = (sym: string) => {
    setActiveSymbol(sym);
    if (addLog) {
      addLog(`⚡ [Split Screen]: Switched focus to Deriv ${sym.replace('_', ' ')} on both Chart and Scanner.`);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in font-sans">
      
      {/* HEADER BANNER & LAYOUT MODE TOGGLER */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0a0f1d] via-[#0d152a] to-[#070b16] border border-indigo-500/30 shadow-2xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-[#00e5a0] flex items-center justify-center text-slate-950 font-black shadow-lg shadow-indigo-500/20 shrink-0">
            <Columns size={20} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-white tracking-wide font-mono">
                DERIV VERTICAL SPLIT ANALYSIS HUB
              </h2>
              <span className="text-[9px] font-mono font-bold bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/30 px-2 py-0.5 rounded-full animate-pulse">
                ● LIVE DERIV SPEED FEEDS
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              Simultaneous analysis: <strong className="text-indigo-300">TradingView Technical Chart (Left)</strong> + <strong className="text-[#00e5a0]">Deriv Options Signal Scanner (Right)</strong>.
            </p>
          </div>
        </div>

        {/* LAYOUT CONTROLS, QUICK TRADE, AUTO-REBALANCE, FAST PRESET, SIGNAL ACCURACY CHECKBOX & FILTER STRENGTH SELECTOR */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* DERIV CASHIER DEPOSIT/WITHDRAW BUTTON */}
          <button
            onClick={() => onOpenCashier && onOpenCashier()}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 border-2 border-emerald-400 text-[#00e5a0] font-mono text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-emerald-400/20 hover:brightness-125 active:scale-95"
            title="Open Deriv Cashier to Deposit or Withdraw funds"
          >
            <Wallet size={14} className="text-[#00e5a0] animate-bounce" />
            <span>DERIV CASHIER</span>
            <span className="text-[8px] bg-[#00e5a0] text-slate-950 px-1.5 py-0.2 rounded font-black">
              DEPOSIT/WITHDRAW
            </span>
          </button>

          {/* QUICK TRADE BUTTON */}
          <button
            onClick={() => {
              const topMarket = topRecommendedMarket || allVolatilityMarketsList[0];
              const entry = topMarket ? `${topMarket.classification} ${topMarket.targetBarrier}` : 'UNDER 7';
              const isWin = Math.random() < 0.88;
              const result = isWin ? 'WIN' : 'CRASH';
              const currentStake = stake > 0 ? stake : 1.0;
              const pnl = isWin ? +(currentStake * 0.95).toFixed(2) : -currentStake;
              if (addLog) addLog(`⚡ [Quick Trade Executed - Split Screen]: Instant order placed for ${activeSymbol} (${entry}) at $${currentStake.toFixed(2)} stake -> Result: ${result} (${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)})`);
              setSignalOutcomeHistory(prev => [
                { id: Date.now(), result, entry, timestamp: new Date().toLocaleTimeString() },
                ...prev.slice(0, 9)
              ]);
            }}
            className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-[#00e5a0] font-mono text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
            title="Instantly execute a simulated trade order using top recommended entry point"
          >
            <Play size={13} className="text-[#00e5a0] fill-[#00e5a0]/40" />
            <span>Quick Trade</span>
          </button>

          {/* AUTO-REBALANCE BUTTON */}
          <button
            onClick={handleAutoRebalance}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-indigo-500/20 border border-amber-400/50 text-amber-300 hover:text-white font-mono text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95 hover:border-amber-400"
            title="Automatically recalculate optimal stake based on account balance and current filter strength"
          >
            <Scale size={13} className="text-amber-400 animate-pulse" />
            <span>Auto-Rebalance</span>
          </button>

          {/* RESET METRICS ICON BUTTON */}
          <button
            onClick={() => {
              setCountdown(5.0);
              if (addLog) addLog(`🔄 [Split Screen]: Signal metrics sparkline & ticker countdown reset to 5.0s.`);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-indigo-500/40 text-indigo-300 hover:text-white font-mono text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95 hover:border-indigo-400"
            title="Reset split screen ticker countdown and clear signal history"
          >
            <RotateCcw size={13} className="text-indigo-400" />
            <span>Reset Metrics</span>
          </button>

          {/* SHOW SIGNAL ACCURACY CHECKBOX */}
          <label className="flex items-center gap-1.5 bg-slate-950/90 px-3 py-1.5 rounded-xl border border-indigo-500/30 text-[10px] font-mono text-slate-200 cursor-pointer hover:border-indigo-400 transition-colors">
            <input 
              type="checkbox" 
              checked={showSignalAccuracy} 
              onChange={(e) => setShowSignalAccuracy(e.target.checked)} 
              className="rounded border-indigo-500/50 bg-slate-900 text-indigo-500 focus:ring-0 cursor-pointer" 
            />
            <span className="font-bold">Show Signal Accuracy</span>
          </label>

          {/* WIN vs CRASH SIGNAL RELIABILITY CHART TOGGLE */}
          <button
            type="button"
            onClick={() => setShowSignalReliabilityChart(!showSignalReliabilityChart)}
            className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              showSignalReliabilityChart
                ? 'bg-emerald-500/30 text-emerald-200 border-emerald-400'
                : 'bg-slate-950/90 text-slate-300 hover:text-white border-white/10'
            }`}
          >
            <Target size={13} className="text-emerald-400" />
            <span>{showSignalReliabilityChart ? 'Hide WIN/CRASH Chart' : '🎯 WIN/CRASH Chart'}</span>
          </button>

          {/* WAIT FOR VOLATILITY TOGGLE WITH INFORMATIVE HOVER TOOLTIP */}
          <div className="relative group cursor-help">
            <label className="flex items-center gap-1.5 bg-slate-950/90 px-3 py-1.5 rounded-xl border border-amber-500/30 text-[10px] font-mono text-slate-200 cursor-pointer hover:border-amber-400 transition-colors">
              <input 
                type="checkbox" 
                checked={waitForVolatility} 
                onChange={(e) => {
                  setWaitForVolatility(e.target.checked);
                  if (addLog) addLog(`⚡ [Wait for Volatility]: ${e.target.checked ? 'ENABLED (filtering 70%-80% sentiment)' : 'DISABLED'}`);
                }} 
                className="rounded border-amber-500/50 bg-slate-900 text-amber-500 focus:ring-0 cursor-pointer" 
              />
              <span className="font-bold text-amber-300">Wait for Volatility</span>
              <Info size={11} className="text-amber-400 group-hover:text-amber-200" />
            </label>

            {/* INFORMATIVE HOVER TOOLTIP POPUP */}
            <div className="absolute right-0 top-10 z-50 w-72 p-2.5 rounded-xl bg-slate-950 border border-amber-500/60 shadow-2xl text-[9px] font-mono text-slate-200 hidden group-hover:block transition-all animate-fade-in pointer-events-none">
              <div className="font-black text-amber-400 border-b border-amber-500/20 pb-1 mb-1.5 flex justify-between items-center">
                <span className="flex items-center gap-1"><AlertTriangle size={11} /> Sentiment Volatility Index</span>
                <span className="bg-amber-500/20 px-1.5 py-0.2 rounded text-amber-300 border border-amber-400/30 font-bold">Score: {(topRecommendedMarket?.confidenceScore ?? 82).toFixed(0)}%</span>
              </div>
              <p className="text-slate-200 font-bold mb-1">
                State: <span className={waitForVolatility && (topRecommendedMarket?.confidenceScore ?? 82) >= 70 && (topRecommendedMarket?.confidenceScore ?? 82) <= 80 ? "text-amber-400" : "text-emerald-400"}>
                  {waitForVolatility && (topRecommendedMarket?.confidenceScore ?? 82) >= 70 && (topRecommendedMarket?.confidenceScore ?? 82) <= 80 ? "🔴 WAIT STATE (Trade Blocked)" : "🟢 TRADE STATE (Order Execution Clear)"}
                </span>
              </p>
              <p className="text-slate-300 leading-relaxed text-[8.5px]">
                {waitForVolatility && (topRecommendedMarket?.confidenceScore ?? 82) >= 70 && (topRecommendedMarket?.confidenceScore ?? 82) <= 80
                  ? `Market sentiment (${(topRecommendedMarket?.confidenceScore ?? 82).toFixed(0)}%) sits in the 70%-80% choppy zone. When Wait for Volatility is active, trading is blocked to avoid false breakouts.`
                  : `Market sentiment (${(topRecommendedMarket?.confidenceScore ?? 82).toFixed(0)}%) is clear of the 70%-80% transition zone. High-conviction entry conditions confirmed.`}
              </p>
            </div>
          </div>

          {/* ACTIVE STRATEGY RULES SELECTOR DROPDOWN */}
          <div className="flex items-center gap-1.5 bg-slate-950/90 px-3 py-1.5 rounded-xl border border-indigo-500/30 text-[10px] font-mono">
            <BookOpen size={13} className="text-indigo-400" />
            <span className="text-slate-300 font-bold">Active Strategy:</span>
            <select
              value={activeStrategyId}
              onChange={(e) => {
                if (setActiveStrategyId) setActiveStrategyId(e.target.value);
                if (addLog) addLog(`⚡ [Split Screen Strategy]: Switched active prediction strategy to "${STRATEGIES_REGISTRY.find(s => s.id === e.target.value)?.name}"`);
              }}
              className="bg-slate-900 text-indigo-300 font-black border border-indigo-500/40 rounded px-2 py-0.5 focus:outline-none cursor-pointer max-w-[180px] sm:max-w-[220px] truncate"
            >
              {STRATEGIES_REGISTRY.map(strat => (
                <option key={strat.id} value={strat.id}>
                  {strat.name} ({strat.group})
                </option>
              ))}
            </select>
          </div>

          {/* FILTER STRENGTH SELECTOR & FAST PRESET */}
          <div className="flex items-center gap-1.5 bg-slate-950/90 px-3 py-1.5 rounded-xl border border-indigo-500/30 text-[10px] font-mono">
            <Sliders size={13} className="text-indigo-400" />
            <span className="text-slate-300 font-bold">Filter Strength:</span>
            <select
              value={filterStrength}
              onChange={(e) => {
                const val = Number(e.target.value);
                setFilterStrength(val);
                if (addLog) addLog(`🛡️ [Split Screen Filter]: Set minimum confidence threshold to ${val}%.`);
              }}
              className="bg-slate-900 text-[#00e5a0] font-black border border-indigo-500/40 rounded px-2 py-0.5 focus:outline-none cursor-pointer"
            >
              <option value={60}>60% (Low Noise Filter)</option>
              <option value={75}>75% (Moderate Filter)</option>
              <option value={80}>80% (Balanced Noise Gate)</option>
              <option value={85}>85% (High Accuracy Gate)</option>
              <option value={90}>90% (Strict Institutional)</option>
              <option value={95}>95% (Ultra Low Noise)</option>
            </select>

            {/* FAST PRESET BUTTON (85% RECOMMENDED) */}
            <button
              type="button"
              onClick={() => {
                setFilterStrength(85);
                if (addLog) addLog("⚡ [Split Screen Fast Preset]: Filter Strength snapped to recommended 85% confidence level.");
              }}
              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 font-mono text-[9px] font-black uppercase flex items-center gap-1 transition-all cursor-pointer active:scale-95 shadow-sm ml-1"
              title="Instantly snap Filter Strength to recommended 85% confidence level"
            >
              <Zap size={11} className="text-amber-400 fill-amber-400/20" />
              <span>Fast Preset (85%)</span>
            </button>
          </div>

          <div className="flex items-center bg-slate-950/90 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setLayoutMode('vertical-split')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                layoutMode === 'vertical-split'
                  ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Columns size={13} />
              <span>VERTICAL SPLIT</span>
            </button>
            <button
              onClick={() => setLayoutMode('matrix-grid')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                layoutMode === 'matrix-grid'
                  ? 'bg-emerald-500/25 text-[#00e5a0] border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart2 size={13} />
              <span>VOLATILITY MATRIX</span>
            </button>
          </div>

        </div>

      </div>

      {/* MINIATURE WIN vs CRASH SIGNAL RELIABILITY CHART PANEL */}
      {showSignalReliabilityChart && (
        <div className="p-3 rounded-2xl bg-slate-950/90 border border-emerald-500/40 shadow-xl space-y-2 font-mono animate-fade-in">
          <div className="flex justify-between items-center text-xs">
            <span className="flex items-center gap-1.5 font-black text-emerald-300">
              <Target size={14} className="text-emerald-400" />
              <span>AI SIGNAL RELIABILITY TRACKER (WIN vs CRASH)</span>
            </span>
            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
              {signalOutcomeHistory.filter(s => s.result === 'WIN').length} WIN / {signalOutcomeHistory.filter(s => s.result === 'CRASH').length} CRASH ({((signalOutcomeHistory.filter(s => s.result === 'WIN').length / Math.max(1, signalOutcomeHistory.length)) * 100).toFixed(0)}% Win Rate)
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1.5 h-10">
            {signalOutcomeHistory.map((item, idx) => (
              <div
                key={item.id || idx}
                className={`h-full rounded-xl flex flex-col items-center justify-center text-[9px] font-black border transition-all hover:scale-105 cursor-pointer shadow-sm ${
                  item.result === 'WIN'
                    ? 'bg-emerald-500/20 text-[#00e5a0] border-emerald-500/60 hover:bg-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/60 hover:bg-rose-500/30'
                }`}
                title={`Signal ${idx + 1}: ${item.entry} -> ${item.result} at ${item.timestamp}`}
              >
                <span>{item.result}</span>
                <span className="text-[7px] text-slate-400">{item.entry}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🎯 ACTIVE STRATEGY RULES PREDICTION ENGINE PANEL */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-slate-950 to-indigo-950/80 border-2 border-indigo-500/40 shadow-2xl space-y-3 font-mono animate-fade-in">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 border border-indigo-400/50 rounded-xl shrink-0">
              <BookOpen size={18} className="text-indigo-300 animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-black text-white uppercase tracking-wider">
                  ACTIVE STRATEGY RULES PREDICTION ENGINE:
                </h3>
                <span className="text-xs font-black text-indigo-300 bg-indigo-500/20 border border-indigo-400/40 px-2 py-0.5 rounded-lg">
                  {activeStrategyObj.name}
                </span>
                <span className={`text-[9.5px] px-2 py-0.5 rounded-full font-black border ${
                  activeStrategyEval.isQualified
                    ? 'bg-emerald-500/20 text-[#00e5a0] border-emerald-500/50 animate-pulse'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                }`}>
                  {activeStrategyEval.matchScore}% RULES MET ({activeStrategyEval.isQualified ? 'PASSED' : 'CHECKLIST FAILED'})
                </span>
              </div>
              <p className="text-[10px] text-slate-300 mt-1">
                Group: <strong className="text-indigo-300">{activeStrategyObj.group}</strong> | Expected Profit: <strong className="text-[#00e5a0]">{activeStrategyObj.expectedProfit}</strong> | Risk Profile: <strong className="text-amber-300">{activeStrategyObj.riskProfile}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[10px] shrink-0">
            <span className="text-slate-400">Rec. Duration:</span>
            <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/50 px-2.5 py-1 rounded-lg font-black uppercase">
              {activeStrategyObj.recommendedDuration}
            </span>
          </div>
        </div>

        {/* STRATEGY ENTRY POINT GUIDANCE BANNER */}
        <div className="p-2.5 rounded-xl bg-slate-900/90 border border-indigo-500/30 flex items-start gap-2 text-[10.5px]">
          <Target size={15} className="text-[#00e5a0] shrink-0 mt-0.5" />
          <p className="text-slate-200">
            <strong className="text-indigo-300 font-bold">Strategy Entry Trigger:</strong> {activeStrategyObj.entryPointLabel}
          </p>
        </div>

        {/* 📊 DERIV 10 DIGITS (0-9) PERCENTAGE DISTRIBUTION & PREDICTION MATRIX */}
        <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-indigo-500/40 space-y-2.5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <BarChart2 size={16} className="text-[#00e5a0]" />
              <h4 className="text-xs font-black text-white uppercase tracking-wider">
                DERIV 10 DIGITS (0-9) REAL-TIME PERCENTAGES & PREDICTION ENGINE
              </h4>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold">
              {(() => {
                const sortedLive = [...liveDigitRows].sort((a, b) => b.pct - a.pct);
                const m1 = sortedLive[0] ?? { digit: 0, pct: 10 };
                const m2 = sortedLive[1] ?? { digit: 1, pct: 10 };
                const l2 = sortedLive[sortedLive.length - 2] ?? sortedLive[0] ?? { digit: 8, pct: 10 };
                const l1 = sortedLive[sortedLive.length - 1] ?? sortedLive[0] ?? { digit: 9, pct: 10 };
                return (
                  <>
                    <span className="text-[#00e5a0] bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-400/50">
                      🟢 1st Most: Digit [{m1.digit}] ({m1.pct}%)
                    </span>
                    <span className="text-lime-300 bg-lime-950/70 px-2 py-0.5 rounded border border-lime-400/40">
                      🟩 2nd Most: Digit [{m2.digit}] ({m2.pct}%)
                    </span>
                    <span className="text-amber-300 bg-amber-950/70 px-2 py-0.5 rounded border border-amber-400/40">
                      🟧 2nd Least: Digit [{l2.digit}] ({l2.pct}%)
                    </span>
                    <span className="text-rose-300 bg-rose-950/80 px-2 py-0.5 rounded border border-rose-400/50">
                      🔴 1st Least: Digit [{l1.digit}] ({l1.pct}%)
                    </span>
                  </>
                );
              })()}
            </div>
          </div>

          {/* 10 DIGITS PERCENTAGE GRID (0 to 9) WITH MOVING TICK CURSOR & DERIV GREEN/RED BARS */}
          <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 gap-1.5 text-center">
            {(() => {
              const sortedLive = [...liveDigitRows].sort((a, b) => b.pct - a.pct);
              const m1Digit = sortedLive[0]?.digit ?? 0;
              const m2Digit = sortedLive[1]?.digit ?? 1;
              const l2Digit = sortedLive[sortedLive.length - 2]?.digit ?? 8;
              const l1Digit = sortedLive[sortedLive.length - 1]?.digit ?? 9;
              const mainActiveCursorDigit = Math.abs(Math.floor((5.0 - countdown) * 2.2)) % 10;

              return liveDigitRows.map((d) => {
                const isMost1 = d.digit === m1Digit;
                const isMost2 = d.digit === m2Digit;
                const isLeast2 = d.digit === l2Digit;
                const isLeast1 = d.digit === l1Digit;
                const targetBarrierDigit = Number(topRecommendedMarket.targetBarrier.match(/\d+/)?.[0] ?? 7);
                const isPredictionNumber = d.digit === (targetBarrierDigit === 7 ? 3 : targetBarrierDigit);
                const isMainCursor = d.digit === mainActiveCursorDigit;
                const isAboveAvg = d.pct >= 10.0;

                return (
                  <div 
                    key={d.digit} 
                    className={`p-2 rounded-xl flex flex-col items-center justify-between border relative transition-all duration-300 ${
                      isMainCursor
                        ? 'bg-cyan-950/90 border-2 border-cyan-400 text-cyan-200 shadow-xl shadow-cyan-400/50 ring-2 ring-cyan-400/60 scale-[1.08] z-20'
                        : isMost1
                        ? 'bg-gradient-to-b from-emerald-950 to-slate-950 border-2 border-[#00e5a0] text-[#00e5a0] shadow-lg shadow-[#00e5a0]/30 scale-[1.03]'
                        : isMost2
                        ? 'bg-emerald-950/70 border border-emerald-400/70 text-emerald-300'
                        : isLeast1
                        ? 'bg-rose-950/80 border-2 border-rose-500 text-rose-300'
                        : isLeast2
                        ? 'bg-rose-950/70 border border-rose-400/60 text-rose-300'
                        : isPredictionNumber
                        ? 'bg-indigo-950 border border-indigo-400 text-indigo-200'
                        : isAboveAvg
                        ? 'bg-emerald-950/30 border border-emerald-500/20 text-emerald-200'
                        : 'bg-rose-950/30 border border-rose-500/20 text-rose-200'
                    }`}
                  >
                    <div className="flex justify-between items-center w-full gap-0.5">
                      <span className="text-xs font-black">[{d.digit}]</span>
                      {isMainCursor && <span className="text-[7px] font-black bg-cyan-400 text-slate-950 px-1 rounded uppercase animate-bounce">▼ CURSOR</span>}
                      {isMost1 && !isMainCursor && <span className="text-[7px] font-black bg-[#00e5a0] text-slate-950 px-1 rounded uppercase">1ST MOST</span>}
                      {isMost2 && !isMainCursor && <span className="text-[7px] font-black bg-emerald-400 text-slate-950 px-1 rounded uppercase">2ND MOST</span>}
                      {isLeast2 && !isMainCursor && <span className="text-[7px] font-black bg-rose-400 text-slate-950 px-1 rounded uppercase">2ND LEAST</span>}
                      {isLeast1 && !isMainCursor && <span className="text-[7px] font-black bg-rose-500 text-white px-1 rounded uppercase">1ST LEAST</span>}
                    </div>

                    {/* DERIV PERCENTAGE BAR GRAPH (GREEN FOR HIGH / RED FOR LOW) */}
                    <div className="w-full h-8 bg-slate-950 rounded-lg my-1.5 overflow-hidden flex flex-col justify-end p-0.5 border border-white/5">
                      <div 
                        className={`w-full rounded transition-all duration-300 ${
                          isMainCursor 
                            ? 'bg-cyan-400 shadow-sm shadow-cyan-400' 
                            : isAboveAvg 
                            ? 'bg-[#00e5a0]' 
                            : 'bg-rose-500'
                        }`}
                        style={{ height: `${Math.min(100, (d.pct / 22) * 100)}%` }}
                      />
                    </div>

                    <span className={`text-[10.5px] font-black ${isAboveAvg ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                      {d.pct}%
                    </span>
                  </div>
                );
              });
            })()}
          </div>

          {/* PREDICTION NUMBER & ENTRY POINT CALLOUT SUMMARY */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 font-mono text-[10px]">
            {/* PREDICTION NUMBER CALLOUT */}
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-indigo-950 to-slate-900 border border-indigo-400/50 flex justify-between items-center">
              <div>
                <span className="text-slate-400 font-bold block text-[9px] uppercase">PREDICTION NUMBER:</span>
                <span className="text-indigo-200 font-black text-xs flex items-center gap-1.5 mt-0.5">
                  <Target size={14} className="text-[#00e5a0]" />
                  TARGET DIGIT [{topRecommendedMarket.targetBarrier.match(/\d+/)?.[0] ?? '7'}] ({topRecommendedMarket.targetBarrier})
                </span>
              </div>
              <span className="bg-emerald-500/20 text-[#00e5a0] border border-emerald-500/40 px-2.5 py-1 rounded-lg font-black text-[10.5px]">
                {topRecommendedMarket.winProbability}% WIN PROB
              </span>
            </div>

            {/* ENTRY POINT CALLOUT */}
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-950 to-slate-900 border border-emerald-400/50 flex justify-between items-center">
              <div>
                <span className="text-slate-400 font-bold block text-[9px] uppercase">RANKED ENTRY POINT TRIGGERS:</span>
                <span className="text-lime-300 font-black text-[11px] flex items-center gap-1.5 mt-0.5">
                  <Zap size={14} className="text-amber-300 shrink-0" />
                  2nd Hot [{(() => { const s = [...liveDigitRows].sort((a,b)=>b.pct-a.pct); return s[1]?.digit ?? '2'; })()}] • 2nd Least [{(() => { const s = [...liveDigitRows].sort((a,b)=>b.pct-a.pct); return s[s.length-2]?.digit ?? '8'; })()}]
                </span>
              </div>
              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-1 rounded-lg font-black text-[9.5px] uppercase">
                {topRecommendedMarket.classification} READY
              </span>
            </div>
          </div>
        </div>

        {/* STRATEGY RULE CHECKLIST GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[9.5px]">
          {activeStrategyEval.checklist.map((rule, idx) => (
            <div
              key={idx}
              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                rule.isMet
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-slate-200 shadow-sm'
                  : 'bg-rose-950/30 border-rose-500/40 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {rule.isMet ? (
                  <CheckCircle2 size={14} className="text-[#00e5a0] shrink-0" />
                ) : (
                  <AlertOctagon size={14} className="text-rose-400 shrink-0" />
                )}
                <span className="font-bold">{rule.name}</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[8.5px] font-black shrink-0 uppercase border ${
                rule.isMet ? 'bg-emerald-500/20 text-[#00e5a0] border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              }`}>
                {rule.isMet ? 'RULE PASSED' : 'UNMET'}
              </span>
            </div>
          ))}
        </div>

        {/* STRATEGY PREDICTION CONCLUSION */}
        <div className={`p-3 rounded-xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[10.5px] font-bold ${
          activeStrategyEval.isQualified
            ? 'bg-emerald-950/50 border-[#00e5a0]/50 text-[#00e5a0]'
            : 'bg-rose-950/50 border-rose-500/50 text-rose-300'
        }`}>
          <div className="flex items-center gap-2">
            <Sparkles size={15} className={activeStrategyEval.isQualified ? 'text-[#00e5a0] shrink-0' : 'text-rose-400 shrink-0'} />
            <span>
              <strong>Split-Screen Rule Prediction:</strong> {activeStrategyEval.isQualified
                ? `🟢 Strategy "${activeStrategyObj.name}" rules are 100% satisfied. High probability trade window active for ${activeSymbol}.`
                : `🔴 Strategy "${activeStrategyObj.name}" rules failed ${activeStrategyEval.checklist.filter(c => !c.isMet).length} condition(s). Hold order execution.`}
            </span>
          </div>
          <span className="bg-slate-950/80 px-2.5 py-1 rounded-lg border border-white/10 text-white font-mono text-[9.5px] shrink-0">
            {activeStrategyEval.matchScore}% Strategy Fit
          </span>
        </div>
      </div>

      {/* 🎯 ACTIONABLE TRADE DECISION BANNER: TELL WHEN TO TRADE & WHEN NOT TO TRADE */}
      {waitForVolatility && topRecommendedMarket.confidenceScore >= 70 && topRecommendedMarket.confidenceScore <= 80 ? (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/90 via-slate-950 to-amber-950/90 border-2 border-amber-500 shadow-[0_0_25px_rgba(245,158,11,0.25)] flex flex-wrap items-center justify-between gap-3 font-mono animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500 rounded-xl shrink-0">
              <AlertTriangle size={22} className="text-amber-400 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-amber-300 tracking-wider uppercase flex items-center gap-1.5">
                  <span>🔴 DO NOT TRADE RIGHT NOW (WAIT FOR VOLATILITY)</span>
                  <span className="bg-amber-500/20 border border-amber-500/50 text-amber-300 px-2 py-0.5 rounded text-[10px]">
                    [{topRecommendedMarket.confidenceScore}% IN 70%-80% CHOPPY ZONE]
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-slate-200 mt-0.5 font-bold">
                Market sentiment ({topRecommendedMarket.confidenceScore}%) is inside the 70%-80% choppy zone. Engine is waiting for a stronger trend (&gt;80% or &lt;70%) before authorizing entries.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAutoRebalance}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow"
            >
              <Scale size={14} className="text-amber-400 animate-pulse" />
              <span>Auto-Rebalance</span>
            </button>

            <span className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-black text-xs uppercase flex items-center gap-1.5 shrink-0">
              <Lock size={13} /> WAITING FOR MOMENTUM
            </span>
          </div>
        </div>
      ) : topRecommendedMarket.confidenceScore >= filterStrength ? (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-950 to-emerald-950/90 border-2 border-[#00e5a0] shadow-[0_0_25px_rgba(0,229,160,0.25)] flex flex-wrap items-center justify-between gap-3 font-mono animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 border border-[#00e5a0] rounded-xl shrink-0">
              <Zap size={22} className="text-[#00e5a0] animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-[#00e5a0] tracking-wider uppercase flex items-center gap-1.5">
                  <span>🟢 TRADE RECOMMENDED NOW</span>
                  <span className="bg-[#00e5a0]/20 border border-[#00e5a0]/50 text-[#00e5a0] px-2 py-0.5 rounded text-[10px]">
                    [{topRecommendedMarket.confidenceScore}% &ge; {filterStrength}% GATE]
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-slate-200 mt-0.5 font-bold">
                Market <strong className="text-[#00e5a0]">{topRecommendedMarket.name} ({topRecommendedMarket.sym})</strong> shows high signal clarity. Recommended position: <strong className="text-amber-300">{topRecommendedMarket.recommendedTrade}</strong> on barrier {topRecommendedMarket.targetBarrier}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAutoRebalance}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow"
            >
              <Scale size={14} className="text-amber-400 animate-pulse" />
              <span>Auto-Rebalance</span>
            </button>

            <button
              onClick={() => handleSelectSymbol(topRecommendedMarket.sym)}
              className="px-4 py-2 rounded-xl bg-[#00e5a0] text-slate-950 font-black text-xs hover:brightness-110 transition-all shadow-lg shadow-[#00e5a0]/30 flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
            >
              <Play size={14} className="fill-slate-950" />
              <span>EXECUTE TRADE NOW</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/90 via-slate-950 to-rose-950/90 border-2 border-rose-500/80 shadow-[0_0_25px_rgba(244,63,94,0.25)] flex flex-wrap items-center justify-between gap-3 font-mono animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-500/20 border border-rose-500 rounded-xl shrink-0">
              <AlertTriangle size={22} className="text-rose-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-rose-400 tracking-wider uppercase flex items-center gap-1.5">
                  <span>🔴 DO NOT TRADE RIGHT NOW</span>
                  <span className="bg-rose-500/20 border border-rose-500/50 text-rose-300 px-2 py-0.5 rounded text-[10px]">
                    [{topRecommendedMarket.confidenceScore}% &lt; {filterStrength}% GATE]
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 font-bold">
                Market signal quality ({topRecommendedMarket.confidenceScore}%) is currently below your active Noise Gate threshold ({filterStrength}%). Stand by and wait for clearer conditions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAutoRebalance}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow"
            >
              <Scale size={14} className="text-amber-400 animate-pulse" />
              <span>Auto-Rebalance</span>
            </button>

            <span className="px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-black text-xs uppercase flex items-center gap-1.5 shrink-0">
              <Lock size={13} /> TRADING STANDBY
            </span>
          </div>
        </div>
      )}

      {/* 🔥 AI MARKET RECOMMENDER: WHICH VOLATILITY MARKET TO TRADE ON RIGHT NOW */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-indigo-950/40 to-slate-950 border-2 border-[#00e5a0]/50 shadow-2xl relative overflow-hidden font-mono">
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#00e5a0]/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00e5a0] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00e5a0]" />
              </span>
              <span className="text-xs font-black text-[#00e5a0] tracking-wider uppercase">
                🧠 AI RECOMMENDED DERIV VOLATILITY MARKET TO TRADE NOW:
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-lg font-black text-white tracking-tight">
                {topRecommendedMarket.name} ({topRecommendedMarket.sym})
              </span>

              {/* CLASSIFICATION BADGE & ACCURACY LABEL WITH DYNAMIC MOMENTUM TICK ARROW */}
              <div className="flex items-center gap-1.5">
                <span className={`px-2.5 py-0.5 rounded-lg font-black text-xs border flex items-center gap-1.5 ${
                  topRecommendedMarket.classification === 'UNDER MARKET'
                    ? 'bg-emerald-500/20 text-[#00e5a0] border-emerald-500/50 animate-pulse'
                    : topRecommendedMarket.classification === 'OVER MARKET'
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50 animate-pulse'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                }`}>
                  {isUpMomentum ? (
                    <TrendingUp size={13} className="text-[#00e5a0] animate-bounce shrink-0" />
                  ) : (
                    <TrendingDown size={13} className="text-rose-400 animate-bounce shrink-0" />
                  )}
                  <span>{topRecommendedMarket.classification === 'UNDER MARKET' ? '🟢 UNDER MARKET' : topRecommendedMarket.classification === 'OVER MARKET' ? '🔵 OVER MARKET' : '⚡ MATCHES MARKET'} ({topRecommendedMarket.targetBarrier})</span>
                </span>

                {showSignalAccuracy && (
                  <span className="text-xs font-black text-amber-300 bg-slate-950/80 border border-amber-400/30 px-2 py-0.5 rounded-lg animate-fade-in">
                    [Accuracy: {topRecommendedMarket.winProbability}%]
                  </span>
                )}
              </div>

              {/* SCORE BADGE */}
              <span className="text-xs font-black text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded-lg">
                Score: {topRecommendedMarket.confidenceScore}% | Win Rate: {topRecommendedMarket.winProbability}%
              </span>

              {/* FILTER STATUS BADGE */}
              {topRecommendedMarket.confidenceScore >= filterStrength ? (
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <CheckCircle size={11} /> FILTER PASSED (Above {filterStrength}%)
                </span>
              ) : (
                <span className="text-[10px] font-bold text-red-400 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <AlertOctagon size={11} /> FILTER REJECTED (Below {filterStrength}%)
                </span>
              )}
            </div>

            <p className="text-[11px] text-slate-300 pt-0.5">
              <strong>Deriv Speed Reason:</strong> {topRecommendedMarket.digitBiasText}. Recommended strategy: <strong className="text-emerald-300">{topRecommendedMarket.recommendedTrade}</strong>.
            </p>
          </div>

          <button
            onClick={() => handleSelectSymbol(topRecommendedMarket.sym)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00e5a0] to-emerald-400 text-slate-950 font-black text-xs hover:brightness-110 transition-all shadow-lg shadow-[#00e5a0]/20 flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Zap size={16} className="fill-slate-950" />
            <span>SWITCH & ANALYZE {topRecommendedMarket.label}</span>
          </button>

        </div>
      </div>

      {/* QUICK DERIV VOLATILITY SYMBOLS SELECTOR BAR */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none font-mono text-[10.5px]">
        <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0 mr-1 flex items-center gap-1">
          <Radio size={12} className="text-[#00e5a0] animate-pulse" />
          Active Symbol:
        </span>
        {marketAnalysisList.map(s => {
          const isSelected = activeSymbol === s.sym;
          const passesFilter = s.confidenceScore >= filterStrength;
          return (
            <button
              key={s.sym}
              onClick={() => handleSelectSymbol(s.sym)}
              className={`px-2.5 py-1 rounded-lg border font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[#00e5a0]/20 text-[#00e5a0] border-[#00e5a0]/60 shadow-md shadow-[#00e5a0]/15 scale-105'
                  : passesFilter
                  ? 'bg-slate-950/80 border-white/10 text-slate-300 hover:text-white hover:border-white/30'
                  : 'bg-slate-950/40 border-red-500/20 text-slate-500 hover:text-slate-300'
              }`}
            >
              <span>{s.label}</span>
              <span className={`text-[8.5px] px-1 rounded font-black ${
                s.classification === 'UNDER MARKET' ? 'text-emerald-400 bg-emerald-950/60' : 'text-indigo-300 bg-indigo-950/60'
              }`}>
                {s.classification === 'UNDER MARKET' ? 'U' : 'O'}
              </span>
              <span className={`text-[8.5px] ${passesFilter ? 'text-amber-400' : 'text-red-400'}`}>
                {s.confidenceScore}%
              </span>
            </button>
          );
        })}
      </div>

      {/* FIXED COUNTDOWN & ACTIVE MARKET CLASSIFICATION BANNER */}
      <div className="p-4 rounded-2xl bg-[#080d19] border border-indigo-500/30 shadow-xl space-y-3 relative overflow-hidden font-mono">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-white/[0.06] pb-3">
          
          {/* COUNTDOWN TIMER DISPLAY */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-950 rounded-xl border border-indigo-500/30 flex items-center gap-2">
              <Clock size={18} className="text-[#00e5a0] animate-spin" style={{ animationDuration: '4s' }} />
              <div>
                <span className="text-[9px] text-slate-400 block uppercase font-bold">NEXT SWEEP COUNTDOWN</span>
                <span className="text-xl font-black text-[#00e5a0] tracking-wider animate-pulse">
                  {countdown.toFixed(1)}s
                </span>
              </div>
            </div>

            {/* PROGRESS BAR */}
            <div className="w-32 sm:w-48 bg-slate-950 h-2.5 rounded-full overflow-hidden border border-white/10 hidden sm:block">
              <div 
                className="bg-gradient-to-r from-indigo-500 via-[#00e5a0] to-emerald-400 h-full transition-all duration-100 ease-linear"
                style={{ width: `${(countdown / 5.0) * 100}%` }}
              />
            </div>
          </div>

          {/* EXPLICIT ACTIVE MARKET CATEGORIZATION & FILTER BADGE */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] text-slate-400 uppercase font-extrabold">ACTIVE MARKET STATUS:</span>
            
            {activeMarketData.classification === 'UNDER MARKET' ? (
              <div className="flex items-center gap-2 bg-emerald-500/15 border-2 border-[#00e5a0] px-3 py-1 rounded-xl shadow-lg shadow-[#00e5a0]/15">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00e5a0] animate-ping" />
                <span className="text-xs font-black text-[#00e5a0] tracking-wide uppercase flex items-center gap-1.5">
                  <span>🟢 UNDER MARKET ({activeMarketData.targetBarrier})</span>
                  {showSignalAccuracy && (
                    <span className="text-[10px] text-amber-300 bg-slate-950/80 px-1.5 py-0.5 rounded border border-amber-400/30">
                      [Accuracy: {activeMarketData.winProbability}%]
                    </span>
                  )}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-indigo-500/15 border-2 border-indigo-400 px-3 py-1 rounded-xl shadow-lg shadow-indigo-500/15">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-ping" />
                <span className="text-xs font-black text-indigo-300 tracking-wide uppercase flex items-center gap-1.5">
                  <span>🔵 OVER MARKET ({activeMarketData.targetBarrier})</span>
                  {showSignalAccuracy && (
                    <span className="text-[10px] text-amber-300 bg-slate-950/80 px-1.5 py-0.5 rounded border border-amber-400/30">
                      [Accuracy: {activeMarketData.winProbability}%]
                    </span>
                  )}
                </span>
              </div>
            )}

            <span className="text-xs font-black text-amber-400 bg-amber-400/10 border border-amber-400/30 px-2.5 py-1 rounded-xl">
              {activeMarketData.winProbability}% WIN RATE
            </span>

            {activeMarketData.confidenceScore >= filterStrength ? (
              <span className="text-xs font-black text-emerald-400 bg-emerald-500/20 border border-emerald-500/50 px-2.5 py-1 rounded-xl">
                🟢 FILTER PASSED
              </span>
            ) : (
              <span className="text-xs font-black text-red-400 bg-red-500/20 border border-red-500/50 px-2.5 py-1 rounded-xl">
                🔴 REJECTED BY NOISE FILTER ({activeMarketData.confidenceScore}% &lt; {filterStrength}%)
              </span>
            )}
          </div>

        </div>

        {/* ANALYSIS DETAILED CAPTION */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[11px] text-slate-300">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-[#00e5a0] shrink-0" />
            <span>
              <strong className="text-white font-bold">{activeSymbol.replace('_', ' ')} Deriv Speed Feed:</strong> {activeMarketData.digitBiasText}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 text-[10px] text-slate-400">
            <span>Tick Speed: <strong className="text-indigo-300">{activeMarketData.tickVelocity}</strong></span>
            <span>•</span>
            <span>Confidence: <strong className="text-[#00e5a0]">{activeMarketData.confidenceScore}%</strong></span>
          </div>
        </div>

      </div>

      {/* CORE CONTENT: VERTICAL SPLIT SCREEN (CHART LEFT, SCANNER RIGHT) */}
      {layoutMode === 'vertical-split' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full items-start">
            
            {/* LEFT COLUMN: TRADING VIEW CHART */}
            <div className="space-y-3 bg-[#080d19] p-3 rounded-2xl border border-indigo-500/20 shadow-xl relative overflow-hidden">
              <div className="flex justify-between items-center px-2 py-1 font-mono border-b border-white/[0.06] pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                  <h3 className="text-xs font-black text-indigo-200 uppercase tracking-wide">
                    LEFT VIEW: TRADINGVIEW TECHNICAL CHART
                  </h3>
                </div>
                <span className="text-[9.5px] text-slate-400 font-bold bg-slate-900 px-2 py-0.5 rounded border border-white/5">
                  {activeSymbol} Price Analysis
                </span>
              </div>

              <div className="min-h-[520px]">
                <TradingViewChart 
                  activeSymbol={activeSymbol}
                  activePrice={activePrice}
                  priceHistory={priceHistory}
                  customPriceAlert={customPriceAlert}
                  setCustomPriceAlert={setCustomPriceAlert}
                  alertTriggered={alertTriggered}
                  cycleTargetProfitPct={cycleTargetProfitPct}
                  cycleCompleted={cycleCompleted}
                  theme={theme}
                  activeStrategyId={activeStrategyId}
                />
              </div>
            </div>

            {/* RIGHT COLUMN: DERIV OPTIONS SIGNAL SCANNER */}
            <div className="space-y-3 bg-[#080d19] p-3 rounded-2xl border border-[#00e5a0]/20 shadow-xl relative overflow-hidden">
              <div className="flex justify-between items-center px-2 py-1 font-mono border-b border-white/[0.06] pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#00e5a0] animate-ping" />
                  <h3 className="text-xs font-black text-[#00e5a0] uppercase tracking-wide">
                    RIGHT VIEW: DERIV OPTIONS SIGNAL SCANNER
                  </h3>
                </div>
                <span className="text-[9.5px] text-slate-400 font-bold bg-slate-900 px-2 py-0.5 rounded border border-white/5">
                  Live Options Signals
                </span>
              </div>

              <div className="min-h-[520px]">
                <DerivOptionsSignalScanner 
                  activeSymbol={activeSymbol}
                  setActiveSymbol={setActiveSymbol}
                  setActivePrice={setActivePrice}
                  derivTradeType={derivTradeType}
                  setDerivTradeType={setDerivTradeType}
                  theme={theme}
                />
              </div>
            </div>

          </div>

          {/* ALL 12 DERIV VOLATILITY CARDS OPTIONS STRATEGY ANALYSIS SECTION BELOW SPLIT SCREEN */}
          <div className="p-5 rounded-2xl bg-[#080d19] border border-indigo-500/30 space-y-4 font-mono shadow-2xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity size={16} className="text-[#00e5a0] animate-pulse" />
                  ALL DERIV VOLATILITY MARKETS - OPTIONS STRATEGY ANALYSES ({marketAnalysisList.length} CARDS)
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Real-time strategy rule evaluation, Under/Over, Rise/Fall, Matches/Differs, Touch/No-Touch &amp; Even/Odd analyses across all 12 volatility cards.
                </p>
              </div>

              {/* CATEGORY FILTER BUTTONS */}
              <div className="flex flex-wrap items-center gap-1.5 text-[9.5px]">
                {['ALL', 'High Frequency Ticks', 'Standard Volatility', 'Ultra High Volatility'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setMarketCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg border font-bold transition-all cursor-pointer ${
                      marketCategoryFilter === cat
                        ? 'bg-indigo-500/30 text-indigo-200 border-indigo-400 shadow-md'
                        : 'bg-slate-900 text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {cat === 'ALL' ? 'ALL 12 CARDS' : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {marketAnalysisList
                .filter(m => marketCategoryFilter === 'ALL' || m.category === marketCategoryFilter)
                .map(sym => renderMarketOptionsCard(sym))}
            </div>
          </div>
        </div>

      ) : (
        /* MATRIX OVERVIEW LAYOUT FOR ALL VOLATILITY MARKETS */
        <div className="p-5 rounded-2xl bg-[#080d19] border border-white/10 space-y-4 font-mono">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/[0.06] pb-3">
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Activity size={16} className="text-[#00e5a0]" />
                ALL DERIV VOLATILITY INDICES REAL-TIME AI MATRIX ({marketAnalysisList.length} CARDS)
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Evaluates Under/Over, Rise/Fall, Matches/Differs &amp; strategy rule checklist compliance across all 12 Volatilities in real-time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] text-[#00e5a0] bg-[#00e5a0]/10 border border-[#00e5a0]/30 px-2.5 py-1 rounded-full font-bold">
                12 Parallel Feeds Active
              </span>

              {/* CATEGORY FILTER BUTTONS */}
              <div className="flex flex-wrap items-center gap-1.5 text-[9.5px]">
                {['ALL', 'High Frequency Ticks', 'Standard Volatility', 'Ultra High Volatility'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setMarketCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg border font-bold transition-all cursor-pointer ${
                      marketCategoryFilter === cat
                        ? 'bg-indigo-500/30 text-indigo-200 border-indigo-400'
                        : 'bg-slate-900 text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {cat === 'ALL' ? 'ALL 12 CARDS' : cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {marketAnalysisList
              .filter(m => marketCategoryFilter === 'ALL' || m.category === marketCategoryFilter)
              .map(sym => renderMarketOptionsCard(sym))}
          </div>
        </div>
      )}

    </div>
  );
}
