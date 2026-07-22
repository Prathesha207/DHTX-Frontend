import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { InspectionStatus, LiveEvent } from '@/types/inference';

interface LiveInferenceStateProps {
  status?: InspectionStatus | null;
  hasStatus?: boolean;
  elapsedSeconds?: number;
  videoRunId?: number | null;
  progress?: number;
  events?: LiveEvent[];
  capabilities?: { models: string[] } | null;
}

// ─── Sub-Panels ─────────────────────────────────────────────────────────────

const PanelCard: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className = '' }) => (
  <div className={`card bg-dark text-white border-secondary ${className}`} style={{ backgroundColor: 'rgba(20,20,20,0.85)' }}>
    <div className="card-header border-secondary py-2 px-3 fw-bold font-monospace text-secondary" style={{ fontSize: '0.75rem', letterSpacing: '0.05rem' }}>
      {title.toUpperCase()}
    </div>
    <div className="card-body p-3 font-monospace small">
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
    <div className="d-flex w-100 gap-1 bg-black p-2 rounded border border-secondary mb-3">
      {stages.map((s, i) => {
        const isActive = s.id === currentState;
        const passed = events.some(e => e.payload?.state === s.id) || (currentState && stages.findIndex(x => x.id === currentState) > i);
        const bg = isActive ? '#2d9bf0' : passed ? '#1c5e93' : '#222';
        return (
          <div key={s.id} className="flex-grow-1 text-center py-1 font-monospace" style={{ backgroundColor: bg, fontSize: '0.7rem', color: isActive ? '#fff' : '#888', transition: 'background-color 0.3s' }}>
            {s.label}
          </div>
        );
      })}
    </div>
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
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoReady, setVideoReady] = useState(false);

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
            {!videoReady && (
              <div className="position-absolute w-100 h-100 d-flex flex-column align-items-center justify-content-center gap-2">
                <div className="spinner-border spinner-border-sm text-primary" />
                <div className="text-secondary small font-monospace">Waiting for video stream...</div>
              </div>
            )}
            {/* Live Indicator overlay */}
            <div className="position-absolute py-1 px-2 rounded-pill d-flex align-items-center gap-2" style={{ top: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <span className="rounded-circle" style={{ width: 8, height: 8, backgroundColor: hasStatus ? '#3ecf6e' : '#e0b23c' }} />
              <span className="font-monospace small fw-bold" style={{ color: hasStatus ? '#3ecf6e' : '#e0b23c' }}>
                {hasStatus ? 'LIVE' : 'STARTING'}
              </span>
            </div>
            
            {/* YouTube Shorts-style progress bar */}
            <div className="position-absolute w-100" style={{ bottom: 0, left: 0, height: '4px', backgroundColor: 'rgba(255,255,255,0.15)' }}>
              <motion.div style={{ height: '100%', backgroundColor: '#2d9bf0' }} initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ ease: "linear", duration: 0.3 }} />
            </div>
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
                <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Output</span><span className="text-truncate" style={{maxWidth: 120}}>{status?.recording?.output ?? '---'}</span></div>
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
                <div className="d-flex justify-content-between text-secondary mb-1" style={{fontSize: '0.7rem'}}>
                  <span>{status.progress.current} / {status.progress.target} {status.progress.label}</span>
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

          <PanelCard title="Live Models">
            {(capabilities?.models ?? ['Socket Detector', 'Hand Detector', 'Tube Detector']).map(m => {
              const mStatus = status?.models?.[m];
              return (
                <div key={m} className="mb-2 pb-2 border-bottom border-secondary" style={{ borderColor: 'rgba(255,255,255,0.05)!important' }}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-bold">{m}</span>
                    <span className={`badge ${mStatus?.running ? 'bg-success' : 'bg-secondary'}`}>{mStatus?.running ? 'Running' : 'Idle'}</span>
                  </div>
                  <div className="d-flex justify-content-between text-secondary" style={{fontSize: '0.7rem'}}>
                    <span>Time: {mStatus?.elapsed_ms ?? 0}ms</span>
                    {mStatus?.confidence !== undefined && <span>Conf: {Math.round(mStatus.confidence * 100)}%</span>}
                    {mStatus?.result && <span>{mStatus.result}</span>}
                  </div>
                </div>
              );
            })}
          </PanelCard>

          <PanelCard title="Decision Context">
            <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Socket</span><span className={status?.decision?.socket === 'Present' ? 'text-success' : 'text-danger'}>{status?.decision?.socket ?? '-'}</span></div>
            <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Hand</span><span className={status?.decision?.hand === 'Present' ? 'text-warning' : 'text-success'}>{status?.decision?.hand ?? '-'}</span></div>
            <div className="d-flex justify-content-between mb-2"><span className="text-secondary">Tubes</span><span>{Object.values(status?.decision?.tubes || {}).filter(v => v === 'Present').length > 0 ? 'Detected' : 'Absent'}</span></div>
            <div className="d-flex flex-column text-secondary" style={{fontSize: '0.7rem'}}>
              <span>Seq: {status?.decision?.sequence?.join(' > ') || 'None'}</span>
            </div>
          </PanelCard>

          <PanelCard title="Performance">
            <div className="row mb-2">
              <div className="col-6 d-flex flex-column"><span className="text-secondary" style={{fontSize:'0.65rem'}}>GPU</span><span className="fw-bold text-info">{status?.perf?.gpu?.gpu_total_gb ? Math.round(status.perf.gpu.gpu_allocated_gb / status.perf.gpu.gpu_total_gb * 100) : 0}%</span></div>
              <div className="col-6 d-flex flex-column"><span className="text-secondary" style={{fontSize:'0.65rem'}}>CPU</span><span className="fw-bold text-info">{status?.perf?.cpu ?? 0}%</span></div>
            </div>
            <div className="row mb-2">
              <div className="col-6 d-flex flex-column"><span className="text-secondary" style={{fontSize:'0.65rem'}}>FPS</span><span className="fw-bold text-success">{status?.perf?.fps ?? 0}</span></div>
              <div className="col-6 d-flex flex-column"><span className="text-secondary" style={{fontSize:'0.65rem'}}>FRAME TIME</span><span className="fw-bold">{status?.perf?.frame_time_ms ?? 0} ms</span></div>
            </div>
            <div className="d-flex justify-content-between mb-1" style={{fontSize: '0.7rem'}}><span className="text-secondary">Hand Ignored Frames</span><span>{status?.frame_stats?.hand_ignored ?? 0}</span></div>
            <div className="d-flex justify-content-between mb-1" style={{fontSize: '0.7rem'}}><span className="text-secondary">Socket Lost Aborts</span><span>{status?.frame_stats?.socket_lost ?? 0}</span></div>
            <div className="d-flex justify-content-between" style={{fontSize: '0.7rem'}}><span className="text-secondary">Model 2 Skips</span><span>{status?.frame_stats?.m2_skipped ?? 0}</span></div>
          </PanelCard>

        </div>
      </div>
    </motion.div>
  );
};

export default LiveInferenceState;
