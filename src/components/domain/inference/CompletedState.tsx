import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Icon from '../../ui/Icon';
import { InferenceLiveState, Verdict } from '@/types/inference';
import { getBatchSummary, batchSummaryUrl } from '@/services/videoService';

interface CompletedStateProps {
  live: InferenceLiveState;
  videoRunId: number | null;
  onReset: () => void;
  batchFailed?: boolean;
  batchId?: number | null;
  totalVideos?: number;
}

export const CompletedState: React.FC<CompletedStateProps> = ({
  live,
  videoRunId,
  onReset,
  batchFailed = false,
  batchId,
  totalVideos = 1,
}) => {

  const [reportAvailable, setReportAvailable] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);
  const [summaryData, setSummaryData] = useState<{ normal: number, anomaly: number, failedVideos: number, completedVideos: number } | null>(null);
  
  useEffect(() => {
    let isMounted = true;

    if (batchId) {
      getBatchSummary(batchId)
        .then((summary) => {
          if (!isMounted) return;
          
          setReportAvailable(true); // By definition, if summary is generated, logs are ready
          
          if (summary.started_at && summary.completed_at) {
            const start = new Date(summary.started_at).getTime();
            const end = new Date(summary.completed_at).getTime();
            if (!isNaN(start) && !isNaN(end) && end >= start) {
              setElapsedSeconds(Math.round((end - start) / 1000));
            } else {
              setElapsedSeconds(null);
            }
          } else {
            setElapsedSeconds(null);
          }
          
          setSummaryData({
            normal: summary.normal,
            anomaly: summary.anomaly,
            completedVideos: summary.completed_videos ?? totalVideos,
            failedVideos: summary.failed_videos ?? 0,
          });
        })
        .catch(err => {
          console.error('Could not fetch batch summary:', err);
          if (isMounted) {
            setSummaryData({ normal: 0, anomaly: 0, failedVideos: 0, completedVideos: 0 });
            setElapsedSeconds(0);
          }
        });
    }
    
    return () => {
      isMounted = false;
    };
  }, [batchId, totalVideos]);

  if (summaryData === null) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center w-100 h-100 p-4">
        <div className="spinner-border text-secondary mb-3" role="status" />
        <div className="text-secondary fw-semibold">Finalizing inspection results...</div>
      </div>
    );
  }

  const { normal, anomaly, completedVideos, failedVideos } = summaryData;
  const totalCycles = normal + anomaly;
  const passed = anomaly === 0 && failedVideos === 0 && !batchFailed;

  const formatElapsed = (sec: number | null): string => {
    if (sec === null) return 'N/A';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs}s`;
  };
  
  // Use a fallback for the excel report url if we don't have videoRunId but we have batchId
  const getDownloadUrl = () => {
      const apiBase = (window as any).electron ? 'http://127.0.0.1:8000' : '';
      if (videoRunId) {
          return `${apiBase}/video-runs/${videoRunId}/report`;
      } else if (batchId) {
          return `${apiBase}/batches/${batchId}/summary`; // Since the user wants an excel download per batch we should ideally have a batch-level excel report. For now, returning summary or videoRunId if present.
      }
      return '#';
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column align-items-center justify-content-center py-4 w-100 h-100"
    >
      <div className="card shadow-sm border-0" style={{ maxWidth: '500px', width: '100%', borderTop: '4px solid var(--tblr-primary)' }}>
        
        <div className="card-header border-bottom-0 pt-4 pb-2 text-center d-flex flex-column align-items-center">
            <div className={`mb-3 d-flex align-items-center justify-content-center rounded-circle ${passed ? 'bg-success-lt' : 'bg-danger-lt'}`} style={{ width: '56px', height: '56px' }}>
              <Icon name={passed ? 'check' : 'alert-triangle'} size={28} className={passed ? 'text-success' : 'text-danger'} stroke={2.5} />
            </div>
            <h2 className="m-0" style={{ fontWeight: 600 }}>Inspection Completed</h2>
        </div>

        <div className="card-body p-4 pt-2">
            <div className="d-flex flex-column gap-2 mb-4" style={{ fontSize: '0.95rem' }}>
                <div className="d-flex justify-content-between">
                    <span className="text-secondary fw-medium">Batch ID</span>
                    <span className="fw-bold">{batchId || '---'}</span>
                </div>
                <div className="d-flex justify-content-between">
                    <span className="text-secondary fw-medium">Total Videos</span>
                    <span className="fw-bold">{totalVideos}</span>
                </div>
                <div className="d-flex justify-content-between">
                    <span className="text-secondary fw-medium">Completed</span>
                    <span className="fw-bold">{completedVideos}</span>
                </div>
                <div className="d-flex justify-content-between">
                    <span className="text-secondary fw-medium">Failed</span>
                    <span className="fw-bold">{failedVideos}</span>
                </div>
                <div className="d-flex justify-content-between">
                    <span className="text-secondary fw-medium">Cycles</span>
                    <span className="fw-bold">{totalCycles}</span>
                </div>
                <div className="d-flex justify-content-between">
                    <span className="text-secondary fw-medium">Anomalies</span>
                    <span className={anomaly > 0 ? "fw-bold text-danger" : "fw-bold"}>{anomaly}</span>
                </div>
                <div className="d-flex justify-content-between">
                    <span className="text-secondary fw-medium">Duration</span>
                    <span className="fw-bold">{formatElapsed(elapsedSeconds)}</span>
                </div>
                <hr className="my-2" />
                <div className="d-flex justify-content-between align-items-center">
                    <span className="text-secondary fw-medium">Inspection Log</span>
                    <span className="badge bg-success-lt text-success fw-bold">Ready</span>
                </div>
            </div>

            <div className="d-flex flex-column gap-3">
                <a
                    href={getDownloadUrl()}
                    download
                    className="btn btn-primary w-100 rounded-3 py-2 fw-semibold"
                >
                    <Icon name="download" size={18} className="me-2" />
                    Download Inspection Log
                </a>

                <button
                    type="button"
                    className="btn btn-link w-100 rounded-3 text-secondary text-decoration-none"
                    onClick={onReset}
                >
                    Start New Inspection
                </button>
            </div>
        </div>

      </div>
    </motion.div>
  );
};

export default CompletedState;
