import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, Upload, Trash2, ArrowRight, Sparkles, AlertTriangle, HelpCircle, 
  Clock, CheckCircle, Flame, Target, Shield, Eye, TrendingUp, TrendingDown,
  Percent, Zap
} from 'lucide-react';
import ForexSpeedometer from './ForexSpeedometer';


interface ChartVisionAnalyzerProps {
  theme: 'dark' | 'light' | 'batman';
  balance?: number;
  setBalance?: React.Dispatch<React.SetStateAction<number>>;
  activeSymbol?: string;
  setActiveSymbol?: (symbol: string) => void;
  addLog?: (log: string) => void;
}

interface AnalysisResult {
  id: string;
  timestamp: number;
  imageUrl?: string;
  pattern: string;
  entryPoints: string[];
  exitPoints: {
    takeProfit: string[];
    stopLoss: string[];
  };
  timeFrame: string;
  sentiment: string;
  confidence: string;
  reasoning: string;
}

export default function ChartVisionAnalyzer({ 
  theme, 
  balance, 
  setBalance, 
  activeSymbol, 
  setActiveSymbol, 
  addLog 
}: ChartVisionAnalyzerProps) {
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'scanner' | 'speedometer'>('scanner');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/png');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      setCameraStream(stream);
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err: any) {
      console.error('Failed to access camera:', err);
      setError({ message: `Camera access failed: ${err.message || 'Make sure permissions are granted.'}` });
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');
        setSelectedImage(dataUrl);
        setImageMime('image/png');
        stopCamera();
      }
    }
  };

  // Load history from SQLite on mount
  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/database/analyses?limit=15');
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (err) {
      console.error('Failed to load analysis history:', err);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError({ message: 'Unsupported file type. Please select an image (PNG, JPG, WebP).' });
      return;
    }

    setImageMime(file.type);
    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setSelectedImage(event.target.result as string);
      }
    };
    reader.onerror = () => {
      setError({ message: 'Error reading file.' });
    };
    reader.readAsDataURL(file);
  };

  const clearSelection = () => {
    setSelectedImage(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const runAnalysis = async () => {
    if (!selectedImage) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/analyze-chart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: selectedImage,
          mimeType: imageMime,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.error === 'GEMINI_API_KEY_MISSING') {
          setError({
            code: 'API_KEY_MISSING',
            message: data.message || 'Gemini API Key is missing. Check your settings.'
          });
        } else {
          setError({
            message: data.error || 'Server error occurred during analysis.'
          });
        }
        setLoading(false);
        return;
      }

      setCurrentAnalysis(data);
      fetchHistory(); // Refresh history
    } catch (err: any) {
      setError({ message: err.message || 'Failed to complete network request.' });
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const response = await fetch(`/api/database/analyses/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setHistory(prev => prev.filter(item => item.id !== id));
        if (currentAnalysis?.id === id) {
          setCurrentAnalysis(null);
        }
      }
    } catch (err) {
      console.error('Failed to delete history item:', err);
    }
  };

  const loadHistoryItem = (item: AnalysisResult) => {
    setCurrentAnalysis(item);
    setSelectedImage(item.imageUrl || null);
    setError(null);
  };

  // Styling helper for the theme
  const isBatman = theme === 'batman';
  const isLight = theme === 'light';

  const cardBg = isBatman ? 'bg-[#121212] border-[#e2b93c]/20' : isLight ? 'bg-white border-slate-200' : 'bg-[#0e1322] border-[#ffffff0e]';
  const textColor = isLight ? 'text-slate-800' : 'text-slate-100';
  const secondaryText = isLight ? 'text-slate-500' : 'text-slate-400';
  const accentColor = isBatman ? 'text-[#e2b93c]' : 'text-[#00e5a0]';
  const accentBg = isBatman ? 'bg-[#e2b93c]/10 text-[#e2b93c]' : 'bg-[#00e5a0]/10 text-[#00e5a0]';
  const borderHighlight = isBatman ? 'border-[#e2b93c]' : 'border-[#00e5a0]';

  return (
    <div id="chart-vision-module" className="p-4 lg:p-6 space-y-6 animate-fade-in">
      
      {/* HEADER SECTION */}
      <div id="analyzer-header" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 text-[9px] uppercase font-bold rounded-md ${accentBg} tracking-widest`}>
              Gemini Vision AI v3.5
            </span>
          </div>
          <h1 className={`text-2xl font-extrabold tracking-tight mt-1 ${textColor}`}>
            AI Chart Analysis Scanner
          </h1>
          <p className={`text-xs mt-1 ${secondaryText}`}>
            Upload any candlestick chart screenshot or market graph. The AI neural engine will detect patterns, suggest entry/exit zones, and recommend trading timeframes.
          </p>
        </div>
      </div>

      {/* ERROR MESSAGE IF GEMINI KEY MISSING */}
      {error && error.code === 'API_KEY_MISSING' && (
        <div id="api-key-warning" className="p-5 border border-amber-500/20 rounded-2xl bg-amber-500/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex gap-3">
            <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-bold text-amber-300 font-mono">GEMINI API KEY MISSING</h3>
              <p className="text-xs text-amber-200/80 mt-1 leading-relaxed max-w-2xl">
                This feature uses server-side Gemini AI vision capabilities. To enable it, you need to configure your <code className="bg-amber-950/40 px-1 py-0.5 rounded text-amber-300">GEMINI_API_KEY</code> environment variable. You can enter this value securely under the **Settings &gt; Secrets** tab in AI Studio.
              </p>
            </div>
          </div>
          <div className="text-xs text-[#889dbe] font-mono shrink-0 px-3 py-1.5 rounded-lg border border-[#ffffff0e] bg-slate-900/30">
            Waiting for Credentials...
          </div>
        </div>
      )}

      {/* SEGMENTED SUB-TAB SWITCHER */}
      <div className="flex border-b border-[#ffffff0c] pb-2.5 gap-6">
        <button
          onClick={() => setActiveSubTab('scanner')}
          className={`pb-2 text-sm font-bold font-sans transition-all border-b-2 -mb-2.5 relative cursor-pointer ${
            activeSubTab === 'scanner' 
              ? isBatman ? 'text-[#e2b93c] border-[#e2b93c]' : 'text-[#00e5a0] border-[#00e5a0]'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          AI Chart Scanner
        </button>
        <button
          onClick={() => setActiveSubTab('speedometer')}
          className={`pb-2 text-sm font-bold font-sans transition-all border-b-2 -mb-2.5 relative cursor-pointer ${
            activeSubTab === 'speedometer' 
              ? isBatman ? 'text-[#e2b93c] border-[#e2b93c]' : 'text-[#00e5a0] border-[#00e5a0]'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          Forex Speedometer Gauge
        </button>
      </div>

      {activeSubTab === 'speedometer' ? (
        <ForexSpeedometer 
          theme={theme} 
          balance={balance}
          setBalance={setBalance}
          activeSymbol={activeSymbol}
          setActiveSymbol={setActiveSymbol}
          addLog={addLog}
        />
      ) : (
        /* CORE WORKSPACE SPLIT */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: FILE DROPZONE & INPUT & HISTORY */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* DRAG-DROP CONTAINER */}
          <div 
            id="image-dropzone-panel" 
            className={`border rounded-2xl p-5 relative flex flex-col items-center justify-center transition-all min-h-[300px] ${cardBg} ${
              dragActive ? `border-dashed ${borderHighlight} scale-[0.99] bg-slate-850/10` : 'border-dashed'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input 
              ref={fileInputRef}
              type="file" 
              className="hidden" 
              id="chart-image-file" 
              accept="image/*"
              onChange={handleChange}
            />

            {cameraActive ? (
              <div className="w-full flex flex-col items-center space-y-4">
                <div className="relative w-full rounded-xl overflow-hidden border border-[#ffffff0e] bg-black max-h-[220px]">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted
                    className="w-full h-auto object-contain block mx-auto max-h-[218px]"
                  />
                  <div className="absolute top-2 right-2 bg-rose-600 text-white text-[8px] font-mono font-bold px-2 py-0.5 rounded animate-pulse">
                    LIVE CAMERA FEED
                  </div>
                </div>
                <div className="flex gap-2 w-full">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex-1 py-2 text-xs font-bold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 flex items-center justify-center gap-1.5 transition-all cursor-pointer font-sans"
                  >
                    <Camera size={14} /> Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all cursor-pointer font-sans"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : !selectedImage ? (
              <div className="text-center space-y-4">
                <div className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center border ${
                  isLight ? 'bg-slate-100 border-slate-200 text-slate-500' : 'bg-slate-900/40 border-[#ffffff0e] text-slate-400'
                }`}>
                  <Upload size={24} className="animate-bounce" />
                </div>
                <div>
                  <p className={`text-sm font-bold ${textColor}`}>
                    Drag & Drop trading chart here
                  </p>
                  <p className={`text-xs mt-1 ${secondaryText}`}>
                    Supports PNG, JPG, WebP screenshots (Max 10MB)
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 justify-center items-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`px-4 py-2 text-xs font-bold rounded-xl border cursor-pointer hover:opacity-90 transition-all font-sans ${
                      isLight 
                        ? 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200' 
                        : 'bg-slate-900 text-slate-200 border-[#ffffff15] hover:bg-slate-800'
                    }`}
                  >
                    Or Select File manually
                  </button>
                  <button
                    type="button"
                    onClick={startCamera}
                    className={`px-4 py-2 text-xs font-bold rounded-xl border cursor-pointer hover:opacity-90 transition-all flex items-center justify-center gap-1.5 bg-indigo-500/15 border-indigo-500/30 text-indigo-400 font-sans`}
                  >
                    <Camera size={14} /> 📸 Capture Photo
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center">
                <div className="relative w-full rounded-xl overflow-hidden border border-[#ffffff0e] bg-black/40 group max-h-[220px]">
                  <img 
                    src={selectedImage} 
                    alt="Uploaded chart preview" 
                    className="w-full h-auto object-contain block mx-auto max-h-[218px]"
                  />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const win = window.open();
                        win?.document.write(`<iframe src="${selectedImage}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
                      }}
                      className="p-2 bg-slate-800 rounded-lg text-slate-100 hover:bg-slate-700 transition-colors"
                      title="View Fullscreen"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="p-2 bg-rose-600 rounded-lg text-slate-100 hover:bg-rose-500 transition-colors"
                      title="Remove"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="w-full mt-4 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className={`text-[10px] font-mono uppercase ${secondaryText}`}>
                      Attached Screen
                    </span>
                    <span className={`text-xs font-bold font-mono truncate max-w-[150px] ${textColor}`}>
                      {imageMime.split('/').pop()?.toUpperCase()} image loaded
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-[10px] font-mono text-rose-400 hover:text-rose-300 flex items-center gap-1 border border-rose-500/20 px-2 py-1 rounded-lg"
                  >
                    <Trash2 size={12} /> Clear
                  </button>
                </div>

                {/* ANALYZE BUTTON */}
                <button
                  type="button"
                  disabled={loading}
                  onClick={runAnalysis}
                  className={`w-full mt-4 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer select-none transition-all ${
                    loading 
                      ? 'bg-slate-700 text-slate-400 cursor-not-allowed shadow-none' 
                      : isBatman 
                        ? 'bg-[#e2b93c] text-black hover:bg-[#e2b93c]/90 shadow-[#e2b93c]/10' 
                        : 'bg-[#00e5a0] text-[#05070e] hover:bg-[#00e5a0]/90 shadow-[#00e5a0]/15'
                  }`}
                >
                  {loading ? (
                    <>
                      <Zap className="animate-spin text-slate-400" size={16} />
                      Analyzing candlestick nodes...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Analyze Chart Entry/Exit Points
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* ANALYSIS HISTORY TRAY */}
          <div id="history-panel" className={`border rounded-2xl p-4 space-y-4 ${cardBg}`}>
            <div className="flex items-center justify-between border-b border-[#ffffff0c] pb-2.5">
              <span className={`text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 ${textColor}`}>
                <Clock size={14} className={accentColor} /> History logs
              </span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-900 text-slate-400'}`}>
                {history.length} Saved
              </span>
            </div>

            {history.length === 0 ? (
              <div className="p-4 text-center">
                <p className={`text-xs ${secondaryText}`}>No past analyses. Upload a screenshot to log analysis history.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => loadHistoryItem(item)}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between gap-3 group ${
                      currentAnalysis?.id === item.id 
                        ? isBatman ? 'bg-[#e2b93c]/5 border-[#e2b93c]' : 'bg-[#00e5a0]/5 border-[#00e5a0]'
                        : isLight 
                          ? 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700' 
                          : 'bg-[#131b2e]/60 border-[#ffffff08] hover:bg-[#1c2742]/40 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      {item.imageUrl ? (
                        <img 
                          src={item.imageUrl} 
                          alt="Thumbnail" 
                          className="w-8 h-8 rounded-md object-cover bg-black shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-md bg-slate-800 flex items-center justify-center shrink-0">
                          <Camera size={14} className="text-slate-500" />
                        </div>
                      )}
                      <div className="overflow-hidden">
                        <p className={`text-xs font-bold truncate ${textColor}`}>
                          {item.pattern || 'Chart Scan'}
                        </p>
                        <span className={`text-[9px] font-mono ${secondaryText}`}>
                          {new Date(item.timestamp).toLocaleTimeString()} - {item.timeFrame}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        item.sentiment === 'Bullish' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : item.sentiment === 'Bearish' 
                            ? 'bg-rose-500/10 text-rose-400' 
                            : 'bg-slate-500/10 text-slate-400'
                      }`}>
                        {item.sentiment}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => deleteHistoryItem(item.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-300 p-1 rounded-md hover:bg-rose-500/10 transition-all cursor-pointer"
                        title="Delete log"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN (COL-SPAN-2): ANALYSIS DISPLAY OR INSTRUCTIONS */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className={`border rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[500px] gap-4 ${cardBg}`}>
              <div className="relative">
                <div className={`w-16 h-16 rounded-full border-4 border-t-transparent animate-spin ${
                  isBatman ? 'border-[#e2b93c]' : 'border-[#00e5a0]'
                }`} />
                <Sparkles className={`absolute inset-0 m-auto animate-pulse ${accentColor}`} size={20} />
              </div>
              <div className="space-y-2 mt-4 max-w-sm">
                <h3 className={`text-sm font-mono font-bold tracking-wider ${textColor}`}>
                  GENERATING TRADING INTELLIGENCE
                </h3>
                <p className={`text-xs ${secondaryText} leading-relaxed`}>
                  Gemini is scanning the candlestick wick structures, identifying resistance zones, calculating key support levels, and generating optimal entry/exit profiles...
                </p>
              </div>
              
              {/* Fake real-time system log ticker during loading */}
              <div className="mt-6 w-full max-w-md bg-black/40 rounded-xl p-3 font-mono text-[10px] text-left text-slate-500 space-y-1 border border-[#ffffff05]">
                <div className="flex justify-between">
                  <span>[SYSTEM] Feed active:</span>
                  <span className="text-[#00e5a0]">ONLINE</span>
                </div>
                <div className="flex justify-between">
                  <span>[NETWORK] Image base64:</span>
                  <span>{selectedImage ? `${(selectedImage.length / 1024).toFixed(1)} KB` : '0 KB'}</span>
                </div>
                <div className="flex justify-between">
                  <span>[AI] Cognitive process model:</span>
                  <span className="text-amber-400">gemini-3.5-flash</span>
                </div>
                <div className="flex justify-between border-t border-[#ffffff05] pt-1 mt-1 text-slate-400">
                  <span className="animate-pulse">● Executing multi-modal vision cycles...</span>
                </div>
              </div>
            </div>
          ) : error && error.code !== 'API_KEY_MISSING' ? (
            <div className={`border rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[500px] gap-4 ${cardBg}`}>
              <AlertTriangle className="text-rose-400 animate-bounce" size={44} />
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-rose-400 font-mono">ANALYSIS FAILED</h3>
                <p className={`text-xs max-w-md mx-auto ${secondaryText}`}>
                  {error.message}
                </p>
              </div>
              <button
                type="button"
                onClick={runAnalysis}
                className={`mt-4 px-5 py-2.5 rounded-xl font-bold text-xs border border-rose-500/20 hover:bg-rose-500/10 text-rose-300 transition-all cursor-pointer`}
              >
                Retry Analysis
              </button>
            </div>
          ) : currentAnalysis ? (
            <div className="space-y-6">
              
              {/* THE BENTO BOX PANEL */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* PANEL 1: KEY STATS SUMMARY */}
                <div className={`border rounded-2xl p-5 space-y-4 ${cardBg}`}>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${secondaryText} block`}>
                    OVERALL DIAGNOSTIC RATING
                  </span>
                  
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className={`text-[10px] font-mono uppercase ${secondaryText}`}>
                        Sentiment Vibe
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        {currentAnalysis.sentiment === 'Bullish' ? (
                          <>
                            <TrendingUp className="text-emerald-400" size={20} />
                            <span className="text-lg font-black font-mono text-emerald-400 uppercase tracking-wide">BULLISH</span>
                          </>
                        ) : currentAnalysis.sentiment === 'Bearish' ? (
                          <>
                            <TrendingDown className="text-rose-400" size={20} />
                            <span className="text-lg font-black font-mono text-rose-400 uppercase tracking-wide">BEARISH</span>
                          </>
                        ) : (
                          <>
                            <ArrowRight className="text-slate-400" size={20} />
                            <span className="text-lg font-black font-mono text-slate-400 uppercase tracking-wide">NEUTRAL</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`text-[10px] font-mono uppercase ${secondaryText}`}>
                        AI Confidence
                      </span>
                      <div className="mt-1">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${
                          currentAnalysis.confidence === 'High' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : currentAnalysis.confidence === 'Medium' 
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {currentAnalysis.confidence} Confidence
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#ffffff0a] pt-3.5 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className={`font-mono flex items-center gap-1.5 ${secondaryText}`}>
                        <Clock size={12} /> Target Time Frame
                      </span>
                      <span className={`font-bold text-slate-200 font-mono bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded`}>
                        {currentAnalysis.timeFrame}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className={`font-mono flex items-center gap-1.5 ${secondaryText}`}>
                        <Sparkles size={12} /> Detected Pattern
                      </span>
                      <span className={`font-extrabold ${textColor} max-w-[200px] truncate`}>
                        {currentAnalysis.pattern}
                      </span>
                    </div>
                  </div>
                </div>

                {/* PANEL 2: ENTRY POINTS ZONE */}
                <div id="entry-points-box" className={`border rounded-2xl p-5 space-y-3.5 ${cardBg}`}>
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400`}>
                      <Target size={12} />
                    </div>
                    <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${secondaryText}`}>
                      SUGGESTED ENTRY POINTS
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {currentAnalysis.entryPoints && currentAnalysis.entryPoints.map((pt, i) => (
                      <div key={i} className={`p-2.5 rounded-xl flex items-center justify-between border ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#121c2c]/40 border-emerald-500/10'
                      }`}>
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] flex items-center justify-center font-bold font-mono">
                            {i + 1}
                          </span>
                          <span className={`text-xs font-bold font-mono ${textColor}`}>
                            {pt}
                          </span>
                        </div>
                        <span className="text-[9px] font-mono font-black text-emerald-400 uppercase tracking-widest">
                          ENTRY ZONE
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* ROW 2: EXIT POINTS (TAKE PROFIT AND STOP LOSS) */}
              <div id="exit-points-box" className={`border rounded-2xl p-5 space-y-4 ${cardBg}`}>
                <div className="flex items-center gap-2 border-b border-[#ffffff0a] pb-2.5">
                  <div className={`w-6 h-6 rounded ${accentBg} flex items-center justify-center`}>
                    <Shield size={12} />
                  </div>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${textColor}`}>
                    LIMIT BRACKET / RISK PROFILE
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Take Profit Levels */}
                  <div className="space-y-3">
                    <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                      <TrendingUp size={12} /> Take Profit Level(s)
                    </span>
                    <div className="space-y-2">
                      {currentAnalysis.exitPoints?.takeProfit && currentAnalysis.exitPoints.takeProfit.map((tp, i) => (
                        <div key={i} className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2120]/40 border-emerald-500/10'
                        }`}>
                          <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase bg-emerald-500/10 px-1.5 py-0.5 rounded">
                            TP {i + 1}
                          </span>
                          <span className={`text-xs font-bold font-mono ${textColor}`}>
                            {tp}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Stop Loss Levels */}
                  <div className="space-y-3">
                    <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-rose-400 flex items-center gap-1.5">
                      <TrendingDown size={12} /> Stop Loss Level(s)
                    </span>
                    <div className="space-y-2">
                      {currentAnalysis.exitPoints?.stopLoss && currentAnalysis.exitPoints.stopLoss.map((sl, i) => (
                        <div key={i} className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#221319]/40 border-rose-500/10'
                        }`}>
                          <span className="text-[10px] font-mono font-bold text-rose-400 uppercase bg-rose-500/10 px-1.5 py-0.5 rounded">
                            SL {i + 1}
                          </span>
                          <span className={`text-xs font-bold font-mono ${textColor}`}>
                            {sl}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ROW 3: DETAILED RATIONALE AND TEXT BREAKDOWN */}
              <div id="text-breakdown-box" className={`border rounded-2xl p-5 space-y-4 ${cardBg}`}>
                <div className="flex items-center justify-between border-b border-[#ffffff0a] pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded ${accentBg} flex items-center justify-center`}>
                      <Flame size={12} />
                    </div>
                    <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${textColor}`}>
                      EXPERT TECHNICAL ANALYSIS & RATIONALE
                    </span>
                  </div>
                  <span className={`text-[9px] font-mono text-slate-500`}>
                    Auto-Refreshed via Neural Core
                  </span>
                </div>

                <div className={`text-xs leading-relaxed space-y-2.5 font-sans ${textColor}`}>
                  <p className="whitespace-pre-wrap">{currentAnalysis.reasoning}</p>
                </div>

                <div className="border-t border-[#ffffff0a] pt-3 flex flex-wrap gap-2 text-[10px] font-mono text-slate-400">
                  <span className={`px-2 py-0.5 rounded ${isLight ? 'bg-slate-100' : 'bg-slate-900'}`}>
                    ID: {currentAnalysis.id}
                  </span>
                  <span className={`px-2 py-0.5 rounded ${isLight ? 'bg-slate-100' : 'bg-slate-900'}`}>
                    UTC: {new Date(currentAnalysis.timestamp).toISOString()}
                  </span>
                </div>
              </div>

            </div>
          ) : (
            // INSTRUCTIONS GUIDE
            <div className={`border rounded-2xl p-8 lg:p-12 text-center flex flex-col items-center justify-center min-h-[500px] gap-6 ${cardBg}`}>
              <div className={`w-16 h-16 rounded-full flex items-center justify-center border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900/40 border-[#ffffff0e]'
              }`}>
                <Camera className={accentColor} size={28} />
              </div>
              <div className="space-y-2.5 max-w-lg">
                <h3 className={`text-lg font-bold ${textColor}`}>
                  Neural Chart Vision Core
                </h3>
                <p className={`text-xs ${secondaryText} leading-relaxed`}>
                  You haven&apos;t loaded or uploaded an image yet. Select a screenshot or a photo of a candle chart using the upload panel to begin deep AI pattern scanning.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-xl text-left border-t border-[#ffffff08] pt-6 mt-2">
                <div className="space-y-1.5 p-3.5 rounded-xl bg-slate-900/10 border border-[#ffffff04]">
                  <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 text-[10px] flex items-center justify-center font-bold font-mono">1</span>
                  <h4 className={`text-xs font-bold ${textColor}`}>Take Screenshot</h4>
                  <p className={`text-[10px] leading-relaxed ${secondaryText}`}>Capture any trading chart from TradingView, MT4, Binomo, or IQOption.</p>
                </div>
                <div className="space-y-1.5 p-3.5 rounded-xl bg-slate-900/10 border border-[#ffffff04]">
                  <span className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-bold font-mono ${accentBg}`}>2</span>
                  <h4 className={`text-xs font-bold ${textColor}`}>Drop or Select</h4>
                  <p className={`text-[10px] leading-relaxed ${secondaryText}`}>Upload your image directly into the drag zone on the left panel.</p>
                </div>
                <div className="space-y-1.5 p-3.5 rounded-xl bg-slate-900/10 border border-[#ffffff04]">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] flex items-center justify-center font-bold font-mono">3</span>
                  <h4 className={`text-xs font-bold ${textColor}`}>Scan Entry/Exit</h4>
                  <p className={`text-[10px] leading-relaxed ${secondaryText}`}>Get fully structured entry points, take profits, stop losses, and timeframes.</p>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
      )}

    </div>
  );
}
