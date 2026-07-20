import React from 'react';
import { UploadFile } from '../../types/upload';
import { formatFileSize } from '../../utils/fileValidation';
import Icon from '../ui/Icon';

interface UploadFileListProps {
  files: UploadFile[];
  onRemove: (id: string) => void;
  disabled?: boolean;
}

export const UploadFileList: React.FC<UploadFileListProps> = ({ files, onRemove, disabled = false }) => {
  if (files.length === 0) return null;

  const getStatusBadge = (status: UploadFile['status']) => {
    switch (status) {
      case 'Complete':
        return <span className="badge bg-success-lt">Complete</span>;
      case 'Failed':
        return <span className="badge bg-danger-lt">Failed</span>;
      case 'Uploading':
        return <span className="badge bg-blue-lt">Uploading</span>;
      case 'Ready':
      default:
        return <span className="badge bg-secondary-lt">Ready</span>;
    }
  };

  return (
    <div className="card mt-3">
      <div className="card-header py-2 d-flex justify-content-between align-items-center">
        <h4 className="card-title m-0">Selected Files</h4>
        <span className="text-secondary small">{files.length} file(s)</span>
      </div>
      <div className="list-group list-group-flush sidebar-scrollable" style={{ maxHeight: '220px', overflowY: 'auto' }}>
        {files.map((file) => (
          <div key={file.id} className="list-group-item py-2 px-3 d-flex align-items-center justify-content-between">
            <div className="text-truncate me-3" style={{ maxWidth: '75%' }}>
              <div className="text-truncate font-weight-medium" title={file.name}>
                {file.name}
              </div>
              <div className="text-secondary small">
                {formatFileSize(file.size)}
              </div>
              {file.error && (
                <div className="text-danger small text-truncate mt-1" title={file.error}>
                  Error: {file.error}
                </div>
              )}
            </div>
            <div className="d-flex align-items-center gap-2">
              {getStatusBadge(file.status)}
              <button
                type="button"
                className="btn btn-icon btn-ghost-danger btn-sm rounded-circle"
                onClick={() => onRemove(file.id)}
                disabled={disabled}
                title="Remove file"
                style={{ padding: '4px' }}
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UploadFileList;
