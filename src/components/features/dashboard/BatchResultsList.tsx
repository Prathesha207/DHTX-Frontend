import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { VideoRunResponse } from '@/types/inference';
import { openBatchFolder, batchSummaryUrl } from '@/services/videoService';
import { getBatch } from '@/services/batchService';

interface BatchResultsListProps {
  videos: VideoRunResponse[];
  onReset: () => void;
}

interface BatchSummary {
  videos_processed: number;
  total_cycles: number;
  normal: number;
  anomaly: number;
  unknown: number;
  failed: number;
}

export const BatchResultsList: React.FC<BatchResultsListProps> = ({ videos, onReset }) => {
  const [summary, setSummary] = useState<BatchSummary | null>(null);
  const [openingFolder, setOpeningFolder] = useState(false);
  const [backendElapsedSeconds, setBackendElapsedSeconds] = useState<number | null>(null);

  const completed = videos.filter((v) => v.status === 'completed' || v.status === 'failed').length;
  const batchId = videos.length > 0 ? videos[0].batch_id : null;

  useEffect(() => {
    if (!batchId) return;

    let isMounted = true;

    // Fetch the generated summary.json
    fetch(batchSummaryUrl(batchId))
      .then(res => {
        if (!res.ok) throw new Error('Summary not ready');
        return res.json();
      })
      .then(data => {
        if (isMounted) setSummary(data);
      })
      .catch(err => console.error('Could not load batch summary:', err));

    // Fetch batch details to calculate exact processing time from backend timestamps
    getBatch(batchId).then(batch => {
      if (!isMounted) return;
      if (batch.started_at && batch.completed_at) {
        const start = new Date(batch.started_at).getTime();
        const end = new Date(batch.completed_at).getTime();
        if (!isNaN(start) && !isNaN(end) && end >= start) {
          setBackendElapsedSeconds(Math.round((end - start) / 1000));
        } else {
          setBackendElapsedSeconds(0);
        }
      } else {
        setBackendElapsedSeconds(0);
      }
    }).catch(err => console.error('Could not load batch details for processing time:', err));

    return () => {
      isMounted = false;
    };
  }, [batchId]);

  if (summary === null || backendElapsedSeconds === null) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center w-100 h-100 py-4">
        <div className="spinner-border text-secondary mb-3" role="status" />
        <div className="text-secondary fw-semibold">Finalizing batch results...</div>
      </div>
    );
  }

  const formatElapsed = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    if (mins === 0) return `${Math.floor(sec)} sec`;
    return `${mins} min`;
  };

  const handleOpenFolder = async () => {
    if (!batchId) return;
    setOpeningFolder(true);
    try {
      await openBatchFolder(batchId);
    } catch (err) {
      console.error(err);
      alert('Failed to open folder. It may not exist on the server.');
    } finally {
      setOpeningFolder(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column align-items-center justify-content-center w-100 py-4 h-100"
    >
      <div className="card text-center shadow-lg" style={{ maxWidth: '500px', width: '100%', border: '1px solid rgba(255,255,255,0.1)' }}>
        <div className="card-body p-5">
          <h2 className="mb-4 fw-bold">Batch Complete</h2>
          
          <div className="mb-4 text-start bg-dark p-4 rounded-3 " style={{ fontSize: '1rem', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div className="d-flex justify-content-between mb-2">
              <span className="text-secondary">Videos Processed:</span>
              <span className="text-white fw-bold">{completed}</span>
            </div>
            
            <hr style={{ borderColor: 'rgba(255,255,255,0.1)' }} />
            
            <div className="d-flex justify-content-between mb-2">
              <span className="text-secondary">NORMAL:</span>
              <span style={{ color: '#3ecf6e', fontWeight: 600 }}>{summary?.normal ?? '-'}</span>
            </div>
            <div className="d-flex justify-content-between mb-2">
              <span className="text-secondary">ANOMALY:</span>
              <span style={{ color: '#e5484d', fontWeight: 600 }}>{summary?.anomaly ?? '-'}</span>
            </div>
            <div className="d-flex justify-content-between mb-2">
              <span className="text-secondary">UNKNOWN:</span>
              <span style={{ color: '#e0b23c', fontWeight: 600 }}>{summary?.unknown ?? '-'}</span>
            </div>
            <div className="d-flex justify-content-between mb-2">
              <span className="text-secondary">FAILED:</span>
              <span className="text-danger fw-bold">{summary?.failed ?? '-'}</span>
            </div>
            
            <hr style={{ borderColor: 'rgba(255,255,255,0.1)' }} />
            
            <div className="d-flex justify-content-between mb-3">
              <span className="text-secondary">Processing Time:</span>
              <span className="text-white">{formatElapsed(backendElapsedSeconds)}</span>
            </div>

            <div className="text-success small fw-bold mt-4 mb-1">
              <i className="ti ti-check me-2"></i> Inspection Logs Ready
            </div>
            <div className="text-success small fw-bold">
              <i className="ti ti-check me-2"></i> Output Folder Ready
            </div>
          </div>

          <div className="d-flex flex-column gap-2 mb-4">
            <button 
              type="button" 
              className="btn btn-primary rounded-3 w-100 py-2 fw-bold"
              onClick={handleOpenFolder}
              disabled={openingFolder || !batchId}
            >
              {openingFolder ? 'Opening...' : 'View Output Folder'}
            </button>
            
            {batchId && summary && (
              <a 
                href={batchSummaryUrl(batchId)} 
                download="summary.json"
                className="btn btn-outline-secondary rounded-3 w-100 py-2"
              >
                Download Summary
              </a>
            )}
          </div>

          <button type="button" className="btn btn-link text-secondary text-decoration-none" onClick={onReset}>
            Start Another Batch
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default BatchResultsList;
