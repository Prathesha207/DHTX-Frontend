"use client";

import React, { useEffect, useState } from "react";
import { Clock, Cpu, CheckCircle2, AlertTriangle, Loader2, Sparkles, Database, Square, Ban } from "lucide-react";
import { InferenceStatus } from "../services/api";

interface StatusPipelineProps {
  status: InferenceStatus | null;
  pollingActive: boolean;
  onStop?: () => void;
  isStopping?: boolean;
}

export const StatusPipeline: React.FC<StatusPipelineProps> = ({
  status,
  pollingActive,
  onStop,
  isStopping = false,
}) => {
  const [elapsedSecs, setElapsedSecs] = useState<number>(0);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (pollingActive) {
      const start = Date.now();
      timer = setInterval(() => {
        setElapsedSecs(Math.floor((Date.now() - start) / 1000));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [pollingActive]);

  if (!status) return null;

  const currentStatus = status.status?.toUpperCase() || "QUEUED";

  // Step calculations
  const isQueuedActive = currentStatus === "QUEUED";
  const isProcessingActive = currentStatus === "PROCESSING";
  const isCompleted = currentStatus === "COMPLETED";
  const isFailed = currentStatus === "FAILED";
  const isStopped = currentStatus === "STOPPED";

  return (
    <div className="w-full max-w-3xl mx-auto my-6">
      <div className="p-6 rounded-2xl glass-panel shadow-2xl relative overflow-hidden">
        {/* Top Active Scanning Ambient Glow */}
        {pollingActive && !isStopping && (
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500 to-transparent animate-pulse" />
        )}

        {/* Header Information Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-800/80">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Current Task:</span>
              <span className="text-sm font-bold text-white font-mono">{status.filename}</span>
            </div>
            <div className="flex items-center space-x-4 text-xs text-slate-400">
              <span className="flex items-center space-x-1.5">
                <Database className="w-3.5 h-3.5 text-slate-500" />
                <span className="font-mono text-slate-300">{status.batch}</span>
              </span>
              <span className="text-slate-600">•</span>
              <span className="font-mono text-[11px] text-slate-400">ID: {status.video_id}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {pollingActive && !isStopped && (
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-mono border border-blue-500/20">
                <Clock className="w-3 h-3 animate-spin" />
                <span>{elapsedSecs}s elapsed</span>
              </div>
            )}

            {/* Stop Inference Action Button */}
            {(isQueuedActive || isProcessingActive) && onStop && (
              <button
                type="button"
                onClick={onStop}
                disabled={isStopping}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md ${isStopping
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 cursor-wait"
                    : "bg-rose-600/80 hover:bg-rose-600 text-white border border-rose-500 shadow-rose-600/20 hover:shadow-rose-600/40 cursor-pointer active:scale-95"
                  }`}
              >
                {isStopping ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Stopping...</span>
                  </>
                ) : (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop Inference</span>
                  </>
                )}
              </button>
            )}

            <div
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 ${isCompleted
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                  : isStopped
                    ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                    : isFailed
                      ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                      : isProcessingActive
                        ? "bg-blue-500/15 text-blue-400 border border-blue-500/30 animate-pulse"
                        : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                }`}
            >
              {isProcessingActive && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isQueuedActive && <Clock className="w-3.5 h-3.5 animate-pulse" />}
              {isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
              {isStopped && <Ban className="w-3.5 h-3.5" />}
              {isFailed && <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{currentStatus}</span>
            </div>
          </div>
        </div>

        {/* Interactive 3-Stage Stepper */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {/* Step 1: Queued */}
          <div
            className={`p-4 rounded-xl border transition-all duration-300 ${isQueuedActive
                ? "bg-blue-500/10 border-blue-500/40 shadow-lg shadow-blue-500/10"
                : isProcessingActive || isCompleted || isStopped
                  ? "glass-card border-emerald-500/30"
                  : "glass-card border-slate-800 opacity-60"
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${isQueuedActive
                      ? "bg-blue-600 text-white"
                      : isProcessingActive || isCompleted || isStopped
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-slate-800 text-slate-400"
                    }`}
                >
                  {isProcessingActive || isCompleted || isStopped ? <CheckCircle2 className="w-4 h-4" /> : "1"}
                </div>
                <span className="text-xs font-semibold text-slate-200">1. Queue Position</span>
              </div>
              {isQueuedActive && <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />}
            </div>
            <p className="text-[11px] text-slate-400">
              {isQueuedActive
                ? "Waiting in sequential queue..."
                : "Task processed by worker"}
            </p>
          </div>

          {/* Step 2: Processing (ML Engine) */}
          <div
            className={`p-4 rounded-xl border transition-all duration-300 relative overflow-hidden ${isProcessingActive
                ? "bg-blue-500/10 border-blue-500/40 shadow-lg shadow-blue-500/10"
                : isCompleted
                  ? "glass-card border-emerald-500/30"
                  : isStopped
                    ? "glass-card border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                    : "glass-card border-slate-800 opacity-60"
              }`}
          >
            {isProcessingActive && (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 animate-pulse" />
            )}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${isProcessingActive
                      ? "bg-blue-600 text-white animate-pulse"
                      : isCompleted
                        ? "bg-emerald-500/20 text-emerald-400"
                        : isStopped
                          ? "bg-amber-500/20 text-amber-400"
                          : "bg-slate-800 text-slate-400"
                    }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : isStopped ? <Ban className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5" />}
                </div>
                <span className="text-xs font-semibold text-slate-200">2. ML Inference</span>
              </div>
              {isProcessingActive && <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-spin" />}
            </div>
            <p className="text-[11px] text-slate-400">
              {isProcessingActive
                ? "Executing segmentation & detection pipeline..."
                : isCompleted
                  ? "Models completed evaluation"
                  : isStopped
                    ? "Inference stopped by operator"
                    : "Pending execution"}
            </p>
          </div>

          {/* Step 3: Verdict & Output */}
          <div
            className={`p-4 rounded-xl border transition-all duration-300 ${isCompleted
                ? "bg-emerald-500/10 border-emerald-500/40 shadow-lg shadow-emerald-500/10"
                : isStopped
                  ? "bg-amber-500/10 border-amber-500/40"
                  : isFailed
                    ? "bg-rose-500/10 border-rose-500/40"
                    : "glass-card border-slate-800 opacity-60"
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${isCompleted
                      ? "bg-emerald-600 text-white"
                      : isStopped
                        ? "bg-amber-600 text-white"
                        : isFailed
                          ? "bg-rose-600 text-white"
                          : "bg-slate-800 text-slate-400"
                    }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : isStopped ? <Ban className="w-3.5 h-3.5" /> : "3"}
                </div>
                <span className="text-xs font-semibold text-slate-200">3. Final Result</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              {isCompleted
                ? `Result latched: ${status.result.verdict || "COMPLETE"}`
                : isStopped
                  ? "Execution cancelled by user"
                  : isFailed
                    ? "Inference encountered an error"
                    : "Awaiting completion"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
