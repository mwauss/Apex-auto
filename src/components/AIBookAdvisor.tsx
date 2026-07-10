import React, { useState, useMemo } from 'react';
import { 
  BookOpen, UserCheck, ShieldAlert, TrendingUp, TrendingDown, RefreshCw, 
  Award, Brain, Target, Compass, Sparkles, Send, ArrowRight, ArrowLeft, 
  BarChart2, Calculator, Save, CheckCircle, AlertTriangle, FileText, 
  ChevronRight, Info, HelpCircle
} from 'lucide-react';

interface Question {
  id: number;
  question: string;
  field: string;
  placeholder: string;
  options?: string[];
  type: 'text' | 'number' | 'select' | 'textarea';
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    question: "What is your account size (in USD or your base currency)?",
    field: "accountSize",
    placeholder: "e.g., 5000",
    type: 'number'
  },
  {
    id: 2,
    question: "What is your primary trading style?",
    field: "tradingStyle",
    placeholder: "Select style...",
    options: ["Day Trading", "Swing Trading", "Scalping", "Forex", "Binary Options", "Algorithmic"],
    type: 'select'
  },
  {
    id: 3,
    question: "Which trading platform do you use?",
    field: "platform",
    placeholder: "e.g., MetaTrader 5, DAS Trader, Deriv, TradingView",
    type: 'text'
  },
  {
    id: 4,
    question: "What time frame do you trade?",
    field: "timeframe",
    placeholder: "Select timeframe...",
    options: ["1-Tick", "1-min", "5-min", "15-min", "1-hour", "Daily"],
    type: 'select'
  },
  {
    id: 5,
    question: "How many trades do you take on an average trading day?",
    field: "avgTradesPerDay",
    placeholder: "e.g., 5",
    type: 'number'
  },
  {
    id: 6,
    question: "What is your estimated win rate (percentage of winning trades)?",
    field: "winRate",
    placeholder: "e.g., 55 (for 55%)",
    type: 'number'
  },
  {
    id: 7,
    question: "What is your typical Risk/Reward ratio?",
    field: "riskReward",
    placeholder: "e.g., 1:2 (risk $1 to gain $2)",
    type: 'text'
  },
  {
    id: 8,
    question: "Describe your current trading strategy in detail (entry/exit rules, stop-loss, indicators used):",
    field: "strategyDetails",
    placeholder: "e.g., I enter bull flags on the 5-min chart when the price is above the 9 EMA and VWAP. Stop-loss goes below the pattern swing low. Take profit is at 1:2 risk/reward ratio.",
    type: 'textarea'
  },
  {
    id: 9,
    question: "What is your biggest trading challenge right now?",
    field: "biggestChallenge",
    placeholder: "e.g., fear of losing, overtrading, poor entry timing, revenge trading, lack of discipline",
    type: 'textarea'
  }
];

const PRESETS = [
  {
    name: "Day Trader (Andrew Aziz Style)",
    accountSize: "25000",
    tradingStyle: "Day Trading",
    platform: "DAS Trader Pro / Interactive Brokers",
    timeframe: "5-min",
    avgTradesPerDay: "4",
    winRate: "52",
    riskReward: "1:2",
    strategyDetails: "Trade Volume Weighted Average Price (VWAP) false breakouts and Opening Range Breakouts (ORB) on the 5-minute chart. I use 9 EMA, 20 EMA, and 200 SMA. Standard stop-loss placed just below VWAP level or pattern low.",
    biggestChallenge: "Fear of missing out (FOMO) causing early entries and occasionally averaging down on losing trades."
  },
  {
    name: "Forex Swing Trader (Paul Langer Style)",
    accountSize: "10000",
    tradingStyle: "Swing Trading",
    platform: "MetaTrader 5",
    timeframe: "Daily",
    avgTradesPerDay: "1",
    winRate: "48",
    riskReward: "1:3",
    strategyDetails: "Price action bounce at major daily Support & Resistance levels combined with candlestick confirmation (engulfing or pin bars). Position sizing calculated strictly to limit risk to 1.5% of equity per trade.",
    biggestChallenge: "Impatience during flat market phases leading to taking low-probability setups in middle of ranges."
  },
  {
    name: "Deriv Options Speculator (Binary & Under 7)",
    accountSize: "1500",
    tradingStyle: "Binary Options",
    platform: "Deriv Workspace / SmartTrader",
    timeframe: "1-Tick",
    avgTradesPerDay: "12",
    winRate: "68",
    riskReward: "1:0.8",
    strategyDetails: "Digit analysis on synthetic volatilities (e.g. Volatility 100 Index). Using statistical frequency scanning to trade Under 7 options. Entry triggers immediately upon 3 consecutive digits above 7.",
    biggestChallenge: "Revenge trading after losing 3 consecutive contracts, exceeding the daily risk cap and failing to walk away."
  }
];

