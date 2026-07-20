import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { InspectionStatus, TubeLabel } from '@/types/inference';

interface LiveInferenceStateProps {
  videoFile?: File;
  status?: InspectionStatus | null;
  hasStatus?: boolean;
  lastLog?: string;
  elapsedSeconds?: number;
  currentFrame?: number;
  cycle?: number;
  videoRunId?: number | null;
}

const TUBE_ROWS: { key: TubeLabel; name: string; color: string }[] = [
  { key: 'Yel', name: 'tube_blue', color: '#f2c94c' },
  { key: 'Blu', name: 'mid-tube', color: '#2d9bf0' },
  { key: 'Pnk', name: 'end-tube', color: '#e066c7' },
];

const STATE_STYLE: Record<string, { fg: string; label: string }> = {
  IDLE: { fg: '#8a8f98', label: 'IDLE' },
  WARMUP: { fg: '#e0b23c', label: 'WARMUP' },
  INSPECT: { fg: '#8a8f98', label: 'INSPECTING' },
  NORMAL: { fg: '#3ecf6e', label: 'PASS' },
  ANOMALY: { fg: '#e5484d', label: 'ANOMALY' },
  PARTIAL: { fg: '#2d9bf0', label: 'PARTIAL' },
  HAND: { fg: '#e0b23c', label: 'HAND IN ROI' },
};

const ORDER_STYLE: Record<string, { fg: string; label: string }> = {
  OK: { fg: '#3ecf6e', label: 'ORDER  [OK]  NORMAL' },
  ANOMALY: { fg: '#e5484d', label: 'ORDER  [!!]  ANOMALY' },
  PARTIAL: { fg: '#2d9bf0', label: 'ORDER  [??]  PARTIAL' },
  'N/A': { fg: '#8a8f98', label: 'ORDER  ---  N/A' },
};

