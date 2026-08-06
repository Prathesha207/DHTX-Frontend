'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Icon from '../../ui/Icon';
import { InferenceLiveState } from '@/types/inference';
import { LiveModelsOverlay } from '@/components/domain/inference/LiveModelsOverlay';

interface InferenceCanvasProps {
  /** The video run ID to listen for. Only frames for this ID are rendered. */
  videoRunId?: number | null;
  /** The current anomaly status from telemetry ('OK', 'ANOMALY', etc) */
  anomalyStatus?: string;
  /** Called when the user clicks the reset (×) button. */
  onReset: () => void;
  /** Live state for rendering overlays */
  live: InferenceLiveState;
  /** Toggle drawing the ROI bounds */
  showRoi: boolean;
}

/**
 * InferenceCanvas
 *
 * A clean, overlay-free canvas renderer for the Upload inference view.
 *
 * Reuses the **exact same** `inference-frame` window event dispatched by
 * `useLiveInference` (useWebSocket.ts) – no new rendering logic is introduced.
 *
 * The backend already draws the segmentation mask, socket bounding box, and
 * "Socket XX%" confidence label directly onto each JPEG frame before sending
 * it over the WebSocket, so the canvas only needs to paint the raw image.
 */
export const InferenceCanvas: React.FC<InferenceCanvasProps> = ({
  videoRunId,
  anomalyStatus,
  onReset,
  live,
  showRoi,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frameReady, setFrameReady] = useState(false);

  useEffect(() => {
    const handleFrame = (e: Event) => {
      const evt = e as CustomEvent<{ videoId: number; base64: string; invisible_roi?: [number, number, number, number] | null }>;

      // Filter: only paint frames that belong to this video run
      if (videoRunId != null && evt.detail.videoId !== videoRunId) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        // Resize canvas to match the frame dimensions exactly (same as LiveInferenceState)
        if (canvas.width !== img.width || canvas.height !== img.height) {
          canvas.width = img.width;
          canvas.height = img.height;
        }

        // 1. Draw the raw annotated frame
        ctx.drawImage(img, 0, 0);

        // 2. Draw the ROI if enabled
        if (showRoi && evt.detail.invisible_roi) {
          const [x1, y1, x2, y2] = evt.detail.invisible_roi;
          ctx.beginPath();
          ctx.rect(x1, y1, x2 - x1, y2 - y1);
          ctx.strokeStyle = '#00ffff'; // Cyan
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        if (!frameReady) setFrameReady(true);
      };
      img.src = `data:image/jpeg;base64,${evt.detail.base64}`;
    };

    window.addEventListener('inference-frame', handleFrame);
    return () => window.removeEventListener('inference-frame', handleFrame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoRunId, showRoi]);

  // Hydrate frame from live state if canvas initializes after event was fired
  useEffect(() => {
    if (live?.latestFrameBase64 && !frameReady) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        if (canvas.width !== img.width || canvas.height !== img.height) {
          canvas.width = img.width;
          canvas.height = img.height;
        }
        ctx.drawImage(img, 0, 0);
        setFrameReady(true);
      };
      img.src = `data:image/jpeg;base64,${live.latestFrameBase64}`;
    }
  }, [live?.latestFrameBase64, frameReady]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="position-absolute"
      style={{ inset: 0, backgroundColor: '#000' }}
    >
      <style>{`
        /* Badge Customization */
        [data-bs-theme=dark] .badge.bg-green-lt, .badge.bg-green-lt {
          background-color: color-mix(in srgb, var(--tblr-green) 20%, transparent) !important;
          color: var(--tblr-green) !important;
          border: 1px solid color-mix(in srgb, var(--tblr-green) 30%, transparent) !important;
        }
        [data-bs-theme=dark] .badge.bg-lime-lt, .badge.bg-lime-lt {
          background-color: color-mix(in srgb, var(--tblr-lime) 20%, transparent) !important;
          color: var(--tblr-lime) !important;
          border: 1px solid color-mix(in srgb, var(--tblr-lime) 30%, transparent) !important;
        }
        [data-bs-theme=dark] .badge.bg-cyan-lt, .badge.bg-cyan-lt {
          background-color: color-mix(in srgb, var(--tblr-cyan) 20%, transparent) !important;
          color: var(--tblr-cyan) !important;
          border: 1px solid color-mix(in srgb, var(--tblr-cyan) 30%, transparent) !important;
        }
        [data-bs-theme=dark] .badge.bg-blue-lt, .badge.bg-blue-lt {
          background-color: color-mix(in srgb, var(--tblr-blue) 20%, transparent) !important;
          color: var(--tblr-blue) !important;
          border: 1px solid color-mix(in srgb, var(--tblr-blue) 30%, transparent) !important;
        }
        [data-bs-theme=dark] .badge.bg-secondary-lt, .badge.bg-secondary-lt {
          background-color: color-mix(in srgb, var(--tblr-secondary) 20%, transparent) !important;
          color: var(--tblr-secondary) !important;
          border: 1px solid color-mix(in srgb, var(--tblr-secondary) 30%, transparent) !important;
        }
        [data-bs-theme=dark] .badge.bg-yellow-lt, .badge.bg-yellow-lt {
          background-color: color-mix(in srgb, var(--tblr-yellow) 20%, transparent) !important;
          color: var(--tblr-yellow) !important;
          border: 1px solid color-mix(in srgb, var(--tblr-yellow) 30%, transparent) !important;
        }
      `}</style>
      {/* Canvas — fills the card, preserves frame aspect ratio */}
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: frameReady ? 'block' : 'none',
        }}
      />

      {/* Status / Spinner shown until first frame arrives */}
      {!frameReady && live?.connectionState !== 'CONNECTION_LOST' && live?.connectionState !== 'RECONNECTING' && live?.connectionState !== 'INTERRUPTED' && (
        <div className="position-absolute w-100 h-100 d-flex flex-column align-items-center justify-content-center gap-3 p-4 text-center" style={{ zIndex: 5 }}>
          <div className="spinner-border text-primary" role="status" style={{ width: '2.5rem', height: '2.5rem' }} />
          <div>
            <h6 className="fw-bold text-white mb-1">
              {live?.batchStatus === 'queued' || live?.status?.state === 'queued'
                ? 'Video Queued in Batch'
                : live?.status?.state === 'starting' || live?.status?.state === 'preparing'
                  ? 'Initializing AI Models...'
                  : 'Waiting for Video Stream...'}
            </h6>
            <p className="text-secondary small font-monospace mb-0">
              {live?.status?.state && live.status.state !== 'queued' && live.status.state !== 'idle'
                ? `Pipeline State: ${live.status.state}`
                : live?.batchStatus === 'queued'
                  ? 'Waiting for previous videos in the batch to finish processing...'
                  : 'Connecting to GPU frame buffer...'}
            </p>
          </div>
        </div>
      )}

      {live?.connectionState === 'CONNECTION_LOST' && (
        <div
          className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)', zIndex: 10, backdropFilter: 'blur(3px)' }}
        >
          <div className="spinner-border text-warning mb-2" role="status" />
          <h6 className="text-warning fw-bold mb-1">Connection Lost</h6>
          <p className="text-white-50 small mb-2">Trying to reconnect...</p>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger mt-2 px-3 rounded-2"
            onClick={onReset}
          >
            <i className="ti ti-player-stop me-1" />
            Stop & Start New Batch
          </button>
        </div>
      )}

      {live?.connectionState === 'RECONNECTING' && (
        <div
          className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)', zIndex: 10, backdropFilter: 'blur(3px)' }}
        >
          <div className="spinner-border text-warning mb-2" role="status" />
          <h6 className="text-warning fw-bold mb-1">Reconnecting...</h6>
          <p className="text-white-50 small mb-2">Attempt {live.reconnectAttempt || 1} of 10</p>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger mt-2 px-3 rounded-2"
            onClick={onReset}
          >
            <i className="ti ti-player-stop me-1" />
            Stop & Start New Batch
          </button>
        </div>
      )}

      {live?.connectionState === 'RECONNECTED' && (
        <div
          className="position-absolute top-0 start-0 w-100 p-2 text-center bg-success text-white fw-bold small"
          style={{ zIndex: 11, opacity: 0.95 }}
        >
          Connection Restored - Synchronizing...
        </div>
      )}



      {live?.connectionState === 'INTERRUPTED' && (
        <div
          className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3"
          style={{ backgroundColor: 'rgba(50, 0, 0, 0.85)', zIndex: 12 }}
        >
          <h5 className="text-danger fw-bold mb-2">Server Restarted</h5>
          <p className="text-white small mb-3">Inference was interrupted. Please restart the batch.</p>
        </div>
      )}

      {/* Cycle Badge — top left */}
      {frameReady && live && (
        <div className="position-absolute overlay-tl" style={{ top: '14px', left: '14px', zIndex: 3 }}>
          <span
            className="badge bg-blue-lt px-3 py-2 d-flex align-items-center gap-2"
            style={{
              fontSize: '0.85rem',
              border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
              fontWeight: 600,
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            <span>Cycle #{live.status?.cycle_stats?.cycle ?? 0}</span>
            <span style={{ opacity: 0.5 }}>•</span>
            <span className="font-monospace">{(live.status?.perf?.fps ?? live.fps ?? 0).toFixed(1)} fps</span>
          </span>
        </div>
      )}

      {/* Anomaly Badge Overlay */}
      {frameReady && (anomalyStatus === 'ANOMALY' || anomalyStatus === 'OK') && (
        <div
          className="position-absolute d-flex justify-content-center w-100 pointer-events-none"
          style={{ top: '6%' }}
        >
          <div
            className={`badge bg-${anomalyStatus === 'ANOMALY' ? 'danger' : 'success'} text-white shadow px-4 py-2 d-flex align-items-center gap-2`}
            style={{ fontSize: '1.25rem', borderRadius: 'var(--tblr-border-radius, 4px)' }}
          >
            <Icon name={anomalyStatus === 'ANOMALY' ? 'alert-triangle' : 'circle-check'} size={24} />
            <span className="fw-bold tracking-wide" style={{ letterSpacing: '0.5px' }}>
              {anomalyStatus === 'ANOMALY' ? 'ANOMALY DETECTED' : 'NORMAL'}
            </span>
          </div>
        </div>
      )}

      {/* Top Right Controls: LIVE Indicator + Performance Telemetry Panel */}
      {frameReady && live && (
        <div
          className="position-absolute d-flex flex-column gap-2 align-items-end overlay-tr"
          style={{ top: '14px', right: '14px', zIndex: 3 }}
        >
          {/* Live Indicator Badge */}
          <div
            className="py-1 px-3 d-flex align-items-center gap-2"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--tblr-bg-surface) 65%, transparent)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid var(--tblr-border-color)',
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            <style>{`
              @keyframes pulseLive {
                0%, 100% { opacity: 1; transform: scale(1); }
                50% { opacity: 0.45; transform: scale(0.85); }
              }
            `}</style>
            <span
              className="rounded-circle"
              style={{
                width: 7,
                height: 7,
                backgroundColor: '#ff4d5e',
                boxShadow: '0 0 8px #ff4d5e',
                animation: 'pulseLive 1.4s infinite',
              }}
            />
            <span className="font-monospace small fw-bold" style={{ letterSpacing: '0.04em' }}>
              LIVE
            </span>
          </div>

          {/* Performance & Frame Latency Stats Panel */}
          <div
            className="p-3"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--tblr-bg-surface) 65%, transparent)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid var(--tblr-border-color)',
              borderRadius: 'var(--tblr-border-radius-lg, 8px)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.35)',
              minWidth: '200px',
              color: 'var(--tblr-body-color)',
            }}
          >
            {/* <div className="d-flex align-items-baseline justify-content-between mb-1 gap-3">
              <span className="text-secondary font-monospace fw-bold uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                FPS
              </span>
              <span className="fw-bold font-monospace" style={{ fontSize: '1.2rem', lineHeight: 1 }}>
                {(live.status?.perf?.fps ?? live.fps ?? 0).toFixed(1)}
              </span>
            </div> */}

            <div className="d-flex align-items-baseline justify-content-between mb-1 gap-3">
              <span className="text-secondary font-monospace fw-bold uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                FRAME
              </span>
              <span className="fw-semibold font-monospace" style={{ fontSize: '0.85rem' }}>
                {String(live.currentFrame || live.status?.frame_stats?.frames_read || 0).padStart(6, '0')}
              </span>
            </div>

            <div className="d-flex align-items-baseline justify-content-between gap-3">
              <span className="text-secondary font-monospace fw-bold uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                MS
              </span>
              <span className="fw-semibold font-monospace" style={{ fontSize: '0.85rem' }}>
                {live.status?.perf?.frame_time_ms ? live.status.perf.frame_time_ms.toFixed(1) : (1000 / Math.max(live.status?.perf?.fps || 1, 1)).toFixed(1)}
                <span className="text-secondary ms-1" style={{ fontSize: '0.75rem' }}>
                  (avg {((1000 / Math.max(live.status?.perf?.fps || 1, 1))).toFixed(1)})
                </span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Live Models Overlay — bottom left */}
      {frameReady && live && (
        <div className="position-absolute overlay-bl" style={{ bottom: '14px', left: '14px', zIndex: 3 }}>
          <LiveModelsOverlay live={live} />
        </div>
      )}

      {/* Decision Badges — bottom right */}
      {frameReady && live && (
        <div
          className="position-absolute d-flex flex-column gap-2 align-items-end overlay-br"
          style={{ bottom: '14px', right: '14px', zIndex: 3 }}
        >
          <span
            className={`badge ${live.status?.decision?.socket === 'Present' ? 'bg-green-lt' : 'bg-secondary-lt'
              } px-3 py-2 d-inline-flex align-items-center`}
            style={{
              fontSize: '0.8rem',
              border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
              fontWeight: 600,
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            {live.status?.decision?.socket === 'Present' ? 'Socket present' : 'No socket'}
          </span>

          <span
            className={`badge ${live.status?.decision?.hand === 'Present' ? 'bg-yellow-lt' : 'bg-lime-lt'
              } px-3 py-2 d-inline-flex align-items-center`}
            style={{
              fontSize: '0.8rem',
              border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
              fontWeight: 600,
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            {live.status?.decision?.hand === 'Present' ? 'Hand present' : 'Hand clear'}
          </span>

          <span
            className={`badge ${Object.values(live.status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0
              ? 'bg-cyan-lt'
              : 'bg-secondary-lt'
              } px-3 py-2 d-inline-flex align-items-center`}
            style={{
              fontSize: '0.8rem',
              border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
              fontWeight: 600,
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            {Object.values(live.status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0
              ? 'Tubes detected'
              : 'Tubes absent'}
          </span>
        </div>
      )}
    </motion.div>
  );
};

export default InferenceCanvas;
