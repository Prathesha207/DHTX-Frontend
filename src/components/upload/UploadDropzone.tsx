import React, { useRef, useState } from 'react';
import { UploadMode } from '../../types/upload';
import Icon from '../ui/Icon';

interface UploadDropzoneProps {
  mode: UploadMode;
  onFilesSelected: (files: FileList | File[]) => void;
  disabled?: boolean;
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({ mode, onFilesSelected, disabled = false }) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleClick = () => {
    if (disabled) return;
    if (mode === 'video') {
      fileInputRef.current?.click();
    } else {
      folderInputRef.current?.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
    }
    // Reset inputs value to allow re-selecting same file after removal
    e.target.value = '';
  };

  return (
    <div
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`card d-flex flex-column justify-content-center align-items-center text-center p-5 border-dashed ${
        isDragActive ? 'border-primary bg-primary-lt' : ''
      }`}
      style={{
        cursor: disabled ? 'not-allowed' : 'pointer',
        minHeight: '200px',
        opacity: disabled ? 0.6 : 1,
        borderColor: isDragActive ? 'var(--tblr-primary)' : 'var(--tblr-border-color)',
        transition: 'all 0.2s ease-in-out',
      }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="d-none"
        accept=".mp4,.avi,.mov,.mkv,.wmv,.mpeg,.mpg"
        disabled={disabled}
      />
      <input
        type="file"
        ref={folderInputRef}
        onChange={handleFileChange}
        className="d-none"
        // TypeScript standard attributes mapping
        {...({
          webkitdirectory: '',
          directory: '',
          multiple: true,
        } as unknown as React.InputHTMLAttributes<HTMLInputElement>)}
        disabled={disabled}
      />
      <div className="dz-message">
        <Icon name="cloud-upload" size={48} className="text-muted mb-3" stroke={1.5} />
        <h3 className="dropzone-msg-title mb-1">
          {mode === 'video'
            ? 'Drop video file here or click to select.'
            : 'Drop folder here or click to select.'}
        </h3>
        <span className="dropzone-msg-desc text-secondary d-none d-sm-block">
          {mode === 'video'
            ? 'Supports .mp4, .avi, .mov, .mkv, .wmv, .mpeg, .mpg (Max 1GB)'
            : 'Select a folder containing supported video formats'}
        </span>
      </div>
    </div>
  );
};

export default UploadDropzone;
