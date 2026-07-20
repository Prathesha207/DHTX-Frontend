import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { formatFileSize } from '../../utils/fileValidation';

interface SelectedStateProps {
  totalVideos: number;
  totalSize: number;
  onFilesSelected: (files: FileList | File[]) => void;
  onStartUpload: () => void;
  disabled?: boolean;
}

export const SelectedState: React.FC<SelectedStateProps> = ({
  totalVideos,
  totalSize,
  onFilesSelected,
  onStartUpload,
  disabled = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFileClick = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  const handleFolderClick = () => {
    if (disabled) return;
    folderInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
    }
    e.target.value = '';
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column align-items-center justify-content-center py-5"
      style={{ flex: 1 }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleInputChange}
        className="d-none"
        accept=".mp4,.avi,.mov,.mkv,.wmv,.mpeg,.mpg"
        disabled={disabled}
      />
      <input
        type="file"
        ref={folderInputRef}
        onChange={handleInputChange}
        className="d-none"
        {...({
          webkitdirectory: '',
          directory: '',
          multiple: true,
        } as unknown as React.InputHTMLAttributes<HTMLInputElement>)}
        disabled={disabled}
      />

      <div className="mb-4 d-flex align-items-center justify-content-center" style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(46, 184, 92, 0.08)' }}>
        <span style={{ fontSize: '2.5rem', color: 'var(--tblr-success)' }}>✓</span>
      </div>

      <h2 className="mb-2" style={{ fontWeight: 600 }}>{totalVideos} {totalVideos === 1 ? 'Video' : 'Videos'} Selected</h2>

      <div className="text-center mb-5 text-secondary">
        <div>{totalVideos} {totalVideos === 1 ? 'video' : 'videos'} selected</div>
        <div>{formatFileSize(totalSize)} total</div>
        <div className="text-success mt-1 font-weight-medium">Ready to upload</div>
      </div>

      <div className="d-flex flex-column gap-3 w-100 justify-content-center align-items-center" style={{ maxWidth: '400px' }}>
        <button
          type="button"
          className="btn btn-primary w-100 py-3 rounded-3"
          onClick={onStartUpload}
          disabled={disabled}
          style={{ fontWeight: 600, fontSize: '1.05rem', boxShadow: '0 4px 14px rgba(32, 107, 196, 0.2)' }}
        >
          🚀 Start AI Inference
        </button>

        <div className="row g-2 w-100 m-0">
          <div className="col-6 p-0 pe-1">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm w-100 py-2 rounded-2"
              onClick={handleFileClick}
              disabled={disabled}
            >
              Upload File
            </button>
          </div>
          <div className="col-6 p-0 ps-1">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm w-100 py-2 rounded-2"
              onClick={handleFolderClick}
              disabled={disabled}
            >
              Select Folder
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default SelectedState;
