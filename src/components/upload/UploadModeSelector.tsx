import React from 'react';
import { UploadMode } from '../../types/upload';

interface UploadModeSelectorProps {
  mode: UploadMode;
  onChange: (mode: UploadMode) => void;
  disabled?: boolean;
}

export const UploadModeSelector: React.FC<UploadModeSelectorProps> = ({ mode, onChange, disabled = false }) => {
  return (
    <div className="mb-3">
      <div className="btn-group w-100" role="group">
        <button
          type="button"
          className={`btn ${mode === 'video' ? 'btn-primary' : 'btn-outline-secondary'} flex-fill`}
          disabled={disabled}
          onClick={() => onChange('video')}
        >
          Single Video
        </button>
        <button
          type="button"
          className={`btn ${mode === 'folder' ? 'btn-primary' : 'btn-outline-secondary'} flex-fill`}
          disabled={disabled}
          onClick={() => onChange('folder')}
        >
          Folder Upload
        </button>
      </div>
    </div>
  );
};

export default UploadModeSelector;
