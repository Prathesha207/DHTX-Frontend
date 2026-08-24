"use client";

import React, { useRef, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertTriangle, HelpCircle, Hand, Target, Minus, Zap, GitBranch, Plug } from "lucide-react";
import Icon from "@/components/ui/Icon";

interface Telemetry {
  video_id?: string;
  video?: { frame: number; fps: number; frame_ms: number; frame_ms_avg: number };
  cycle?: { number: number; state: string; verdict: string };
  socket?: { present: boolean };
  hand?: { detected: boolean; in_roi: boolean };
  tube?: { order_status: string };
  models?: {
    model_1?: { frames_processed: number; success_frames: number; passed: boolean; pass_req: number; total_req: number };
    model_2?: { frames_processed: number; success_frames: number; passed: boolean; pass_req: number; total_req: number };
  };
}

interface InferenceViewProps {
  videoId: string;
  filename?: string;
  onStop?: () => void;
  isStopping?: boolean;
  status?: string;
}

export const InferenceView: React.FC<InferenceViewProps> = ({
  videoId,
  filename,
  onStop,
  isStopping,
  status,
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    // Reset state when switching to a new video
    setHasStarted(false);
    setTelemetry(null);
    if (imgRef.current) {
      imgRef.current.removeAttribute("src");
    }

    const handleStream = (e: Event) => {
      const customEvent = e as CustomEvent;
      const payload = customEvent.detail;

      // Reject frames missing a video ID or belonging to a different video
      if (!payload.telemetry?.video_id || payload.telemetry.video_id !== videoId) return;

      // Fast frame update: set src directly on the img element, bypassing React re-render
      if (payload.image) {
        setHasStarted(true);
        if (imgRef.current) {
          imgRef.current.src = `data:image/jpeg;base64,${payload.image}`;
        }
      }

      // Update telemetry for badges and overlays (this triggers a local re-render)
      if (payload.telemetry) {
        setTelemetry(payload.telemetry);
      }
    };

    window.addEventListener('inference-stream', handleStream);
    return () => {
      window.removeEventListener('inference-stream', handleStream);
    };
  }, [videoId]);


  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="d-flex align-items-center justify-content-center w-100 h-100 flex-fill"
      style={{ minHeight: 0 }}
    >
      <div
        className="card overflow-hidden shadow-sm d-flex flex-column"
        style={{
          width: "100%",
          maxWidth: "100%",
          maxHeight: "100%",
          aspectRatio: "16/9",
          backgroundColor: "var(--tblr-bg-surface)"
        }}
      >
        {/* Top Header Bar */}
        <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom z-3 flex-shrink-0 bg-transparent">
          <div className="d-flex align-items-center gap-2 text-truncate pe-3">
            <Icon name="video" size={18} className="text-primary flex-shrink-0" />
            <span className="fw-semibold text-truncate" style={{ fontSize: '14px' }}>{filename || videoId}</span>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <button className="btn btn-sm d-none d-sm-inline-flex" style={{ backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <Icon name="focus-2" size={16} className="me-1" />
              Show ROI
            </button>
            {onStop && (
              <button
                className="btn btn-sm btn-danger"
                onClick={onStop}
                disabled={isStopping}
              >
                {isStopping ? (
                  <span className="spinner-border spinner-border-sm me-1" />
                ) : (
                  <Icon name="player-stop" size={16} className="me-1" />
                )}
                Stop Inference
              </button>
            )}
          </div>
        </div>

        {/* Video Area */}
        <div className="position-relative w-100 flex-fill overflow-hidden bg-body" style={{ minHeight: 0 }}>
          {/* Live frame (always rendered so imgRef is available for the first frame) */}
          <img
            ref={imgRef}
            alt="Inference stream"
            className="w-100 h-100 position-absolute"
            style={{ objectFit: "contain", top: 0, left: 0, opacity: hasStarted ? 1 : 0 }}
          />

          {hasStarted ? (
            <>
              {/* --- UI OVERLAYS --- */}
              {telemetry && (
                <>
                  {/* Top-Left: Cycle & FPS */}
                  <div className="position-absolute top-0 start-0 p-3 pointer-events-none overlay-scale overlay-tl" style={{ zIndex: 10 }}>
                    <div className="d-flex align-items-center bg-dark rounded-pill px-3 py-2 shadow-sm gap-3" style={{ border: "1px solid rgba(255,255,255,0.05)" }}>
                      <div className="d-flex align-items-center gap-2">
                        <Target className="w-4 h-4 text-white" />
                        <span className="fw-bold text-white fs-6" style={{ letterSpacing: "0.5px" }}>Cycle {telemetry.cycle?.number?.toString().padStart(3, '0') || '001'}</span>
                      </div>
                      <div className="border-start border-secondary" style={{ height: "16px", opacity: 0.5 }}></div>
                      <div className="d-flex align-items-center gap-2">
                        <Zap className="w-4 h-4 text-[#4ADE80]" />
                        <span className="fw-bold fs-6 text-[#4ADE80]">{telemetry.video?.fps?.toFixed(1) || "0.0"} fps</span>
                      </div>
                    </div>
                  </div>

                  {/* Top-Center: Cycle Verdict */}
                  {(telemetry.cycle?.number ?? 0) > 0 && (
                    <div className="position-absolute top-0 start-50 translate-middle-x p-3 pointer-events-none overlay-scale" style={{ zIndex: 10 }}>
                      <div className={`rounded-pill px-4 py-2 shadow-sm d-flex align-items-center gap-2 ${
                        telemetry.cycle?.verdict === "ANOMALY" ? "bg-[#991B1B] text-[#FCA5A5]" :
                        telemetry.cycle?.verdict === "NORMAL" ? "bg-[#166534] text-[#86EFAC]" :
                        "bg-dark text-white opacity-75"
                      }`} style={{ border: telemetry.cycle?.verdict ? "none" : "1px solid rgba(255,255,255,0.1)" }}>
                        {telemetry.cycle?.verdict === "NORMAL" ? (
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        ) : telemetry.cycle?.verdict === "ANOMALY" ? (
                          <AlertTriangle className="w-4 h-4 flex-shrink-0 animate-ping" />
                        ) : (
                          <HelpCircle className="w-4 h-4 flex-shrink-0 opacity-50" />
                        )}
                        <span className="fw-bold fs-6" style={{ letterSpacing: "0.5px" }}>
                          {telemetry.cycle?.verdict === "ANOMALY" ? "Anomaly" : telemetry.cycle?.verdict === "NORMAL" ? "Normal" : "Evaluating"}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Top-Right: Frame & Latency */}
                  <div className="position-absolute top-0 end-0 p-3 pointer-events-none overlay-scale overlay-tr" style={{ zIndex: 10 }}>
                    <div className="bg-dark rounded-4 px-4 py-2 shadow-sm d-flex flex-column justify-content-center gap-1" style={{ border: "1px solid rgba(255,255,255,0.05)" }}>
                      <div className="d-flex justify-content-between align-items-center gap-4">
                        <span className="text-secondary fw-semibold fs-6">frame</span>
                        <span className="fw-bold text-white fs-6">{telemetry.video?.frame?.toString().padStart(4, '0') || '0000'}</span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center gap-4">
                        <span className="text-secondary fw-semibold fs-6">latency</span>
                        <span className="fw-bold text-[#FBBF24] fs-6">{telemetry.video?.frame_ms?.toFixed(0) || "0"} ms</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom-Left: Live Detection States */}
                  <div className="position-absolute bottom-0 start-0 p-3 d-flex flex-column gap-2 pointer-events-none overlay-scale overlay-bl" style={{ zIndex: 10, alignItems: 'flex-start' }}>
                    <AnimatePresence>
                      {telemetry.hand?.in_roi && (
                        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                          <div className="rounded-pill bg-[#C89B53] text-dark px-4 py-2 shadow-sm d-flex align-items-center gap-2">
                            <Hand className="w-4 h-4 flex-shrink-0" />
                            <span className="fw-bold fs-6">Hand in ROI</span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                      <div className={`rounded-pill px-4 py-2 shadow-sm d-flex align-items-center gap-2 ${telemetry.socket?.present ? "bg-[#3B82F6] text-white" : "bg-dark text-white opacity-75"}`}>
                        <Plug className="w-4 h-4 flex-shrink-0" />
                        <span className="fw-bold fs-6">
                          {telemetry.socket?.present ? "Socket present" : "Socket absent"}
                        </span>
                      </div>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                      <div className={`rounded-pill px-4 py-2 shadow-sm d-flex align-items-center gap-2 ${
                        !telemetry.models?.model_1?.passed ? "bg-dark text-white opacity-75" :
                        telemetry.tube?.order_status === "OK" ? "bg-[#22C55E] text-white" :
                        telemetry.tube?.order_status === "ANOMALY" ? "bg-[#EF4444] text-white" :
                        "bg-[#EAB308] text-dark"
                      }`}>
                        {!telemetry.models?.model_1?.passed ? <HelpCircle className="w-4 h-4" /> : telemetry.tube?.order_status === "OK" ? <CheckCircle2 className="w-4 h-4" /> : telemetry.tube?.order_status === "ANOMALY" ? <AlertTriangle className="w-4 h-4 animate-ping" /> : <HelpCircle className="w-4 h-4" />}
                        <span className="fw-bold fs-6">
                          {!telemetry.models?.model_1?.passed ? "Sequence wait" : telemetry.tube?.order_status === "OK" ? "Sequence normal" : telemetry.tube?.order_status === "ANOMALY" ? "Sequence anomaly" : "Sequence unknown"}
                        </span>
                      </div>
                    </motion.div>
                  </div>

                  {/* Bottom-Right: Validation Progress Bars */}
                  {((telemetry.models?.model_1?.frames_processed ?? 0) > 0 || (telemetry.models?.model_2?.frames_processed ?? 0) > 0) && (
                    <div className="position-absolute bottom-0 end-0 p-3 pointer-events-none overlay-scale overlay-br" style={{ zIndex: 10 }}>
                      <div className="bg-dark rounded-4 p-3 shadow-sm" style={{ minWidth: "260px", border: "1px solid rgba(255,255,255,0.05)" }}>
                        
                        {/* Socket Detection */}
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <div className="d-flex align-items-center gap-2">
                            <Target className="w-4 h-4 text-white" />
                            <span className="fw-bold text-white fs-6">Socket detection</span>
                          </div>
                          <span className="text-secondary font-monospace fs-6">
                            {telemetry.models?.model_1 ? `${telemetry.models.model_1.frames_processed} / ${telemetry.models.model_1.total_req || 30}` : '0 / 30'}
                          </span>
                        </div>
                        <div className="w-100 mb-3" style={{ height: "3px", backgroundColor: "rgba(255,255,255,0.1)" }}>
                          <div className="h-100 bg-[#22C55E]" style={{ width: `${Math.min(100, ((telemetry.models?.model_1?.frames_processed || 0) / (telemetry.models?.model_1?.total_req || 30)) * 100)}%` }}></div>
                        </div>

                        {/* Tube Detector */}
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <div className="d-flex align-items-center gap-2">
                            <GitBranch className="w-4 h-4 text-white" />
                            <span className="fw-bold text-white fs-6">Tube detector</span>
                          </div>
                          <span className="text-secondary font-monospace fs-6">
                            {telemetry.models?.model_2 ? `${telemetry.models.model_2.frames_processed} / ${telemetry.models.model_2.total_req || 30}` : '0 / 30'}
                          </span>
                        </div>
                        <div className="w-100" style={{ height: "3px", backgroundColor: "rgba(255,255,255,0.1)" }}>
                          <div className="h-100 bg-[#EF4444]" style={{ width: `${Math.min(100, ((telemetry.models?.model_2?.frames_processed || 0) / (telemetry.models?.model_2?.total_req || 30)) * 100)}%` }}></div>
                        </div>

                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center z-1" style={{ backgroundColor: 'var(--tblr-bg-surface)', pointerEvents: 'none' }}>
              <div className="d-flex flex-column align-items-center gap-3">
                <div className="spinner-border text-primary" role="status" style={{ width: "2.5rem", height: "2.5rem" }} />
                <div className="text-center">
                  <div className="fw-semibold mb-1 text-body">
                    {status === "QUEUED" ? "Waiting in queue..." : "Preparing inference..."}
                  </div>
                  <div className="text-secondary small font-monospace">
                    {status === "QUEUED" ? "Another video is currently processing." : "Waiting for first frame..."}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.2} }
        @media (max-width: 767px) {
          .overlay-scale {
            transform: scale(0.65);
          }
          .overlay-tl { transform-origin: top left; }
          .overlay-tr { transform-origin: top right; }
          .overlay-bl { transform-origin: bottom left; }
          .overlay-br { transform-origin: bottom right; }
        }
      `}</style>
    </motion.div>
  );
};

export default InferenceView;