export const LiveInferenceState: React.FC<LiveInferenceStateProps> = ({
  videoFile,
  status,
  hasStatus = status != null,
  lastLog,
  elapsedSeconds = 0,
  videoRunId,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const blobUrlRef = useRef<string | null>(null);
  
  // Track whether the video element has received enough data to display a frame
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [useMjpegFallback, setUseMjpegFallback] = useState(false);
  
  const isUnsupported = videoFile && (
    videoFile.name.toLowerCase().endsWith('.avi') || 
    videoFile.name.toLowerCase().endsWith('.mkv') || 
    videoFile.name.toLowerCase().endsWith('.wmv')
  );

  const apiBase = (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) || 'http://localhost:8000';
  const mjpegUrl = videoRunId ? `${apiBase}/video-runs/${videoRunId}/stream-preview` : null;

  useEffect(() => {
    if (isUnsupported) {
      setUseMjpegFallback(true);
      setVideoReady(true);
      return;
    }
  }, [isUnsupported]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    if (!videoFile) {
      setVideoReady(false);
      setVideoError('No video file provided.');
      return;
    }

    if (useMjpegFallback) {
      return;
    }

    setVideoError(null);

    // Revoke any previous object URL to avoid memory leaks
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
    }

    const url = URL.createObjectURL(videoFile);
    blobUrlRef.current = url;

    const handleCanPlay = () => {
      setVideoReady(true);
      setVideoError(null);
      vid.play().catch(() => {
        // Autoplay blocked; user can tap to play
      });
    };

    const handleError = () => {
      // If native playback fails, attempt MJPEG fallback
      if (mjpegUrl) {
        console.warn('Native video playback failed. Falling back to MJPEG stream.');
        setUseMjpegFallback(true);
        setVideoReady(true);
      } else {
        setVideoReady(false);
        setVideoError('Browser could not load this video for preview.');
      }
    };

    vid.addEventListener('canplay', handleCanPlay);
    vid.addEventListener('error', handleError);

    vid.src = url;
    vid.load();

    return () => {
      vid.removeEventListener('canplay', handleCanPlay);
      vid.removeEventListener('error', handleError);
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setVideoReady(false);
      setVideoError(null);
    };
  }, [videoFile, useMjpegFallback, mjpegUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  const formatElapsed = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const stateStyle = STATE_STYLE[status?.state ?? 'IDLE'] ?? STATE_STYLE.IDLE;
  const orderStyle = ORDER_STYLE[status?.order_status ?? 'N/A'] ?? ORDER_STYLE['N/A'];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="position-relative d-flex justify-content-center align-items-center bg-black rounded-3 overflow-hidden"
      style={{ flex: 1, minHeight: '340px' }}
    >
      {/* For unsupported formats, use MJPEG backend stream. Else native video tag */}
      {useMjpegFallback && mjpegUrl ? (
         <img 
           src={mjpegUrl} 
           style={{
             width: '100%',
             height: '100%',
             objectFit: 'cover',
             position: 'absolute',
             top: 0,
             left: 0,
           }} 
           alt="Live Stream Preview"
         />
      ) : (
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            position: 'absolute',
            top: 0,
            left: 0,
            display: videoReady ? 'block' : 'none',
          }}
          onClick={(e) => {
            // Tap to play if browser blocked autoplay
            const v = e.currentTarget;
            if (v.paused) v.play().catch(() => {});
          }}
        />
      )}

      {/* Loading / waiting overlay — shown until video can play */}
      {!videoReady && !useMjpegFallback && (
        <div
          className="position-absolute w-100 h-100 d-flex flex-column align-items-center justify-content-center gap-2"
          style={{ background: 'radial-gradient(circle, rgba(10,18,35,0.95) 0%, rgba(0,0,0,1) 100%)' }}
        >
          {videoError ? (
            <div className="text-secondary small font-monospace text-center px-4">
              <div className="text-warning mb-2" style={{ fontSize: '1.5rem' }}>⚠</div>
              <div>{videoError}</div>
            </div>
          ) : videoFile ? (
            <>
              <div className="spinner-border spinner-border-sm text-primary" role="status" />
              <div className="text-secondary small font-monospace">Buffering video preview…</div>
            </>
          ) : (
            <div className="text-secondary small font-monospace text-center px-4">
              <div className="spinner-border spinner-border-sm text-secondary mb-2" role="status" />
              <div>Video file not available — check upload flow.</div>
            </div>
          )}
        </div>
      )}


      {/* LIVE badge */}
      <div
        className="position-absolute py-1 px-2 rounded-pill d-flex align-items-center gap-2"
        style={{
          top: '12px',
          right: '12px',
          zIndex: 3,
          backgroundColor: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(4px)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <span
          className="rounded-circle"
          style={{
            width: '8px',
            height: '8px',
            display: 'inline-block',
            backgroundColor: hasStatus ? '#3ecf6e' : '#e0b23c',
          }}
        />
        <span
          className="font-monospace small font-weight-bold"
          style={{ letterSpacing: '0.05rem', color: hasStatus ? '#3ecf6e' : '#e0b23c' }}
        >
          {hasStatus ? 'LIVE' : 'STARTING'}
        </span>
      </div>

      {!hasStatus && (
        <div
          className="position-absolute d-flex flex-column align-items-center justify-content-center gap-2 text-center"
          style={{
            top: '64px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 4,
            backgroundColor: 'rgba(10,10,10,0.85)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '10px',
            padding: '14px 22px',
            maxWidth: '320px',
          }}
        >
          <div className="spinner-border spinner-border-sm text-warning" role="status" />
          <div className="text-secondary small font-monospace">
            Model is loading / warming up — HUD will populate on the first
            real status update.
          </div>
        </div>
      )}

      {/* Top production status bar: CYCLE # / STATUS / PASSED / FAILED */}
      <div
        className="position-absolute d-flex align-items-center gap-3 px-3 py-2 rounded-2 font-monospace"
        style={{
          top: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 3,
          backgroundColor: 'rgba(10,10,10,0.85)',
          border: `1px solid ${stateStyle.fg}55`,
          fontSize: '0.8rem',
          opacity: hasStatus ? 1 : 0.35,
        }}
      >
        <span className="text-white fw-bold">
          CYCLE #{status ? String(status.cycle_no).padStart(3, '0') : '---'}
        </span>
        <span style={{ color: stateStyle.fg, fontWeight: 700 }}>STATUS: {stateStyle.label}</span>
        <span style={{ color: '#3ecf6e', fontWeight: 700 }}>PASSED: {status?.passed ?? 0}</span>
        <span style={{ color: '#e5484d', fontWeight: 700 }}>FAILED: {status?.failed ?? 0}</span>
      </div>

      {/* Right panel: INSPECTION STATUS */}
      <div
        className="position-absolute rounded-2 px-3 py-2 font-monospace"
        style={{
          top: '64px',
          right: '12px',
          zIndex: 3,
          minWidth: '230px',
          backgroundColor: 'rgba(14,14,14,0.85)',
          border: '1px solid rgba(255,255,255,0.12)',
          fontSize: '0.78rem',
          opacity: hasStatus ? 1 : 0.35,
        }}
      >
        <div className="text-secondary mb-2" style={{ letterSpacing: '0.05rem' }}>INSPECTION STATUS</div>

        <div className="d-flex align-items-center gap-2 mb-2">
          <span
            className="rounded-circle"
            style={{ width: 8, height: 8, backgroundColor: status?.hand_in_roi ? '#e0b23c' : '#555' }}
          />
          <span style={{ color: status?.hand_in_roi ? '#e0b23c' : '#666' }}>
            HAND&nbsp;&nbsp;&nbsp;{status?.hand_in_roi ? 'IN ROI' : 'CLEAR'}
          </span>
        </div>

        <div className="d-flex align-items-center gap-2 mb-2">
          <span
            className="rounded-circle"
            style={{ width: 8, height: 8, backgroundColor: status?.socket_present ? '#3ecf6e' : '#e5484d' }}
          />
          <span style={{ color: status?.socket_present ? '#3ecf6e' : '#e5484d' }}>
            SOCKET&nbsp;&nbsp;{status?.socket_present ? 'PRESENT' : 'ABSENT'}
          </span>
        </div>

        <hr className="my-2" style={{ borderColor: 'rgba(255,255,255,0.1)' }} />

        {TUBE_ROWS.map(({ key, name, color }) => {
          const present = status?.hand_in_roi
            ? null
            : status?.tubes?.[key] === 'Present';
          const label = status?.hand_in_roi ? 'PAUSED' : present ? 'PRESENT' : 'ABSENT';
          return (
            <div key={key} className="d-flex align-items-center gap-2 mb-1">
              <span
                className="rounded-circle"
                style={{ width: 8, height: 8, backgroundColor: present ? color : '#444' }}
              />
              <span style={{ color: present ? '#c9f7d6' : '#666' }}>
                {name}&nbsp;&nbsp;{label}
              </span>
            </div>
          );
        })}

        <hr className="my-2" style={{ borderColor: 'rgba(255,255,255,0.1)' }} />

        <div className="text-secondary mb-2">
          SEQ&nbsp; {status && status.sequence.length > 0 ? status.sequence.join(' > ') : '-'}
        </div>

        <div style={{ color: orderStyle.fg, fontWeight: 700 }}>{orderStyle.label}</div>
      </div>

      {/* Bottom stats bar */}
      <div
        className="position-absolute w-100 px-3 py-2 d-flex flex-wrap align-items-center justify-content-between gap-3 text-white"
        style={{
          bottom: 0,
          left: 0,
          zIndex: 3,
          backgroundColor: 'rgba(10,10,10,0.85)',
          backdropFilter: 'blur(8px)',
          borderTop: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div className="d-flex align-items-center gap-4 font-monospace small" style={{ opacity: hasStatus ? 1 : 0.35 }}>
          <div>
            <span className="text-muted mr-1">FPS</span>{' '}
            <span className="text-success font-weight-bold">{status?.fps ?? 0}</span>
          </div>
          <div>
            <span className="text-muted mr-1">FRAME</span>{' '}
            <span className="font-weight-bold">{status?.frame ?? 0}</span>
          </div>
          <div>
            <span className="text-muted mr-1">LIVE INFER</span>{' '}
            <span className="text-primary font-weight-bold">{status?.infer_frames ?? 0}f</span>
          </div>
          <div>
            <span className="text-muted mr-1">SEQ STABLE</span>{' '}
            <span className="font-weight-bold">
              {status?.seq_stable ?? 0}/{status?.seq_stable_min ?? '-'}
            </span>
          </div>
          <div className="d-none d-sm-block text-truncate" style={{ maxWidth: '200px' }}>
            <span className="text-muted mr-1">STATUS</span>{' '}
            <span className="text-info">{lastLog || 'Running inference...'}</span>
          </div>
        </div>
        <div className="font-monospace small">
          <span className="text-muted mr-1">ELAPSED</span>{' '}
          <span className="font-weight-bold">{formatElapsed(elapsedSeconds)}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default LiveInferenceState;
