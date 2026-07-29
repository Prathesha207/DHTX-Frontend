import React from 'react';
import { InferenceLiveState, VideoRunResponse } from '@/types/inference';

interface LiveTerminalProgressProps {
  live: InferenceLiveState;
  batchId: number | null;
  video: VideoRunResponse | null;
  batchVideos: VideoRunResponse[];
  elapsedSeconds: number;
}

export const LiveTerminalProgress: React.FC<LiveTerminalProgressProps> = ({ live, batchId, video, batchVideos, elapsedSeconds }) => {
  if (!live.hasStatus && !live.currentFrame) return null;

  const formatTime = (sec: number) => {
    if (sec < 0 || isNaN(sec)) return "00:00:00";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const totalFrames = video?.total_frames || 0;
  const currentFrame = live.status?.frame_stats?.frames_read ?? live.currentFrame ?? 0;
  const fps = live.fps ?? live.status?.perf?.fps ?? 0;
  
  const displayElapsed = live.elapsed_seconds !== undefined && live.elapsed_seconds > 0 ? live.elapsed_seconds : elapsedSeconds;

  const etaVal = live.eta_seconds ?? live.status?.perf?.eta_s;
  let etaSecs = 0;
  if (etaVal !== undefined && etaVal >= 0) {
    etaSecs = Math.floor(etaVal);
  } else if (fps > 0 && totalFrames > currentFrame) {
    etaSecs = Math.floor((totalFrames - currentFrame) / fps);
  }

  let videoIndex = 1;
  if (video) {
    const idx = batchVideos.findIndex(v => v.id === video.id);
    if (idx >= 0) videoIndex = idx + 1;
  }

  const statusStr = live.status?.state === 'IDLE' ? 'Idle' 
    : live.status?.state === 'WARMUP' ? 'Warmup'
    : 'Running';

  const pct = totalFrames > 0 ? ((currentFrame / totalFrames) * 100).toFixed(1) : "0.0";

  return (
    <div className="log-entry mt-2 pt-2 border-top border-dark" style={{ borderTopStyle: 'dashed' }}>
      <span className="log-msg text-info " style={{ whiteSpace: 'nowrap' }}>
        Batch {batchId || '---'} | Video {videoIndex}/{Math.max(batchVideos.length, 1)} | Current: {video?.input_filename || '---'} | Frame: {currentFrame}/{totalFrames} ({pct}%) | FPS: {fps.toFixed(1)} | Cycle: {live.status?.cycle_stats?.cycle ?? 0} | Elapsed: {formatTime(displayElapsed)} | ETA: {formatTime(etaSecs)} | Status: {statusStr}
      </span>
    </div>
  );
};
export default LiveTerminalProgress;
