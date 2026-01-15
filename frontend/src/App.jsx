
import { useState, useEffect } from 'react';
import { checkStatus } from './api';
import {
    Upload, AlertCircle, Video, Image as ImageIcon,
    ShieldCheck, ShieldAlert, ScanLine, Activity
} from 'lucide-react';
import axios from 'axios';

// API Client Update
const API_URL = 'http://localhost:8000';

const detect = async (file, type) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    try {
        const response = await axios.post(`${API_URL}/detect`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    } catch (error) {
        throw error.response ? error.response.data : new Error("Network Error");
    }
};

function App() {
    const [activeTab, setActiveTab] = useState('video'); // 'video' | 'image'
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [status, setStatus] = useState(null);

    useEffect(() => {
        checkStatus().then(setStatus);
    }, []);

    const handleFile = (e) => {
        if (e.target.files && e.target.files[0]) {
            const f = e.target.files[0];
            setFile(f);
            setResult(null);
            setError(null);

            const objectUrl = URL.createObjectURL(f);
            setPreview(objectUrl);
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setLoading(true);
        setResult(null);
        setError(null);

        try {
            const data = await detect(file, activeTab);
            setResult(data);
        } catch (err) {
            console.error(err);
            setError(err.detail || "Analysis failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0F172A] text-slate-200 font-sans selection:bg-cyan-500/30">

            {/* Navbar */}
            <nav className="border-b border-white/5 bg-[#0F172A]/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
                            <ShieldCheck size={24} className="text-white" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-white">DeepSafe <span className="text-cyan-400 font-light">AI</span></span>
                    </div>
                    <div className="flex items-center gap-6 text-xs font-medium uppercase tracking-wider text-slate-400">
                        <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full shadow-[0_0_8px] ${status?.video_model_loaded ? 'bg-emerald-400 shadow-emerald-400/50' : 'bg-rose-500 shadow-rose-500/50'}`}></span>
                            Video Engine
                        </div>
                        <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full shadow-[0_0_8px] ${status?.image_model_loaded ? 'bg-emerald-400 shadow-emerald-400/50' : 'bg-rose-500 shadow-rose-500/50'}`}></span>
                            Image Engine (Zero-Shot)
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-6 py-12">

                {/* Header */}
                <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <h1 className="text-5xl md:text-6xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400">
                        Truth in the Age of AI
                    </h1>
                    <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed">
                        Advanced forensic analysis for digital media. Detect manipulation using
                        <strong> ResNext+LSTM</strong> (Video) and <strong>Zero-Shot CLIP</strong> (Image).
                    </p>
                </div>

                {/* Main Interface */}
                <div className="bg-[#1E293B]/50 backdrop-blur-sm rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative">

                    {/* Tabs */}
                    <div className="flex border-b border-white/5 bg-slate-900/50">
                        <button
                            onClick={() => { setActiveTab('video'); setFile(null); setPreview(null); setResult(null); }}
                            className={`flex-1 py-5 text-sm font-bold uppercase tracking-widest transition-all ${activeTab === 'video'
                                ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-500/5'
                                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-3">
                                <Video size={18} /> Video Analysis
                            </div>
                        </button>
                        <button
                            onClick={() => { setActiveTab('image'); setFile(null); setPreview(null); setResult(null); }}
                            className={`flex-1 py-5 text-sm font-bold uppercase tracking-widest transition-all ${activeTab === 'image'
                                ? 'text-purple-400 border-b-2 border-purple-400 bg-purple-500/5'
                                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-3">
                                <ImageIcon size={18} /> Image Analysis
                            </div>
                        </button>
                    </div>

                    <div className="p-8 md:p-12 relative min-h-[400px]">

                        {/* TOP SECTION: Input and Controls */}
                        <div className="grid md:grid-cols-2 gap-12">

                            {/* Left: Preview */}
                            <div className={`relative aspect-square md:aspect-video rounded-2xl overflow-hidden border-2 border-dashed transition-all bg-slate-900/50 flex items-center justify-center ${file ? 'border-cyan-500/20' : 'border-slate-700 hover:border-slate-500'
                                }`}>

                                {/* SCANNING OVERLAY (Scoped to Preview) */}
                                {loading && (
                                    <div className="absolute inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center">
                                        <div className="relative w-48 h-48 border-2 border-cyan-500/30 rounded-lg overflow-hidden shadow-[0_0_50px_rgba(6,182,212,0.15)]">
                                            {/* Scanning Line Animation */}
                                            <div className="absolute w-full h-1 bg-cyan-400/80 shadow-[0_0_15px_rgba(6,182,212,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
                                            <div className="absolute inset-0 bg-grid-pattern opacity-20"></div>
                                        </div>
                                        <div className="mt-6 text-cyan-400 font-mono text-xs tracking-widest uppercase animate-pulse flex items-center gap-2">
                                            <Activity size={14} /> Scanning...
                                        </div>
                                    </div>
                                )}

                                <input
                                    type="file"
                                    accept={activeTab === 'video' ? "video/*" : "image/*"}
                                    onChange={handleFile}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    disabled={loading}
                                />

                                {preview ? (
                                    activeTab === 'image' ? (
                                        <img src={preview} className="w-full h-full object-contain" />
                                    ) : (
                                        <video src={preview} className="w-full h-full object-contain" controls autoPlay loop muted />
                                    )
                                ) : (
                                    <div className="text-center p-8">
                                        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
                                            <Upload size={32} className="text-slate-400" />
                                        </div>
                                        <h3 className="text-lg font-medium text-slate-300">Drop media here</h3>
                                        <p className="text-slate-500 text-sm mt-2">or click to browse</p>
                                    </div>
                                )}

                                {/* Tech Overlay for Preview */}
                                {preview && (
                                    <div className="absolute top-4 left-4 flex gap-2">
                                        <span className="px-2 py-1 bg-black/60 backdrop-blur text-[10px] font-mono rounded text-white uppercase border border-white/10">Input Source</span>
                                    </div>
                                )}
                            </div>

                            {/* Right: Controls Only (Result moved below) */}
                            <div className="flex flex-col justify-center">

                                {!result && !error && (
                                    <div className="text-center md:text-left space-y-6">
                                        <div className="space-y-2">
                                            <h2 className="text-2xl font-light text-slate-200 animate-in fade-in">
                                                {loading ? "Analyzing Media..." : "Ready to Analyze"}
                                            </h2>
                                            <p className="text-slate-500 text-sm">
                                                {activeTab === 'video'
                                                    ? "System will extract frames and scan for temporal inconsistencies using LSTM networks."
                                                    : "Zero-Shot CLIP model will analyze semantic features for generative artifacts."}
                                            </p>
                                        </div>
                                        <button
                                            onClick={handleUpload}
                                            disabled={!file || loading}
                                            className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-3 ${!file
                                                ? "bg-slate-800 text-slate-600 cursor-not-allowed"
                                                : "bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-cyan-500/25"
                                                }`}
                                        >
                                            {loading ? (
                                                <>
                                                    <ScanLine className="animate-spin" size={20} /> Processing...
                                                </>
                                            ) : (
                                                "Start Analysis"
                                            )}
                                        </button>
                                    </div>
                                )}

                                {error && (
                                    <div className="bg-rose-500/10 border border-rose-500/20 p-6 rounded-2xl flex items-start gap-4">
                                        <AlertCircle className="text-rose-500 shrink-0" />
                                        <div>
                                            <h3 className="font-bold text-rose-400">Analysis Failed</h3>
                                            <p className="text-rose-200/80 text-sm mt-1">{error}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Status Indicator when Result is visible (Optional, e.g. 'Analysis Complete') */}
                                {result && (
                                    <div className="text-center md:text-left">
                                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-bold uppercase tracking-widest">
                                            <CheckCircle size={16} /> Analysis Complete
                                        </div>
                                        <button
                                            onClick={handleUpload}
                                            className="mt-6 block w-full md:w-auto text-sm text-slate-500 hover:text-slate-300 underline underline-offset-4"
                                            disabled={loading}
                                        >
                                            Run Again
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* MIDDLE SECTION: Result (Full Width) */}
                        {result && (
                            <div className={`mt-12 p-8 rounded-3xl border border-white/5 animate-in slide-in-from-bottom-4 duration-500 ${result.is_deepfake
                                ? "bg-gradient-to-b from-rose-950/30 to-slate-900/50"
                                : "bg-gradient-to-b from-emerald-950/30 to-slate-900/50"
                                }`}>

                                {/* Verdict Header */}
                                <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8 border-b border-white/5 pb-8">
                                    <div className="flex items-center gap-5">
                                        <div className={`p-4 rounded-full shadow-2xl ${result.is_deepfake ? "bg-rose-500/20 text-rose-400" : "bg-emerald-500/20 text-emerald-400"
                                            }`}>
                                            {result.is_deepfake ? <ShieldAlert size={40} /> : <ShieldCheck size={40} />}
                                        </div>
                                        <div>
                                            <h2 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">Analysis Verdict</h2>
                                            <div className={`text-4xl font-display font-bold tracking-tight ${result.is_deepfake ? "text-rose-400" : "text-emerald-400"
                                                }`}>
                                                {result.result}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Confidence Gauge */}
                                    <div className="text-right">
                                        <h2 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">AI Confidence</h2>
                                        <div className="text-4xl font-display font-bold text-white tabular-nums">
                                            {result.confidence.toFixed(1)}%
                                        </div>
                                    </div>
                                </div>

                                {/* Analysis Grid */}
                                <div className="grid md:grid-cols-2 gap-8">

                                    {/* Visual 1: Probability Spectrum */}
                                    <div className="bg-slate-900/50 p-8 rounded-2xl border border-white/5 flex flex-col justify-center">
                                        <h4 className="text-sm text-slate-400 font-bold uppercase tracking-wider mb-6">Probability Spectrum</h4>
                                        <div className="h-8 bg-slate-800 rounded-xl relative overflow-hidden ring-1 ring-white/10">
                                            <div className="absolute inset-y-0 w-full bg-gradient-to-r from-emerald-500 via-yellow-500 to-rose-500 opacity-20"></div>

                                            {/* Marker */}
                                            <div
                                                className="absolute top-0 bottom-0 w-1.5 bg-white shadow-[0_0_15px_white] transition-all duration-1000 z-10"
                                                style={{
                                                    left: `${result.is_deepfake ? (result.confidence > 50 ? result.confidence : 50 + (50 - result.confidence)) : (100 - result.confidence)}%`
                                                }}
                                            ></div>
                                        </div>
                                        <div className="flex justify-between text-xs text-slate-500 mt-4 font-mono uppercase tracking-widest">
                                            <span>Real</span>
                                            <span>Uncertain</span>
                                            <span>Fake</span>
                                        </div>
                                    </div>

                                    {/* Visual 2: Analysis Logic */}
                                    <div className="bg-slate-900/50 p-8 rounded-2xl border border-white/5 flex flex-col justify-center">
                                        <h4 className="text-sm text-slate-400 font-bold uppercase tracking-wider mb-4 flex items-center gap-2">
                                            <Activity size={16} className="text-cyan-400" /> Why this result?
                                        </h4>
                                        <p className="text-lg text-slate-300 leading-relaxed font-light">
                                            {result.is_deepfake
                                                ? activeTab === 'video'
                                                    ? "The AI detected unnatural 'jitter' or glitching in the face movements that humans often miss."
                                                    : "This image has the digital 'fingerprints' of AI generation (like unnatural smoothness or odd details)."
                                                : activeTab === 'video'
                                                    ? "The lighting, motion blur, and facial details look consistent and natural, just like a real camera."
                                                    : "It looks like a standard photograph without the common traces or artifacts left by AI tools."
                                            }
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* BOTTOM SECTION: Educational content */}
                        <div className="mt-20 w-full animate-in fade-in slide-in-from-bottom-8 duration-1000">
                            <h3 className="text-2xl font-light text-center mb-10 text-slate-200">Understanding Deepfakes</h3>

                            {/* Cybersecurity Featured Card (User Requested Position) */}
                            <div className="mb-8 p-8 rounded-2xl bg-gradient-to-r from-rose-950/40 to-slate-900/40 border border-rose-500/20 backdrop-blur-sm flex flex-col md:flex-row gap-6 items-start hover:border-rose-500/40 transition-all shadow-lg">
                                <div className="p-4 bg-rose-500/10 rounded-xl text-rose-500 shrink-0 shadow-[0_0_15px_rgba(244,63,94,0.1)]">
                                    <ShieldAlert size={32} />
                                </div>
                                <div>
                                    <h4 className="text-lg font-bold text-rose-400 mb-2 flex items-center gap-2">
                                        EMERGING THREAT: The Cyber-Weapon of the Century
                                    </h4>
                                    <p className="text-slate-300 leading-relaxed font-light text-lg">
                                        Cybersecurity faces an emerging threat generally known as <strong>deepfakes</strong>.
                                        Malicious uses of AI-generated synthetic media, the most powerful cyber-weapon in history, is just around the corner.
                                    </p>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <InfoCard
                                    title="What is a Deepfake?"
                                    icon={<ScanLine size={24} />}
                                    color="cyan"
                                >
                                    Digitally manipulated media where a real person’s face, voice, or actions are altered using machine learning. Not all AI-generated content is a deepfake; deepfakes specifically mimic reality.
                                </InfoCard>

                                <InfoCard
                                    title="How We Detect It"
                                    icon={<Activity size={24} />}
                                    color="blue"
                                >
                                    Our system scans for <strong>Visual Glitches</strong> (CNN) and <strong>Temporal Jitter</strong> (LSTM). We look for things the human eye misses: unnatural blinking, pulse patterns, and pixel inconsistencies.
                                </InfoCard>

                                <InfoCard
                                    title="System Limitations"
                                    icon={<AlertCircle size={24} />}
                                    color="rose"
                                >
                                    This is a probabilistic tool, not a judge. It may struggle with heavily compressed videos (like WhatsApp), perfect modern AI (Sora), or non-human subjects (cartoons).
                                </InfoCard>

                                <InfoCard
                                    title="Real World Impact"
                                    icon={<ShieldAlert size={24} />}
                                    color="amber"
                                >
                                    Deepfakes are eroding trust in media. They are used for financial fraud (CEO voice cloning), political misinformation, and reputation damage. Verification tools are the new antivirus.
                                </InfoCard>

                                <InfoCard
                                    title="Recent Trends"
                                    icon={<Video size={24} />}
                                    color="purple"
                                >
                                    <strong>Live Deepfakes:</strong> Real-time face swapping on video calls. <br />
                                    <strong>Voice Cloning:</strong> AI that needs only 3 seconds of audio to clone a voice. <br />
                                    <strong>Full Body Synthesis:</strong> Generating movement, not just faces.
                                </InfoCard>

                                <InfoCard
                                    title="Ethical Usage"
                                    icon={<ShieldCheck size={24} />}
                                    color="emerald"
                                >
                                    This tool supports human judgment; it does not replace manual verification or legal evidence. Always check sources and context before marking something as "Fake".
                                </InfoCard>
                            </div>
                        </div>

                    </div>
                </div>

            </main>

            {/* CSS Overlay for Scan Animation */}
            <style>{`
         @keyframes scan {
            0% { top: 0%; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { top: 100%; opacity: 0; }
         }
         .bg-grid-pattern {
            background-image: linear-gradient(rgba(6,182,212,0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(6,182,212,0.3) 1px, transparent 1px);
            background-size: 20px 20px;
         }
      `}</style>
        </div>
    );
}

// Helper: CheckCircle Icon Component
function CheckCircle({ size, className }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
    )
}

function InfoCard({ title, children, icon, color = "cyan" }) {
    const colors = {
        cyan: "from-cyan-500/10 to-blue-500/5 border-cyan-500/20 hover:border-cyan-500/40 text-cyan-400",
        blue: "from-blue-500/10 to-indigo-500/5 border-blue-500/20 hover:border-blue-500/40 text-blue-400",
        rose: "from-rose-500/10 to-red-500/5 border-rose-500/20 hover:border-rose-500/40 text-rose-400",
        amber: "from-amber-500/10 to-orange-500/5 border-amber-500/20 hover:border-amber-500/40 text-amber-400",
        purple: "from-purple-500/10 to-pink-500/5 border-purple-500/20 hover:border-purple-500/40 text-purple-400",
        emerald: "from-emerald-500/10 to-green-500/5 border-emerald-500/20 hover:border-emerald-500/40 text-emerald-400"
    };

    return (
        <div className={`bg-gradient-to-br ${colors[color]} border p-6 rounded-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-xl backdrop-blur-sm group`}>
            <div className="flex items-center gap-4 mb-4">
                <div className={`p-3 rounded-lg bg-black/20 group-hover:bg-black/40 transition-colors ${colors[color].split(" ")[3]}`}>
                    {icon}
                </div>
                <h4 className="font-bold uppercase text-xs tracking-wider text-white">{title}</h4>
            </div>
            <div className="text-slate-400 text-sm leading-relaxed font-light">
                {children}
            </div>
        </div>
    );
}

export default App;
