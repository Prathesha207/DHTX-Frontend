import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Icon from '../../ui/Icon';
import { InferenceLiveState, Verdict } from '@/types/inference';
import { excelReportUrl, getVideoRun } from '@/services/videoService';
import { getCyclesByVideoRun } from '@/services/cycleService';
import { getBatchSummary, batchSummaryUrl } from '@/services/videoService';

interface CompletedStateProps {
  live: InferenceLiveState;
  videoRunId: number | null;
  onReset: () => void;
  /** When true, the batch was marked failed but inference produced data — show a caution banner. */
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
  const [fetchedCycles, setFetchedCycles] = useState<{ cycle: number; verdict: Verdict }[] | null>(null);
  const [finalVerdict, setFinalVerdict] = useState<'PASSED' | 'ANOMALY DETECTED' | null>(null);

  useEffect(() => {
    let isMounted = true;

    if (totalVideos > 1 && batchId) {
      Promise.all([
        getBatchSummary(batchId),
        videoRunId ? getVideoRun(videoRunId) : Promise.resolve(null)
      ])
        .then(([summary, video]) => {
          if (!isMounted) return;
          
          if (video && video.excel_report_path) {
            setReportAvailable(true);
          }
          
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
          
          const normal = summary.normal;
          const anomaly = summary.anomaly;
          
          // create a dummy fetchedCycles array to satisfy the UI rendering logic below
          const dummyCycles: { cycle: number; verdict: Verdict }[] = [];
          for (let i = 0; i < normal; i++) dummyCycles.push({ cycle: i, verdict: 'NORMAL' });
          for (let i = 0; i < anomaly; i++) dummyCycles.push({ cycle: i + normal, verdict: 'ANOMALY' });
          
          setFetchedCycles(dummyCycles);
          setFinalVerdict(dummyCycles.length > 0 ? (anomaly === 0 ? 'PASSED' : 'ANOMALY DETECTED') : 'PASSED');
        })
        .catch(err => {
          console.error('Could not fetch batch summary:', err);
          if (isMounted) {
            setFetchedCycles([]);
            setElapsedSeconds(0);
            setFinalVerdict('PASSED');
          }
        });
        
    } else {
      if (!videoRunId) return;

      Promise.all([
      getVideoRun(videoRunId),
      getCyclesByVideoRun(videoRunId)
    ])
      .then(([video, cycles]) => {
        if (!isMounted) return;

        if (video.excel_report_path) {
          setReportAvailable(true);
        }

        // Calculate exact processing time strictly from backend timestamps
        if (video.started_at && video.completed_at) {
          const start = new Date(video.started_at).getTime();
          const end = new Date(video.completed_at).getTime();
          if (!isNaN(start) && !isNaN(end) && end >= start) {
            setElapsedSeconds(Math.round((end - start) / 1000));
          } else {
            setElapsedSeconds(0);
          }
        } else {
          setElapsedSeconds(0);
        }

        // Process cycles from single source of truth (backend database)
        if (cycles && Array.isArray(cycles)) {
          const mapped = cycles.map(c => ({
            cycle: c.cycle_number,
            verdict: (c.final_verdict as Verdict) || 'UNKNOWN',
          }));
          setFetchedCycles(mapped);

          const anomalies = mapped.filter(c => c.verdict === 'ANOMALY').length;
          setFinalVerdict(mapped.length > 0 ? (anomalies === 0 ? 'PASSED' : 'ANOMALY DETECTED') : 'PASSED');
        } else {
          setFetchedCycles([]);
          setFinalVerdict('PASSED');
        }
      })
      .catch(err => {
        console.error('Could not fetch final inference results from backend:', err);
        if (isMounted) {
          setFetchedCycles([]);
          setElapsedSeconds(0);
          setFinalVerdict('PASSED');
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [videoRunId, batchId, totalVideos]);

  // Block rendering until the single source of truth (backend) has returned the final data
  if (fetchedCycles === null || finalVerdict === null) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center w-100 h-100 p-4">
        <div className="spinner-border text-secondary mb-3" role="status" />
        <div className="text-secondary fw-semibold">Finalizing inference results...</div>
      </div>
    );
  }

  const normalCount = fetchedCycles.filter(c => c.verdict === 'NORMAL').length;
  const anomalyCount = fetchedCycles.filter(c => c.verdict === 'ANOMALY').length;
  const unknownCount = fetchedCycles.filter(c => c.verdict === 'UNKNOWN').length;
  const totalCycles = fetchedCycles.length; // totalCycles == Normal + Anomaly + Unknown
  const passed = finalVerdict === 'PASSED';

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
      {/* Warning ribbon when batch was marked failed but had partial results */}
      {batchFailed && (
        <div
          className="alert alert-warning d-flex align-items-center gap-2 w-100 mb-3 py-2 px-3"
          style={{ fontSize: '0.82rem', borderRadius: '0.375rem' }}
        >
          <Icon name="alert-triangle" size={16} />
          <span>Batch finished with errors — results below may be partial. Check backend logs for details.</span>
        </div>
      )}
      <div className="row w-100 h-100">

        {/* Left Side: Result Video */}
        {/* <div className="col-12 col-md-7 d-flex align-items-center justify-content-center p-3">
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
        </div> */}

        {/* Right Side: Metrics */}
        <div className="col-12 col-md-5 mx-auto d-flex flex-column justify-content-center p-3">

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
            <div className="row text-start mt-3 g-2">
              <div className="col-6 mb-3">
                <div className="text-secondary small fw-medium mb-1">Total Cycles</div>
                <div className="h2 mb-0" style={{ fontWeight: 600, color: 'var(--tblr-body-color)' }}>
                  {totalCycles}
                </div>
              </div>
              <div className="col-6 mb-3">
                <div className="text-secondary small fw-medium mb-1">Processing Time</div>
                <div className="h2 mb-0" style={{ fontWeight: 600, color: 'var(--tblr-body-color)' }}>
                  {elapsedSeconds !== null ? `${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s` : 'N/A'}
                </div>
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
            
            {(totalVideos > 1 && batchId) && (
              <a
                href={batchSummaryUrl(batchId)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline-secondary w-100 rounded-3"
              >
                View Batch Summary (.json)
              </a>
            )}
            <button
              type="button"
              className="btn btn-outline-secondary w-100 rounded-3"
              onClick={onReset}
            >
              Run Another {totalVideos > 1 ? 'Batch' : 'Video'}
            </button>
          </div>

        </div>
      </div>
    </motion.div>
  );
};

export default CompletedState;