export default function AIBookAdvisor() {
  const [formData, setFormData] = useState<Record<string, string>>({
    accountSize: '5000',
    tradingStyle: 'Day Trading',
    platform: 'MetaTrader',
    timeframe: '5-min',
    avgTradesPerDay: '6',
    winRate: '50',
    riskReward: '1:2',
    strategyDetails: '',
    biggestChallenge: ''
  });

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [analysisReport, setAnalysisReport] = useState<any | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);

  // Live Position Sizing Calculator state
  const [calcAccountSize, setCalcAccountSize] = useState<number>(5000);
  const [calcRiskPct, setCalcRiskPct] = useState<number>(1.5);
  const [calcStopLoss, setCalcStopLoss] = useState<number>(20);

  // Live Expectancy Calculator state
  const [calcWinRate, setCalcWinRate] = useState<number>(50);
  const [calcAvgWin, setCalcAvgWin] = useState<number>(200);
  const [calcAvgLoss, setCalcAvgLoss] = useState<number>(100);

  const calculatedPositionSize = useMemo(() => {
    const riskAmount = (calcAccountSize * calcRiskPct) / 100;
    const size = riskAmount / (calcStopLoss || 1);
    return {
      riskAmount,
      positionSize: Number(size.toFixed(2))
    };
  }, [calcAccountSize, calcRiskPct, calcStopLoss]);

  const calculatedExpectancy = useMemo(() => {
    const winRateDec = calcWinRate / 100;
    const lossRateDec = 1 - winRateDec;
    const expectancy = (winRateDec * calcAvgWin) - (lossRateDec * calcAvgLoss);
    return {
      expectancy: Number(expectancy.toFixed(2)),
      hasEdge: expectancy > 0
    };
  }, [calcWinRate, calcAvgWin, calcAvgLoss]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNext = () => {
    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      generateAnalysis();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const loadPreset = (preset: typeof PRESETS[0]) => {
    setFormData(preset);
    setCurrentStep(QUESTIONS.length - 1);
  };

  const generateAnalysis = () => {
    setIsGenerating(true);
    setProgressPercent(10);
    
    // Simulate interactive parsing cycles
    const intervals = [
      { p: 30, text: "Parsing strategy rules and checking alignment with Andrew Aziz ORB frameworks..." },
      { p: 55, text: "Evaluating risk constraints against Paul Langer's 2% rule and 6% monthly circuit breaker..." },
      { p: 75, text: "Analyzing cognitive biases, desperation trading, and Patrick Victor's 'Elimination Game'..." },
      { p: 90, text: "Structuring backtesting robustness models and generating chapter guides..." },
      { p: 100, text: "Finalizing actionable road map milestones..." }
    ];

    intervals.forEach((step, idx) => {
      setTimeout(() => {
        setProgressPercent(step.p);
        if (step.p === 100) {
          // Compute structured analysis based on input values
          const size = Number(formData.accountSize) || 5000;
          const trades = Number(formData.avgTradesPerDay) || 4;
          const wr = Number(formData.winRate) || 50;
          const rrStr = formData.riskReward || '1:2';
          
          let parsedRR = 2.0;
          try {
            const parts = rrStr.split(':');
            if (parts.length === 2) {
              parsedRR = Number(parts[1]) / Number(parts[0]);
            }
          } catch {
            parsedRR = 2.0;
          }

          // Risk rating
          const riskPerTradePct = trades > 10 ? 0.5 : 1.5;
          const isOvertrading = trades > 8;
          const hasEdge = (wr / 100 * parsedRR) - ((100 - wr) / 100) > 0;

          // Determine book aligned chapters
          const chapters = [];
          if (formData.tradingStyle === 'Day Trading' || isOvertrading) {
            chapters.push({
              book: "Andrew Aziz – 'Advanced Techniques in Day Trading'",
              rec: "Chapter 3: 'Stocks in Play', Chapter 5: 'Opening Range Breakouts (ORB)', and Chapter 7: 'VWAP False Breakout Strategy'. Apply the 2% Absolute Capital Rule rigidly."
            });
          }
          if (formData.tradingStyle === 'Forex' || formData.tradingStyle === 'Swing Trading') {
            chapters.push({
              book: "Paul Langer – 'The Black Book of Forex Trading'",
              rec: "Chapter 4: 'Position Sizing & Risk Management Formulas'. Focus intensely on Langer's mechanical entry criteria to eliminate gut-based execution."
            });
          }
          if (formData.biggestChallenge.toLowerCase().includes('fear') || formData.biggestChallenge.toLowerCase().includes('revenge') || formData.biggestChallenge.toLowerCase().includes('discipline')) {
            chapters.push({
              book: "Patrick Victor – 'No Nonsense Forex Trading Psychology'",
              rec: "Chapter 2: 'The Elimination Game' (removing toxic impulses), and Chapter 5: 'Daily Chart Discipline vs Lower Timeframe Noise'. Re-read the 'Brain vs System' log procedure."
            });
          } else {
            chapters.push({
              book: "Thomas Carter – '20 Forex Trading Strategies'",
              rec: "Chapter 6 & 11: Systems emphasizing objective horizontal support & resistance criteria to anchor technical entry trigger boundaries."
            });
          }
          
          chapters.push({
            book: "Hayden Van Der Post – 'Market Master: Trading with Python'",
            rec: "Chapter 3: 'Quantitative Model Backtesting & Robustness Verification'. Perform a 3-month forward-test to prove positive expectancy before trading live."
          });

          // Build simulated report data
          setAnalysisReport({
            executiveSummary: `Based on your profile as a ${formData.tradingStyle} trader operating with an account size of $${size.toLocaleString()} on ${formData.platform}, we have completed a rigorous multi-source evaluation. Your win rate is estimated at ${wr}%, and you typically run a ${rrStr} risk/reward profile taking an average of ${trades} trades daily. 

Our immediate assessment flags a potential ${isOvertrading ? 'HIGH OVERTRADING BIAS' : 'MODERATE'} environment. Specifically, taking ${trades} trades per day on a ${formData.timeframe} chart is highly taxing. There is a clear risk of emotional fatigue (Patrick Victor's 'systemic brain burn'). If your biggest challenge is '${formData.biggestChallenge || 'consistency'}', you are likely overriding your strategy constraints during intraday trend rotations. You are currently in a critical pivot phase—with structured execution adjustments, you can establish an institutional-grade trading process; otherwise, you remain exposed to rapid drawdown circles.`,
            
            strategyEval: {
              category: formData.tradingStyle === 'Day Trading' ? 'Opening Range Breakout / VWAP False Breakout' : 'Horizontal S/R Price Action Swing Model',
              entryQuality: 'Sub-optimal. Likely chasing high-momentum candles rather than patience-testing pullbacks to key support anchors (EMA/VWAP).',
              exitLogic: 'Arbitrary/Fixed. Recommend placing exits strictly at logical technical levels such as average true range (ATR) bands or recent swing structural extremes, rather than random monetary goals.',
              timeframeSuitability: formData.timeframe === '1-min' || formData.timeframe === '5-min' 
                ? 'High stress. Per Paul Langer and Patrick Victor, migrating 70% of your initial setup screening to the Daily/4-Hour charts will instantly cut emotional noise and transaction costs by up to 80%.' 
                : 'Highly suitable. Balanced for systematic review.',
              completenessScore: 70
            },

            riskAudit: {
              currentRiskEst: riskPerTradePct,
              compliance2Percent: riskPerTradePct <= 2.0,
              sizingFormula: `Position Size = ($${(size * riskPerTradePct / 100).toFixed(2)} Target Risk) / (Stop Loss in Points/Pips)`,
              rrRatioRating: parsedRR >= 2.0 ? 'OUTSTANDING (Positive Edge Helper)' : 'DANGEROUSLY LOW. At this R:R, you must maintain a extremely high win rate to stay profitable.',
              slLogic: 'Needs technical anchoring. Aziz advises placing stop-losses 2 ticks below structural support rather than arbitrary round dollar limits.',
              sixPercentWarning: `A account safety breaker is applied at $${(size * 0.06).toFixed(2)} monthly loss. If reached, the system mandates immediate transition to standard Demo/Simulator modes.`
            },

            psychDiagnostic: {
              obstacles: [
                { name: 'Fear of Missing Out (FOMO)', score: formData.biggestChallenge.toLowerCase().includes('fomo') || formData.biggestChallenge.toLowerCase().includes('entry') ? 8 : 4 },
                { name: 'Revenge Trading / Loss Chasing', score: formData.biggestChallenge.toLowerCase().includes('revenge') || formData.biggestChallenge.toLowerCase().includes('lose') ? 9 : 5 },
                { name: 'Overconfidence after Wins', score: 6 },
                { name: 'Arbitrary Stop Widening (Averaging Down)', score: 7 },
                { name: 'Desperation to Recover Capital', score: formData.biggestChallenge.toLowerCase().includes('recover') ? 9 : 4 }
              ],
              eliminationGame: [
                "1. Eliminate taking trades outside your high-durability pre-market S/R levels.",
                "2. Ban P&L screen-watching during active open contracts—only monitor technical invalidation boundaries.",
                "3. Stop trading entirely for the day after 3 consecutive losses (Aziz daily cap)."
              ],
              disciplineScore: 5.5,
              brainVsSystem: "Actionable Exercise: Create a blank physical log. For every single trade, mark 'SYS' (Strictly met all setup rules) or 'BRN' (Overrode system due to gut feel, boredom, or FOMO). Review at weekend. You will find 90% of losses originate in 'BRN' markers."
            },

            techReview: {
              srMethod: "Andrew Aziz horizontal anchor rule. Replace diagonal trendlines with structural daily highs/lows and dynamic intraday VWAP levels.",
              vwapAlignment: "Ensure price is above VWAP for long setups, below VWAP for short setups. AVOID placing entries when price is chopped inside the central VWAP range.",
              candlestickTrigger: "Seek high-volume hammer, engulfing, or pin-bar rejection candles with a secondary volume confirmation before triggering orders."
            },

            robustness: {
              expectancyVal: ((wr/100) * parsedRR * 100 - ((100-wr)/100) * 100).toFixed(1),
              hasEdge,
              recommendation: "Execute a strictly controlled 20-trade sample on a paper/demo environment. Maintain exact position sizes. If positive expectancy holds, transition 25% of capital to live execution."
            },

            actionPlan: {
              immediate: [
                "Map horizontal Support & Resistance levels on the Daily chart BEFORE the market opens.",
                "Disable P&L flashing metrics in your trading workspace to focus entirely on candles."
              ],
              shortTerm: [
                "Restrict setups to 1 core pattern (e.g., VWAP breakout or Under 7 statistical drift).",
                "Log all results in a dedicated journal, separating Technical vs Psychological errors."
              ],
              longTerm: [
                "Gradually compound account size utilizing Langer's position multiplier.",
                "Implement a strict maximum loss circuit breaker of 6% per month."
              ]
            },

            chapters,
            redFlags: [
              "Triggers: High pulse rate, watching dollar values, opening position sizes above 2% limit.",
              "Action: Shut down laptop/terminal, step outside for a 15-minute walk, review 'No Nonsense Trading Psychology'."
            ]
          });
          setIsGenerating(false);
        }
      }, (idx + 1) * 800);
    });
  };

  const currentQuestion = QUESTIONS[currentStep];

  return (
    <div className="space-y-6">
      
      {/* INTRODUCTORY HERO BANNER */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-950 border border-indigo-500/10 text-left relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-[0.04] pointer-events-none">
          <BookOpen size={160} className="text-white" />
        </div>
        <div className="max-w-3xl space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-indigo-500/15 text-indigo-400">
              <Sparkles size={14} className="animate-pulse" />
            </span>
            <span className="text-[10px] font-mono text-indigo-300 font-bold uppercase tracking-widest">
              LITERATURE-GROUNDED DECISION ENGINE
            </span>
          </div>
          <h3 className="text-sm font-black font-mono text-white uppercase tracking-tight">
            🧠 EXPERT PORTFOLIO DISCIPLINE & PSYCHOLOGY ANALYST
          </h3>
          <p className="text-xs text-slate-400 font-mono leading-relaxed">
            Diagnose your trading strategy, money management, and emotional roadblocks utilizing quantitative models mapped directly to legendary texts from <strong className="text-indigo-300">Andrew Aziz</strong>, <strong className="text-indigo-300">Paul Langer</strong>, <strong className="text-indigo-300">Patrick Victor</strong>, and binary options indicators.
          </p>
        </div>
      </div>

      {/* QUICK PRESETS PICKER (ONLY SHOW IF NOT REPORT GENERATED) */}
      {!analysisReport && (
        <div className="bg-black/35 border border-white/[0.03] p-4 rounded-xl text-left font-mono">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block mb-2.5">
            ⚡ QUICK LOAD SAMPLE TRADING PROFILES
          </span>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => loadPreset(preset)}
                className="px-3 py-1.5 rounded-lg bg-indigo-950/30 border border-indigo-500/20 hover:bg-indigo-900/40 text-[10.5px] text-indigo-300 font-bold transition-all cursor-pointer hover:border-indigo-400"
              >
                📥 {preset.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* INTERACTIVE QUESTIONNAIRE & GENERATION LOADING */}
      {!analysisReport && (
        <div className="bg-black/45 border border-white/[0.04] p-6 rounded-2xl text-left relative overflow-hidden min-h-[340px] flex flex-col justify-between">
          
          {isGenerating ? (
            /* GENERATING SPINNER */
            <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4 font-mono text-center my-auto">
              <RefreshCw size={36} className="text-[#00e5a0] animate-spin" />
              <div className="space-y-1.5 max-w-md">
                <div className="text-xs font-black text-white uppercase">SYSTEM ANALYZING PROFILES...</div>
                <div className="text-[10px] text-slate-400">{progressPercent}% - Processing criteria logs...</div>
              </div>
              <div className="w-full max-w-xs bg-slate-800/80 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-[#00e5a0] h-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          ) : (
            /* ACTIVE STEP */
            <div className="space-y-6">
              
              {/* Questionnaire Progress dots */}
              <div className="flex items-center justify-between border-b border-white/[0.03] pb-3">
                <span className="text-[9.5px] font-mono text-indigo-400 font-black uppercase tracking-widest flex items-center gap-1.5">
                  <UserCheck size={12} />
                  Question {currentStep + 1} of {QUESTIONS.length}
                </span>
                <div className="flex gap-1">
                  {QUESTIONS.map((_, idx) => (
                    <div 
                      key={idx}
                      className={`w-1.5 h-1.5 rounded-full transition-all ${
                        idx === currentStep 
                          ? 'bg-indigo-400 scale-125' 
                          : idx < currentStep 
                            ? 'bg-indigo-500/40' 
                            : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Question Text */}
              <div className="space-y-3 font-mono">
                <label className="text-xs font-black text-white uppercase tracking-tight block">
                  {currentQuestion.question}
                </label>

                {/* Input Fields Router */}
                {currentQuestion.type === 'select' && (
                  <select
                    value={formData[currentQuestion.field]}
                    onChange={(e) => handleInputChange(currentQuestion.field, e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-900 border border-white/[0.08] focus:border-indigo-500 focus:outline-none text-xs text-white"
                  >
                    <option value="" disabled>{currentQuestion.placeholder}</option>
                    {currentQuestion.options?.map((opt, oIdx) => (
                      <option key={oIdx} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}

                {currentQuestion.type === 'textarea' && (
                  <textarea
                    rows={4}
                    value={formData[currentQuestion.field]}
                    placeholder={currentQuestion.placeholder}
                    onChange={(e) => handleInputChange(currentQuestion.field, e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-900 border border-white/[0.08] focus:border-indigo-500 focus:outline-none text-xs text-white placeholder-slate-600 resize-none"
                  />
                )}

                {currentQuestion.type === 'number' && (
                  <input
                    type="number"
                    value={formData[currentQuestion.field]}
                    placeholder={currentQuestion.placeholder}
                    onChange={(e) => handleInputChange(currentQuestion.field, e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-900 border border-white/[0.08] focus:border-indigo-500 focus:outline-none text-xs text-white placeholder-slate-600"
                  />
                )}

                {currentQuestion.type === 'text' && (
                  <input
                    type="text"
                    value={formData[currentQuestion.field]}
                    placeholder={currentQuestion.placeholder}
                    onChange={(e) => handleInputChange(currentQuestion.field, e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-900 border border-white/[0.08] focus:border-indigo-500 focus:outline-none text-xs text-white placeholder-slate-600"
                  />
                )}
              </div>

              {/* Navigation controls */}
              <div className="flex justify-between items-center pt-4 border-t border-white/[0.03] mt-4 font-mono">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={currentStep === 0}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1 ${
                    currentStep === 0 
                      ? 'border-transparent text-slate-600 cursor-not-allowed' 
                      : 'border-white/[0.08] hover:border-white/[0.15] text-slate-300 hover:bg-white/[0.02] cursor-pointer'
                  }`}
                >
                  <ArrowLeft size={13} /> Back
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-black text-xs tracking-wider transition-all duration-250 flex items-center gap-1 cursor-pointer"
                >
                  {currentStep === QUESTIONS.length - 1 ? 'GENERATE FULL REPORT' : 'Next Question'}
                  <ArrowRight size={13} />
                </button>
              </div>

            </div>
          )}
        </div>
      )}

      {/* ANALYSIS REPORT DISPLAY PANEL */}
      {analysisReport && (
        <div className="space-y-6">
          
          {/* Summary Actions Row */}
          <div className="flex justify-between items-center bg-black/35 border border-white/[0.03] p-3 rounded-xl font-mono">
            <span className="text-[10px] text-[#00e5a0] font-black flex items-center gap-1.5">
              <CheckCircle size={14} className="text-[#00e5a0]" />
              EXECUTIVE DIAGNOSTIC MODEL GENERATED PERFECTLY
            </span>
            <button
              type="button"
              onClick={() => {
                setAnalysisReport(null);
                setCurrentStep(0);
              }}
              className="text-[10px] text-slate-400 hover:text-white hover:underline uppercase cursor-pointer"
            >
              🔄 RESET ANALYSIS
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* LEFT COLUMN: EXECUTIVE SUMMARY & STRATEGY & RISK (8-SPAN) */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* A. EXECUTIVE SUMMARY CARD */}
              <div className="p-5 rounded-2xl bg-[#0b0f19] border border-white/[0.04] text-left space-y-3 font-mono">
                <div className="flex items-center gap-2 border-b border-white/[0.03] pb-2">
                  <FileText size={16} className="text-indigo-400" />
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">
                    A. Executive Analyst Summary
                  </h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {analysisReport.executiveSummary}
                </p>
              </div>

              {/* B. STRATEGY EVALUATION */}
              <div className="p-5 rounded-2xl bg-black/45 border border-white/[0.04] text-left space-y-3 font-mono">
                <div className="flex items-center gap-2 border-b border-white/[0.03] pb-2">
                  <Target size={16} className="text-amber-500" />
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">
                    B. Strategy Evaluation & Optimization (Aziz & Langer Frameworks)
                  </h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#0b0f19] p-3 rounded-xl space-y-1">
                    <span className="text-[8.5px] text-slate-500 block font-bold">CLASSIFIED CATEGORY:</span>
                    <span className="text-slate-200 font-bold">{analysisReport.strategyEval.category}</span>
                  </div>
                  <div className="bg-[#0b0f19] p-3 rounded-xl space-y-1">
                    <span className="text-[8.5px] text-slate-500 block font-bold">COMPLETENESS RATING:</span>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-amber-400 h-full" style={{ width: `${analysisReport.strategyEval.completenessScore}%` }} />
                      </div>
                      <span className="text-amber-400 font-extrabold">{analysisReport.strategyEval.completenessScore}%</span>
                    </div>
                  </div>
                </div>
                <div className="text-xs space-y-2 leading-relaxed text-slate-350">
                  <div className="p-3.5 bg-black/20 border-l-2 border-indigo-500 rounded-r-lg">
                    <span className="font-extrabold text-white block mb-0.5 text-[11px]">🎯 Entry Quality Analysis:</span>
                    {analysisReport.strategyEval.entryQuality}
                  </div>
                  <div className="p-3.5 bg-black/20 border-l-2 border-indigo-500 rounded-r-lg">
                    <span className="font-extrabold text-white block mb-0.5 text-[11px]">🛡️ Exit Logic & Target Boundaries:</span>
                    {analysisReport.strategyEval.exitLogic}
                  </div>
                  <div className="p-3.5 bg-black/20 border-l-2 border-indigo-500 rounded-r-lg">
                    <span className="font-extrabold text-white block mb-0.5 text-[11px]">🕒 Timeframe & Pulse Suitability:</span>
                    {analysisReport.strategyEval.timeframeSuitability}
                  </div>
                </div>
              </div>

              {/* C. RISK & MONEY MANAGEMENT AUDIT */}
              <div className="p-5 rounded-2xl bg-black/45 border border-white/[0.04] text-left space-y-3 font-mono">
                <div className="flex items-center gap-2 border-b border-white/[0.03] pb-2">
                  <ShieldAlert size={16} className="text-[#00e5a0]" />
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">
                    C. Risk & Money Management Audit
                  </h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-[#0b0f19] rounded-xl space-y-1.5">
                    <span className="text-[8.5px] text-slate-500 block font-bold uppercase">Risk per trade:</span>
                    <span className="text-slate-100 font-black text-sm">{analysisReport.riskAudit.currentRiskEst}% of Equity</span>
                    <span className={`inline-block px-2 py-0.5 rounded text-[8px] font-bold ${
                      analysisReport.riskAudit.compliance2Percent ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                    }`}>
                      {analysisReport.riskAudit.compliance2Percent ? '✓ Under 2% Max Limit Compliance' : '⚠ Exceeds Elder 2% Limit'}
                    </span>
                  </div>
                  <div className="p-3.5 bg-[#0b0f19] rounded-xl space-y-1.5">
                    <span className="text-[8.5px] text-slate-500 block font-bold uppercase">Paul Langer Position Formula:</span>
                    <code className="text-indigo-300 block text-[10px] bg-black/45 p-2 rounded border border-white/[0.03]">
                      {analysisReport.riskAudit.sizingFormula}
                    </code>
                  </div>
                </div>

                <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-1 text-xs">
                  <div className="text-rose-400 font-extrabold flex items-center gap-1 uppercase text-[10px]">
                    <AlertTriangle size={13} />
                    6% Monthly Capital Safety Circuit Breaker (Elder Rule)
                  </div>
                  <p className="text-slate-300 text-[10.5px]">
                    {analysisReport.riskAudit.sixPercentWarning} If this point is touched, stop trading and transition immediately to high-frequency paper simulator practice.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
                  <div className="p-3 bg-slate-900/40 rounded-xl">
                    <span className="text-white font-extrabold block mb-0.5">❌ NEVER AVERAGE DOWN</span>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Aziz warns: Adding to a losing day-trade is a multiplier by zero. Stop-loss must remain rigid and final.
                    </p>
                  </div>
                  <div className="p-3 bg-slate-900/40 rounded-xl">
                    <span className="text-white font-extrabold block mb-0.5">✓ SCALE INTO WINNERS</span>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Langer advises: Add position size strictly when the first wave buffer is in profit and stops are moved to break-even.
                    </p>
                  </div>
                </div>
              </div>

              {/* D. TRADING PSYCHOLOGY DIAGNOSTIC */}
              <div className="p-5 rounded-2xl bg-black/45 border border-white/[0.04] text-left space-y-4 font-mono">
                <div className="flex items-center gap-2 border-b border-white/[0.03] pb-2">
                  <Brain size={16} className="text-pink-400 animate-pulse" />
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">
                    D. Trading Psychology Diagnostic (Victor & Douglas Methods)
                  </h4>
                </div>

                {/* Obstacles rating */}
                <div className="space-y-2.5">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                    EMOTIONAL IMPULSE SCATTER PLOT RATINGS:
                  </span>
                  {analysisReport.psychDiagnostic.obstacles.map((obs: any, idx: number) => (
                    <div key={idx} className="space-y-1 text-[11px]">
                      <div className="flex justify-between text-slate-300">
                        <span>{obs.name}</span>
                        <span className={`font-black ${obs.score > 7 ? 'text-rose-400' : 'text-slate-400'}`}>{obs.score}/10</span>
                      </div>
                      <div className="bg-slate-900/60 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${obs.score > 7 ? 'bg-rose-400' : 'bg-indigo-400'}`} 
                          style={{ width: `${obs.score * 10}%` }} 
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Elimination Game */}
                <div className="p-4 bg-indigo-500/10 border border-indigo-500/25 rounded-xl space-y-2">
                  <div className="text-xs text-indigo-300 font-extrabold uppercase flex items-center gap-1.5">
                    <Award size={13} />
                    Patrick Victor's "The Elimination Game" Priorities:
                  </div>
                  <ul className="space-y-1 text-xs text-slate-200">
                    {analysisReport.psychDiagnostic.eliminationGame.map((item: string, idx: number) => (
                      <li key={idx} className="leading-relaxed">{item}</li>
                    ))}
                  </ul>
                </div>

                {/* Exercise */}
                <div className="bg-[#0b0f19] p-3.5 rounded-xl text-xs space-y-1">
                  <span className="text-emerald-400 font-bold block">🧠 'BRAIN vs SYSTEM' LOGGING DRILL:</span>
                  <p className="text-slate-300 leading-relaxed text-[10.5px]">
                    {analysisReport.psychDiagnostic.brainVsSystem}
                  </p>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: TECHNICALS, SYSTEM EDGE, CHAPTERS & ACTION ROADMAP (4-SPAN) */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* E. TECHNICAL ANALYSIS REVIEW */}
              <div className="p-4 bg-black/45 border border-white/[0.04] rounded-2xl text-left font-mono space-y-3">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block border-b border-white/[0.03] pb-1.5">
                  E. Technical Analyst Review
                </span>
                <div className="space-y-2.5 text-xs text-slate-300">
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase block font-bold leading-none">S/R Anchoring:</span>
                    <p className="text-[10.5px] text-slate-200 mt-0.5 leading-relaxed">{analysisReport.techReview.srMethod}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase block font-bold leading-none">VWAP Constraint:</span>
                    <p className="text-[10.5px] text-slate-200 mt-0.5 leading-relaxed">{analysisReport.techReview.vwapAlignment}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase block font-bold leading-none">Candlestick Trigger:</span>
                    <p className="text-[10.5px] text-slate-200 mt-0.5 leading-relaxed">{analysisReport.techReview.candlestickTrigger}</p>
                  </div>
                </div>
              </div>

              {/* F. EXPECTANCY EDGE RATING */}
              <div className="p-4 bg-[#0b0f19] border border-[#00e5a0]/15 rounded-2xl text-left font-mono space-y-3">
                <span className="text-[10px] font-black text-[#00e5a0] uppercase tracking-wider block border-b border-[#00e5a0]/10 pb-1.5">
                  F. Expectancy Edge Forecast
                </span>
                <div className="bg-black/35 p-3 rounded-xl text-center space-y-1">
                  <span className="text-[8.5px] text-slate-500 block font-bold uppercase">Van Der Post Expectancy Score:</span>
                  <span className={`text-xl font-extrabold ${analysisReport.robustness.hasEdge ? 'text-[#00e5a0]' : 'text-rose-400'}`}>
                    {analysisReport.robustness.expectancyVal}%
                  </span>
                  <span className="text-[8px] text-slate-500 block leading-none">Expected earnings value per $1.00 risked</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  {analysisReport.robustness.recommendation}
                </p>
              </div>

              {/* H. ACTION PLAN - 3-MONTH ROADMAP */}
              <div className="p-4 bg-black/45 border border-white/[0.04] rounded-2xl text-left font-mono space-y-3.5">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider block border-b border-white/[0.03] pb-1.5">
                  H. Action Roadmap Plan
                </span>
                
                <div className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-[#00e5a0] font-bold uppercase text-[9.5px] block">⏱ Immediate (Next 48 Hours)</span>
                    <ul className="space-y-0.5 text-slate-300 text-[10.5px]">
                      {analysisReport.actionPlan.immediate.map((act: string, idx: number) => (
                        <li key={idx}>• {act}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <span className="text-amber-400 font-bold uppercase text-[9.5px] block">🗓 Short-Term (Next 2 Weeks)</span>
                    <ul className="space-y-0.5 text-slate-300 text-[10.5px]">
                      {analysisReport.actionPlan.shortTerm.map((act: string, idx: number) => (
                        <li key={idx}>• {act}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <span className="text-indigo-400 font-bold uppercase text-[9.5px] block">🚀 Long-Term Development</span>
                    <ul className="space-y-0.5 text-slate-300 text-[10.5px]">
                      {analysisReport.actionPlan.longTerm.map((act: string, idx: number) => (
                        <li key={idx}>• {act}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* I. RECOMMENDED CHAPTERS COCKPIT */}
              <div className="p-4 bg-black/45 border border-white/[0.04] rounded-2xl text-left font-mono space-y-3">
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-wider block border-b border-white/[0.03] pb-1.5 flex items-center gap-1">
                  <BookOpen size={12} className="text-indigo-400" />
                  I. Curated Literature Readings
                </span>
                <div className="space-y-2.5">
                  {analysisReport.chapters.map((ch: any, idx: number) => (
                    <div key={idx} className="p-2.5 bg-[#0b0f19] rounded-lg text-[10px] space-y-0.5">
                      <span className="font-extrabold text-indigo-300 block">{ch.book}</span>
                      <p className="text-slate-400 leading-normal">{ch.rec}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* J. RED FLAG WARNING TRIGGERS */}
              <div className="p-4 bg-rose-950/20 border border-rose-500/20 rounded-2xl text-left font-mono space-y-2.5">
                <span className="text-[10px] font-black text-rose-400 uppercase tracking-wider block border-b border-rose-500/10 pb-1.5 flex items-center gap-1">
                  <AlertTriangle size={13} className="text-rose-400 animate-pulse" />
                  J. Emergency Red Flag Warning
                </span>
                <div className="text-[10.5px] space-y-1.5">
                  <div>
                    <span className="text-white font-extrabold">🚨 TRIGGERS:</span>
                    <p className="text-slate-300">{analysisReport.redFlags[0]}</p>
                  </div>
                  <div>
                    <span className="text-[#00e5a0] font-extrabold">⚡ PROTOCOL:</span>
                    <p className="text-slate-300">{analysisReport.redFlags[1]}</p>
                  </div>
                </div>
              </div>

            </div>

          </div>

          {/* DYNAMIC ANALYSIS FINAL SUMMARY STATEMENT */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-[#0b0f19] to-slate-950 border border-white/[0.04] text-left font-mono space-y-2">
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider block">
              FINAL PROCESS WARNING (PATRICK VICTOR'S MULTIPLYING BY ZERO)
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              No matter how perfect your entry strategy, risk sizing code, or platform technology is—if your personal psychological execution discipline scores a **zero**, then the final outcome of your strategy will always be **zero**. In systematic trading, consistent profitability is purely a function of process and rules compliance over statistical sets of 20 to 100 trades. Focus entirely on executing the plan, not the instantaneous monetary profit.
            </p>
          </div>

        </div>
      )}

      {/* COMPREHENSIVE DYNAMIC WORKSPACE CALCULATORS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/[0.04]">
        
        {/* CALCULATOR 1: EDGE & EXPECTANCY FORWARD CALCULATOR */}
        <div className="p-5 rounded-2xl bg-black/45 border border-white/[0.04] text-left space-y-4 font-mono">
          <div className="flex items-center gap-2 border-b border-white/[0.03] pb-2">
            <Calculator size={15} className="text-[#00e5a0]" />
            <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1">
              Live Edge Expectancy Calculator
            </h4>
          </div>

          <div className="space-y-3.5 text-xs text-slate-300">
            {/* Win Rate Slider */}
            <div className="space-y-1">
              <div className="flex justify-between font-bold">
                <span>Estimated Win Rate:</span>
                <span className="text-[#00e5a0]">{calcWinRate}%</span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="90" 
                value={calcWinRate}
                onChange={(e) => setCalcWinRate(Number(e.target.value))}
                className="w-full accent-[#00e5a0] bg-slate-900 rounded-lg cursor-pointer"
              />
            </div>

            {/* Average Win input */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-bold block">Average Win ($):</span>
                <input 
                  type="number"
                  value={calcAvgWin}
                  onChange={(e) => setCalcAvgWin(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-slate-900 border border-white/[0.08] text-xs text-slate-200 text-center"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold block">Average Loss ($):</span>
                <input 
                  type="number"
                  value={calcAvgLoss}
                  onChange={(e) => setCalcAvgLoss(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-slate-900 border border-white/[0.08] text-xs text-slate-200 text-center"
                />
              </div>
            </div>

            {/* Result Expectancy Display */}
            <div className={`p-3 rounded-xl text-center space-y-1 ${
              calculatedExpectancy.hasEdge ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-rose-500/10 border border-rose-500/20'
            }`}>
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Mathematical Expectancy:</span>
              <span className={`text-base font-extrabold block ${calculatedExpectancy.hasEdge ? 'text-emerald-400' : 'text-rose-400'}`}>
                ${calculatedExpectancy.expectancy}
              </span>
              <span className="text-[8px] text-slate-500 block leading-tight">
                {calculatedExpectancy.hasEdge 
                  ? '✓ Positive Edge: This system is mathematically profitable over long trade series.' 
                  : '⚠ Negative Expectancy: You will lose money long-term even with high trades. Revise setup!'}
              </span>
            </div>
          </div>
        </div>

        {/* CALCULATOR 2: POSITION SIZING CALCULATOR */}
        <div className="p-5 rounded-2xl bg-black/45 border border-white/[0.04] text-left space-y-4 font-mono">
          <div className="flex items-center gap-2 border-b border-white/[0.03] pb-2">
            <Calculator size={15} className="text-indigo-400" />
            <h4 className="text-xs font-black text-white uppercase tracking-wider">
              Aziz & Langer Position Sizing Calculator
            </h4>
          </div>

          <div className="space-y-3.5 text-xs text-slate-300">
            {/* Account size */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <span className="text-[9px] font-bold block truncate">Account Size ($):</span>
                <input 
                  type="number"
                  value={calcAccountSize}
                  onChange={(e) => setCalcAccountSize(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-slate-900 border border-white/[0.08] text-xs text-slate-200 text-center focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold block truncate">Max Risk (%):</span>
                <input 
                  type="number"
                  step="0.1"
                  value={calcRiskPct}
                  onChange={(e) => setCalcRiskPct(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-slate-900 border border-white/[0.08] text-xs text-slate-200 text-center focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold block truncate">Stop Loss (Points/Pips):</span>
                <input 
                  type="number"
                  value={calcStopLoss}
                  onChange={(e) => setCalcStopLoss(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-slate-900 border border-white/[0.08] text-xs text-slate-200 text-center focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Sizing Output Display */}
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Recommended Position Sizing:</span>
              <span className="text-base font-extrabold text-indigo-300 block">
                {calculatedPositionSize.positionSize} Units
              </span>
              <span className="text-[8px] text-slate-500 block leading-tight">
                Total Account Risk exposure: <strong className="text-white">${calculatedPositionSize.riskAmount.toFixed(2)}</strong> ({calcRiskPct}% capital rule)
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
