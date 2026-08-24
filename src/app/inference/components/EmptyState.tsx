import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

import { getFilesFromDataTransfer } from '@/utils/fileValidation';
import Icon from '@/components/ui/Icon';

interface EmptyStateProps {
  onFilesSelected: (files: FileList | File[], mode?: 'video' | 'folder') => void;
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, isFolder: boolean) => {
    if (e.target.files && e.target.files.length > 0) {
      if (isFolder) {
        // Pass the raw FileList so webkitRelativePath is preserved on each File
        onFilesSelected(e.target.files, 'folder');
      } else {
        onFilesSelected(Array.from(e.target.files), 'video');
      }
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    if (e.dataTransfer) {
      const files = await getFilesFromDataTransfer(e.dataTransfer);
      if (files.length > 0) {
        const mode = files.length > 1 ? 'folder' : 'video';
        onFilesSelected(files, mode);
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.4 }}
      className="d-flex align-items-center justify-content-center w-100 h-100 flex-fill"
      style={{ minHeight: 0 }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div
        className={`card position-relative rounded-4 shadow-sm d-flex flex-column ${disabled ? 'p-0' : 'p-2 p-md-3'}`}
        style={{
          width: "10000px",
          maxWidth: "100%",
          maxHeight: "100%",
          aspectRatio: "16/9",
          backgroundColor: 'var(--tblr-bg-surface)'
        }}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => handleInputChange(e, false)}
          className="d-none"
          accept=".mp4,.avi,.mov,.mkv,.wmv,.mpeg,.mpg"
          disabled={disabled}
        />
        <input
          type="file"
          ref={folderInputRef}
          onChange={(e) => handleInputChange(e, true)}
          className="d-none"
          {...({
            webkitdirectory: '',
            directory: '',
            multiple: true,
          } as unknown as React.InputHTMLAttributes<HTMLInputElement>)}
          disabled={disabled}
        />

        {/* Inner Dashed Dropzone Box */}
        <div
          className={`d-flex flex-column align-items-center justify-content-center rounded-3 w-100 flex-fill text-center p-3 p-md-4 gap-2 gap-md-3 ${isDragging ? 'border-primary bg-primary-lt' : 'border'}`}
          style={{
            borderStyle: 'dashed',
            borderWidth: '2px',
            overflowY: 'auto',
            minHeight: 0
          }}
        >


          {/* Upload illustration */}
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0 position-relative"
            style={{ color: 'var(--tblr-primary)', width: '90px', height: '90px' }}
          >
            <svg viewBox="0 0 800 600" className="position-absolute w-100 h-100" style={{ top: 0, left: 0, pointerEvents: 'none', transform: 'scale(1.7)' }}>
              <path
                d="M125.93 300.392C125.93 346.056 174.224 379.274 195.614 416.213C217.61 454.339 222.991 512.425 260.996 534.543C297.935 555.933 350.519 532.034 396.183 532.034C441.848 532.034 494.432 555.945 531.371 534.543C569.376 512.547 574.757 454.339 596.753 416.213C618.143 379.274 666.437 346.165 666.437 300.392C666.437 254.618 618.034 221.509 596.753 184.57C574.757 146.444 569.376 88.2364 531.371 66.2405C494.432 44.8504 441.848 68.7491 396.183 68.7491C350.519 68.7491 297.935 44.8383 260.996 66.2405C222.87 88.2364 217.61 146.444 195.614 184.57C174.224 221.618 125.93 254.727 125.93 300.392Z"
                fill="#066FD1"
                style={{ fill: 'var(--tblr-illustrations-primary, var(--tblr-primary, #066FD1))' }}
                opacity="0.1"
              />
            </svg>
            <Icon name="cloud-upload" stroke={1.5} size={64} className="m-0 position-relative" style={{ zIndex: 1 }} />
          </div>
          {/* Title & Subtitle */}
          <div className="d-flex flex-column gap-1 align-items-center">
            <h3 className="mb-0">
              Upload or Browse
            </h3>
            <p className="text-secondary mb-0" style={{ maxWidth: '420px' }}>
              Upload a single video or select an entire folder to begin AI inference.
            </p>
          </div>


          {/* Action Buttons Grid */}
          <div className="row g-2 g-sm-3 w-100 justify-content-center" style={{ maxWidth: '480px' }}>
            {/* Upload Video Button */}
            <div className="col-6">
              <button
                type="button"
                className="btn btn-primary w-100"
                onClick={handleFileClick}
                disabled={disabled}
              >
                <Icon name="video" className="icon" />
                Upload Video
              </button>
            </div>

            {/* Select Folder Button */}
            <div className="col-6">
              <button
                type="button"
                className="btn w-100"
                onClick={handleFolderClick}
                disabled={disabled}
              >
                <Icon name="folder" className="icon text-primary" />
                Select Folder
              </button>
            </div>
          </div>

          {/* Horizontal Divider */}
          <div className="w-100 border-top d-none d-sm-block" style={{ maxWidth: '720px', borderColor: 'var(--tblr-border-color)' }}></div>

          {/* Feature Items Grid */}
          <div className="row g-2 g-md-3 w-100 justify-content-center d-none d-sm-flex" style={{ maxWidth: '800px' }}>
            {/* Feature 1 */}
            <div className="col-6 col-lg-4">
              <div className="d-flex align-items-center justify-content-center justify-content-lg-start gap-2 text-start h-100">
                <span className="bg-blue text-white avatar flex-shrink-0">
                  <Icon name="video" />
                </span>
                <div className="d-flex flex-column text-truncate">
                  <div className="text-body">Multiple Formats</div>
                  <div className="text-secondary small">MP4, AVI, MOV</div>
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="col-6 col-lg-4">
              <div className="d-flex align-items-center justify-content-center justify-content-lg-start gap-2 text-start h-100">
                <span className="bg-green text-white avatar flex-shrink-0">
                  <Icon name="shield-check" />
                </span>
                <div className="d-flex flex-column text-truncate">
                  <div className="text-body">Secure Upload</div>
                  <div className="text-secondary small">Files are private</div>
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="col-6 col-lg-4">
              <div className="d-flex align-items-center justify-content-center justify-content-lg-start gap-2 text-start h-100">
                <span className="bg-yellow text-white avatar flex-shrink-0">
                  <Icon name="map" />
                </span>
                <div className="d-flex flex-column text-truncate">
                  <div className="text-body">Fast Processing</div>
                  <div className="text-secondary small">Quick AI results</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Info Pill */}
          <div className="d-none d-sm-inline-flex align-items-center gap-2 text-secondary px-3 py-2">
            <Icon name="info-circle" className="icon m-0 flex-shrink-0" />
            <span>Large files are supported &nbsp;•&nbsp; Best results with 720p or higher</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default EmptyState;
