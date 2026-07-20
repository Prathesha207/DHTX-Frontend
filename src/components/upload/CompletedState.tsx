import React from 'react';
import { motion } from 'framer-motion';
import Icon from '../ui/Icon';
import { CycleResponse } from '../../types/inference';
import { excelReportUrl } from '../../services/videoService';

interface CompletedStateProps {
  cycles: CycleResponse[];
  outputVideoUrl: string | null;
  elapsedSeconds: number;
  videoRunId: number | null;
  reportAvailable: boolean;
  onReset: () => void;
}

export const CompletedState: React.FC<CompletedStateProps> = ({
  cycles,
  outputVideoUrl,
  elapsedSeconds,
  videoRunId,
  reportAvailable,
  onReset,
}) => {
  
  const normalCount = cycles.filter(c => c.final_verdict === 'NORMAL').length;
  const anomalyCount = cycles.filter(c => c.final_verdict === 'ANOMALY').length;
  const passed = anomalyCount === 0;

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
      className="d-flex flex-column align-items-center py-4 w-100 h-100"
    >
      <div className="row w-100 h-100">
        
        {/* Left Side: Result Video */}
        <div className="col-12 col-md-7 d-flex align-items-center justify-content-center p-3">
          {outputVideoUrl ? (
             <div className="rounded-3 overflow-hidden shadow-sm border border-secondary" style={{ width: '100%', maxHeight: '400px', backgroundColor: '#000' }}>
               <video 
                  src={outputVideoUrl} 
                  controls 
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
               />
             </div>
          ) : (
             <div className="rounded-3 bg-light d-flex align-items-center justify-content-center" style={{ width: '100%', height: '300px' }}>
                <span className="text-muted">Processed video unavailable</span>
             </div>
          )}
        </div>

        {/* Right Side: Metrics */}
        <div className="col-12 col-md-5 d-flex flex-column justify-content-center p-3">
          
          <div className="d-flex align-items-center mb-3">
            <div className={`me-3 d-flex align-items-center justify-content-center rounded-circle ${passed ? 'bg-success-lt' : 'bg-danger-lt'}`} style={{ width: '48px', height: '48px' }}>
              <Icon name={passed ? 'check' : 'alert-triangle'} size={24} className={passed ? 'text-success' : 'text-danger'} stroke={2.5} />
            </div>
            <div>
              <h3 className="m-0" style={{ fontWeight: 600 }}>Inference Complete</h3>
              <div className={passed ? 'text-success font-weight-bold' : 'text-danger font-weight-bold'}>
                {passed ? 'PASSED' : 'ANOMALY DETECTED'}
              </div>
            </div>
          </div>

          <div className="card w-100 p-3 bg-light-lt mb-4" style={{ border: '1px dashed var(--tblr-border-color)' }}>
            <div className="row g-3">
              <div className="col-6">
                <div className="text-secondary small">Total Cycles</div>
                <div className="h3 font-weight-bold m-0">{cycles.length}</div>
              </div>
              <div className="col-6">
                <div className="text-secondary small">Processing Time</div>
                <div className="h3 font-weight-bold m-0">{formatElapsed(elapsedSeconds)}</div>
              </div>
              <div className="col-6">
                <div className="text-secondary small">Normal Cycles</div>
                <div className="h3 font-weight-bold text-success m-0">{normalCount}</div>
              </div>
              <div className="col-6">
                <div className="text-secondary small">Anomalies</div>
                <div className="h3 font-weight-bold text-danger m-0">{anomalyCount}</div>
              </div>
            </div>
          </div>

          <div className="d-flex flex-column gap-2 w-100">
            {videoRunId && reportAvailable ? (
              <a
                href={excelReportUrl(videoRunId)}
                download
                className="btn btn-primary w-100 rounded-3"
              >
                Download Report (.xlsx)
              </a>
            ) : (
              <button
                type="button"
                className="btn btn-primary w-100 rounded-3"
                disabled
                title="inspection_log.xlsx was not found for this run"
              >
                Report Unavailable
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline-secondary w-100 rounded-3"
              onClick={onReset}
            >
              Run Another Video
            </button>
          </div>
          
        </div>
      </div>
    </motion.div>
  );
};

export default CompletedState;
