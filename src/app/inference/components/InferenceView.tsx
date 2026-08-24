"use client";

import React, { useRef, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertTriangle, HelpCircle, Hand, Target, Minus } from "lucide-react";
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
                  {/* Top-Left: Core Stats */}
                  <div className="position-absolute top-0 start-0 p-3 pointer-events-none overlay-scale overlay-tl" style={{ zIndex: 10 }}>
                    <div className="card shadow-sm m-0">
                      <div className="card-body p-2 px-3 d-flex align-items-center gap-2">
                        <span className="fw-bold text-body text-sm tracking-widest text-uppercase">
                          Cycle #{telemetry.cycle?.number?.toString().padStart(3, '0') || '001'}
                        </span>
                        <span className="text-muted">|</span>
                        <span className="fw-bold text-primary text-sm tracking-widest text-uppercase">
                          {telemetry.video?.fps?.toFixed(1) || "0.0"} FPS
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Top-Center: Cycle Verdict Status Card */}
                  {(telemetry.cycle?.number ?? 0) > 0 && (
                    <div className="position-absolute top-0 start-50 translate-middle-x p-3 pointer-events-none overlay-scale" style={{ zIndex: 10 }}>
                      <div className={`card shadow-sm m-0 ${telemetry.cycle?.verdict === "ANOMALY" ? "bg-danger text-white border-0 animate-pulse" :
                        telemetry.cycle?.verdict === "NORMAL" ? "bg-teal text-white border-0" :
                          ""
                        }`}>
                        <div className="card-body p-2 px-3 d-flex align-items-center gap-2">
                          {telemetry.cycle?.verdict === "NORMAL" ? (
                            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                          ) : telemetry.cycle?.verdict === "ANOMALY" ? (
                            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                          ) : (
                            <HelpCircle className="w-5 h-5 flex-shrink-0 text-muted" />
                          )}
                          <span className={`fw-bold text-sm tracking-widest text-uppercase ${telemetry.cycle?.verdict === "EVALUATING" || !telemetry.cycle?.verdict ? "text-muted" : ""}`}>
                            {telemetry.cycle?.verdict === "ANOMALY" ? "Anomaly" : telemetry.cycle?.verdict === "NORMAL" ? "Normal" : "Evaluating"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Top-Right: Frame Stats */}
                  <div className="position-absolute top-0 end-0 p-3 pointer-events-none overlay-scale overlay-tr" style={{ zIndex: 10 }}>
                    <div className="card shadow-sm m-0 min-w-[150px]">
                      <div className="card-body p-2 px-3 d-flex flex-column gap-1">
                        <div className="d-flex justify-content-between gap-4">
                          <span className="text-muted text-xs fw-bold tracking-widest text-uppercase">Frame</span>
                          <span className="text-primary text-xs font-monospace fw-bold">{telemetry.video?.frame?.toString().padStart(4, '0') || '0000'}</span>
                        </div>
                        <div className="d-flex justify-content-between gap-4">
                          <span className="text-muted text-xs fw-bold tracking-widest text-uppercase">MS</span>
                          <span className="text-warning text-xs font-monospace fw-bold">{telemetry.video?.frame_ms?.toFixed(1) || "0.0"} <span className="text-muted">(avg {telemetry.video?.frame_ms_avg?.toFixed(1) || "0.0"})</span></span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom-Left: Live Detection States */}
                  <div className="position-absolute bottom-0 start-0 p-3 d-flex flex-column gap-2 pointer-events-none overlay-scale overlay-bl" style={{ zIndex: 10 }}>
                    <AnimatePresence>
                      {telemetry.hand?.in_roi && (
                        <motion.div
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="d-flex"
                        >
                          <span className="badge bg-yellow text-dark py-2 px-3 shadow d-flex align-items-center gap-2" style={{ fontSize: "0.75rem" }}>
                            <Hand className="w-4 h-4 flex-shrink-0 animate-bounce" />
                            <span className="fw-bold tracking-widest text-uppercase">Hand In ROI</span>
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="d-flex">
                      <span className={`badge py-2 px-3 shadow d-flex align-items-center gap-2 ${telemetry.socket?.present ? "bg-indigo text-white" : "bg-dark text-white opacity-75"}`} style={{ fontSize: "0.75rem" }}>
                        <div className={`w-2.5 h-2.5 flex-shrink-0 rounded-circle ${telemetry.socket?.present ? "bg-white animate-pulse" : "bg-secondary"}`}></div>
                        <span className="fw-bold tracking-widest text-uppercase">
                          {telemetry.socket?.present ? "Socket Present" : "Socket Absent"}
                        </span>
                      </span>
                    </div>

                    <div className="d-flex">
                      {!telemetry.models?.model_1?.passed ? (
                        <span className="badge bg-dark text-white opacity-75 py-2 px-3 shadow d-flex align-items-center gap-2" style={{ fontSize: "0.75rem" }}>
                          <span className="fw-bold tracking-widest text-uppercase">Sequence Wait</span>
                        </span>
                      ) : telemetry.tube?.order_status === "OK" ? (
                        <span className="badge bg-green text-white py-2 px-3 shadow d-flex align-items-center gap-2" style={{ fontSize: "0.75rem" }}>
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                          <span className="fw-bold tracking-widest text-uppercase">Sequence OK</span>
                        </span>
                      ) : telemetry.tube?.order_status === "ANOMALY" ? (
                        <span className="badge bg-red text-white py-2 px-3 shadow d-flex align-items-center gap-2" style={{ fontSize: "0.75rem" }}>
                          <AlertTriangle className="w-4 h-4 flex-shrink-0 animate-pulse" />
                          <span className="fw-bold tracking-widest text-uppercase">Sequence Error</span>
                        </span>
                      ) : (
                        <span className="badge bg-yellow text-dark py-2 px-3 shadow d-flex align-items-center gap-2" style={{ fontSize: "0.75rem" }}>
                          <HelpCircle className="w-4 h-4 flex-shrink-0" />
                          <span className="fw-bold tracking-widest text-uppercase">Sequence Unknown</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Bottom-Right: Validation Progress Bars */}
                  {((telemetry.models?.model_1?.frames_processed ?? 0) > 0 || (telemetry.models?.model_2?.frames_processed ?? 0) > 0) && (
                    <div className="position-absolute bottom-0 end-0 p-3 pointer-events-none overlay-scale overlay-br" style={{ zIndex: 10 }}>
                      <div className="card shadow-sm m-0 min-w-[280px]">
                        <div className="card-body p-3">
                          {/* Socket Detection */}
                          <div className="d-flex align-items-center justify-content-between mb-1">
                            <div className="d-flex align-items-center gap-2">
                              <Target className="w-3 h-3 text-muted" strokeWidth={2} />
                              <div className={`w-2 h-2 rounded-circle ${telemetry.models?.model_1?.passed ? 'bg-teal' : 'bg-secondary'}`}></div>
                              <span className="fw-bold text-body text-sm">Socket Detection</span>
                            </div>
                            <span className={`fw-bold text-xs text-uppercase ${telemetry.models?.model_1?.passed ? "text-teal" : (telemetry.models?.model_1?.frames_processed ?? 0) > 0 ? "text-teal" : "text-muted"}`}>
                              {telemetry.models?.model_1?.passed ? "Passed" : (telemetry.models?.model_1?.frames_processed ?? 0) > 0 ? "Running" : "Idle"}
                            </span>
                          </div>
                          <div className="d-flex justify-content-end align-items-center mb-2">
                            <span className="text-muted text-xs font-monospace">{telemetry.models?.model_1 ? `${telemetry.models.model_1.frames_processed} / ${telemetry.models.model_1.total_req || 30}` : '-'}</span>
                          </div>
                          <div className="border-bottom w-100 mb-2"></div>

                          {/* Tube Detector */}
                          <div className={`d-flex align-items-center justify-content-between mb-1 ${!telemetry.models?.model_1?.passed ? 'opacity-60' : ''}`}>
                            <div className="d-flex align-items-center gap-2">
                              <Minus className="w-3 h-3 text-muted" strokeWidth={2} />
                              <div className={`w-2 h-2 rounded-circle ${telemetry.models?.model_2?.passed ? 'bg-teal' : 'bg-secondary'}`}></div>
                              <span className="fw-bold text-body text-sm">Tube Detector</span>
                            </div>
                            <span className={`fw-bold text-xs text-uppercase ${telemetry.models?.model_2?.passed ? "text-teal" : telemetry.models?.model_1?.passed ? "text-teal" : "text-muted"}`}>
                              {telemetry.models?.model_2?.passed ? "Passed" : telemetry.models?.model_1?.passed ? "Running" : "Idle"}
                            </span>
                          </div>
                          <div className={`d-flex justify-content-end align-items-center mb-1 ${!telemetry.models?.model_1?.passed ? 'opacity-60' : ''}`}>
                            <span className="text-muted text-xs font-monospace">{telemetry.models?.model_2 ? `${telemetry.models.model_2.frames_processed} / ${telemetry.models.model_2.total_req || 30}` : '-'}</span>
                          </div>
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
