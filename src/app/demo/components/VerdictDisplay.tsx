"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertOctagon, HelpCircle, Film, RefreshCw, Folder, FileText, Download } from "lucide-react";
import { InferenceStatus, getVideoStreamUrl } from "../services/api";

interface VerdictDisplayProps {
  status: InferenceStatus;
  onReset: () => void;
}

export const VerdictDisplay: React.FC<VerdictDisplayProps> = ({ status, onReset }) => {
  const [videoError, setVideoError] = useState<boolean>(false);
  const verdict = status.result?.verdict?.toUpperCase() || "UNKNOWN";
  const isNormal = verdict === "NORMAL";
  const isAnomaly = verdict === "ANOMALY";
  const isUnknown = verdict === "UNKNOWN";

  const videoUrl = getVideoStreamUrl(status.video_id);

  // Styling configurations per verdict
  const config = isNormal
    ? {
      title: "NORMAL",
      subtitle: "Pass — Standard Tube Sequence Verified",
      textColor: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
      borderColor: "border-emerald-500/40",
      glowClass: "glow-emerald",
      badgeBg: "bg-emerald-500 text-slate-950",
      icon: <CheckCircle2 className="w-12 h-12 text-emerald-400" />,
      badgeText: "INSPECTION PASSED",
    }
    : isAnomaly
      ? {
        title: "ANOMALY",
        subtitle: "Fail — Abnormal Sequence or Assembly Defect Detected",
        textColor: "text-rose-400",
        bgColor: "bg-rose-500/10",
        borderColor: "border-rose-500/40",
        glowClass: "glow-rose",
        badgeBg: "bg-rose-500 text-white",
        icon: <AlertOctagon className="w-12 h-12 text-rose-400" />,
        badgeText: "DEFECT IDENTIFIED",
      }
      : {
        title: "UNKNOWN",
        subtitle: "Inconclusive — Hand Occlusion or Unresolved Pattern",
        textColor: "text-amber-400",
        bgColor: "bg-amber-500/10",
        borderColor: "border-amber-500/40",
        glowClass: "glow-amber",
        badgeBg: "bg-amber-500 text-slate-950",
        icon: <HelpCircle className="w-12 h-12 text-amber-400" />,
        badgeText: "INCONCLUSIVE EVALUATION",
      };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Hero Result Banner */}
      <div
        className={`p-8 rounded-3xl border ${config.borderColor} ${config.bgColor} ${config.glowClass} backdrop-blur-xl relative overflow-hidden transition-all duration-500`}
      >
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="flex flex-col md:flex-row items-center gap-5">
            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10 shadow-inner">
              {config.icon}
            </div>
            <div>
              <div className="flex items-center justify-center md:justify-start space-x-3 mb-1">
                <span className={`text-4xl font-extrabold tracking-tight ${config.textColor}`}>
                  {config.title}
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md ${config.badgeBg} uppercase tracking-wider`}>
                  {config.badgeText}
                </span>
              </div>
              <p className="text-sm text-slate-300 font-medium">{config.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="px-5 py-2.5 rounded-xl glass-card hover:bg-slate-800 text-white font-medium text-xs flex items-center space-x-2 transition shadow-lg cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Upload New Video</span>
          </button>
        </div>
      </div>

      {/* Video Output & Metadata Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Processed Video Stream Card */}
        <div className="lg:col-span-7 rounded-2xl glass-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <Film className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-semibold text-white">Processed Video Playback</h3>
              </div>
              <a
                href={videoUrl}
                download={`${status.filename}_output.mp4`}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center space-x-1 font-medium"
              >
                <Download className="w-3 h-3" />
                <span>Download MP4</span>
              </a>
            </div>

            {!videoError ? (
              <div className="relative rounded-xl overflow-hidden bg-black/80 aspect-video flex items-center justify-center border border-slate-800/80">
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-contain"
                  onError={() => setVideoError(true)}
                />
              </div>
            ) : (
              <div className="rounded-xl bg-slate-950/60 aspect-video flex flex-col items-center justify-center text-center p-6 border border-slate-800 text-slate-400">
                <Film className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-xs font-medium text-slate-300">Video preview not available in browser</p>
                <p className="text-[11px] text-slate-500 max-w-xs mt-1">
                  The video file is stored on the server at the output path shown on the right.
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Video ID: <span className="font-mono text-slate-300">{status.video_id}</span></span>
            <span className="font-mono text-emerald-400">STATUS: {status.status}</span>
          </div>
        </div>

        {/* Inference Metadata & File Details Card */}
        <div className="lg:col-span-5 rounded-2xl glass-card p-5 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-4 pb-2 border-b border-slate-800">
              <FileText className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-semibold text-white">Diagnostic Report Details</h3>
            </div>

            <dl className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <dt className="text-slate-400">Input File</dt>
                <dd className="font-mono font-medium text-white max-w-[180px] truncate" title={status.filename}>
                  {status.filename}
                </dd>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <dt className="text-slate-400">Batch Assigned</dt>
                <dd className="font-mono font-semibold text-blue-400">
                  {status.batch}
                </dd>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <dt className="text-slate-400">Verdict Result</dt>
                <dd className={`font-bold ${config.textColor}`}>
                  {verdict}
                </dd>
              </div>

              <div className="space-y-1.5 py-1">
                <dt className="text-slate-400 flex items-center space-x-1.5">
                  <Folder className="w-3.5 h-3.5 text-slate-500" />
                  <span>Server Storage Location</span>
                </dt>
                <dd className="font-mono text-[11px] text-slate-300 bg-slate-950/80 p-2.5 rounded-lg border border-slate-800 break-all select-all">
                  {status.output?.path || "Auto-saved to storage directory"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/20 text-[11px] text-blue-300 leading-relaxed">
            💡 Inference results and segmented output video are latched and permanently recorded in the database.
          </div>
        </div>
      </div>
    </div>
  );
};
