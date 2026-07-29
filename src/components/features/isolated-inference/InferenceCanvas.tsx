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
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frameReady, setFrameReady] = useState(false);

  useEffect(() => {
    const handleFrame = (e: Event) => {
      const evt = e as CustomEvent<{ videoId: number; base64: string }>;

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

        if (!frameReady) setFrameReady(true);
      };
      img.src = `data:image/jpeg;base64,${evt.detail.base64}`;
    };

    window.addEventListener('inference-frame', handleFrame);
    return () => window.removeEventListener('inference-frame', handleFrame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoRunId]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="position-absolute"
      style={{ inset: 0, backgroundColor: '#000' }}
    >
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
      {!frameReady && live?.connectionState !== 'CONNECTION_LOST' && live?.connectionState !== 'RECONNECTING' && live?.connectionState !== 'SERVER_UNAVAILABLE' && live?.connectionState !== 'INTERRUPTED' && (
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
          <p className="text-white-50 small mb-1">Trying to reconnect...</p>
          <p className="text-white-50 small mb-0" style={{ opacity: 0.7 }}>Inference may still be running on the server.</p>
        </div>
      )}

      {live?.connectionState === 'RECONNECTING' && (
        <div
          className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)', zIndex: 10, backdropFilter: 'blur(3px)' }}
        >
          <div className="spinner-border text-warning mb-2" role="status" />
          <h6 className="text-warning fw-bold mb-1">Reconnecting...</h6>
          <p className="text-white-50 small mb-0">Attempt {live.reconnectAttempt || 1} of 10</p>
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

      {live?.connectionState === 'SERVER_UNAVAILABLE' && (
        <div
          className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3"
          style={{ backgroundColor: 'rgba(40, 0, 0, 0.9)', zIndex: 12, backdropFilter: 'blur(4px)' }}
        >
          <div className="rounded-circle bg-danger-lt p-2 text-danger d-flex align-items-center justify-content-center mb-2" style={{ width: 48, height: 48 }}>
            <i className="ti ti-server-off fs-2" />
          </div>
          <h6 className="text-danger fw-bold mb-1">Unable to connect to the backend server.</h6>
          <p className="text-white-50 small mb-3">Please ensure the backend is running.</p>
          <button
            type="button"
            className="btn btn-sm btn-outline-light px-3 rounded-2"
            onClick={() => window.dispatchEvent(new CustomEvent('retry-connection'))}
          >
            Retry
          </button>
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
        <div className="position-absolute" style={{ top: '14px', left: '14px', zIndex: 3 }}>
          <span
            className="badge bg-blue-lt text-blue px-3 py-2 d-flex align-items-center gap-2"
            style={{
              fontSize: '0.85rem',
              border: '1px solid currentColor',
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
          className="position-absolute d-flex flex-column gap-2 align-items-end"
          style={{ top: '14px', right: '14px', zIndex: 3 }}
        >
          {/* Live Indicator Badge */}
          <div
            className="py-1 px-3 d-flex align-items-center gap-2"
            style={{
              backgroundColor: 'rgba(10, 14, 20, 0.78)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid var(--tblr-border-color, rgba(255, 255, 255, 0.12))',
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
            <span className="font-monospace small fw-bold text-white" style={{ letterSpacing: '0.04em' }}>
              LIVE
            </span>
          </div>

          {/* Performance & Frame Latency Stats Panel */}
          <div
            className="p-3 text-white"
            style={{
              backgroundColor: 'rgba(10, 14, 20, 0.78)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid var(--tblr-border-color, rgba(255, 255, 255, 0.12))',
              borderRadius: 'var(--tblr-border-radius-lg, 8px)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.35)',
              minWidth: '200px',
            }}
          >
            {/* <div className="d-flex align-items-baseline justify-content-between mb-1 gap-3">
              <span className="text-secondary font-monospace fw-bold uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                FPS
              </span>
              <span className="fw-bold font-monospace text-white" style={{ fontSize: '1.2rem', lineHeight: 1 }}>
                {(live.status?.perf?.fps ?? live.fps ?? 0).toFixed(1)}
              </span>
            </div> */}

            <div className="d-flex align-items-baseline justify-content-between mb-1 gap-3">
              <span className="text-secondary font-monospace fw-bold uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                FRAME
              </span>
              <span className="fw-semibold font-monospace text-white-90" style={{ fontSize: '0.85rem' }}>
                {String(live.currentFrame || live.status?.frame_stats?.frames_read || 0).padStart(6, '0')}
              </span>
            </div>

            <div className="d-flex align-items-baseline justify-content-between gap-3">
              <span className="text-secondary font-monospace fw-bold uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                MS
              </span>
              <span className="fw-semibold font-monospace text-white-90" style={{ fontSize: '0.85rem' }}>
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
        <div className="position-absolute" style={{ bottom: '14px', left: '14px', zIndex: 3 }}>
          <LiveModelsOverlay live={live} />
        </div>
      )}

      {/* Decision Badges — bottom right */}
      {frameReady && live && (
        <div
          className="position-absolute d-flex flex-column gap-2 align-items-end"
          style={{ bottom: '14px', right: '14px', zIndex: 3 }}
        >
          <span
            className={`badge ${live.status?.decision?.socket === 'Present' ? 'bg-green-lt text-green' : 'bg-secondary-lt text-secondary'
              } px-3 py-2 d-inline-flex align-items-center`}
            style={{
              fontSize: '0.8rem',
              border: '1px solid currentColor',
              fontWeight: 600,
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            <span
              className={`badge empty ${live.status?.decision?.socket === 'Present' ? 'bg-green' : 'bg-secondary'} me-2`}
              style={{ width: 7, height: 7 }}
            />
            {live.status?.decision?.socket === 'Present' ? 'Socket present' : 'No socket'}
          </span>

          <span
            className={`badge ${live.status?.decision?.hand === 'Present' ? 'bg-yellow-lt text-yellow' : 'bg-green-lt text-green'
              } px-3 py-2 d-inline-flex align-items-center`}
            style={{
              fontSize: '0.8rem',
              border: '1px solid currentColor',
              fontWeight: 600,
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            <span
              className={`badge empty ${live.status?.decision?.hand === 'Present' ? 'bg-yellow' : 'bg-green'} me-2`}
              style={{ width: 7, height: 7 }}
            />
            {live.status?.decision?.hand === 'Present' ? 'Hand present' : 'Hand clear'}
          </span>

          <span
            className={`badge ${Object.values(live.status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0
                ? 'bg-cyan-lt text-cyan'
                : 'bg-secondary-lt text-secondary'
              } px-3 py-2 d-inline-flex align-items-center`}
            style={{
              fontSize: '0.8rem',
              border: '1px solid currentColor',
              fontWeight: 600,
              borderRadius: 'var(--tblr-border-radius, 4px)',
            }}
          >
            <span
              className={`badge empty ${Object.values(live.status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0 ? 'bg-cyan' : 'bg-secondary'
                } me-2`}
              style={{ width: 7, height: 7 }}
            />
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
