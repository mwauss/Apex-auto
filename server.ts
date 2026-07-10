import express from 'express';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';

let currentFilename: string;
let currentDirname: string;

try {
  currentFilename = __filename;
  currentDirname = __dirname;
} catch {
  currentFilename = fileURLToPath(import.meta.url);
  currentDirname = path.dirname(currentFilename);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // Initialize SQLite Database
  const dbPath = path.join(process.cwd(), "local_bot.db");
  const db = new Database(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS ticks (
      id TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      price REAL NOT NULL,
      timestamp INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trades (
      id TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      type TEXT NOT NULL,
      price REAL NOT NULL,
      amount REAL NOT NULL,
      multiplier REAL NOT NULL,
      profitPercent REAL NOT NULL,
      outcome TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      strategyId TEXT NOT NULL,
      isBacktest INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      startTime INTEGER NOT NULL,
      endTime INTEGER,
      initialBalance REAL NOT NULL,
      finalBalance REAL,
      totalProfit REAL DEFAULT 0,
      winCount INTEGER DEFAULT 0,
      lossCount INTEGER DEFAULT 0,
      strategyId TEXT NOT NULL,
      isBacktest INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS chart_analyses (
      id TEXT PRIMARY KEY,
      timestamp INTEGER NOT NULL,
      imageUrl TEXT,
      pattern TEXT NOT NULL,
      entryPoints TEXT NOT NULL,
      exitPoints TEXT NOT NULL,
      timeFrame TEXT NOT NULL,
      sentiment TEXT NOT NULL,
      confidence TEXT NOT NULL,
      reasoning TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_ticks_symbol_timestamp ON ticks(symbol, timestamp);
    CREATE INDEX IF NOT EXISTS idx_trades_strategy ON trades(strategyId);
    CREATE INDEX IF NOT EXISTS idx_sessions_strategy ON sessions(strategyId);
    CREATE INDEX IF NOT EXISTS idx_chart_analyses_timestamp ON chart_analyses(timestamp);
  `);

  // --- API ROUTES ---

  // Database Status
  app.get('/api/database/status', (req, res) => {
    try {
      const tickCount = db.prepare('SELECT COUNT(*) as count FROM ticks').get() as { count: number };
      const tradeCount = db.prepare('SELECT COUNT(*) as count FROM trades').get() as { count: number };
      const sessionCount = db.prepare('SELECT COUNT(*) as count FROM sessions').get() as { count: number };
      
      res.json({
        status: 'active',
        dbPath,
        counts: {
          ticks: tickCount.count,
          trades: tradeCount.count,
          sessions: sessionCount.count
        }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Seed Historical Ticks
  app.post('/api/database/seed', (req, res) => {
    try {
      const { symbol = 'R_100', count = 2500 } = req.body;
      
      // Seed with random walk (Brownian motion)
      let price = symbol === 'R_100' ? 12500.0 : symbol === 'R_10' ? 150.0 : 500.0;
      const now = Date.now();
      const insertTick = db.prepare('INSERT OR REPLACE INTO ticks (id, symbol, price, timestamp) VALUES (?, ?, ?, ?)');
      
      db.transaction(() => {
        for (let i = 0; i < count; i++) {
          const timestamp = now - (count - i) * 1000; // 1s intervals
          const change = (Math.random() - 0.5) * (price * 0.0008);
          price += change;
          const id = `synthetic-${symbol}-${timestamp}`;
          insertTick.run(id, symbol, parseFloat(price.toFixed(4)), timestamp);
        }
      })();
      
      res.json({
        success: true,
        message: `Successfully seeded ${count} historical ticks for ${symbol} into SQLite.`,
        symbol,
        count
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Insert Live Tick
  app.post('/api/database/ticks', (req, res) => {
    try {
      const { symbol, price, timestamp } = req.body;
      if (!symbol || price === undefined || !timestamp) {
        return res.status(400).json({ error: 'Missing symbol, price, or timestamp' });
      }
      const id = `tick-${symbol}-${timestamp}`;
      db.prepare('INSERT OR REPLACE INTO ticks (id, symbol, price, timestamp) VALUES (?, ?, ?, ?)')
        .run(id, symbol, parseFloat(Number(price).toFixed(4)), Number(timestamp));
      res.json({ success: true, id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Ticks
  app.get('/api/database/ticks', (req, res) => {
    try {
      const { symbol = 'R_100', limit = 1000 } = req.query;
      const ticks = db.prepare('SELECT * FROM ticks WHERE symbol = ? ORDER BY timestamp DESC LIMIT ?')
        .all(symbol, Number(limit));
      res.json(ticks.reverse());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Insert/Update Trade
  app.post('/api/database/trades', (req, res) => {
    try {
      const { id, symbol, type, price, amount, multiplier, profitPercent, outcome, timestamp, strategyId, isBacktest = 0 } = req.body;
      db.prepare(`
        INSERT OR REPLACE INTO trades 
        (id, symbol, type, price, amount, multiplier, profitPercent, outcome, timestamp, strategyId, isBacktest)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, symbol, type, price, amount, multiplier, profitPercent, outcome, timestamp, strategyId, isBacktest);
      res.json({ success: true, id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Trades
  app.get('/api/database/trades', (req, res) => {
    try {
      const { limit = 100, isBacktest } = req.query;
      let query = 'SELECT * FROM trades';
      const params: any[] = [];
      
      if (isBacktest !== undefined) {
        query += ' WHERE isBacktest = ?';
        params.push(Number(isBacktest));
      }
      query += ' ORDER BY timestamp DESC LIMIT ?';
      params.push(Number(limit));
      
      const trades = db.prepare(query).all(...params);
      res.json(trades);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Clear Database
  app.post('/api/database/clear', (req, res) => {
    try {
      const { table } = req.body;
      if (table === 'ticks') {
        db.prepare('DELETE FROM ticks').run();
      } else if (table === 'trades') {
        db.prepare('DELETE FROM trades').run();
      } else if (table === 'sessions') {
        db.prepare('DELETE FROM sessions').run();
      } else {
        db.prepare('DELETE FROM ticks').run();
        db.prepare('DELETE FROM trades').run();
        db.prepare('DELETE FROM sessions').run();
      }
      res.json({ success: true, message: `Cleared table(s)` });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Insert/Update Session
  app.post('/api/database/sessions', (req, res) => {
    try {
      const { id, startTime, endTime, initialBalance, finalBalance, totalProfit, winCount, lossCount, strategyId, isBacktest = 0 } = req.body;
      db.prepare(`
        INSERT OR REPLACE INTO sessions 
        (id, startTime, endTime, initialBalance, finalBalance, totalProfit, winCount, lossCount, strategyId, isBacktest)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, startTime, endTime, initialBalance, finalBalance, totalProfit, winCount, lossCount, strategyId, isBacktest);
      res.json({ success: true, id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Sessions
  app.get('/api/database/sessions', (req, res) => {
    try {
      const { limit = 50, isBacktest } = req.query;
      let query = 'SELECT * FROM sessions';
      const params: any[] = [];
      
      if (isBacktest !== undefined) {
        query += ' WHERE isBacktest = ?';
        params.push(Number(isBacktest));
      }
      query += ' ORDER BY startTime DESC LIMIT ?';
      params.push(Number(limit));
      
      const sessions = db.prepare(query).all(...params);
      res.json(sessions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Backtest Strategy Simulation on SQLite ticks
  app.post('/api/database/backtest', (req, res) => {
    try {
      const {
        strategyId = 'akapella-under7',
        symbol = 'R_100',
        initialBalance = 1000,
        stake = 10,
        martingaleMultiplier = 1.5,
        maxMartingaleSteps = 3
      } = req.body;

      // Load historical ticks
      const ticks = db.prepare('SELECT * FROM ticks WHERE symbol = ? ORDER BY timestamp ASC')
        .all(symbol) as { id: string; symbol: string; price: number; timestamp: number }[];

      if (ticks.length < 50) {
        return res.status(400).json({
          error: `Insufficient tick data for backtesting. Currently, only ${ticks.length} ticks exist for ${symbol} in SQLite. Please seed the database first.`
        });
      }

      // Run strategy backtest simulation
      let balance = Number(initialBalance);
      let currentStake = Number(stake);
      let martingaleStep = 0;
      let wins = 0;
      let losses = 0;
      const backtestTrades: any[] = [];
      const sessionId = `backtest-${strategyId}-${Date.now()}`;

      const priceWindow: number[] = [];
      const windowSize = 20;

      for (let i = 0; i < ticks.length; i++) {
        const tick = ticks[i];
        priceWindow.push(tick.price);
        if (priceWindow.length > windowSize) {
          priceWindow.shift();
        }

        if (priceWindow.length < windowSize) continue;

        let entrySignal: 'CALL' | 'PUT' | 'UNDER' | 'OVER' | 'MATCHES' | null = null;
        let prediction = 7;

        const lastDigit = Math.floor(tick.price % 10);
        const digits = priceWindow.map(p => Math.floor(p % 10));
        const digitCounts = Array(10).fill(0);
        digits.forEach(d => digitCounts[d]++);
        const digitPcts = digitCounts.map(c => (c / priceWindow.length) * 100);

        // Map evaluation rules based on strategy configuration criteria
        if (strategyId.includes('under7')) {
          const highDigitsSum = digitPcts[7] + digitPcts[8] + digitPcts[9];
          if (highDigitsSum < 38 && lastDigit < 7) {
            entrySignal = 'UNDER';
            prediction = 7;
          }
        } else if (strategyId.includes('under8')) {
          const highDigitsSum = digitPcts[8] + digitPcts[9];
          if (highDigitsSum < 20 && lastDigit < 8) {
            entrySignal = 'UNDER';
            prediction = 8;
          }
        } else if (strategyId.includes('under6')) {
          const highDigitsSum = digitPcts[6] + digitPcts[7] + digitPcts[8] + digitPcts[9];
          if (highDigitsSum < 35 && lastDigit < 6) {
            entrySignal = 'UNDER';
            prediction = 6;
          }
        } else if (strategyId.includes('over0')) {
          if (digitPcts[0] < 10 && lastDigit > 0) {
            entrySignal = 'OVER';
            prediction = 0;
          }
        } else if (strategyId.includes('over1')) {
          if (digitPcts[0] < 10 && digitPcts[1] < 10 && lastDigit > 1) {
            entrySignal = 'OVER';
            prediction = 1;
          }
        } else if (strategyId.includes('over2')) {
          if (digitPcts[0] < 10 && digitPcts[1] < 10 && digitPcts[2] < 10 && lastDigit > 2) {
            entrySignal = 'OVER';
            prediction = 2;
          }
        } else if (strategyId.includes('matches')) {
          const targetDigit = Number(strategyId.split('-').pop() || '1');
          if (lastDigit === targetDigit) {
            entrySignal = 'MATCHES';
            prediction = targetDigit;
          }
        } else {
          // Default randomized simulator pattern match
          if (Math.random() < 0.15) {
            entrySignal = 'UNDER';
            prediction = 7;
          }
        }

        if (entrySignal && i + 1 < ticks.length) {
          const outcomeTick = ticks[i + 1];
          const outcomeDigit = Math.floor(outcomeTick.price % 10);
          let isWin = false;

          if (entrySignal === 'UNDER') {
            isWin = outcomeDigit < prediction;
          } else if (entrySignal === 'OVER') {
            isWin = outcomeDigit > prediction;
          } else if (entrySignal === 'MATCHES') {
            isWin = outcomeDigit === prediction;
          }

          let profitPercent = 40;
          if (entrySignal === 'MATCHES') profitPercent = 800;
          else if (prediction === 0) profitPercent = 10;
          else if (prediction === 1) profitPercent = 20;
          else if (prediction === 2) profitPercent = 30;
          else if (prediction === 8) profitPercent = 20;
          else if (prediction === 6) profitPercent = 50;

          let profitAmount = 0;
          let finalOutcome: 'WIN' | 'LOSS';

          if (isWin) {
            profitAmount = currentStake * (profitPercent / 100);
            balance += profitAmount;
            wins++;
            finalOutcome = 'WIN';
            // Reset martingale on win
            currentStake = Number(stake);
            martingaleStep = 0;
          } else {
            profitAmount = -currentStake;
            balance += profitAmount;
            losses++;
            finalOutcome = 'LOSS';
            // Martingale
            if (martingaleStep < maxMartingaleSteps) {
              currentStake = parseFloat((currentStake * martingaleMultiplier).toFixed(2));
              martingaleStep++;
            } else {
              currentStake = Number(stake);
              martingaleStep = 0;
            }
          }

          const tradeId = `bt-trade-${sessionId}-${i}`;
          const newTrade = {
            id: tradeId,
            symbol,
            type: entrySignal,
            price: tick.price,
            amount: currentStake,
            multiplier: 1,
            profitPercent: isWin ? profitPercent : -100,
            outcome: finalOutcome,
            timestamp: tick.timestamp,
            strategyId,
            isBacktest: 1
          };

          backtestTrades.push(newTrade);

          db.prepare(`
            INSERT INTO trades 
            (id, symbol, type, price, amount, multiplier, profitPercent, outcome, timestamp, strategyId, isBacktest)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
          `).run(
            newTrade.id,
            newTrade.symbol,
            newTrade.type,
            newTrade.price,
            newTrade.amount,
            newTrade.multiplier,
            newTrade.profitPercent,
            newTrade.outcome,
            newTrade.timestamp,
            newTrade.strategyId
          );

          // Fast forward to avoid evaluating consecutive overlapping entry points
          i += 3;
        }
      }

      const totalProfit = balance - Number(initialBalance);
      const endTime = Date.now();

      db.prepare(`
        INSERT INTO sessions 
        (id, startTime, endTime, initialBalance, finalBalance, totalProfit, winCount, lossCount, strategyId, isBacktest)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `).run(sessionId, endTime - 5000, endTime, Number(initialBalance), balance, totalProfit, wins, losses, strategyId);

      res.json({
        success: true,
        sessionId,
        summary: {
          strategyId,
          symbol,
          initialBalance,
          finalBalance: parseFloat(balance.toFixed(2)),
          totalProfit: parseFloat(totalProfit.toFixed(2)),
          winCount: wins,
          lossCount: losses,
          winRate: wins + losses > 0 ? parseFloat(((wins / (wins + losses)) * 100).toFixed(2)) : 0,
          totalTrades: wins + losses
        },
        trades: backtestTrades.slice(-100) // Return last 100 trades
      });

    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Analyze Chart Screenshot using Gemini AI
  app.post('/api/gemini/analyze-chart', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: 'GEMINI_API_KEY_MISSING',
          message: 'Gemini API key is not configured. Please add your GEMINI_API_KEY in the Settings > Secrets menu.'
        });
      }

      const { imageBase64, mimeType = 'image/png' } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: 'Missing imageBase64 parameter' });
      }

      // Strip standard base64 data URL prefix if present
      let cleanBase64 = imageBase64;
      if (imageBase64.includes(';base64,')) {
        cleanBase64 = imageBase64.split(';base64,').pop() || '';
      }

      // Lazy initialization of Gemini client
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const imagePart = {
        inlineData: {
          mimeType: mimeType,
          data: cleanBase64,
        },
      };

      const textPart = {
        text: `You are an expert technical financial analyst. Analyze this chart image or screenshot of a trading pair/index.
Identify and provide:
1. The chart pattern or current market context (e.g., support/resistance, trends, moving averages, candlesticks).
2. Suggested Entry Points (provide 1-2 specific entry prices or zones).
3. Suggested Exit Points (provide Take Profit levels and Stop Loss levels).
4. Suggested Time Frame (e.g. 5m, 15m, 1h, 4h, 1d) that would be best for this setup, with a brief explanation.
5. Overall Sentiment (Bullish, Bearish, or Neutral).
6. Your Confidence score (High, Medium, or Low).

Return your response as a valid, pure JSON object with no markdown block wrapping. The JSON must exactly follow this schema:
{
  "pattern": "Description of the visual chart pattern or price movement",
  "entryPoints": ["Entry Point 1", "Entry Point 2"],
  "exitPoints": {
    "takeProfit": ["Take Profit Level 1", "Take Profit Level 2"],
    "stopLoss": ["Stop Loss Level"]
  },
  "timeFrame": "Suggested timeframe with brief reasoning",
  "sentiment": "Bullish | Bearish | Neutral",
  "confidence": "High | Medium | Low",
  "reasoning": "A concise expert analysis explaining why these entry, exit, and timeframe recommendations are given."
}`
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts: [imagePart, textPart] },
        config: {
          responseMimeType: "application/json",
        }
      });

      if (!response.text) {
        throw new Error('Gemini returned an empty response.');
      }

      // Parse JSON from Gemini response
      let parsedAnalysis;
      try {
        parsedAnalysis = JSON.parse(response.text);
      } catch (jsonErr) {
        console.error('Failed to parse Gemini JSON output, falling back. Raw response:', response.text);
        parsedAnalysis = {
          pattern: 'Unknown Pattern',
          entryPoints: ['See reasoning'],
          exitPoints: { takeProfit: ['See reasoning'], stopLoss: ['See reasoning'] },
          timeFrame: 'Unknown',
          sentiment: 'Neutral',
          confidence: 'Low',
          reasoning: response.text
        };
      }

      // Save to SQLite
      const id = `analysis-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const timestamp = Date.now();
      
      const fullImageUrl = imageBase64.startsWith('data:') 
        ? imageBase64 
        : `data:${mimeType};base64,${cleanBase64}`;

      db.prepare(`
        INSERT INTO chart_analyses (id, timestamp, imageUrl, pattern, entryPoints, exitPoints, timeFrame, sentiment, confidence, reasoning)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        timestamp,
        fullImageUrl.length < 2000000 ? fullImageUrl : 'data:image/png;base64,',
        parsedAnalysis.pattern,
        JSON.stringify(parsedAnalysis.entryPoints),
        JSON.stringify(parsedAnalysis.exitPoints),
        parsedAnalysis.timeFrame,
        parsedAnalysis.sentiment,
        parsedAnalysis.confidence,
        parsedAnalysis.reasoning
      );

      res.json({
        id,
        timestamp,
        imageUrl: fullImageUrl.length < 2000000 ? fullImageUrl : undefined,
        ...parsedAnalysis
      });

    } catch (error: any) {
      console.error('Error in analyze-chart route:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get Chart Analyses History
  app.get('/api/database/analyses', (req, res) => {
    try {
      const { limit = 20 } = req.query;
      const analyses = db.prepare('SELECT * FROM chart_analyses ORDER BY timestamp DESC LIMIT ?')
        .all(Number(limit)) as any[];
      
      const parsedAnalyses = analyses.map(row => {
        try {
          return {
            id: row.id,
            timestamp: row.timestamp,
            imageUrl: row.imageUrl,
            pattern: row.pattern,
            entryPoints: JSON.parse(row.entryPoints),
            exitPoints: JSON.parse(row.exitPoints),
            timeFrame: row.timeFrame,
            sentiment: row.sentiment,
            confidence: row.confidence,
            reasoning: row.reasoning
          };
        } catch (err) {
          return {
            id: row.id,
            timestamp: row.timestamp,
            imageUrl: row.imageUrl,
            pattern: row.pattern,
            entryPoints: [],
            exitPoints: { takeProfit: [], stopLoss: [] },
            timeFrame: row.timeFrame,
            sentiment: row.sentiment,
            confidence: row.confidence,
            reasoning: row.reasoning
          };
        }
      });
      
      res.json(parsedAnalyses);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete Chart Analysis History Item
  app.delete('/api/database/analyses/:id', (req, res) => {
    try {
      const { id } = req.params;
      db.prepare('DELETE FROM chart_analyses WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- VITE AND SPA SERVING ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
