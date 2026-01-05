"use client";

import { useState } from "react";
import {
  Loader2,
  Play,
  Download,
  ExternalLink,
  Sparkles,
  Wand2,
} from "lucide-react";
import clsx from "clsx";

export default function Home() {
  const [url, setUrl] = useState("");
  const [instructions, setInstructions] = useState("");
  const [loading, setLoading] = useState(false);
  const [refining, setRefining] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [actions, setActions] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setRefining(false);
    setError(null);
    setVideoUrl(null);
    setActions([]);
    setStatusMessage("Initializing AI Agent...");

    try {
      // Simulate detailed status updates for better UX
      const statusInterval = setInterval(() => {
        const msgs = [
          "Analyzing website structure...",
          "Planning navigation path...",
          "Executing browser actions...",
          "Recording interactions...",
          "Finalizing video...",
        ];
        setStatusMessage((prev) => {
          const idx = msgs.indexOf(prev);
          return msgs[(idx + 1) % msgs.length];
        });
      }, 3000);

      const response = await fetch("/api/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, instructions }),
      });

      clearInterval(statusInterval);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setVideoUrl(data.videoUrl);
      setActions(data.actions); // Save actions for refinement
      setStatusMessage("Video generated successfully!");
    } catch (err: any) {
      setError(err.message);
      setStatusMessage("");
    } finally {
      setLoading(false);
    }
  };

  const handleRefine = async () => {
    if (!videoUrl || !actions.length) return;

    setRefining(true);
    setError(null);

    try {
      const response = await fetch("/api/refine-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl, actions }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Refinement failed");

      setVideoUrl(data.videoUrl); // Update to refined video
      setActions([]); // Clear actions to prevent double refinement for now? Or keep them.
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRefining(false);
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-white selection:bg-blue-500/30">
      {/* Navbarish header */}
      <header className="fixed top-0 w-full z-50 border-b border-white/5 bg-slate-950/50 backdrop-blur-md">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-blue-600 flex items-center justify-center glow">
              <Play className="fill-white size-4" />
            </div>
            <span className="font-bold text-lg tracking-tight">
              AutoDemo<span className="text-blue-500">.ai</span>
            </span>
          </div>
          <div className="text-sm text-slate-400">
            Powered by Gemini & Playwright
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 pt-32 pb-20">
        {/* Hero Section */}
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium">
            <Sparkles className="size-3" />
            <span>AI-Powered Video Generation</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">
            Turn Website Interactions into <br />
            <span className="gradient-text">Professional Videos</span>
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Just provide a URL and tell our AI what to do. We'll simulate the
            user journey, record it, and deliver a production-ready demo video
            in seconds.
          </p>
        </div>

        {/* Main Interface */}
        <div className="grid lg:grid-cols-2 gap-12 items-start max-w-6xl mx-auto">
          {/* Input Form */}
          <div className="glass-panel p-8 rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-blue-500 to-transparent opacity-50 group-hover:opacity-100 transition-opacity" />

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 ml-1">
                  Target Website URL
                </label>
                <div className="relative">
                  <ExternalLink className="absolute left-3 top-3 size-5 text-slate-500" />
                  <input
                    type="url"
                    required
                    placeholder="https://example.com"
                    className="w-full bg-slate-900/50 border border-white/10 rounded-xl py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none transition-all placeholder:text-slate-600"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 ml-1">
                  Instructions
                </label>
                <textarea
                  required
                  rows={6}
                  placeholder="e.g. Click the 'Sign Up' button, wait for 2 seconds, then scroll down to the pricing section..."
                  className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-4 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none transition-all resize-none placeholder:text-slate-600"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading || refining}
                className={clsx(
                  "w-full py-4 rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-500/25",
                  loading || refining
                    ? "bg-slate-800 text-slate-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-500 text-white active:scale-[0.98]"
                )}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin size-5" />
                    <span>{statusMessage}</span>
                  </>
                ) : (
                  <>
                    <span className="relative">Generate Video</span>
                    <Play className="size-4 fill-white/50" />
                  </>
                )}
              </button>
            </form>

            {error && (
              <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                <p className="font-semibold">Generation Failed</p>
                <p>{error}</p>
              </div>
            )}
          </div>

          {/* Preview Section */}
          <div className="space-y-6">
            <div
              className={clsx(
                "aspect-video rounded-2xl border border-white/10 bg-black/50 overflow-hidden flex items-center justify-center relative group",
                !videoUrl && "border-dashed"
              )}
            >
              {videoUrl ? (
                <video
                  src={videoUrl}
                  controls
                  className="w-full h-full object-contain"
                  autoPlay
                  key={videoUrl} // Force re-render on url change
                />
              ) : (
                <div className="text-center space-y-4 p-8">
                  <div className="size-20 bg-slate-900/50 rounded-full flex items-center justify-center mx-auto border border-white/5 group-hover:scale-110 transition-transform duration-500">
                    <Play className="size-8 text-slate-700 ml-1" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-400 font-medium">
                      No video generated yet
                    </p>
                    <p className="text-slate-600 text-sm">
                      Your preview will appear here
                    </p>
                  </div>
                </div>
              )}
            </div>

            {videoUrl && (
              <div className="flex flex-col gap-3 fade-in">
                <div className="flex gap-4">
                  <button
                    onClick={handleRefine}
                    disabled={refining || !actions.length}
                    className={clsx(
                      "flex-1 py-3 px-6 rounded-xl font-medium flex items-center justify-center gap-2 transition-all border border-purple-500/20",
                      refining
                        ? "bg-purple-900/20 text-purple-300 cursor-wait"
                        : "bg-purple-600/10 hover:bg-purple-600/20 text-purple-300 hover:text-purple-200"
                    )}
                  >
                    {refining ? (
                      <Loader2 className="animate-spin size-4" />
                    ) : (
                      <Wand2 className="size-4" />
                    )}
                    {refining ? "Polishing Video..." : "Refine with AI"}
                  </button>

                  <a
                    href={videoUrl}
                    download={`autodemo-recording-${Date.now()}.mp4`}
                    className="flex-1 py-3 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium flex items-center justify-center gap-2 transition-colors border border-white/5"
                  >
                    <Download className="size-4" />
                    Download MP4
                  </a>
                </div>
                {actions.length > 0 && !refining && (
                  <p className="text-center text-xs text-slate-500">
                    ✨ Pro Tip: "Refine" adds professional subtitles derived
                    from AI actions.
                  </p>
                )}
              </div>
            )}

            {/* Features/Tips */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900/30 border border-white/5 space-y-2">
                <div className="size-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <span className="text-emerald-400 text-lg">🎯</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-200">
                  Precise Control
                </h3>
                <p className="text-xs text-slate-500">
                  Specific selector targeting for accurate interactions.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/30 border border-white/5 space-y-2">
                <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
                  <span className="text-violet-400 text-lg">⚡</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-200">
                  Fast & Fluid
                </h3>
                <p className="text-xs text-slate-500">
                  Powered by optimized headless browsers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
