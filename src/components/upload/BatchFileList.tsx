import React from 'react';
import { InspectionStatus, VideoRunResponse } from '@/types/inference';

interface BatchFileListProps {
  batchId?: number | null;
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
  batchId,
  videos,
  statusByVideo,
  progressByVideo,
}) => {
  const total = videos.length;
  const completed = videos.filter(v => v.status === 'completed').length;
  const failed = videos.filter(v => v.status === 'failed').length;
  const pending = videos.filter(v => v.status === 'queued' || v.status === 'pending').length;
  const runningIndex = videos.findIndex(v => v.status === 'running');
  const runningDisplay = runningIndex >= 0 ? `${runningIndex + 1} / ${total}` : '-';

  return (
    <div className="card w-100" style={{ flex: 1 }}>
      <div className="card-header py-3 d-flex flex-column align-items-start border-bottom-0 pb-0">
        <h3 className="card-title m-0 mb-3">Batch {batchId ? `#${batchId}` : 'Progress'}</h3>
        
        <div className="d-flex w-100 justify-content-between text-center gap-2 mb-3">
            <div className="bg-light rounded p-2 flex-fill border">
                <div className="text-secondary small fw-bold text-uppercase">Total</div>
                <div className="fs-3 fw-bold">{total}</div>
            </div>
            <div className="bg-light rounded p-2 flex-fill border">
                <div className="text-secondary small fw-bold text-uppercase">Running</div>
                <div className="fs-3 fw-bold text-primary">{runningDisplay}</div>
            </div>
            <div className="bg-light rounded p-2 flex-fill border">
                <div className="text-secondary small fw-bold text-uppercase">Pending</div>
                <div className="fs-3 fw-bold text-secondary">{pending}</div>
            </div>
            <div className="bg-light rounded p-2 flex-fill border">
                <div className="text-secondary small fw-bold text-uppercase">Completed</div>
                <div className="fs-3 fw-bold text-success">{completed}</div>
            </div>
            <div className="bg-light rounded p-2 flex-fill border">
                <div className="text-secondary small fw-bold text-uppercase">Failed</div>
                <div className="fs-3 fw-bold text-danger">{failed}</div>
            </div>
        </div>
      </div>
      <div className="list-group list-group-flush border-top" style={{ maxHeight: '420px', overflowY: 'auto' }}>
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
                  {(v.status === 'queued' || v.status === 'pending') && <span className="badge bg-secondary-lt">Pending</span>}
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
                    ? `frame ${live.frame_stats?.frames_read ?? 0} · cycle #${String(live.cycle_stats?.cycle ?? 0).padStart(3, '0')} · ${live.perf?.fps ?? 0} fps`
                    : (v.status === 'queued' || v.status === 'pending')
                      ? 'pending'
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
