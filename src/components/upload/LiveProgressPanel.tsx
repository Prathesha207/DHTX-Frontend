import React from 'react';
import { InferenceLiveState, VideoRunResponse } from '@/types/inference';

interface LiveProgressPanelProps {
  live: InferenceLiveState;
  batchId: number | null;
  video: VideoRunResponse | null;
  batchVideos: VideoRunResponse[];
  elapsedSeconds: number;
}

export const LiveProgressPanel: React.FC<LiveProgressPanelProps> = ({ live, batchId, video, batchVideos, elapsedSeconds }) => {
  const formatTime = (sec: number) => {
    if (sec < 0 || isNaN(sec)) return "00:00:00";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const totalFrames = video?.total_frames || 0;
  const currentFrame = live.status?.frame_stats?.frames_read ?? live.currentFrame ?? 0;
  const fps = live.status?.perf?.fps ?? 0;
  
  let etaSecs = 0;
  if (fps > 0 && totalFrames > currentFrame) {
    etaSecs = Math.floor((totalFrames - currentFrame) / fps);
  }

  // Try to determine index
  let videoIndex = 1;
  if (video) {
    const idx = batchVideos.findIndex(v => v.id === video.id);
    if (idx >= 0) videoIndex = idx + 1;
  }

  const statusStr = live.status?.state === 'IDLE' ? 'Idle' 
    : live.status?.state === 'WARMUP' ? 'Warmup'
    : 'Running';

  return (
    <div className="card">
      <div className="card-body p-3 font-monospace small">
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">Batch:</span>
          <span className="fw-bold">{batchId || '---'}</span>
        </div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">Video:</span>
          <span className="fw-bold">{videoIndex} / {Math.max(batchVideos.length, 1)}</span>
        </div>
        <div className="d-flex flex-column mb-2">
          <span className="text-secondary mb-1">Current Video:</span>
          <span className="fw-bold text-truncate text-primary" title={video?.input_filename}>
            {video?.input_filename || '---'}
          </span>
        </div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">Frame:</span>
          <span className="fw-bold">{currentFrame} / {totalFrames}</span>
        </div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">Progress:</span>
          <span className="fw-bold">{Math.round(live.progress)}%</span>
        </div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">FPS:</span>
          <span className="fw-bold text-success">{fps.toFixed(1)}</span>
        </div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">Cycle:</span>
          <span className="fw-bold text-info">{live.status?.cycle_stats?.cycle ?? 0}</span>
        </div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">Elapsed:</span>
          <span className="fw-bold">{formatTime(elapsedSeconds)}</span>
        </div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-secondary">ETA:</span>
          <span className="fw-bold">{formatTime(etaSecs)}</span>
        </div>
        <div className="d-flex justify-content-between mb-0">
          <span className="text-secondary">Status:</span>
          <span className="fw-bold text-warning">{statusStr}</span>
        </div>
      </div>
    </div>
  );
};
export default LiveProgressPanel;
