import React from 'react';
import { VideoRunResponse } from '@/types/inference';

interface BatchProgressHeaderProps {
  videos: VideoRunResponse[];
  currentVideo: VideoRunResponse | null;
}

export const BatchProgressHeader: React.FC<BatchProgressHeaderProps> = ({ videos, currentVideo }) => {
  const total = videos.length;
  const completed = videos.filter(v => v.status === 'completed' || v.status === 'failed').length;
  const remaining = total - completed;
  const percent = total > 0 ? (completed / total) * 100 : 0;

  const currentName = currentVideo?.input_filename || 'Waiting for next video...';

  return (
    <div className="card">
      <div className="card-body py-3">
        <div className="row align-items-center">
          <div className="col-12 col-md-3 mb-2 mb-md-0 border-md-end border-dark">
            <div className="text-secondary small font-monospace text-uppercase tracking-wide mb-1" style={{ letterSpacing: '0.05rem' }}>
              Batch Progress
            </div>
            <div className="font-weight-bold" style={{ fontSize: '1.1rem' }}>
              {completed} / {total} <span className="text-muted fw-normal" style={{ fontSize: '0.9rem' }}>Completed</span>
            </div>
          </div>

          <div className="col-12 col-md-4 mb-2 mb-md-0 border-md-end border-dark ps-md-4">
            <div className="text-secondary small font-monospace text-uppercase tracking-wide mb-1" style={{ letterSpacing: '0.05rem' }}>
              Currently Processing
            </div>
            <div className="font-weight-bold text-primary text-truncate" title={currentName}>
              {currentName}
            </div>
          </div>

          <div className="col-12 col-md-5 ps-md-4">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <div className="text-secondary small font-monospace text-uppercase tracking-wide" style={{ letterSpacing: '0.05rem' }}>
                Overall Progress
              </div>
              <div className="text-secondary small font-monospace">
                {Math.round(percent)}% ({remaining} left)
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
