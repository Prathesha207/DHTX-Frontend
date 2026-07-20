import React from 'react';
import { InspectionStatus, VideoRunResponse } from '@/types/inference';

interface BatchFileListProps {
  videos: VideoRunResponse[];
  statusByVideo: Record<number, InspectionStatus>;
  progressByVideo: Record<number, { progress: number; current_frame: number }>;
}

const STATE_COLOR: Record<string, string> = {
  IDLE: '#8a8f98',
  WARMUP: '#e0b23c',
  INSPECT: '#8a8f98',
  NORMAL: '#3ecf6e',
  ANOMALY: '#e5484d',
  PARTIAL: '#2d9bf0',
  HAND: '#e0b23c',
};

/**
 * Renders one row per video in the batch, driven entirely by real data:
 * - queued/running/completed/failed comes from VideoRunResponse.status
 * - the live progress bar comes from 'progress' websocket messages
 * - the live state chip (NORMAL/ANOMALY/WARMUP/...) comes from 'status'
 *   websocket messages, once that specific video has emitted one — until
 *   then it just shows "queued" / "waiting for status", not a fake 0%.
 */
export const BatchFileList: React.FC<BatchFileListProps> = ({
  videos,
  statusByVideo,
  progressByVideo,
}) => {
  return (
    <div className="card w-100" style={{ flex: 1 }}>
      <div className="card-header py-2 d-flex justify-content-between align-items-center">
        <h4 className="card-title m-0">Batch Progress</h4>
        <span className="text-secondary small">{videos.length} file(s)</span>
      </div>
      <div className="list-group list-group-flush" style={{ maxHeight: '420px', overflowY: 'auto' }}>
        {videos.map((v) => {
          const live = statusByVideo[v.id];
          const prog = progressByVideo[v.id];
          const pct = v.status === 'completed' ? 100 : prog?.progress ?? v.progress ?? 0;
          const chipColor = live ? STATE_COLOR[live.state] ?? '#8a8f98' : '#8a8f98';

          return (
            <div key={v.id} className="list-group-item py-2 px-3">
              <div className="d-flex align-items-center justify-content-between mb-1">
                <div className="text-truncate me-3 font-weight-medium" style={{ maxWidth: '60%' }} title={v.input_filename}>
                  {v.input_filename}
                </div>
                <div className="d-flex align-items-center gap-2">
                  {v.status === 'running' && (
                    <span
                      className="badge font-monospace"
                      style={{ backgroundColor: `${chipColor}22`, color: chipColor, border: `1px solid ${chipColor}55` }}
                    >
                      {live ? live.state : 'starting...'}
                    </span>
                  )}
                  {v.status === 'completed' && <span className="badge bg-success-lt">Completed</span>}
                  {v.status === 'failed' && <span className="badge bg-danger-lt">Failed</span>}
                  {v.status === 'queued' && <span className="badge bg-secondary-lt">Queued</span>}
                </div>
              </div>

              <div className="progress progress-sm mb-1" style={{ height: '5px' }}>
                <div
                  className={`progress-bar ${v.status === 'failed' ? 'bg-danger' : 'bg-primary'}`}
                  style={{ width: `${Math.max(0, Math.min(100, pct))}%`, transition: 'width 0.3s ease' }}
                />
              </div>

              <div className="d-flex justify-content-between text-secondary small font-monospace">
                <span>
                  {live
                    ? `frame ${live.frame} · cycle #${String(live.cycle_no).padStart(3, '0')} · ${live.fps} fps`
                    : v.status === 'queued'
                      ? 'waiting in queue'
                      : 'waiting for first status update...'}
                </span>
                <span>{Math.round(pct)}%</span>
              </div>

              {v.error_message && (
                <div className="text-danger small mt-1">{v.error_message}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BatchFileList;
