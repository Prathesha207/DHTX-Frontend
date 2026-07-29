import React from 'react';
import { motion } from 'framer-motion';
import CircularProgress from '@/components/ui/CircularProgress';
import { formatFileSize } from '@/utils/fileValidation';

interface UploadingStateProps {
  progress: number;
  totalSize: number;
  uploadedBytes: number;
  speedMBps: number;
  currentFileName: string;
}

export const UploadingState: React.FC<UploadingStateProps> = ({
  progress,
  totalSize,
  uploadedBytes,
  speedMBps,
  currentFileName,
}) => {
  // Truncate current filename to match exact style
  const formatFileName = (name: string) => {
    if (name.length <= 20) return name;
    return name.substring(0, 12) + '...' + name.substring(name.length - 8);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column align-items-center justify-content-center py-4"
      style={{ flex: 1 }}
    >
      <div className="mb-4">
        <CircularProgress progress={progress} />
      </div>

      <div className="text-center font-monospace text-secondary small mb-4" style={{ maxWidth: '300px' }}>
        <div className="h4 font-weight-bold mb-1" style={{ color: 'var(--tblr-body-color)' }}>
          {formatFileSize(uploadedBytes)} / {formatFileSize(totalSize)}
        </div>
        <div className="d-flex justify-content-center gap-3">
          <span>{speedMBps > 0 ? speedMBps : '...'} MB/s</span>
        </div>
      </div>

      <div className="text-center" style={{ maxWidth: '320px' }}>
        <div className="text-secondary small font-weight-medium mb-1">Uploading</div>
        <div className="font-monospace font-weight-bold text-truncate" style={{ fontSize: '0.9rem', color: 'var(--tblr-primary)' }} title={currentFileName}>
          {formatFileName(currentFileName)}
        </div>
      </div>
    </motion.div>
  );
};

export default UploadingState;
