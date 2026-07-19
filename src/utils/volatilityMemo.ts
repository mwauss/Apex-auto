// Volatility Memoization Cache System
// Prevents redundant calculations during high-frequency tick updates

const volatilityCache = new Map<string, { stdDev: number; timestamp: number }>();

/**
 * Calculates the standard deviation of a series of price ticks, with cache-memoization
 * to keep the UI highly responsive during active bot runs.
 * 
 * @param symbol The asset symbol identifier
 * @param prices The array of price ticks
 * @returns The computed standard deviation
 */
export function getMemoizedVolatility(symbol: string, prices: number[]): number {
  if (!prices || prices.length < 2) return 0;
  
  // Create a unique key based on symbol, prices length, and latest price
  const latestPrice = prices[prices.length - 1];
  const cacheKey = `${symbol}-${prices.length}-${latestPrice}`;
  
  const cached = volatilityCache.get(cacheKey);
  // Cache is valid for 1.5 seconds to balance responsiveness with CPU offloading
  if (cached && Date.now() - cached.timestamp < 1500) {
    return cached.stdDev;
  }

  const sum = prices.reduce((s, x) => s + x, 0);
  const mean = sum / prices.length;
  const variance = prices.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / (prices.length - 1);
  const stdDev = Math.sqrt(variance);

  volatilityCache.set(cacheKey, { stdDev, timestamp: Date.now() });
  
  // Clean cache periodically if it gets too large
  if (volatilityCache.size > 100) {
    const now = Date.now();
    for (const [key, val] of volatilityCache.entries()) {
      if (now - val.timestamp > 5000) {
        volatilityCache.delete(key);
      }
    }
  }

  return stdDev;
}

/**
 * Memoized strategy success rate helper to prevent recomputations
 */
const rateCache = new Map<string, { successRate: number; timestamp: number }>();

export function getMemoizedSuccessRate(strategyId: string, winCount: number, lossCount: number): number {
  const cacheKey = `${strategyId}-${winCount}-${lossCount}`;
  const cached = rateCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < 3000) {
    return cached.successRate;
  }

  const total = winCount + lossCount;
  const successRate = total === 0 ? 0 : Number(((winCount / total) * 100).toFixed(1));
  
  rateCache.set(cacheKey, { successRate, timestamp: Date.now() });
  return successRate;
}
