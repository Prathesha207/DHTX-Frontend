import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Icon from '../ui/Icon';

interface EmptyStateProps {
  onFilesSelected: (files: FileList | File[]) => void;
  disabled?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onFilesSelected, disabled = false }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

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

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.4 }}
      className={`d-flex flex-column align-items-center justify-content-center py-5 rounded-3 ${isDragging ? 'bg-primary-lt border border-primary border-dashed' : ''}`}
      style={{ flex: 1, minHeight: '340px', transition: 'background-color 0.2s' }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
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

      <div className="mb-4 d-flex align-items-center justify-content-center" style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(32, 107, 196, 0.08)' }}>
        <Icon name="cloud-upload" size={40} className="text-primary" stroke={1.5} />
      </div>

      <h2 className="mb-2" style={{ fontWeight: 600 }}>Drag & Drop Video Files</h2>
      <p className="text-secondary text-center mb-5" style={{ maxWidth: '380px' }}>
        Upload a single video or select an entire folder to begin AI inference.
      </p>

      <div className="row g-3 w-100 justify-content-center m-0" style={{ maxWidth: '400px' }}>
        <div className="col-6 p-0 pe-2">
          <button
            type="button"
            className="btn btn-primary w-100 py-3 rounded-3 d-flex align-items-center justify-content-center gap-2"
            onClick={handleFileClick}
            disabled={disabled}
            style={{ fontWeight: 500 }}
          >
            <span>📄</span> Upload File
          </button>
        </div>
        <div className="col-6 p-0 ps-2">
          <button
            type="button"
            className="btn btn-outline-secondary w-100 py-3 rounded-3 d-flex align-items-center justify-content-center gap-2"
            onClick={handleFolderClick}
            disabled={disabled}
            style={{ fontWeight: 500 }}
          >
            <span>📁</span> Select Folder
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default EmptyState;
