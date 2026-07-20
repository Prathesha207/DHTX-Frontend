import React from 'react';
import { motion } from 'framer-motion';
import { VideoRunResponse } from '@/types/inference';
import { excelReportUrl, outputVideoUrl } from '@/services/videoService';

interface BatchResultsListProps {
  videos: VideoRunResponse[];
  elapsedSeconds: number;
  onReset: () => void;
}

export const BatchResultsList: React.FC<BatchResultsListProps> = ({ videos, elapsedSeconds, onReset }) => {
  const completed = videos.filter((v) => v.status === 'completed').length;
  const failed = videos.filter((v) => v.status === 'failed').length;

  const formatElapsed = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs}s`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column w-100 py-3"
    >
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h3 className="m-0" style={{ fontWeight: 600 }}>Batch Complete</h3>
          <div className="text-secondary small">
            {completed} completed · {failed} failed · {formatElapsed(elapsedSeconds)} total
          </div>
        </div>
        <button type="button" className="btn btn-outline-secondary rounded-3" onClick={onReset}>
          Run Another Batch
        </button>
      </div>

      <div className="card">
        <div className="list-group list-group-flush">
          {videos.map((v) => (
            <div key={v.id} className="list-group-item py-2 px-3 d-flex align-items-center justify-content-between">
              <div className="text-truncate me-3" style={{ maxWidth: '40%' }} title={v.input_filename}>
                <div className="text-truncate font-weight-medium">{v.input_filename}</div>
                {v.status === 'failed' && v.error_message && (
                  <div className="text-danger small text-truncate">{v.error_message}</div>
                )}
              </div>

              <div className="d-flex align-items-center gap-2">
                {v.status === 'completed' && <span className="badge bg-success-lt">Completed</span>}
                {v.status === 'failed' && <span className="badge bg-danger-lt">Failed</span>}
                {v.status !== 'completed' && v.status !== 'failed' && (
                  <span className="badge bg-secondary-lt">{v.status}</span>
                )}

                {v.output_video_path && (
                  <a
                    href={outputVideoUrl(v.output_video_path)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-primary"
                  >
                    View Video
                  </a>
                )}

                {v.excel_report_path ? (
                  <a href={excelReportUrl(v.id)} download className="btn btn-sm btn-primary">
                    Download .xlsx
                  </a>
                ) : (
                  <button type="button" className="btn btn-sm btn-primary" disabled>
                    No Report
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default BatchResultsList;
