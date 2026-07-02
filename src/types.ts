export type LogLevel = 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR' | 'SYSTEM' | 'TRADE';

export interface LogItem {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
}

export type BotStrategy = 'high-frequency-scalp' | 'leverage-grid' | 'arbitrage-neural' | 'momentum-breakout';

export interface StrategyDetails {
  id: BotStrategy;
  name: string;
  description: string;
  riskProfile: 'Low' | 'Medium' | 'High' | 'Extremely High';
  winRate: string;
  speed: string; // e.g. "50 trades/sec"
}

export interface TikTokReference {
  id: string;
  url: string;
  title: string;
  addedAt: string;
  category: 'Arbitrage Tutorial' | 'Risk Settings' | 'High-Speed Grid' | 'User Asset';
}

export interface TradeOrder {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  price: number;
  amount: number;
  multiplier: number;
  profitPercent: number;
  timestamp: string;
}

export interface BotState {
  isRunning: boolean;
  investmentAmount: number; // e.g. 1000
  targetProfitPercent: number; // e.g. 40
  currentProgressPercent: number; // e.g. 0-40 (or beyond)
  totalProfitsEarned: number;
  cyclesCompleted: number;
  activeStrategy: BotStrategy;
  leverage: number; // e.g. 50
  uptimeSeconds: number;
  totalTimeRemainingSeconds: number; // starts at 24 * 3600 (24 hours)
  hasCycleReset: boolean;
  activeOrders: TradeOrder[];
}
