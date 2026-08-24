import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Icon from "@/components/ui/Icon";
import { getBatchStatus, BatchStatus } from "../services/batchApi";
import { getBaseUrl } from "../../demo/services/api";

interface CompletedStateProps {
    uploadMode: "single" | "batch";
    activeBatchId: string | null;
    verdict: string | null;
    onReset: () => void;
}

export const CompletedState: React.FC<CompletedStateProps> = ({
    uploadMode,
    activeBatchId,
    verdict,
    onReset
}) => {
    const [batchStatus, setBatchStatus] = useState<BatchStatus | null>(null);

    useEffect(() => {
        if (activeBatchId) {
            getBatchStatus(activeBatchId).then(setBatchStatus).catch(() => {});
        }
    }, [activeBatchId]);

    // For single mode, if verdict is UNKNOWN or null, we treat it as passed (no warning)
    const isSinglePassed = verdict !== 'ANOMALY';
    
    // Icon logic
    const iconName = uploadMode === 'single' ? (isSinglePassed ? 'circle-check' : 'alert-circle') : 'checks';
    const iconColor = uploadMode === 'single' ? (isSinglePassed ? 'text-success' : 'text-danger') : 'text-primary';
    const iconBg = uploadMode === 'single' ? (isSinglePassed ? 'bg-success-lt' : 'bg-danger-lt') : 'bg-primary-lt';

    const title = uploadMode === 'single' 
        ? (verdict === 'ANOMALY' ? 'Anomaly Detected' : 'Inspection Passed') 
        : 'Batch Inference Complete';

    const totalVideos = batchStatus?.total ?? (uploadMode === 'single' ? 1 : '---');
    const completedVideos = batchStatus?.completed ?? (uploadMode === 'single' ? 1 : '---');
    const failedVideos = (batchStatus?.failed || 0) + (batchStatus?.stopped || 0);

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4 }}
            className="d-flex flex-column align-items-center justify-content-center py-4 w-100 h-100"
        >
            <div className="card shadow-sm border-0 text-start" style={{ maxWidth: '450px', width: '100%', borderTop: `4px solid var(--tblr-${uploadMode === 'single' ? (isSinglePassed ? 'success' : 'danger') : 'primary'})` }}>
                
                <div className="card-header border-bottom-0 pt-4 pb-2 text-center d-flex flex-column align-items-center">
                    <div className={`mb-3 d-flex align-items-center justify-content-center rounded-circle ${iconBg}`} style={{ width: '64px', height: '64px' }}>
                        <Icon name={iconName} size={32} className={iconColor} stroke={2.5} />
                    </div>
                    <h3 className="m-0 fw-bold fs-2 text-center">{title}</h3>
                    <p className="text-secondary mt-2 mb-0 text-center">
                        {uploadMode === 'single' ? `Video processing finished successfully.` : `All videos in the folder have been processed.`}
                    </p>
                </div>

                <div className="card-body p-4 pt-3">
                    <div className="d-flex flex-column gap-2 mb-4" style={{ fontSize: '0.95rem' }}>
                        <div className="d-flex justify-content-between">
                            <span className="text-secondary fw-medium">Batch ID</span>
                            <span className="fw-bold text-truncate ms-3" style={{ maxWidth: '200px' }} title={activeBatchId || ''}>
                                {activeBatchId || '---'}
                            </span>
                        </div>
                        <div className="d-flex justify-content-between">
                            <span className="text-secondary fw-medium">Total Videos</span>
                            <span className="fw-bold">{totalVideos}</span>
                        </div>
                        <div className="d-flex justify-content-between">
                            <span className="text-secondary fw-medium">Completed</span>
                            <span className="fw-bold">{completedVideos}</span>
                        </div>
                        {failedVideos > 0 && (
                            <div className="d-flex justify-content-between">
                                <span className="text-secondary fw-medium">Failed/Stopped</span>
                                <span className="fw-bold text-danger">{failedVideos}</span>
                            </div>
                        )}
                        {uploadMode === 'single' && verdict && verdict !== 'UNKNOWN' && (
                            <div className="d-flex justify-content-between align-items-center">
                                <span className="text-secondary fw-medium">Verdict</span>
                                <span className={`badge bg-${verdict === "NORMAL" ? "success" : "danger"}-lt text-${verdict === "NORMAL" ? "success" : "danger"} fw-bold`}>
                                    {verdict}
                                </span>
                            </div>
                        )}
                        <hr className="my-2" />
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="text-secondary fw-medium">Inspection Log</span>
                            <span className="badge bg-success-lt text-success fw-bold">Ready</span>
                        </div>
                    </div>

                    <div className="d-flex flex-column gap-3">
                        {activeBatchId && (
                            <a
                                href={`${getBaseUrl()}/batch/${activeBatchId}/log`}
                                download
                                className="btn btn-primary w-100 rounded-3 py-2 fw-semibold"
                            >
                                <Icon name="download" size={18} className="me-2" />
                                Download Excel Log
                            </a>
                        )}

                        <button
                            type="button"
                            className="btn btn-link w-100 rounded-3 text-secondary text-decoration-none"
                            onClick={onReset}
                        >
                            <Icon name="cloud-upload" size={18} className="me-2" />
                            Upload Another
                        </button>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default CompletedState;
