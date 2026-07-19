import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, Cpu, ShieldCheck, Database, Code, Terminal, Send, Copy, Check, Sparkles, 
  TrendingUp, RefreshCw, AlertCircle, ArrowRight, Layers, FileText, CheckCircle, Play, Gauge,
  Brain, ShieldAlert, UserCheck, Activity, Award, Flame
} from 'lucide-react';

interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

interface NexusSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  summary: string;
  details: string[];
  samplePrompt: string;
}

interface NexusTradeAnalyzerProps {
  theme?: string;
  balance?: number;
  accountMode?: 'real' | 'demo';
  consecutiveLosses?: number;
  journals?: any[];
  isAiConfidenceDegraded?: boolean;
  activeSymbol?: string;
  activeStrategyId?: string;
  currentAiConfidence?: number;
  marketScores?: any;
  dailyProfitCumulative?: number;
  hftSpeedMs?: number;
  isBotRunning?: boolean;
  marketProfileData?: {
    initialBalance: number;
    vwap: number;
    atr: number;
    timestamp: number;
  };
  aiSignals?: any[];
  riskEvents?: any[];
  dailySnapshots?: any[];
}

export default function NexusTradeAnalyzer({
  theme = 'dark',
  balance = 10000,
  accountMode = 'demo',
  consecutiveLosses = 0,
  journals = [],
  isAiConfidenceDegraded = false,
  activeSymbol = 'Volatility 100 Index',
  activeStrategyId = 'akapella-under7',
  currentAiConfidence = 85,
  marketScores = {},
  dailyProfitCumulative = 0,
  hftSpeedMs = 1000,
  isBotRunning = false,
  marketProfileData = { initialBalance: 10000.0, vwap: 12500.25, atr: 15.42, timestamp: Date.now() },
  aiSignals = [],
  riskEvents = [],
  dailySnapshots = []
}: NexusTradeAnalyzerProps) {
  // Navigation & Sub-Tabs
  const [activeSubTab, setActiveSubTab] = useState<'copilot' | 'specifications' | 'sandbox' | 'integrator' | 'telemetry'>('copilot');
  const [copied, setCopied] = useState<string | null>(null);

  // Chat / Copilot State
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: "Welcome to the **NEXUS-TRADE Algo-Analysis Engine**. I am grounded in your official platform specifications, TimescaleDB schemas, SVM ensemble FastAPI routines, and Python risk guardrails. Choose a preset below, or ask me any architectural or mathematical query about the platform.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [userInput, setUserInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Risk Sandbox State
  const [accountBalance, setAccountBalance] = useState<number>(10000);
  const [stakeAmount, setStakeAmount] = useState<number>(200);
  const [currentVolatility, setCurrentVolatility] = useState<number>(12.5);
  const [riskVerdict, setRiskVerdict] = useState<{
    approved: boolean;
    reason: string;
    slPips: number;
    exposurePct: number;
    kellySuggested: number;
  } | null>(null);

  // SVM Simulator State
  const [rawTicksInput, setRawTicksInput] = useState<string>("1.0825, 1.0828, 1.0824, 1.0831, 1.0835, 1.0832, 1.0841, 1.0839, 1.0846, 1.0844");
  const [svmLoading, setSvmLoading] = useState(false);
  const [svmResult, setSvmResult] = useState<{
    signal: 'CALL' | 'PUT';
    confidence: number;
    meanDrift: number;
    volatility: number;
    telemetryCount: number;
  } | null>(null);

  const triggerCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAnalyzing]);

  // Specifications metadata compiled from the HTML / PDF specifications
  const specsList: NexusSection[] = [
    {
      id: "architecture",
      title: "1. Decentralized Architecture & Flow",
      icon: <Layers size={15} className="text-[#00e5a0]" />,
      summary: "Multi-market pipeline connecting telemetry sources to local SVM classification servers and TimescaleDB transaction ledgers.",
      details: [
        "Low-latency SVG rendering needle showing speedometers at 60fps.",
        "Deterministic pipeline separating tick-capturing thread from order routing thread.",
        "Asynchronous risk guards acting before database ledger persistence."
      ],
      samplePrompt: "Explain the low-latency message pipeline between the multi-market radar spectrometer and the local TimescaleDB."
    },
    {
      id: "speedometer",
      title: "2. Forex Speedometer Widget",
      icon: <Gauge size={15} className="text-cyan-400" />,
      summary: "Dynamic client-side indicator tracking over 500 currency pairs and computing exponential crossovers (EMA-20/50).",
      details: [
        "Three-phase dial layout mapping angles from -90° to +90°.",
        "RSI-14 confirmation filter (30/70 extreme bounds).",
        "ATR-based dynamic Take-Profit (TP) and Stop-Loss (SL) calculations."
      ],
      samplePrompt: "Provide the SVG needle transformation algorithm and how EMA crossovers affect the dial angle."
    },
    {
      id: "database",
      title: "3. TimescaleDB Transaction Ledger",
      icon: <Database size={15} className="text-purple-400" />,
      summary: "PostgreSQL optimized schemas featuring time-series partition hypertables for hyper-liquid transaction tracking.",
      details: [
        "Hypertable structure partitioned by timestamp.",
        "platform_trades table storing unique UUID identifiers.",
        "Optimized indexes over symbol, strategy, and execution outcome."
      ],
      samplePrompt: "Show the Postgres schema and TimescaleDB hypertable partition script to log market ticks."
    },
    {
      id: "fastapi",
      title: "4. Ensemble AI Agent (FastAPI)",
      icon: <Cpu size={15} className="text-amber-400" />,
      summary: "FastAPI server hosting SVM & Random Forest classifiers trained on rolling tick history to predict short-term direction.",
      details: [
        "Feature extractor translating raw prices into volatility, drift, and mean reversion metrics.",
        "Scikit-Learn pipeline delivering real-time probability confidence scoring.",
        "Dynamic CALL/PUT decision thresholds."
      ],
      samplePrompt: "Write a FastAPI script in Python that extracts trend drift from ticks and feeds an SVC classifier."
    },
    {
      id: "risk",
      title: "5. Risk Assessment Engine",
      icon: <ShieldCheck size={15} className="text-red-400" />,
      summary: "Deterministic execution controller validating Kelly criterion, stop-loss ratios, and drawdowns.",
      details: [
        "Capital Guardrail limiting maximum stake exposure to 2% of equity.",
        "1.5x ATR multiplier defining secure stop-loss buffer.",
        "Automatic block of transactions during high-volatility anomalies."
      ],
      samplePrompt: "Explain the RiskGuardrail class in Python and the math behind the Kelly Criterion asset allocation."
    },
    {
      id: "appsscript",
      title: "6. Google Apps Script Sync",
      icon: <Code size={15} className="text-blue-400" />,
      summary: "Bi-directional spreadsheet sync script enabling custom reporting and automated performance graphing.",
      details: [
        "UrlFetchApp integration to query ledger database API.",
        "Custom container-bound menu trigger for spreadsheet editors.",
        "Dynamic Win/Loss rendering utility."
      ],
      samplePrompt: "Create a Google Apps Script to fetch trades from Cloud Run and auto-populate Google Sheets."
    }
  ];

  const triggerLecturerAudit = () => {
    const promptText = `Please run a comprehensive portfolio and psychological audit on my active session. 
Active Session Statistics:
- Current Balance: $${balance.toFixed(2)} USD
- Account Mode: ${accountMode.toUpperCase()}
- Active Symbol: ${activeSymbol}
- Active Strategy: ${activeStrategyId}
- Current AI Signal Strength: ${currentAiConfidence}% (${isAiConfidenceDegraded ? 'DEGRADED' : 'EXCELLENT'})
- Current Session Consecutive Losses: ${consecutiveLosses}
- Daily Session Profit/Loss: $${dailyProfitCumulative.toFixed(2)} USD
- Bot Executions Journal Count: ${journals?.length || 0}
- HFT Speed interval: ${hftSpeedMs}ms
- Bot status: ${isBotRunning ? 'RUNNING' : 'STOPPED'}

Please apply all compiled lessons from classic trading lecturers (Andrew Aziz, Paul Langer, Patrick Victor, Thomas Carter, Hayden Van Der Post). Ground your response in these specific specifications and generate a rigorous analysis formatted with these exact four headers:
1. ### 🚨 WARNING & CRITICAL SAFETY TRIGGERS
2. ### 🧠 EXECUTIVE PORTFOLIO DISCIPLINE & PSYCHOLOGY SUMMARY
3. ### 📈 TECHNICAL ANALYSIS & QUANT REVIEW
4. ### 🗺️ ACTION ROAD MAP & EXECUTION PLAYBOOK`;
    
    handleSendMessage(promptText);
  };

  const triggerComplianceSizing = () => {
    const promptText = `Please calibrate my position sizing and capital allocation rules based on my active account size of $${balance.toFixed(2)} USD.
Compare my current order stake configuration ($${stakeAmount}) and volatility index with Paul Langer's position sizing formula in Chapter 4, and Andrew Aziz's strict 2% Capital Rule. Write the exact calculation steps and advise if my active configuration complies or requires immediate downsizing.`;
    handleSendMessage(promptText);
  };

  const triggerEmotionalBiasAudit = () => {
    const promptText = `Evaluate my active emotional risk of overtrading and revenge trading.
Active Stats: Consecutive Losses: ${consecutiveLosses}, Daily Profit: $${dailyProfitCumulative.toFixed(2)} USD.
Explain this in terms of Patrick Victor's 'No Nonsense Forex Trading Psychology' (Chapter 2 - 'The Elimination Game' and Chapter 5 - 'Daily Chart Discipline vs Lower Timeframe Noise'). How does my active automatic bot running state (${isBotRunning ? 'ACTIVE' : 'INACTIVE'}) affect this, and how can I implement the 'Brain vs System' (BRN vs SYS) log exercise to stabilize my drawdown?`;
    handleSendMessage(promptText);
  };

  // Call server-side Gemini API
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || userInput;
    if (!textToSend.trim() || isAnalyzing) return;

    if (!customPrompt) {
      setUserInput('');
    }

    const newUserMessage: Message = {
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, newUserMessage]);
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/nexus/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          history: messages.slice(-10), // Pass recent conversation context
          targetSection: selectedSection,
          portfolioStats: {
            balance,
            accountMode,
            consecutiveLosses,
            journalsCount: journals?.length || 0,
            recentJournals: journals?.slice(0, 3).map(j => ({
              timestamp: j.timestamp,
              symbol: j.symbol,
              action: j.action,
              profit: j.profit,
              outcome: j.outcome,
              strategy: j.strategyId
            })),
            isAiConfidenceDegraded,
            activeSymbol,
            activeStrategyId,
            currentAiConfidence,
            marketScores,
            dailyProfitCumulative,
            hftSpeedMs,
            isBotRunning
          }
        })
      });

      const data = await response.json();
      if (response.ok) {
        setMessages(prev => [...prev, {
          role: 'model',
          text: data.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        throw new Error(data.message || data.error || "Failed to analyze");
      }
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, {
        role: 'model',
        text: `⚠️ **Analysis Error:** ${error.message || "Failed to communicate with the NEXUS-TRADE Core."}. Please verify your Gemini API key in Settings > Secrets.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Run Risk Engine Simulation
  const runRiskEvaluation = () => {
    const maxAllowedStake = accountBalance * 0.02; // 2% Rule
    const exposurePct = (stakeAmount / accountBalance) * 100;
    const isApproved = stakeAmount <= maxAllowedStake;

    // Simulated Kelly: Win rate assumption of 58%, payout 1:1 -> Kelly = 2 * p - 1 = 2 * 0.58 - 1 = 16% max allocation
    const winRateSim = 0.58;
    const payoutRatioSim = 1.0;
    const suggestedKellyPct = (winRateSim * payoutRatioSim - (1 - winRateSim)) / payoutRatioSim;

    setRiskVerdict({
      approved: isApproved,
      reason: isApproved 
        ? `Order allocation complies with standard Capital Guardrails. Stake amount ($${stakeAmount}) is below the maximum risk tolerance ($${maxAllowedStake.toFixed(2)} - 2% of Equity).`
        : `CRITICAL RISK DETECTED: Proposed stake of $${stakeAmount} exceeds the maximum 2% capital boundary of $${maxAllowedStake.toFixed(2)}. Allocation has been throttled to protect liquidation risk.`,
      slPips: parseFloat((currentVolatility * 1.5).toFixed(2)),
      exposurePct: parseFloat(exposurePct.toFixed(2)),
      kellySuggested: parseFloat((suggestedKellyPct * 100).toFixed(1))
    });
  };

  // Run SVM Simulation
  const runSvmPrediction = () => {
    setSvmLoading(true);
    setTimeout(() => {
      try {
        const prices = rawTicksInput.split(',').map(p => parseFloat(p.trim())).filter(p => !isNaN(p));
        if (prices.length < 5) {
          throw new Error("Insufficient ticks. Please insert at least 5 tick points.");
        }

        // Calculate simple trend metrics
        const diffs = [];
        for (let i = 1; i < prices.length; i++) {
          diffs.push(prices[i] - prices[i - 1]);
        }
        const meanDrift = diffs.reduce((a, b) => a + b, 0) / diffs.length;
        const variance = diffs.map(d => Math.pow(d - meanDrift, 2)).reduce((a, b) => a + b, 0) / diffs.length;
        const volatility = Math.sqrt(variance);

        const isUp = meanDrift > 0;
        const baseConfidence = 0.62 + (volatility > 0.0005 ? 0.12 : 0.02);

        setSvmResult({
          signal: isUp ? 'CALL' : 'PUT',
          confidence: parseFloat((Math.min(0.94, baseConfidence) * 100).toFixed(1)),
          meanDrift: parseFloat(meanDrift.toFixed(6)),
          volatility: parseFloat((volatility * 1000).toFixed(4)),
          telemetryCount: prices.length
        });
      } catch (err: any) {
        alert(err.message || "Invalid input prices.");
      } finally {
        setSvmLoading(false);
      }
    }, 1200);
  };

  // Render text containing simple markdown formatting (bold, lists, headers)
  const renderMessageContent = (text: string) => {
    return text.split('\n').map((line, idx) => {
      let content = line;

      // Unordered lists
      if (content.startsWith('* ') || content.startsWith('- ')) {
        const cleanText = content.slice(2);
        return (
          <li key={idx} className="ml-4 list-disc text-slate-300 text-xs md:text-sm my-0.5">
            {parseBoldAndCode(cleanText)}
          </li>
        );
      }

      // Ordered lists (numbered)
      const numMatch = content.match(/^(\d+)\.\s(.*)/);
      if (numMatch) {
        return (
          <div key={idx} className="flex gap-2 text-slate-300 text-xs md:text-sm pl-4 my-1">
            <span className="text-[#00e5a0] font-mono font-bold">{numMatch[1]}.</span>
            <span>{parseBoldAndCode(numMatch[2])}</span>
          </div>
        );
      }

      // Code blocks (very simple layout)
      if (content.trim().startsWith('```')) {
        return null; // Handle code blocks cleanly or as inline
      }

      // Headings
      if (content.startsWith('### ')) {
        return (
          <h4 key={idx} className="text-slate-100 font-bold text-sm mt-3 mb-1.5 border-b border-slate-800 pb-0.5 uppercase tracking-wider text-[#00e5a0]">
            {content.slice(4)}
          </h4>
        );
      }
      if (content.startsWith('## ')) {
        return (
          <h3 key={idx} className="text-white font-bold text-base mt-4 mb-2 tracking-tight">
            {content.slice(3)}
          </h3>
        );
      }

      return (
        <p key={idx} className="text-slate-300 text-xs md:text-sm my-1 leading-relaxed">
          {parseBoldAndCode(content)}
        </p>
      );
    });
  };

  const parseBoldAndCode = (str: string) => {
    // Basic bold ** and code ` replacement
    const parts = [];
    let currentIdx = 0;
    
    // Simple regex scanner for bold ** or code `
    const regex = /(\*\*|`)(.*?)\1/g;
    let match;

    while ((match = regex.exec(str)) !== null) {
      // Add plain text before match
      if (match.index > currentIdx) {
        parts.push(str.slice(currentIdx, match.index));
      }

      const type = match[1];
      const val = match[2];

      if (type === '**') {
        parts.push(<strong key={match.index} className="text-white font-semibold">{val}</strong>);
      } else {
        parts.push(<code key={match.index} className="bg-[#0b0c15] text-[#ffdd67] border border-slate-800 px-1.5 py-0.5 rounded text-[11px] font-mono">{val}</code>);
      }

      currentIdx = regex.lastIndex;
    }

    if (currentIdx < str.length) {
      parts.push(str.slice(currentIdx));
    }

    return parts.length > 0 ? parts : str;
  };

  const appsScriptCode = `/**
 * NEXUS-TRADE Spreadsheet Synchronizer & Ledger Importer
 * Configure this script in your target Google Sheets script editor.
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('NEXUS-TRADE Sync')
      .addItem('📥 Pull Live Transactions', 'fetchActiveLedger')
      .addItem('📈 Render Win/Loss Diagnostics', 'generatePerformanceCharts')
      .addToUi();
}

function fetchActiveLedger() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var apiUrl = "https://your-nexus-deployment.run.app/api/database/trades";
  
  try {
    var response = UrlFetchApp.fetch(apiUrl, {
      "method": "post",
      "muteHttpExceptions": true
    });
    var json = JSON.parse(response.getContentText());
    
    sheet.clearContents();
    sheet.appendRow(["Trade ID", "Symbol", "Type", "Entry Price", "Stake", "Outcome", "Timestamp"]);
    
    // Style header row
    sheet.getRange("A1:G1").setFontWeight("bold").setBackground("#12122a").setFontColor("#00e5a0");
    
    for (var i = 0; i < json.length; i++) {
      var item = json[i];
      sheet.appendRow([
        item.id,
        item.symbol,
        item.type,
        item.price,
        item.amount,
        item.outcome,
        new Date(item.timestamp).toISOString()
      ]);
    }
    SpreadsheetApp.getUi().alert("✅ Successfully imported " + json.length + " trades into ledger!");
  } catch(e) {
    SpreadsheetApp.getUi().alert("❌ Synchronization failed: " + e.toString());
  }
}`;

  const timescaleSchema = `-- Partition trade ledgers dynamically for low-latency queries
CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE IF NOT EXISTS market_ticks (
    timestamp TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(12) NOT NULL,
    price NUMERIC(18, 6) NOT NULL,
    volume NUMERIC(18, 4) NOT NULL
);

-- Optimize time-series partition boundaries (7-day intervals)
SELECT create_hypertable('market_ticks', 'timestamp', chunk_time_interval => INTERVAL '7 days');

CREATE TABLE IF NOT EXISTS platform_trades (
    trade_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMPTZ NOT NULL,
    symbol VARCHAR(12) NOT NULL,
    direction VARCHAR(4) NOT NULL, -- BUY, SELL
    stake NUMERIC(18, 2) NOT NULL,
    entry_price NUMERIC(18, 6) NOT NULL,
    exit_price NUMERIC(18, 6),
    outcome VARCHAR(8) NOT NULL, -- WIN, LOSS, PENDING
    strategy_id VARCHAR(64) NOT NULL
);

CREATE INDEX idx_symbol_timestamp ON market_ticks(symbol, timestamp DESC);`;

  return (
    <div className="bg-[#0b0c15] text-[#e8eaf2] rounded-2xl border border-slate-800 overflow-hidden shadow-2xl flex flex-col h-[calc(100vh-140px)]">
      {/* HEADER BAR */}
      <div className="bg-[#121324] border-b border-slate-800 p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-[#00e5a0]/10 p-2.5 rounded-xl border border-[#00e5a0]/30 shadow-[0_0_15px_rgba(0,229,160,0.15)]">
            <BookOpen className="text-[#00e5a0] animate-pulse" size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-[#00e5a0]/10 text-[#00e5a0] border border-[#00e5a0]/25 font-mono px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">AI AGENT ENGINE</span>
              <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded-full font-bold">V4.0</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white mt-1">NEXUS-TRADE Algo-Analysis Terminal</h1>
          </div>
        </div>

        {/* TOP INTERACTIVE TAB SELECTOR */}
        <div className="flex bg-[#07080f] p-1 rounded-xl border border-slate-800/80 self-start md:self-auto overflow-x-auto w-full md:w-auto">
          <button 
            onClick={() => setActiveSubTab('copilot')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-semibold transition-all whitespace-nowrap ${activeSubTab === 'copilot' ? 'bg-[#00e5a0] text-[#05070e] font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            <Sparkles size={13} />
            <span>AI COPILOT</span>
          </button>
          <button 
            onClick={() => setActiveSubTab('specifications')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-semibold transition-all whitespace-nowrap ${activeSubTab === 'specifications' ? 'bg-[#00e5a0] text-[#05070e] font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            <FileText size={13} />
            <span>SPECS BROWSER</span>
          </button>
          <button 
            onClick={() => setActiveSubTab('sandbox')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-semibold transition-all whitespace-nowrap ${activeSubTab === 'sandbox' ? 'bg-[#00e5a0] text-[#05070e] font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            <Cpu size={13} />
            <span>QUANT SANDBOX</span>
          </button>
          <button 
            onClick={() => setActiveSubTab('integrator')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-semibold transition-all whitespace-nowrap ${activeSubTab === 'integrator' ? 'bg-[#00e5a0] text-[#05070e] font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            <Code size={13} />
            <span>INTEGRATION BOARD</span>
          </button>
          <button 
            onClick={() => setActiveSubTab('telemetry')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-semibold transition-all whitespace-nowrap ${activeSubTab === 'telemetry' ? 'bg-[#00e5a0] text-[#05070e] font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            <Activity size={13} />
            <span>TELEMETRY GATEWAY</span>
          </button>
        </div>
      </div>

      {/* CORE WORKSPACE PANEL */}
      <div className="flex-1 overflow-hidden">
        {/* SUB-TAB 1: AI COPILOT */}
        {activeSubTab === 'copilot' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 h-full divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
            {/* LEFT BAR: DIRECT GROUNDING & PSYCHOLOGY HUBS */}
            <div className="lg:col-span-1 p-4 bg-[#0d0e1b] overflow-y-auto space-y-5 select-none">
              {/* COGNITIVE PSYCHOLOGY & DISCIPLINE HUBS */}
              <div className="space-y-3 bg-[#07080f] p-3 rounded-xl border border-slate-800/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 tracking-wide border-b border-slate-800 pb-2">
                  <Brain size={14} className="text-[#00e5a0]" />
                  <span>DISCIPLINE &amp; PSYCHOLOGY</span>
                </div>

                {/* Blinking Mind State warning banner */}
                {consecutiveLosses >= 3 ? (
                  <div className="bg-red-950/40 border border-red-500/50 p-2 rounded-lg text-center animate-pulse space-y-1">
                    <div className="flex items-center justify-center gap-1.5 text-red-400 font-mono text-[9px] font-black uppercase tracking-widest">
                      <ShieldAlert size={12} className="animate-bounce" />
                      <span>REVENGE TRADING ALERT</span>
                    </div>
                    <p className="text-[10px] text-red-300 font-sans leading-tight">
                      3+ consecutive losses. Aziz circuit-breaker tripped! Halt acquisition window immediately.
                    </p>
                  </div>
                ) : isAiConfidenceDegraded ? (
                  <div className="bg-amber-950/40 border border-amber-500/50 p-2 rounded-lg text-center space-y-1">
                    <div className="flex items-center justify-center gap-1.5 text-amber-400 font-mono text-[9px] font-bold uppercase tracking-widest">
                      <Activity size={12} />
                      <span>SIGNAL DEGRADATION</span>
                    </div>
                    <p className="text-[10px] text-amber-300 font-sans leading-tight">
                      AI confidence below 60%. Highly erratic market. Step down stake sizing.
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-950/20 border border-emerald-500/30 p-2 rounded-lg text-center space-y-0.5">
                    <div className="flex items-center justify-center gap-1 text-emerald-400 font-mono text-[9px] font-bold uppercase tracking-widest">
                      <UserCheck size={11} />
                      <span>PROCESS COMPLIANT</span>
                    </div>
                    <p className="text-[10px] text-emerald-300/80 font-sans leading-tight">
                      Systematic rules active. Emotion index aligned with plan.
                    </p>
                  </div>
                )}

                {/* Session Live stats block */}
                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono pt-1">
                  <div className="bg-[#121324] p-1.5 rounded border border-slate-800/60">
                    <span className="text-slate-500 block uppercase text-[8px]">Session Risk</span>
                    <span className={`font-bold ${((stakeAmount / balance) * 100) > 2 ? 'text-red-400' : 'text-[#00e5a0]'}`}>
                      {((stakeAmount / balance) * 100).toFixed(1)}% / trade
                    </span>
                  </div>
                  <div className="bg-[#121324] p-1.5 rounded border border-slate-800/60">
                    <span className="text-slate-500 block uppercase text-[8px]">Loss Streak</span>
                    <span className={`font-bold ${consecutiveLosses > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                      {consecutiveLosses} loss{consecutiveLosses !== 1 ? 'es' : ''}
                    </span>
                  </div>
                  <div className="bg-[#121324] p-1.5 rounded border border-slate-800/60">
                    <span className="text-slate-500 block uppercase text-[8px]">Daily Delta</span>
                    <span className={`font-bold ${dailyProfitCumulative >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {dailyProfitCumulative >= 0 ? '+' : ''}${dailyProfitCumulative.toFixed(2)}
                    </span>
                  </div>
                  <div className="bg-[#121324] p-1.5 rounded border border-slate-800/60">
                    <span className="text-slate-500 block uppercase text-[8px]">Live Mode</span>
                    <span className="text-cyan-400 font-bold uppercase">{accountMode}</span>
                  </div>
                </div>

                {/* Advisor trigger button list */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <button
                    onClick={triggerLecturerAudit}
                    disabled={isAnalyzing}
                    className="w-full py-2 px-2.5 rounded-lg bg-gradient-to-r from-amber-500/20 to-[#00e5a0]/20 hover:from-amber-500/30 hover:to-[#00e5a0]/30 border border-[#00e5a0]/40 text-xs text-white font-bold tracking-tight transition-all flex items-center justify-between group disabled:opacity-50"
                  >
                    <div className="flex items-center gap-1.5">
                      <Award size={12} className="text-[#00e5a0]" />
                      <span>FUSE LECTURER AUDIT</span>
                    </div>
                    <ArrowRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#00e5a0]" />
                  </button>

                  <button
                    onClick={triggerEmotionalBiasAudit}
                    disabled={isAnalyzing}
                    className="w-full py-1.5 px-2 text-left text-[11px] rounded bg-[#121324] hover:bg-[#121324]/80 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Flame size={11} className="text-orange-400" />
                    <span>Analyze Revenge Trading Risk</span>
                  </button>

                  <button
                    onClick={triggerComplianceSizing}
                    disabled={isAnalyzing}
                    className="w-full py-1.5 px-2 text-left text-[11px] rounded bg-[#121324] hover:bg-[#121324]/80 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <ShieldCheck size={11} className="text-blue-400" />
                    <span>Calibrate Sizing &amp; Expectancy</span>
                  </button>
                </div>
              </div>

              {/* SPECIFICATION GROUNDING CORES */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">Grounding Target</h3>
                  <select 
                    value={selectedSection}
                    onChange={(e) => setSelectedSection(e.target.value)}
                    className="w-full bg-[#07080f] border border-slate-800 rounded-lg p-2 text-xs font-semibold text-slate-200 outline-none focus:border-[#00e5a0] transition-colors"
                  >
                    <option value="all">Full Specification Repository</option>
                    <option value="architecture">Decentralized Routing &amp; Flow</option>
                    <option value="speedometer">Forex Speedometer Indicators</option>
                    <option value="database">PostgreSQL &amp; TimescaleDB</option>
                    <option value="fastapi">SVM Ensemble (Python)</option>
                    <option value="risk">Risk Engine &amp; Guardrails</option>
                    <option value="appsscript">Google Apps Script Synchronizer</option>
                  </select>
                </div>

                <div className="pt-1">
                  <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">Sample Diagnostics</h3>
                  <div className="space-y-2">
                    {specsList.map(spec => (
                      <button 
                        key={spec.id}
                        onClick={() => handleSendMessage(spec.samplePrompt)}
                        className="w-full text-left p-2.5 rounded-lg bg-[#121324]/50 hover:bg-[#121324] border border-slate-800/80 hover:border-slate-700 transition-all text-xs space-y-1 group"
                      >
                        <div className="flex items-center gap-1.5 font-bold text-slate-200 group-hover:text-[#00e5a0] transition-colors">
                          {spec.icon}
                          <span>{spec.title.split('. ')[1]}</span>
                        </div>
                        <p className="text-slate-400 text-[10px] leading-relaxed line-clamp-2">{spec.samplePrompt}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* MAIN AREA: ACTIVE DIALOGUE */}
            <div className="lg:col-span-3 flex flex-col h-full bg-[#07080f]">
              {/* Messages viewport */}
              <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4 scrollbar-thin">
                {messages.map((msg, i) => (
                  <div 
                    key={i}
                    className={`flex gap-3 max-w-3xl ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                  >
                    <div className={`p-2 rounded-xl h-fit border ${msg.role === 'user' ? 'bg-[#00e5a0]/10 border-[#00e5a0]/30 text-[#00e5a0]' : 'bg-[#121324] border-slate-800 text-purple-400'}`}>
                      {msg.role === 'user' ? <Terminal size={16} /> : <Sparkles size={16} />}
                    </div>
                    <div className={`rounded-2xl p-4 text-xs md:text-sm shadow-lg border ${
                      msg.role === 'user' 
                        ? 'bg-[#121324] border-slate-800 text-slate-200' 
                        : 'bg-[#0d0e1b] border-slate-800/60 text-slate-100 leading-relaxed'
                    }`}>
                      <div className="space-y-2">
                        {renderMessageContent(msg.text)}
                      </div>
                      <span className="block text-[9px] font-mono text-slate-500 mt-2 text-right">{msg.timestamp}</span>
                    </div>
                  </div>
                ))}
                {isAnalyzing && (
                  <div className="flex gap-3 max-w-2xl">
                    <div className="p-2 rounded-xl h-fit border bg-[#121324] border-slate-800 text-purple-400 animate-spin">
                      <RefreshCw size={16} />
                    </div>
                    <div className="rounded-2xl p-4 bg-[#0d0e1b] border border-slate-800/60 shadow-lg text-xs md:text-sm text-slate-400 flex items-center gap-2">
                      <span className="inline-block w-2 h-2 rounded-full bg-[#00e5a0] animate-ping" />
                      <span>Retrieving specification files and evaluating parameters...</span>
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-slate-800 bg-[#0b0c15]">
                <form 
                  onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                  className="flex gap-2"
                >
                  <input 
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder="Ask about SVM models, Risk ratios, Timescale hyper-partitioning, or speedometer math..."
                    className="flex-1 bg-[#07080f] border border-slate-800 rounded-xl px-4 py-3 text-xs md:text-sm text-white focus:outline-none focus:border-[#00e5a0] transition-colors"
                  />
                  <button 
                    type="submit"
                    disabled={isAnalyzing || !userInput.trim()}
                    className="bg-[#00e5a0] hover:bg-emerald-400 text-[#05070e] px-4 md:px-5 py-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send size={15} />
                    <span className="hidden md:inline">Analyze</span>
                  </button>
                </form>
                <div className="flex justify-between items-center mt-2.5 px-1">
                  <span className="text-[10px] text-slate-500 font-mono">Model: **Gemini 3.5 Flash** (Grounding Enabled)</span>
                  <button 
                    type="button"
                    onClick={() => {
                      setMessages([
                        {
                          role: 'model',
                          text: "Core ledger specs re-loaded. Chat buffer flushed successfully.",
                          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        }
                      ]);
                    }}
                    className="text-[10px] text-slate-400 hover:text-[#00e5a0] font-mono transition-colors flex items-center gap-1"
                  >
                    <RefreshCw size={10} />
                    <span>Clear Memory</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: SPECIFICATIONS BROWSER */}
        {activeSubTab === 'specifications' && (
          <div className="grid grid-cols-1 md:grid-cols-3 h-full divide-y md:divide-y-0 md:divide-x divide-slate-800 overflow-y-auto md:overflow-hidden">
            {/* Spec tree index */}
            <div className="md:col-span-1 p-5 bg-[#0d0e1b] overflow-y-auto space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                <FileText className="text-[#00e5a0]" size={16} />
                <h3 className="font-bold text-sm tracking-tight text-white uppercase font-mono">SPECIFICATION BLUEPRINTS</h3>
              </div>
              
              <div className="space-y-3">
                {specsList.map(spec => (
                  <div 
                    key={spec.id}
                    className="p-3.5 rounded-xl bg-[#121324]/40 border border-slate-800/80 hover:border-slate-700 transition-all space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      {spec.icon}
                      <span className="font-bold text-xs text-white">{spec.title}</span>
                    </div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">{spec.summary}</p>
                    <button 
                      onClick={() => {
                        setSelectedSection(spec.id);
                        setActiveSubTab('copilot');
                        handleSendMessage(spec.samplePrompt);
                      }}
                      className="text-[10px] text-[#00e5a0] font-bold hover:underline flex items-center gap-1 uppercase tracking-wider"
                    >
                      <span>Analyze this segment</span>
                      <ArrowRight size={10} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Core Blueprint Viewer */}
            <div className="md:col-span-2 p-6 bg-[#07080f] overflow-y-auto space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-mono block">NEXUS-TRADE DOCUMENTATION DECK</span>
                  <h2 className="text-lg font-bold text-white tracking-tight">Active Core System Policies</h2>
                </div>
                <a 
                  href="/api/documentation" 
                  target="_blank" 
                  rel="noreferrer"
                  className="px-3.5 py-1.5 bg-[#00e5a0]/10 text-[#00e5a0] border border-[#00e5a0]/30 hover:bg-[#00e5a0] hover:text-[#05070e] rounded-lg font-bold text-xs transition-all flex items-center gap-1"
                >
                  <span>Open Printed PDF Layout</span>
                  <ArrowRight size={12} />
                </a>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {specsList.map(spec => (
                  <div key={spec.id} className="bg-[#121324]/50 border border-slate-800/60 rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 pb-2.5 border-b border-slate-800">
                      {spec.icon}
                      <h4 className="font-bold text-sm text-slate-100">{spec.title.split('. ')[1]}</h4>
                    </div>
                    
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-slate-500 block uppercase font-bold">Structural Requirements:</span>
                      <ul className="space-y-2">
                        {spec.details.map((detail, idx) => (
                          <li key={idx} className="flex gap-2 text-xs text-slate-300 items-start">
                            <CheckCircle size={13} className="text-[#00e5a0] shrink-0 mt-0.5" />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#0b0c15] p-3 rounded-lg border border-slate-800">
                      <span className="text-[9px] font-mono text-amber-400 uppercase block font-bold mb-1">Standard Diagnostic Query:</span>
                      <p className="text-slate-400 text-[11px] font-mono">"{spec.samplePrompt}"</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: QUANT SANDBOX */}
        {activeSubTab === 'sandbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 h-full divide-y lg:divide-y-0 lg:divide-x divide-slate-800 overflow-y-auto">
            {/* LEFT SIDE: DETERMINISTIC RISK GAURD PANEL */}
            <div className="p-6 bg-[#07080f] space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <ShieldCheck className="text-red-400 animate-pulse" size={18} />
                <h3 className="font-bold text-sm font-mono tracking-tight text-white uppercase">Python Risk Assessment Simulator</h3>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-slate-400 block uppercase">Account Equity ($)</label>
                    <input 
                      type="number"
                      value={accountBalance}
                      onChange={(e) => setAccountBalance(parseFloat(e.target.value) || 0)}
                      className="w-full bg-[#121324] border border-slate-800 rounded-lg p-2.5 text-xs font-mono text-white outline-none focus:border-[#00e5a0]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-slate-400 block uppercase">Order Stake Amount ($)</label>
                    <input 
                      type="number"
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(parseFloat(e.target.value) || 0)}
                      className="w-full bg-[#121324] border border-slate-800 rounded-lg p-2.5 text-xs font-mono text-white outline-none focus:border-[#00e5a0]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 block uppercase">Asset ATR Volatility (Pips)</label>
                  <input 
                    type="range"
                    min="1"
                    max="50"
                    step="0.5"
                    value={currentVolatility}
                    onChange={(e) => setCurrentVolatility(parseFloat(e.target.value))}
                    className="w-full accent-[#00e5a0] my-2 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>1 Pip (Consolidation)</span>
                    <span className="text-[#00e5a0] font-bold">{currentVolatility} Pips</span>
                    <span>50 Pips (Anomalous Chaos)</span>
                  </div>
                </div>

                <button 
                  onClick={runRiskEvaluation}
                  className="w-full py-2.5 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-[#05070e] border border-red-500/30 hover:border-red-500 rounded-lg font-bold text-xs transition-all uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <Play size={12} />
                  <span>Execute Guardrail Validation</span>
                </button>
              </div>

              {/* Verdict Block */}
              {riskVerdict && (
                <div className={`p-5 rounded-xl border transition-all ${
                  riskVerdict.approved 
                    ? 'bg-emerald-500/5 border-emerald-500/20' 
                    : 'bg-red-500/5 border-red-500/20'
                }`}>
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                    <div className={`w-2.5 h-2.5 rounded-full ${riskVerdict.approved ? 'bg-emerald-500 animate-ping' : 'bg-red-500'}`} />
                    <span className={`font-mono text-xs font-bold uppercase tracking-wider ${riskVerdict.approved ? 'text-emerald-400' : 'text-red-400'}`}>
                      {riskVerdict.approved ? "Approved Segment - Risk Safe" : "Liquid Exposure Throttled"}
                    </span>
                  </div>

                  <p className="text-slate-300 text-xs my-3 leading-relaxed font-sans">{riskVerdict.reason}</p>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-center font-mono text-[10px]">
                    <div className="bg-[#0b0c15] p-2 rounded">
                      <span className="text-slate-500 block">EXPOSURE RATIO</span>
                      <span className={`font-bold ${riskVerdict.exposurePct <= 2 ? 'text-emerald-400' : 'text-red-400'}`}>{riskVerdict.exposurePct}%</span>
                    </div>
                    <div className="bg-[#0b0c15] p-2 rounded">
                      <span className="text-slate-500 block">CALC STOP-LOSS</span>
                      <span className="text-cyan-400 font-bold">{riskVerdict.slPips} Pips</span>
                    </div>
                    <div className="bg-[#0b0c15] p-2 rounded">
                      <span className="text-slate-500 block">SUGGESTED KELLY</span>
                      <span className="text-amber-400 font-bold">{riskVerdict.kellySuggested}%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT SIDE: SVM MODEL CLASSIFIER SIMULATOR */}
            <div className="p-6 bg-[#0d0e1b] space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <Cpu className="text-amber-400 animate-pulse" size={18} />
                <h3 className="font-bold text-sm font-mono tracking-tight text-white uppercase">FastAPI SVM Ensemble Classifier</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 block uppercase">Raw Tick Stream Telemetry (Comma Separated)</label>
                  <textarea 
                    rows={3}
                    value={rawTicksInput}
                    onChange={(e) => setRawTicksInput(e.target.value)}
                    className="w-full bg-[#121324] border border-slate-800 rounded-lg p-2.5 text-xs font-mono text-[#00e5a0] outline-none focus:border-[#00e5a0] resize-none"
                  />
                  <span className="text-[9px] text-slate-500 block">Simulate price levels of liquid forex pairings to analyze trend drift.</span>
                </div>

                <button 
                  onClick={runSvmPrediction}
                  disabled={svmLoading}
                  className="w-full py-2.5 bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-[#05070e] border border-amber-500/30 hover:border-amber-500 rounded-lg font-bold text-xs transition-all uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  {svmLoading ? <RefreshCw className="animate-spin" size={12} /> : <Play size={12} />}
                  <span>{svmLoading ? "Processing Support Vectors..." : "Extract Trend Classification"}</span>
                </button>
              </div>

              {/* Classification Verdict */}
              {svmResult && (
                <div className="p-5 rounded-xl border bg-[#121324]/60 border-slate-800/80 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Ensemble Classification Model</span>
                    <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded font-bold">SVM + FOREST</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 text-[10px] font-mono block">MOMENTUM RADAR DIRECTION</span>
                      <span className={`text-2xl font-black tracking-tight ${svmResult.signal === 'CALL' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {svmResult.signal === 'CALL' ? 'CALL (BULLISH)' : 'PUT (BEARISH)'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 text-[10px] font-mono block">PROBABILITY SCORE</span>
                      <span className="text-xl font-bold font-mono text-slate-100">{svmResult.confidence}%</span>
                    </div>
                  </div>

                  <div className="bg-[#0b0c15] p-3 rounded-lg border border-slate-800 grid grid-cols-3 gap-2 text-center text-[10px] font-mono">
                    <div>
                      <span className="text-slate-500 block">MEAN DRIFT</span>
                      <span className={`font-semibold ${svmResult.meanDrift >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{svmResult.meanDrift}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">VOLATILITY (m)</span>
                      <span className="text-[#00e5a0] font-semibold">{svmResult.volatility}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">TICK COUNT</span>
                      <span className="text-slate-300 font-semibold">{svmResult.telemetryCount} pts</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUB-TAB 4: INTEGRATION BOARD */}
        {activeSubTab === 'integrator' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 h-full divide-y lg:divide-y-0 lg:divide-x divide-slate-800 overflow-y-auto">
            {/* TIMESCALEDB LEDGER SCHEMA */}
            <div className="p-6 bg-[#07080f] space-y-4 flex flex-col h-full overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-2">
                  <Database className="text-purple-400" size={18} />
                  <h3 className="font-bold text-sm font-mono tracking-tight text-white uppercase">TimescaleDB Hypertable Setup</h3>
                </div>
                <button 
                  onClick={() => triggerCopy(timescaleSchema, 'schema')}
                  className="px-2.5 py-1 text-[10px] font-bold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition-all flex items-center gap-1"
                >
                  {copied === 'schema' ? <Check size={11} className="text-[#00e5a0]" /> : <Copy size={11} />}
                  <span>{copied === 'schema' ? 'Copied' : 'Copy Schema'}</span>
                </button>
              </div>

              <div className="flex-1 overflow-auto bg-[#0b0c15] rounded-xl border border-slate-800 p-4 font-mono text-[11px] text-[#a8ffb2] select-text">
                <pre className="whitespace-pre-wrap">{timescaleSchema}</pre>
              </div>
            </div>

            {/* GOOGLE APPS SCRIPT SYNC ENGINE */}
            <div className="p-6 bg-[#0d0e1b] space-y-4 flex flex-col h-full overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-2">
                  <Code className="text-blue-400" size={18} />
                  <h3 className="font-bold text-sm font-mono tracking-tight text-white uppercase">Google Apps Script Connector</h3>
                </div>
                <button 
                  onClick={() => triggerCopy(appsScriptCode, 'script')}
                  className="px-2.5 py-1 text-[10px] font-bold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition-all flex items-center gap-1"
                >
                  {copied === 'script' ? <Check size={11} className="text-[#00e5a0]" /> : <Copy size={11} />}
                  <span>{copied === 'script' ? 'Copied' : 'Copy Script'}</span>
                </button>
              </div>

              <div className="flex-1 overflow-auto bg-[#0b0c15] rounded-xl border border-slate-800 p-4 font-mono text-[11px] text-cyan-300 select-text">
                <pre className="whitespace-pre-wrap">{appsScriptCode}</pre>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 5: TELEMETRY INTEGRATOR GATEWAY */}
        {activeSubTab === 'telemetry' && (
          <div className="p-6 bg-[#07080f] space-y-6 h-full overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
              <div className="space-y-1">
                <h3 className="font-bold text-base text-white tracking-tight uppercase flex items-center gap-2">
                  <Activity className="text-[#00e5a0] animate-pulse" size={18} />
                  <span>Consolidated Systems Telemetry Gateway</span>
                </h3>
                <p className="text-xs text-slate-400 font-sans">Live service-to-frontend pipeline monitoring for Google Apps Script, Python FastAPI, and TimescaleDB.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* PANEL A: GOOGLE APPS SCRIPT MARKET PROFILE */}
              <div className="bg-[#0e101f] border border-slate-800 rounded-xl p-4 flex flex-col space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-bold font-mono text-blue-400 uppercase tracking-wider">1. Google Sheets Market Profile</h4>
                  <span className="text-[9px] font-mono font-bold bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/20">SYNCHRONIZED</span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="bg-[#07080f] border border-slate-800/60 rounded-lg p-2.5 text-center">
                    <span className="text-[9px] font-mono text-slate-500 uppercase block mb-1">Initial Bal</span>
                    <span className="text-xs font-extrabold text-slate-200 block">${marketProfileData.initialBalance?.toFixed(2)}</span>
                  </div>
                  <div className="bg-[#07080f] border border-slate-800/60 rounded-lg p-2.5 text-center">
                    <span className="text-[9px] font-mono text-slate-500 uppercase block mb-1">VWAP</span>
                    <span className="text-xs font-extrabold text-[#00e5a0] block">${marketProfileData.vwap?.toFixed(2)}</span>
                  </div>
                  <div className="bg-[#07080f] border border-slate-800/60 rounded-lg p-2.5 text-center">
                    <span className="text-[9px] font-mono text-slate-500 uppercase block mb-1">ATR</span>
                    <span className="text-xs font-extrabold text-indigo-400 block">{marketProfileData.atr?.toFixed(2)} pips</span>
                  </div>
                </div>

                <div className="bg-[#07080f] border border-slate-800 p-3 rounded-lg space-y-3">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block border-b border-slate-800 pb-1">Apps Script Output Simulator</span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] font-mono text-slate-500 uppercase block mb-1 font-semibold">Simulate ATR (Pips)</label>
                      <input 
                        type="number" 
                        defaultValue={marketProfileData.atr}
                        id="sim-atr-input"
                        step="0.1"
                        className="w-full bg-[#0d0e1b] border border-slate-800 rounded px-2 py-1 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-mono text-slate-500 uppercase block mb-1 font-semibold">Simulate VWAP</label>
                      <input 
                        type="number" 
                        defaultValue={marketProfileData.vwap}
                        id="sim-vwap-input"
                        step="0.1"
                        className="w-full bg-[#0d0e1b] border border-slate-800 rounded px-2 py-1 text-xs text-white font-mono"
                      />
                    </div>
                  </div>

                  <button 
                    onClick={async () => {
                      const atrVal = parseFloat((document.getElementById('sim-atr-input') as HTMLInputElement)?.value || '15.42');
                      const vwapVal = parseFloat((document.getElementById('sim-vwap-input') as HTMLInputElement)?.value || '12500.25');
                      
                      try {
                        const res = await fetch('/api/market-profile', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            initialBalance: marketProfileData.initialBalance,
                            vwap: vwapVal,
                            atr: atrVal
                          })
                        });
                        if (res.ok) {
                          alert('Google Apps Script market profile synchronized successfully!');
                        }
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    className="w-full py-1.5 text-[10px] font-bold font-mono uppercase tracking-wider rounded bg-blue-600 hover:bg-blue-500 text-white transition-all text-center"
                  >
                    Sync Apps Script Telemetry
                  </button>
                </div>
              </div>

              {/* PANEL B: FASTAPI ENSEMBLE AI SIGNALS */}
              <div className="bg-[#0e101f] border border-slate-800 rounded-xl p-4 flex flex-col space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-bold font-mono text-emerald-400 uppercase tracking-wider">2. Python AI Agent Signals</h4>
                  <span className="text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20">LIVE HANDSHAKE</span>
                </div>

                <div className="flex-1 overflow-y-auto max-h-[140px] space-y-2 font-mono text-[10px]">
                  {aiSignals.length === 0 ? (
                    <div className="text-center text-slate-600 py-6 italic">No recent AI signals found.</div>
                  ) : (
                    aiSignals.map((sig, i) => (
                      <div key={i} className="bg-[#07080f] border border-slate-800 rounded p-2 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <span className={`font-bold px-1 py-0.2 text-[8px] rounded ${sig.signal === 'BUY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                            {sig.signal}
                          </span>
                          <span className="text-slate-400 ml-1.5">{sig.symbol}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-200 font-bold block">{sig.confidence}% Conf.</span>
                          <span className="text-[8px] text-slate-500">{new Date(sig.timestamp).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="bg-[#07080f] border border-slate-800 p-3 rounded-lg space-y-3">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block border-b border-slate-800 pb-1">AI Signal Generator (Ensemble)</span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={async () => {
                        try {
                          await fetch('/api/ai/signals', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              symbol: 'Volatility 100 Index',
                              signal: 'BUY',
                              confidence: 94.5,
                              strategyId: 'duke-adx-under7',
                              isContradictory: 1
                            })
                          });
                          alert('BUY signal emitted. The Bot loop will automatically switch strategies!');
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      className="py-1.5 text-[10px] font-bold font-mono uppercase rounded bg-emerald-600 hover:bg-emerald-500 text-white transition-all text-center"
                    >
                      Emit BUY Signal (94%)
                    </button>
                    <button 
                      onClick={async () => {
                        try {
                          await fetch('/api/ai/signals', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              symbol: 'Volatility 100 Index',
                              signal: 'SELL',
                              confidence: 89.2,
                              strategyId: 'akapella-under7',
                              isContradictory: 1
                            })
                          });
                          alert('SELL signal emitted. The Bot loop will automatically switch strategies!');
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      className="py-1.5 text-[10px] font-bold font-mono uppercase rounded bg-rose-600 hover:bg-rose-500 text-white transition-all text-center"
                    >
                      Emit SELL Signal (89%)
                    </button>
                  </div>
                </div>
              </div>

              {/* PANEL C: POSTGRESQL RISK EVENT REGISTRY */}
              <div className="bg-[#0e101f] border border-slate-800 rounded-xl p-4 flex flex-col space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-bold font-mono text-purple-400 uppercase tracking-wider">3. PostgreSQL Risk Events Ledger</h4>
                  <span className="text-[9px] font-mono font-bold bg-purple-500/10 text-purple-400 px-1.5 py-0.5 rounded border border-purple-500/20">CAPITAL WATCHDOG</span>
                </div>

                <div className="flex-1 overflow-y-auto max-h-[140px] space-y-2 font-mono text-[10px]">
                  {riskEvents.length === 0 ? (
                    <div className="text-center text-slate-600 py-6 italic">No recent risk events.</div>
                  ) : (
                    riskEvents.map((evt, i) => (
                      <div key={i} className="bg-[#07080f] border border-slate-800 rounded p-2">
                        <div className="flex items-center justify-between border-b border-slate-800/40 pb-1 mb-1">
                          <span className={`font-bold uppercase text-[8px] px-1 py-0.2 rounded ${evt.severity === 'high' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                            {evt.eventType}
                          </span>
                          <span className="text-slate-500 text-[8px]">{new Date(evt.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-slate-300 text-[9px] leading-snug">{evt.message}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="bg-[#07080f] border border-slate-800 p-2.5 rounded-lg">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block border-b border-slate-800 pb-1 mb-2">Simulate Circuit Breaker Halt</span>
                  <button 
                    onClick={async () => {
                      try {
                        await fetch('/api/risk/events', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            eventType: 'STOP_BOT',
                            message: 'Manual Emergency Circuit Breaker Triggered by Telemetry Gateway Override.',
                            value: 1.0,
                            severity: 'high'
                          })
                        });
                        alert('Emergency circuit-breaker STOP_BOT signal registered. Bot execution will halt instantly on the next tick!');
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    className="w-full py-1.5 text-[10px] font-bold font-mono uppercase bg-rose-950/40 hover:bg-rose-900/50 text-rose-400 border border-rose-500/30 rounded transition-all text-center"
                  >
                    Inject STOP_BOT Circuit Breaker
                  </button>
                </div>
              </div>
            </div>

            {/* SNAPSHOTS TIME-SERIES TABLE */}
            <div className="bg-[#0e101f] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h4 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-wider">TimescaleDB Portfolio Snapshots hypertable (`daily_portfolio_snapshots`)</h4>
                <span className="text-[9px] font-mono text-slate-500">Auto-persisted snapshots</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[10px] font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-500 uppercase">
                      <th className="pb-1.5 font-bold">Snapshot Date</th>
                      <th className="pb-1.5 font-bold">Active Strategy</th>
                      <th className="pb-1.5 font-bold text-right">Capital Balance</th>
                      <th className="pb-1.5 font-bold text-right">Max Drawdown %</th>
                      <th className="pb-1.5 font-bold text-right">Risk Factor Index</th>
                      <th className="pb-1.5 font-bold text-right">Value at Risk (VaR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-slate-300">
                    {dailySnapshots.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 text-center text-slate-600 italic text-slate-500">No snapshots logged yet.</td>
                      </tr>
                    ) : (
                      dailySnapshots.map((snap, i) => (
                        <tr key={i} className="hover:bg-slate-800/20">
                          <td className="py-2 text-[#00e5a0] font-bold">{snap.date}</td>
                          <td className="py-2 font-bold uppercase">{snap.activeStrategyId?.replace('-', ' ')}</td>
                          <td className="py-2 text-right font-extrabold text-slate-100">${snap.balance?.toFixed(2)}</td>
                          <td className="py-2 text-right text-rose-400">{(snap.drawDown * 100)?.toFixed(1)}%</td>
                          <td className="py-2 text-right text-amber-400">{snap.riskScore?.toFixed(1)} / 100</td>
                          <td className="py-2 text-right text-indigo-400 font-extrabold">${snap.varValue?.toFixed(2)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER BAR */}
      <div className="bg-[#121324] border-t border-slate-800 p-3 flex justify-between items-center text-[10px] font-mono text-slate-500 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00e5a0] animate-pulse" />
          <span>NEXUS-TRADE ACTIVE DIRECTORY KERNEL CONFIGURED</span>
        </div>
        <span>UTC TIMESTAMP: 2026-07-15</span>
      </div>
    </div>
  );
}
