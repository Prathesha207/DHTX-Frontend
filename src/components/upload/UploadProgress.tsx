import React from 'react';
import { getAsciiProgressBar } from '../../utils/fileValidation';

interface UploadProgressProps {
  status: 'idle' | 'uploading' | 'success' | 'error';
  progress: number;
  errorMsg?: string | null;
  batchId?: string | null;
  videoRunIds?: string[] | null;
}

export const UploadProgress: React.FC<UploadProgressProps> = ({
  status,
  progress,
  errorMsg,
  batchId,
  videoRunIds,
}) => {
  if (status === 'idle') return null;

  return (
    <div className="mt-3">
      {status === 'uploading' && (
        <div className="card bg-primary-lt p-3 text-center border-primary">
          <div className="font-weight-medium mb-1">Uploading...</div>
          <div className="h2 font-weight-bold mb-2">{progress}%</div>
          <div className="font-monospace text-primary mb-2" style={{ fontSize: '1.25rem', letterSpacing: '0.1rem' }}>
            {getAsciiProgressBar(progress)}
          </div>
          <div className="progress progress-sm" style={{ height: '4px' }}>
            <div className="progress-bar bg-primary" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {status === 'success' && (
        <div className="alert alert-success" role="alert">
          <div className="d-flex">
            <div>
              {/* Check SVG */}
              <svg xmlns="http://www.w3.org/2000/svg" className="icon alert-icon" width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l5 5l10 -10" /></svg>
            </div>
            <div>
              <h4 className="alert-title">Upload Complete</h4>
              <div className="text-secondary small mt-1">
                {batchId && (
                  <div className="mb-1">
                    <strong>Batch ID:</strong> <span className="font-monospace">{batchId}</span>
                  </div>
                )}
                {videoRunIds && videoRunIds.length > 0 && (
                  <div>
                    <strong>Videos Enqueued:</strong> {videoRunIds.length} run(s)
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="alert alert-danger" role="alert">
          <div className="d-flex">
            <div>
              {/* Alert Circle SVG */}
              <svg xmlns="http://www.w3.org/2000/svg" className="icon alert-icon" width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" /><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
            </div>
            <div>
              <h4 className="alert-title">Upload Failed</h4>
              <div className="text-secondary small mt-1">
                {errorMsg || 'An unknown network error occurred.'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadProgress;
