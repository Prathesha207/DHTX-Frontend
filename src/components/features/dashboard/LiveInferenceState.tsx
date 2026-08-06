import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { LiveModelsOverlay } from '@/components/domain/inference/LiveModelsOverlay';
import { InspectionStatus, LiveEvent, ConnectionState } from '@/types/inference';

interface LiveInferenceStateProps {
  status?: InspectionStatus | null;
  hasStatus?: boolean;
  elapsedSeconds?: number;
  videoRunId?: number | null;
  progress?: number;
  events?: LiveEvent[];
  capabilities?: { models: string[] } | null;
  connectionState?: ConnectionState;
  reconnectAttempt?: number;
  latestFrameBase64?: string | null;
}

// ─── Sub-Panels ─────────────────────────────────────────────────────────────

const PanelCard: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className = '' }) => (
  <div className={`card bg-dark text-white border-secondary ${className}`} style={{ backgroundColor: 'rgba(20,20,20,0.85)' }}>
    <div className="card-header border-secondary py-2 px-3 fw-bold  text-secondary" style={{ fontSize: '0.75rem', letterSpacing: '0.05rem' }}>
      {title.toUpperCase()}
    </div>
    <div className="card-body p-3  small">
      {children}
    </div>
  </div>
);

const TimelinePanel: React.FC<{ events: LiveEvent[], currentState?: string }> = ({ events, currentState }) => {
  const stages = [
    { id: 'WAIT_FOR_SOCKET', label: 'Wait Socket' },
    { id: 'MODEL1_VALIDATION', label: 'Model 1' },
    { id: 'MODEL2_SKIP', label: 'Skip' },
    { id: 'MODEL2_VALIDATION', label: 'Model 2' },
    { id: 'WAIT_SOCKET_REMOVAL', label: 'Wait Removal' },
  ];

  return (
    <>
      <style>{`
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
      <div className="d-flex w-100 gap-1 bg-black p-2 rounded border border-secondary mb-3">
      {stages.map((s, i) => {
        const isActive = s.id === currentState;
        const passed = events.some(e => e.payload?.state === s.id) || (currentState && stages.findIndex(x => x.id === currentState) > i);
        const bg = isActive ? '#2d9bf0' : passed ? '#1c5e93' : '#222';
        return (
          <div key={s.id} className="flex-grow-1 text-center py-1 " style={{ backgroundColor: bg, fontSize: '0.7rem', color: isActive ? '#fff' : '#888', transition: 'background-color 0.3s' }}>
            {s.label}
          </div>
        );
      })}
      </div>
    </>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────

export const LiveInferenceState: React.FC<LiveInferenceStateProps> = ({
  status,
  hasStatus = status != null,
  elapsedSeconds = 0,
  videoRunId,
  progress = 0,
  events = [],
  capabilities,
  connectionState = 'CONNECTED',
  reconnectAttempt = 0,
  latestFrameBase64 = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (latestFrameBase64 && !videoReady) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const img = new Image();
          img.onload = () => {
            if (canvas.width !== img.width || canvas.height !== img.height) {
              canvas.width = img.width;
              canvas.height = img.height;
            }
            ctx.drawImage(img, 0, 0);
            setVideoReady(true);
          };
          img.src = `data:image/jpeg;base64,${latestFrameBase64}`;
        }
      }
    }
  }, [latestFrameBase64, videoReady]);

  useEffect(() => {
    const handleFrame = (e: Event) => {
      const customEvent = e as CustomEvent<{ videoId: number; base64: string }>;
      if (videoRunId && customEvent.detail.videoId !== videoRunId) return;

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
        if (!videoReady) setVideoReady(true);
      };
      img.src = `data:image/jpeg;base64,${customEvent.detail.base64}`;
    };

    window.addEventListener('inference-frame', handleFrame);
    return () => window.removeEventListener('inference-frame', handleFrame);
  }, [videoRunId, videoReady]);

  const formatElapsed = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column w-100"
    >
      <TimelinePanel events={events} currentState={status?.state} />

      <div className="row g-3">
        {/* Left Column: Video Preview & Session */}
        <div className="col-lg-8 d-flex flex-column gap-3">
          <div className="card bg-black border-secondary position-relative overflow-hidden" style={{ minHeight: '400px' }}>
            <canvas
              ref={canvasRef}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                position: 'absolute',
                top: 0,
                left: 0,
                display: videoReady ? 'block' : 'none',
              }}
            />
            {!videoReady && connectionState !== 'CONNECTION_LOST' && connectionState !== 'RECONNECTING' && connectionState !== 'INTERRUPTED' && (
              <div className="position-absolute w-100 h-100 d-flex flex-column align-items-center justify-content-center gap-3 p-4 text-center" style={{ zIndex: 5 }}>
                <div className="spinner-border text-primary" role="status" style={{ width: '2.5rem', height: '2.5rem' }} />
                <div>
                  <h6 className="fw-bold text-white mb-1">
                    {status?.state === 'queued'
                      ? 'Video Queued in Batch'
                      : 'Waiting for Video Stream...'}
                  </h6>
                  <p className="text-secondary small font-monospace mb-0">
                    {status?.state && status.state !== 'queued' && status.state !== 'idle'
                      ? `Pipeline State: ${status.state}`
                      : 'Connecting to GPU frame buffer...'}
                  </p>
                </div>
              </div>
            )}

            {connectionState === 'CONNECTION_LOST' && (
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

            {connectionState === 'RECONNECTING' && (
              <div
                className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3"
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)', zIndex: 10, backdropFilter: 'blur(3px)' }}
              >
                <div className="spinner-border text-warning mb-2" role="status" />
                <h6 className="text-warning fw-bold mb-1">Reconnecting...</h6>
                <p className="text-white-50 small mb-0">Attempt {reconnectAttempt || 1} of 10</p>
              </div>
            )}

            {connectionState === 'RECONNECTED' && (
              <div
                className="position-absolute top-0 start-0 w-100 p-2 text-center bg-success text-white fw-bold small"
                style={{ zIndex: 11, opacity: 0.95 }}
              >
                Connection Restored - Synchronizing...
              </div>
            )}



            {connectionState === 'INTERRUPTED' && (
              <div
                className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-center p-3"
                style={{ backgroundColor: 'rgba(50, 0, 0, 0.85)', zIndex: 12 }}
              >
                <h5 className="text-danger fw-bold mb-2">Server Restarted</h5>
                <p className="text-white small mb-3">Inference was interrupted. Please restart the batch.</p>
              </div>
            )}
            {/* Live Indicator overlay */}
            <div className="position-absolute py-1 px-2 rounded-pill d-flex align-items-center gap-2" style={{ top: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <span className="rounded-circle" style={{ width: 8, height: 8, backgroundColor: hasStatus ? '#3ecf6e' : '#e0b23c' }} />
              <span className=" small fw-bold" style={{ color: hasStatus ? '#3ecf6e' : '#e0b23c' }}>
                {hasStatus ? 'LIVE' : 'STARTING'}
              </span>
            </div>

            {/* Cycle and FPS Badge - top left */}
            {hasStatus && (
              <div className="position-absolute" style={{ top: '14px', left: '14px', zIndex: 3 }}>
                <span className="badge badge-pill bg-blue-lt px-3 py-2 d-flex align-items-center gap-2" style={{ fontSize: '0.85rem', fontWeight: 600, border: 'none' }}>
                  <span>Cycle #{status?.cycle_stats?.cycle ?? 0}</span>
                  <span style={{ opacity: 0.5 }}>•</span>
                  <span className="">{status?.perf?.fps ?? 0} fps</span>
                </span>
              </div>
            )}

            {/* Status Header */}
            <div className="position-absolute w-100 d-flex justify-content-center" style={{ top: '14px', zIndex: 2 }}>
              <span className="px-4 py-2 fw-bold text-white rounded bg-dark border border-secondary" style={{ backgroundColor: 'rgba(0,0,0,0.7)', fontSize: '1rem', letterSpacing: '0.05rem', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                STATUS: {status?.state ?? 'WAIT_SOCKET_REMOVAL'}
              </span>
            </div>

            {/* YouTube Shorts-style progress bar */}
            <div className="position-absolute w-100" style={{ bottom: 0, left: 0, height: '4px', backgroundColor: 'rgba(255,255,255,0.15)' }}>
              <div
                className="bg-danger h-100"
                style={{ width: `${progress}%`, transition: 'width 0.3s ease-out' }}
              />
            </div>

            {/* Live Models Overlay - bottom left */}
            {hasStatus && (
              <div className="position-absolute" style={{ bottom: '20px', left: '14px', zIndex: 3 }}>
                <LiveModelsOverlay live={{ status: status ?? null, capabilities: capabilities ?? null }} />
              </div>
            )}

            {/* Decision Badges - bottom right */}
            {hasStatus && (
              <div className="position-absolute d-flex flex-column gap-2 align-items-end" style={{ bottom: '20px', right: '14px', zIndex: 3 }}>
                <span className={`badge badge-pill ${status?.decision?.socket === 'Present' ? 'bg-green-lt' : 'bg-secondary-lt'} px-3 py-2`} style={{ fontSize: '0.85rem', fontWeight: 600, border: 'none' }}>
                  {status?.decision?.socket === 'Present' ? 'Socket present' : 'No socket'}
                </span>
                <span className={`badge badge-pill ${status?.decision?.hand === 'Present' ? 'bg-yellow-lt' : 'bg-lime-lt'} px-3 py-2`} style={{ fontSize: '0.85rem', fontWeight: 600, border: 'none' }}>
                  {status?.decision?.hand === 'Present' ? 'Hand present' : 'Hand clear'}
                </span>
                <span className={`badge badge-pill ${Object.values(status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0 ? 'bg-cyan-lt' : 'bg-secondary-lt'} px-3 py-2`} style={{ fontSize: '0.85rem', fontWeight: 600, border: 'none' }}>
                  {Object.values(status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0 ? 'Tubes detected' : 'Tubes absent'}
                </span>
              </div>
            )}
          </div>

          <div className="row g-3">
            <div className="col-md-6">
              <PanelCard title="Session">
                <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Elapsed</span><span>{formatElapsed(elapsedSeconds)}</span></div>
                <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Frames Processed</span><span>{status?.frame_stats?.frames_read ?? 0}</span></div>
                <div className="d-flex justify-content-between"><span className="text-secondary">Overall Progress</span><span>{Math.round(progress)}%</span></div>
              </PanelCard>
            </div>
            <div className="col-md-6">
              <PanelCard title="Recording">
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-secondary">Status</span>
                  <span className={status?.recording?.active ? 'text-success' : 'text-secondary'}>{status?.recording?.active ? 'Running' : 'Idle'}</span>
                </div>
                <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Output</span><span className="text-truncate" style={{ maxWidth: 120 }}>{status?.recording?.output ?? '---'}</span></div>
                <div className="d-flex justify-content-between"><span className="text-secondary">Frames Written</span><span>{status?.recording?.frames_written ?? 0}</span></div>
              </PanelCard>
            </div>
          </div>
        </div>

        {/* Right Column: Telemetry Dashboard */}
        <div className="col-lg-4 d-flex flex-column gap-3">

          <PanelCard title="Current State">
            <div className="fs-6 fw-bold text-info mb-3 text-truncate">{status?.state ?? 'WAITING_FOR_TELEMETRY'}</div>
            {status?.progress && status.progress.target > 0 && (
              <>
                <div className="d-flex justify-content-between text-secondary mb-1" style={{ fontSize: '0.7rem' }}>
                  <span>{status.progress.label}</span>
                  <span>{Math.round((status.progress.current / status.progress.target) * 100)}%</span>
                </div>
                <div className="progress bg-dark mb-3" style={{ height: '8px' }}>
                  <div className="progress-bar bg-info" style={{ width: `${(status.progress.current / status.progress.target) * 100}%` }} />
                </div>
              </>
            )}
            <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Cycle</span><span className="text-warning">#{status?.cycle_stats?.cycle ?? 0}</span></div>
            <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Vote</span><span className={status?.decision?.vote === 'OK' ? 'text-success' : status?.decision?.vote === 'ANOMALY' ? 'text-danger' : 'text-primary'}>{status?.decision?.vote ?? 'N/A'}</span></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Normal / Anomaly</span><span>{status?.cycle_stats?.ok_votes ?? 0} / {status?.cycle_stats?.anomaly_votes ?? 0}</span></div>
          </PanelCard>

          <PanelCard title="Decision Context">
            <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Socket</span><span className={status?.decision?.socket === 'Present' ? 'text-success' : 'text-danger'}>{status?.decision?.socket ?? '-'}</span></div>
            <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Hand</span><span className={status?.decision?.hand === 'Present' ? 'text-warning' : 'text-success'}>{status?.decision?.hand ?? '-'}</span></div>
            <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Tubes</span><span>{Object.values(status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0 ? 'Detected' : 'Absent'}</span></div>
            <div className="d-flex flex-column text-secondary" style={{ fontSize: '0.7rem' }}>
              <span>Seq: {status?.decision?.sequence?.join(' > ') || 'None'}</span>
            </div>
          </PanelCard>

          <PanelCard title="Performance">
            <div className="row mb-2">
              <div className="col-6 d-flex flex-column">
                <span className="text-secondary" style={{ fontSize: '0.65rem' }}>GPU LOAD</span>
                <span className="fw-bold text-info">{status?.perf?.gpu?.gpu_utilization_pct ?? 0}%</span>
              </div>
              <div className="col-6 d-flex flex-column">
                <span className="text-secondary" style={{ fontSize: '0.65rem' }}>CPU</span>
                <span className="fw-bold text-info">{status?.perf?.cpu ?? 0}%</span>
              </div>
            </div>
            <div className="row mb-2">
              <div className="col-6 d-flex flex-column">
                <span className="text-secondary" style={{ fontSize: '0.65rem' }}>VRAM USED</span>
                <span className="fw-bold text-primary">{status?.perf?.gpu?.gpu_reserved_gb ?? 0} GB</span>
              </div>
              <div className="col-6 d-flex flex-column">
                <span className="text-secondary" style={{ fontSize: '0.65rem' }}>FRAME TIME</span>
                <span className="fw-bold">{status?.perf?.frame_time_ms ?? 0} ms</span>
              </div>
            </div>
            <div className="row mb-2">
              <div className="col-6 d-flex flex-column">
                <span className="text-secondary" style={{ fontSize: '0.65rem' }}>FPS</span>
                <span className="fw-bold text-success">{status?.perf?.fps ?? 0}</span>
              </div>
            </div>
            <div className="d-flex justify-content-between mb-1" style={{ fontSize: '0.7rem' }}><span className="text-secondary">Hand Ignored Frames</span><span>{status?.frame_stats?.hand_ignored ?? 0}</span></div>
            <div className="d-flex justify-content-between mb-1" style={{ fontSize: '0.7rem' }}><span className="text-secondary">Socket Lost Aborts</span><span>{status?.frame_stats?.socket_lost ?? 0}</span></div>
            <div className="d-flex justify-content-between" style={{ fontSize: '0.7rem' }}><span className="text-secondary">Model 2 Skips</span><span>{status?.frame_stats?.m2_skipped ?? 0}</span></div>
          </PanelCard>

        </div>
      </div>
    </motion.div>
  );
};

export default LiveInferenceState;
