'use client';

import React, { useState, useEffect, useRef } from 'react';
import LayoutShell from '@/components/layout/LayoutShell';

import Icon from '@/components/ui/Icon';

// Hooks
import { useUpload } from '@/hooks/useUpload';
import { useLiveInference } from '@/hooks/useWebSocket';

// Upload flow components
import EmptyState from '@/components/domain/inference/EmptyState';
import UploadingState from '@/components/domain/inference/UploadingState';
import PreparingState from '@/components/domain/inference/PreparingState';
import LiveInferenceState from '@/components/features/dashboard/LiveInferenceState';
import CompletedState from '@/components/domain/inference/CompletedState';
import BatchProgressHeader from '@/components/features/dashboard/BatchProgressHeader';
import BatchResultsList from '@/components/features/dashboard/BatchResultsList';
import LiveProgressPanel from '@/components/features/dashboard/LiveProgressPanel';
import LiveTerminalLogViewer from '@/components/features/dashboard/LiveTerminalLogViewer';
import GlobalHealthBanner from '@/components/features/dashboard/GlobalHealthBanner';

// Services
import { getBatchVideoRuns } from '@/services/videoService';
import { VideoRunResponse } from '@/types/inference';

export default function DashboardPage() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, []);

    const {
        mode,
        files,
        addFilesAndAutoStart,
        inferenceStatus,
        setInferenceStatus,
        progress,
        speedMBps,
        uploadedBytes,
        totalSize,
        totalVideos,
        error,
        batchId,
        videoRunId,
        isBackendOffline,
        reset: resetUpload,
    } = useUpload();

    const live = useLiveInference(batchId);

    // ── Elapsed timer ──────────────────────────────────────────────────
    const [elapsedSecs, setElapsedSecs] = useState<number>(0);
    const startTimeRef = useRef<number | null>(null);

    useEffect(() => {
        let isMounted = true;
        const active = ['uploading', 'starting', 'preparing', 'running'].includes(inferenceStatus);

        if (active && startTimeRef.current === null) {
            if (batchId && inferenceStatus === 'running') {
                import('@/services/batchService').then(({ getBatch }) => {
                    getBatch(batchId).then(batch => {
                        if (isMounted && batch.started_at) {
                            startTimeRef.current = new Date(batch.started_at).getTime();
                        } else if (isMounted && !startTimeRef.current) {
                            startTimeRef.current = Date.now();
                        }
                    }).catch(() => {
                        if (isMounted && !startTimeRef.current) startTimeRef.current = Date.now();
                    });
                });
            } else {
                startTimeRef.current = Date.now();
            }
        }

        if (!active) {
            startTimeRef.current = null;
            return;
        }

        const id = setInterval(() => {
            if (startTimeRef.current) {
                setElapsedSecs(Math.floor((Date.now() - startTimeRef.current) / 1000));
            }
        }, 1000);

        return () => {
            isMounted = false;
            clearInterval(id);
        };
    }, [inferenceStatus, batchId]);

    // ── Bridge WS → state machine ──────────────────────────────────────
    useEffect(() => {
        if (inferenceStatus === 'preparing') {
            if (live.batchStatus === 'running' || live.hasStatus || live.progress > 0 || live.logs.length > 0) {
                setInferenceStatus('running');
            }
        }
        if (live.finished && (inferenceStatus === 'preparing' || inferenceStatus === 'running')) {
            if (live.batchStatus === 'interrupted' || live.connectionState === 'INTERRUPTED') {
                setInferenceStatus('interrupted');
            } else if (live.batchStatus === 'cancelled') {
                setInferenceStatus('cancelled');
            } else if (live.batchStatus === ('upload_timeout' as any)) {
                setInferenceStatus('upload_timeout');
            } else if (live.batchStatus === 'failed' && !live.hasStatus && live.progress === 0) {
                // Truly failed before inference produced any data — show the error screen
                setInferenceStatus('failed');
            } else {
                // 'completed' OR 'failed-but-with-results': show CompletedState so the
                // user can see cycle counts, verdict, and download the report.
                setInferenceStatus('completed');
            }
        }
    }, [live.batchStatus, live.hasStatus, live.progress, live.logs.length, live.finished, live.connectionState, inferenceStatus, setInferenceStatus]);

    // ── Folder-mode: poll per-video status ─────────────────────────────
    const [batchVideos, setBatchVideos] = useState<VideoRunResponse[]>([]);
    useEffect(() => {
        if (!batchId || mode !== 'folder') return;
        let cancelled = false;
        const load = () => {
            getBatchVideoRuns(batchId)
                .then((v) => { if (!cancelled) setBatchVideos(v); })
                .catch(() => { });
        };
        load();
        const id = setInterval(load, 3000);
        return () => { cancelled = true; clearInterval(id); };
    }, [batchId, mode, inferenceStatus]);

    if (!mounted) return null;

    const handleReset = () => {
        resetUpload();
        setBatchVideos([]);
        setElapsedSecs(0);
        startTimeRef.current = null;
    };

    const currentFileName = totalVideos === 1 ? (files[0]?.name ?? '') : `${totalVideos} files`;

    let activeVideoToPass: VideoRunResponse | null = null;
    if (mode === 'folder' && batchVideos.length > 0) {
        const startedVideoIds = new Set([
            ...Object.keys(live.progressByVideo).map(Number),
            ...Object.keys(live.statusByVideo).map(Number)
        ]);
        let activeIndex = 0;
        for (let i = 0; i < batchVideos.length; i++) {
            if (startedVideoIds.has(batchVideos[i].id)) {
                activeIndex = i;
            }
        }
        activeVideoToPass = batchVideos[activeIndex] || null;
    } else if (mode === 'video') {
        activeVideoToPass = batchVideos[0] || null;
    }

    return (
        <LayoutShell hideFooter={true} noContainer={true} fullHeight={true}>
            <div className="dashboard-layout">
                <style dangerouslySetInnerHTML={{
                    __html: `
          .sidebar-scrollable::-webkit-scrollbar { display: none; }
          .sidebar-scrollable {
            -ms-overflow-style: none;
            scrollbar-width: none;
            overflow-y: auto;
            overflow-x: hidden;
          }
          .dashboard-layout {
            padding: 1rem;
            flex: 1;
            min-height: 0;
            display: flex;
            flex-direction: column;
            overflow: hidden;
          }
          .dashboard-row {
            display: flex;
            flex-direction: column;
            gap: 1rem;
            flex: 1;
            min-height: 0;
          }
          .col-dash-main {
            flex: 0 0 auto;
            aspect-ratio: 16 / 9;
            min-height: 0;
            display: flex;
            flex-direction: column;
          }
          .col-dash-side {
            flex: 1 1 0%;
            min-height: 0;
            display: flex;
            flex-direction: column;
          }
          @media (min-width: 768px) {
            .dashboard-row { flex-direction: row; }
            .col-dash-main {
              flex: 3 1 0%;
              aspect-ratio: auto;
              height: 100%;
            }
            .col-dash-side {
              flex: 1 1 0%;
              height: 100%;
            }
          }
          .log-entry {
            display: flex;
            align-items: flex-start;
            gap: 0.5rem;
            padding: 0.35rem 0;
            border-bottom: 1px solid rgba(255,255,255,0.05);
            font-size: 0.75rem;
            font-family: var(--tblr-font-monospace, monospace);
            line-height: 1.4;
          }
          .log-entry:last-child { border-bottom: none; }
          .log-icon { flex-shrink: 0; margin-top: 1px; }
          .log-msg { word-break: break-word; flex: 1; }
        `}} />

                <GlobalHealthBanner />

                <div className="dashboard-row">

                    {/* ── Main Inference Panel ── */}
                    <div className="col-dash-main">
                        <div className="card h-100 d-flex flex-column border-dashed" style={{ minHeight: 0, overflow: 'hidden' }}>

                            {/* Upload Mode Selector has been removed per user request */}

                            {/* Error banner */}
                            {error && (
                                <div className="alert alert-danger m-3" role="alert">
                                    <div className="d-flex">
                                        <div><Icon name="alert-circle" size={24} className="alert-icon" /></div>
                                        <div>
                                            <h4 className="alert-title">Operation Failed</h4>
                                            <div className="text-secondary small">{error}</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* WS Reconnecting banner */}
                            {live.wsReconnecting && (
                                <div className="alert alert-warning m-3" role="alert">
                                    Connection lost. Attempting reconnect {live.reconnectAttempt}…
                                </div>
                            )}

                            {/* ── State Machine ── */}
                            <div className="d-flex flex-column p-0 flex-grow-1" style={{ minHeight: 0 }}>

                                {inferenceStatus === 'idle' && (
                                    <EmptyState onFilesSelected={addFilesAndAutoStart} disabled={isBackendOffline} />
                                )}

                                {(inferenceStatus === 'uploading' || inferenceStatus === 'starting') && (
                                    <UploadingState
                                        progress={progress}
                                        totalSize={totalSize}
                                        uploadedBytes={uploadedBytes}
                                        speedMBps={speedMBps}
                                        currentFileName={currentFileName}
                                    />
                                )}

                                {inferenceStatus === 'preparing' && (
                                    <PreparingState />
                                )}

                                {inferenceStatus === 'running' && mode === 'video' && (
                                    <LiveInferenceState
                                        videoRunId={videoRunId}
                                        status={live.status}
                                        hasStatus={live.hasStatus}
                                        elapsedSeconds={elapsedSecs}
                                        progress={live.progress}
                                        events={live.events}
                                        capabilities={live.capabilities}
                                        connectionState={live.connectionState}
                                        reconnectAttempt={live.reconnectAttempt}
                                        latestFrameBase64={live.latestFrameBase64}
                                    />
                                )}

                                {inferenceStatus === 'running' && mode === 'folder' && (() => {
                                    const startedVideoIds = new Set([
                                        ...Object.keys(live.progressByVideo).map(Number),
                                        ...Object.keys(live.statusByVideo).map(Number)
                                    ]);

                                    let activeIndex = 0;
                                    for (let i = 0; i < batchVideos.length; i++) {
                                        if (startedVideoIds.has(batchVideos[i].id)) {
                                            activeIndex = i;
                                        }
                                    }

                                    const activeVideo = batchVideos[activeIndex];

                                    const dynamicVideos = batchVideos.map((v, i) => ({
                                        ...v,
                                        status: (i < activeIndex) ? 'completed' : v.status
                                    }));

                                    const activeStatus = activeVideo ? live.statusByVideo[activeVideo.id] : null;
                                    const activeProgress = activeVideo ? (live.progressByVideo[activeVideo.id]?.progress || 0) : 0;

                                    return (
                                        <div className="d-flex flex-column h-100" style={{ flex: 1, minHeight: 0 }}>
                                            <BatchProgressHeader videos={dynamicVideos} currentVideo={activeVideo || null} currentProgress={activeProgress} />
                                            <LiveInferenceState
                                                videoRunId={activeVideo?.id}
                                                status={activeStatus}
                                                hasStatus={!!activeStatus}
                                                elapsedSeconds={elapsedSecs}
                                                progress={activeProgress}
                                                events={live.events}
                                                capabilities={live.capabilities}
                                                connectionState={live.connectionState}
                                                reconnectAttempt={live.reconnectAttempt}
                                                latestFrameBase64={live.latestFrameBase64}
                                            />
                                        </div>
                                    );
                                })()}

                                {inferenceStatus === 'completed' && mode === 'video' && (
                                    <CompletedState
                                        live={live}
                                        videoRunId={videoRunId}
                                        onReset={handleReset}
                                        batchFailed={live.batchStatus === 'failed'}
                                    />
                                )}

                                {inferenceStatus === 'completed' && mode === 'folder' && (
                                    <BatchResultsList
                                        videos={batchVideos}
                                        onReset={handleReset}
                                    />
                                )}

                                {inferenceStatus === 'failed' && (
                                    <div className="d-flex flex-column align-items-center justify-content-center py-5" style={{ flex: 1 }}>
                                        <h3 className="text-danger mb-2">Inference Failed</h3>
                                        <p className="text-secondary text-center" style={{ maxWidth: '420px' }}>
                                            {error || 'The batch failed. Check the logs below for details.'}
                                        </p>
                                        <button type="button" className="btn btn-primary rounded-3 mt-3" onClick={handleReset}>
                                            Try Again
                                        </button>
                                    </div>
                                )}

                                {inferenceStatus === 'interrupted' && (
                                    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center" style={{ flex: 1 }}>
                                        <div className="rounded-circle bg-danger-lt p-3 text-danger d-flex align-items-center justify-content-center mb-3" style={{ width: 64, height: 64 }}>
                                            <Icon name="alert-triangle" size={32} />
                                        </div>
                                        <h3 className="text-danger fw-bold mb-2">Server Restarted</h3>
                                        <p className="text-secondary mb-4" style={{ maxWidth: '420px' }}>
                                            Inference was interrupted due to a server restart or disconnection. Please restart the batch.
                                        </p>
                                        <button type="button" className="btn btn-outline-danger px-4 rounded-3" onClick={handleReset}>
                                            Start New Batch
                                        </button>
                                    </div>
                                )}

                                {inferenceStatus === 'cancelled' && (
                                    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center" style={{ flex: 1 }}>
                                        <div className="rounded-circle bg-warning-lt p-3 text-warning d-flex align-items-center justify-content-center mb-3" style={{ width: 64, height: 64 }}>
                                            <Icon name="x" size={32} />
                                        </div>
                                        <h3 className="text-warning fw-bold mb-2">Cancelled by User</h3>
                                        <p className="text-secondary mb-4" style={{ maxWidth: '420px' }}>
                                            The inspection batch was cancelled.
                                        </p>
                                        <button type="button" className="btn btn-outline-warning px-4 rounded-3" onClick={handleReset}>
                                            Start New Batch
                                        </button>
                                    </div>
                                )}

                                {inferenceStatus === 'upload_timeout' && (
                                    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center" style={{ flex: 1 }}>
                                        <div className="rounded-circle bg-danger-lt p-3 text-danger d-flex align-items-center justify-content-center mb-3" style={{ width: 64, height: 64 }}>
                                            <Icon name="clock" size={32} />
                                        </div>
                                        <h3 className="text-danger fw-bold mb-2">Upload Timeout</h3>
                                        <p className="text-secondary mb-4" style={{ maxWidth: '420px' }}>
                                            The upload process timed out or was abandoned.
                                        </p>
                                        <button type="button" className="btn btn-outline-danger px-4 rounded-3" onClick={handleReset}>
                                            Try Again
                                        </button>
                                    </div>
                                )}

                            </div>
                        </div>
                    </div>

                    {/* ── Live Log Sidebar ── */}
                    <div className="col-dash-side sidebar-scrollable">
                        <div className="d-flex flex-column gap-3" style={{ minHeight: 'min-content', height: '100%' }}>

                            {/* Stats row / Live Progress Panel – visible while inference is running */}
                            {(inferenceStatus === 'running' || inferenceStatus === 'preparing') && (
                                <LiveProgressPanel
                                    live={live}
                                    batchId={batchId}
                                    video={activeVideoToPass}
                                    batchVideos={batchVideos}
                                    elapsedSeconds={elapsedSecs}
                                />
                            )}

                            {/* Live Logs panel */}
                            <LiveTerminalLogViewer
                                live={live}
                                batchId={batchId}
                                activeVideo={activeVideoToPass}
                                batchVideos={batchVideos}
                                elapsedSeconds={elapsedSecs}
                                inferenceStatus={inferenceStatus}
                            />

                        </div>
                    </div>

                </div>
            </div>
        </LayoutShell>
    );
}
