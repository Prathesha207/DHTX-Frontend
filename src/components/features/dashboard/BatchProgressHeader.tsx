import React from 'react';
import { VideoRunResponse } from '@/types/inference';

interface BatchProgressHeaderProps {
  videos: VideoRunResponse[];
  currentVideo: VideoRunResponse | null;
  currentProgress?: number;
}

export const BatchProgressHeader: React.FC<BatchProgressHeaderProps> = ({ videos, currentVideo, currentProgress = 0 }) => {
  const total = videos.length;
  const completed = videos.filter(v => v.status === 'completed').length;
  const failed = videos.filter(v => v.status === 'failed').length;
  const pending = videos.filter(v => v.status === 'queued').length;
  
  const runningIndex = videos.findIndex(v => v.status === 'running') + 1;
  const runningDisplay = runningIndex > 0 ? `${runningIndex} / ${total}` : '-';

  const activeProgFraction = (currentVideo && currentVideo.status !== 'completed' && currentVideo.status !== 'failed') ? (currentProgress / 100) : 0;
  const percent = total > 0 ? Math.min(100, ((completed + failed + activeProgFraction) / total) * 100) : 0;
  const currentName = currentVideo?.input_filename || 'Waiting for next video...';
  const batchId = videos.length > 0 ? videos[0].batch_id : '-';

  return (
    <div className="card">
      <div className="card-body py-3">
        <div className="row align-items-center">
          <div className="col-12 col-md-5 mb-2 mb-md-0 border-md-end border-dark">
            <div className="d-flex justify-content-between text-secondary small  mb-2 text-uppercase tracking-wide" style={{ letterSpacing: '0.05rem' }}>
              <span>Batch: <span className="text-white fw-bold">{batchId}</span></span>
              <span>Videos: <span className="text-white fw-bold">{total}</span></span>
            </div>
            
            <div className="row g-2 text-center  small mb-2">
              <div className="col-3">
                <div className="text-secondary text-uppercase" style={{ fontSize: '10px' }}>Completed</div>
                <div className="fw-bold text-success">{completed}</div>
              </div>
              <div className="col-3">
                <div className="text-secondary text-uppercase" style={{ fontSize: '10px' }}>Running</div>
                <div className="fw-bold text-primary">{runningDisplay}</div>
              </div>
              <div className="col-3">
                <div className="text-secondary text-uppercase" style={{ fontSize: '10px' }}>Pending</div>
                <div className="fw-bold text-secondary">{pending}</div>
              </div>
              <div className="col-3">
                <div className="text-secondary text-uppercase" style={{ fontSize: '10px' }}>Failed</div>
                <div className="fw-bold text-danger">{failed}</div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4 mb-2 mb-md-0 border-md-end border-dark ps-md-4">
            <div className="text-secondary small  text-uppercase tracking-wide mb-1" style={{ letterSpacing: '0.05rem' }}>
              Current: {currentName}
            </div>
            {currentVideo && (
              <div className="mt-2">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <div className="text-secondary small " style={{ fontSize: '0.75rem' }}>
                    Video Progress
                  </div>
                  <div className="text-secondary small " style={{ fontSize: '0.75rem' }}>
                    {Math.round(currentProgress)}%
                  </div>
                </div>
                <div className="progress progress-sm" style={{ height: '4px', backgroundColor: 'rgba(255,255,255,0.05)' }}>
                  <div
                    className="progress-bar bg-info"
                    style={{ width: `${currentProgress}%`, transition: 'width 0.2s ease' }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="col-12 col-md-3 ps-md-4">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <div className="text-secondary small  text-uppercase tracking-wide" style={{ letterSpacing: '0.05rem' }}>
                Overall
              </div>
              <div className="text-secondary small ">
                {Math.round(percent)}%
              </div>
            </div>
            <div className="progress progress-sm" style={{ height: '8px', backgroundColor: 'rgba(255,255,255,0.05)' }}>
              <div
                className="progress-bar bg-primary"
                style={{ width: `${percent}%`, transition: 'width 0.4s ease' }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BatchProgressHeader;
