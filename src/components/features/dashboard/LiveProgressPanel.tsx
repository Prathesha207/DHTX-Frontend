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
  const fps = live.fps ?? live.status?.perf?.fps ?? 0;

  const displayElapsed = live.elapsed_seconds !== undefined && live.elapsed_seconds > 0 ? live.elapsed_seconds : elapsedSeconds;

  const etaVal = live.eta_seconds ?? live.status?.perf?.eta_s;
  let etaSecs = 0;
  if (etaVal !== undefined && etaVal >= 0) {
    etaSecs = Math.floor(etaVal);
  } else if (fps > 0 && totalFrames > currentFrame) {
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
      <div className="card-header border-bottom-0 pb-1">
        <h3 className="card-title">System Status</h3>
      </div>
      <div className="card-body pt-2">
        <div className="row row-cards">

          {/* Stat 1: Batch / Video */}
          <div className="col-6 col-sm-4">
            <div className="d-flex align-items-center">
              <div className="subheader">Batch / Video</div>
            </div>
            <div className="d-flex align-items-baseline">
              <div className="h2 mb-0 me-2">{batchId || '---'}</div>
              <div className="me-auto">
                <span className="text-secondary d-inline-flex align-items-center lh-1">
                  ({videoIndex}/{Math.max(batchVideos.length, 1)})
                </span>
              </div>
            </div>
          </div>

          {/* Stat 2: Progress / Frame */}
          <div className="col-6 col-sm-4">
            <div className="d-flex align-items-center">
              <div className="subheader">Progress</div>
            </div>
            <div className="d-flex align-items-baseline">
              <div className="h2 mb-0 me-2">{Math.round(live.progress)}%</div>
              <div className="me-auto">
                <span className="text-secondary d-inline-flex align-items-center lh-1">
                  {currentFrame}/{totalFrames}
                </span>
              </div>
            </div>
          </div>

          {/* Stat 3: FPS */}
          <div className="col-6 col-sm-4">
            <div className="d-flex align-items-center">
              <div className="subheader">Speed</div>
            </div>
            <div className="d-flex align-items-baseline">
              <div className="h2 mb-0 me-2 text-success">{fps.toFixed(1)}</div>
              <div className="me-auto">
                <span className="text-secondary d-inline-flex align-items-center lh-1">
                  FPS
                </span>
              </div>
            </div>
          </div>

          {/* Stat 4: Cycle & Status */}
          <div className="col-6 col-sm-4">
            <div className="d-flex align-items-center">
              <div className="subheader">Current Cycle</div>
            </div>
            <div className="d-flex align-items-baseline">
              <div className="h2 mb-0 me-2 text-info">#{live.status?.cycle_stats?.cycle ?? 0}</div>
              <div className="me-auto">
                <span className="text-warning fw-medium d-inline-flex align-items-center lh-1">
                  {statusStr}
                </span>
              </div>
            </div>
          </div>

          {/* Stat 5: Elapsed */}
          <div className="col-6 col-sm-4">
            <div className="d-flex align-items-center">
              <div className="subheader">Elapsed</div>
            </div>
            <div className="d-flex align-items-baseline">
              <div className="h2 mb-0 me-2">{formatTime(displayElapsed)}</div>
            </div>
          </div>

          {/* Stat 6: ETA */}
          <div className="col-6 col-sm-4">
            <div className="d-flex align-items-center">
              <div className="subheader">Est. Remaining</div>
            </div>
            <div className="d-flex align-items-baseline">
              <div className="h2 mb-0 me-2">{formatTime(etaSecs)}</div>
            </div>
          </div>

        </div>

        {/* Current File */}
        <div className="mt-4 pt-3 border-top">
          <div className="subheader mb-1">Current File</div>
          <div className="text-truncate text-primary fw-medium" title={video?.input_filename}>
            <svg xmlns="http://www.w3.org/2000/svg" className="icon icon-tabler icon-tabler-file-video me-2 text-secondary" width="20" height="20" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path stroke="none" d="M0 0h24v24H0z" fill="none"></path>
              <path d="M14 3v4a1 1 0 0 0 1 1h4"></path>
              <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"></path>
              <path d="M9 12l6 -3l-3 -3z" transform="rotate(90 12 11)"></path>
            </svg>
            {video?.input_filename || '---'}
          </div>
        </div>
      </div>
    </div>
  );
};
export default LiveProgressPanel;
