import React from 'react';
import { motion } from 'framer-motion';
import Icon from '@/components/ui/Icon';

interface UploadingStateProps {
  progress: number;
  totalSize: number;
  uploadedBytes: number;
  speedMBps: number;
  currentFileName: string;
  onCancel?: () => void;
}

const formatBytes = (bytes: number, decimals = 2): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export const UploadingState: React.FC<UploadingStateProps> = ({
  progress,
  totalSize,
  uploadedBytes,
  speedMBps,
  currentFileName,
  onCancel,
}) => {
  // ── Circular progress geometry ────────────────────────────────────────────
  const radius = 55;
  const stroke = 6;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column align-items-center justify-content-center w-100 flex-fill text-center p-3"
      style={{
        border: '1.5px dashed var(--tblr-border-color)',
        backgroundColor: 'var(--tblr-bg-surface)',
        borderRadius: '0.5rem',
      }}
    >
      <div className="w-100 d-flex justify-content-center align-items-center mb-3">
        <h4 className="fw-bold mb-0 text-body me-2">
          Active Upload
        </h4>
        <span className="badge bg-blue-lt px-2 py-1 rounded-pill">1 file(s)</span>
      </div>

      <div className="d-flex flex-column align-items-center justify-content-center w-100" style={{ maxWidth: '400px' }}>
        <div className="position-relative d-flex align-items-center justify-content-center mb-2" style={{ width: 120, height: 120 }}>
          <svg height="120" width="120" className="position-absolute" style={{ top: 0, left: 0 }}>
            <circle stroke="var(--tblr-border-color)" fill="transparent" strokeWidth="2" strokeDasharray="6 6" r={normalizedRadius - 8} cx="60" cy="60" />
            <circle stroke="var(--tblr-border-color)" fill="transparent" strokeWidth={stroke} r={normalizedRadius} cx="60" cy="60" opacity={0.5} />
            <motion.circle
              stroke="var(--tblr-primary)"
              fill="transparent"
              strokeWidth={stroke}
              strokeDasharray={circumference + ' ' + circumference}
              strokeLinecap="round"
              r={normalizedRadius}
              cx="60"
              cy="60"
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="d-flex flex-column align-items-center justify-content-center position-absolute w-100 h-100 mt-2">
            <div className="h2 mb-0" style={{ fontWeight: 800, lineHeight: 1 }}>
              {Math.round(progress)}%
            </div>
            <div className="text-secondary" style={{ fontSize: '0.75rem', fontWeight: 500 }}>
              Uploading...
            </div>
          </div>
        </div>

        <div className="text-center mb-2 w-100">
          <span className="text-secondary fw-medium" style={{ fontSize: '0.85rem' }}>
            {formatBytes(uploadedBytes)} / {formatBytes(totalSize)}&nbsp;•&nbsp;{speedMBps.toFixed(1)} MB/s
          </span>
        </div>

        <div className="d-flex align-items-center justify-content-center gap-2 text-secondary fw-medium w-100 px-3">
          <Icon name="file-video" size={16} className="text-primary flex-shrink-0" />
          <span className="text-truncate" style={{ maxWidth: '100%' }}>{currentFileName || 'Uploading...'}</span>
        </div>

        {onCancel && (
          <button
            type="button"
            className="btn btn-sm btn-outline-danger mt-3 px-3 rounded-pill d-inline-flex align-items-center"
            onClick={onCancel}
          >
            <Icon name="x" size={14} className="me-1" />
            Cancel Upload
          </button>
        )}
      </div>
    </motion.div>
  );
};

export default UploadingState;
