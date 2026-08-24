import React from "react";
import Icon from "@/components/ui/Icon";

interface BatchStatusCardProps {
  batchName?: string;
  filename?: string;
  status?: string;
  verdict?: string | null;
  onSettings?: () => void;
  onNewUpload?: () => void;
  showNewUpload?: boolean;
  onStop?: () => void;
  isStopping?: boolean;
}

const statusColor: Record<string, string> = {
  QUEUED: "secondary",
  PROCESSING: "primary",
  COMPLETED: "success",
  FAILED: "danger",
  STOPPED: "warning",
  STOPPING: "warning",
};

const verdictColor: Record<string, string> = {
  NORMAL: "success",
  ANOMALY: "danger",
  UNKNOWN: "warning",
  ABORTED: "secondary",
};

export const BatchStatusCard: React.FC<BatchStatusCardProps> = ({
  batchName,
  filename,
  status,
  verdict,
  onSettings,
  onNewUpload,
  showNewUpload = false,
  onStop,
  isStopping = false,
}) => {
  const sColor = statusColor[status ?? ""] ?? "secondary";
  const vColor = verdictColor[verdict ?? ""] ?? "secondary";
  const isProcessing = status === "PROCESSING";

  return (
    <div className="card w-100">
      <div className="card-header px-3 pt-2 pb-2 d-flex align-items-center">
        <div className="card-title m-0 me-auto">Batch Status</div>
        <div className="d-flex gap-1">
          {onStop && (
            <button
              type="button"
              className="btn btn-sm btn-danger d-flex align-items-center gap-1 shadow-sm me-2"
              onClick={onStop}
              disabled={isStopping}
              title="Stop Inference"
            >
              {isStopping ? (
                <span className="spinner-border spinner-border-sm" role="status" />
              ) : (
                <Icon name="player-stop" size={14} className="m-0" />
              )}
              Stop
            </button>
          )}
          {showNewUpload && onNewUpload && (
            <button
              type="button"
              className="btn-action border-0 bg-transparent text-secondary"
              title="New Upload"
              onClick={onNewUpload}
            >
              <Icon name="arrow-back-up" size={16} />
            </button>
          )}

        </div>
      </div>
      <div className="card-body">
        {/* AI Engine */}
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="text-secondary">AI Engine:</span>
          <span className="text-body fw-semibold">DHTX Anomaly Engine</span>
        </div>

        {!batchName ? (
          <>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-secondary">ML Model:</span>
              <span className="text-body fw-semibold">UNet++ & YOLO</span>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-secondary">System State:</span>
              <span className="badge bg-success-lt text-success d-flex align-items-center gap-1">
                <span className="status-dot status-success d-inline-block"></span>
                Ready
              </span>
            </div>
            <div className="text-secondary mt-3 text-center" style={{ fontSize: "0.75rem" }}>
              Ready to process new uploads.
            </div>
          </>
        ) : (
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="text-secondary">Batch:</span>
            <span className="text-body fw-bold font-monospace">
              {batchName}
            </span>
          </div>
        )}

        {/* Filename */}
        {filename && (
          <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
            <span className="text-secondary flex-shrink-0">File:</span>
            <span
              className="text-body fw-semibold text-break text-end"
              style={{ fontSize: "0.8rem" }}
            >
              {filename}
            </span>
          </div>
        )}



        {/* Verdict */}
        {verdict && (
          <div className="d-flex justify-content-between align-items-center">
            <span className="text-secondary">Verdict:</span>
            <span className={`badge bg-${vColor} fw-bold`}>{verdict}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default BatchStatusCard;
