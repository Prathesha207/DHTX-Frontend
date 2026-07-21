'use client';

import React, { useState, useEffect, useRef } from 'react';
import LayoutShell from '@/components/layout/LayoutShell';
import UploadModeSelector from '@/components/upload/UploadModeSelector';
import Icon from '@/components/ui/Icon';

// Hooks
import { useUpload } from '@/hooks/useUpload';
import { useLiveInference } from '@/hooks/useWebSocket';

// Upload flow components
import EmptyState from '@/components/upload/EmptyState';
import UploadingState from '@/components/upload/UploadingState';
import PreparingState from '@/components/upload/PreparingState';
import LiveInferenceState from '@/components/upload/LiveInferenceState';
import CompletedState from '@/components/upload/CompletedState';
import BatchProgressHeader from '@/components/upload/BatchProgressHeader';
import BatchResultsList from '@/components/upload/BatchResultsList';

// Services
import { getVideoRun, getBatchVideoRuns, outputVideoUrl } from '@/services/videoService';
import { getCyclesByVideoRun } from '@/services/cycleService';
import { CycleResponse, VideoRunResponse, LiveLog } from '@/types/inference';

export default function DashboardPage() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const {
        mode,
        setUploadMode,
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
        reset: resetUpload,
    } = useUpload();

    const live = useLiveInference(batchId);

    // ── Elapsed timer ──────────────────────────────────────────────────
    const [elapsedSecs, setElapsedSecs] = useState<number>(0);
    const startTimeRef = useRef<number | null>(null);

    useEffect(() => {
        const active = ['uploading', 'starting', 'preparing', 'running'].includes(inferenceStatus);
        if (active && startTimeRef.current === null) {
            startTimeRef.current = Date.now();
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
        return () => clearInterval(id);
    }, [inferenceStatus]);

    // ── Bridge WS → state machine ──────────────────────────────────────
    useEffect(() => {
        if (inferenceStatus === 'preparing') {
            if (live.batchStatus === 'running' || live.hasStatus || live.progress > 0 || live.logs.length > 0) {
                setInferenceStatus('running');
            }
        }
        if (live.finished && (inferenceStatus === 'preparing' || inferenceStatus === 'running')) {
            setInferenceStatus(live.batchStatus === 'failed' ? 'failed' : 'completed');
        }
    }, [live.batchStatus, live.hasStatus, live.progress, live.logs.length, live.finished, inferenceStatus, setInferenceStatus]);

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

    // ── Single-video: fetch REST data on completion ────────────────────
    const [singleVideo, setSingleVideo] = useState<VideoRunResponse | null>(null);
    const [finalCycles, setFinalCycles] = useState<CycleResponse[]>([]);
    useEffect(() => {
        if (inferenceStatus !== 'completed' || mode !== 'video' || !videoRunId) return;
        getVideoRun(videoRunId).then(setSingleVideo).catch(() => { });
        getCyclesByVideoRun(videoRunId).then(setFinalCycles).catch(() => { });
    }, [inferenceStatus, mode, videoRunId]);

    if (!mounted) return null;

    const handleReset = () => {
        resetUpload();
        setSingleVideo(null);
        setFinalCycles([]);
        setBatchVideos([]);
        setElapsedSecs(0);
        startTimeRef.current = null;
    };

    const currentFileName = totalVideos === 1 ? (files[0]?.name ?? '') : `${totalVideos} files`;
    const lastLogMsg = live.logs.length > 0 ? live.logs[live.logs.length - 1].message : undefined;

    // Colour-code log levels
    const logLevelStyle = (level: string): string => {
        if (level === 'error') return 'text-danger';
        if (level === 'warning') return 'text-warning';
        return 'text-secondary';
    };

    const logLevelIcon = (level: string): string => {
        if (level === 'error') return 'alert-circle';
        if (level === 'warning') return 'alert-triangle';
        return 'info-circle';
    };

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

                <div className="dashboard-row">

                    {/* ── Main Inference Panel ── */}
                    <div className="col-dash-main">
                        <div className="card h-100 d-flex flex-column border-dashed" style={{ minHeight: 0, overflow: 'hidden' }}>

                            {/* Upload Mode Selector – only when idle */}
                            {inferenceStatus === 'idle' && (
                                <div className="border-bottom p-3">
                                    <UploadModeSelector mode={mode} onChange={setUploadMode} disabled={false} />
                                </div>
                            )}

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
                                    <EmptyState onFilesSelected={addFilesAndAutoStart} disabled={false} />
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
                                        videoFile={files.length > 0 ? files[0].file : undefined}
                                        videoRunId={videoRunId}
                                        status={live.status}
                                        hasStatus={live.hasStatus}
                                        lastLog={lastLogMsg}
                                        elapsedSeconds={elapsedSecs}
                                        progress={live.progress}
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
                                            <BatchProgressHeader videos={dynamicVideos as any} currentVideo={activeVideo || null} />
                                            <LiveInferenceState
                                                videoFile={undefined}
                                                videoRunId={activeVideo?.id}
                                                status={activeStatus}
                                                hasStatus={!!activeStatus}
                                                lastLog={lastLogMsg}
                                                elapsedSeconds={elapsedSecs}
                                                progress={activeProgress}
                                            />
                                        </div>
                                    );
                                })()}

                                {inferenceStatus === 'completed' && mode === 'video' && (
                                    <CompletedState
                                        cycles={finalCycles}
                                        outputVideoUrl={singleVideo?.output_video_path ? outputVideoUrl(singleVideo.output_video_path) : null}
                                        elapsedSeconds={elapsedSecs}
                                        videoRunId={videoRunId}
                                        reportAvailable={!!singleVideo?.excel_report_path}
                                        onReset={handleReset}
                                    />
                                )}

                                {inferenceStatus === 'completed' && mode === 'folder' && (
                                    <BatchResultsList
                                        videos={batchVideos}
                                        elapsedSeconds={elapsedSecs}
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

                            </div>
                        </div>
                    </div>

                    {/* ── Live Log Sidebar ── */}
                    <div className="col-dash-side sidebar-scrollable">
                        <div className="d-flex flex-column gap-3" style={{ minHeight: 'min-content', height: '100%' }}>

                            {/* Stats row – visible while inference is running */}
                            {(inferenceStatus === 'running' || inferenceStatus === 'preparing') && (
                                <div className="card">
                                    <div className="card-body py-2">
                                        <div className="row g-2 text-center">
                                            <div className="col-4">
                                                <div className="text-secondary" style={{ fontSize: '0.7rem' }}>FRAME</div>
                                                <div className="font-weight-bold" style={{ fontSize: '1rem', fontFamily: 'monospace' }}>
                                                    {live.status?.frame ?? live.currentFrame ?? 0}
                                                </div>
                                            </div>
                                            <div className="col-4">
                                                <div className="text-secondary" style={{ fontSize: '0.7rem' }}>FPS</div>
                                                <div className="font-weight-bold text-success" style={{ fontSize: '1rem', fontFamily: 'monospace' }}>
                                                    {live.status?.fps ?? 0}
                                                </div>
                                            </div>
                                            <div className="col-4">
                                                <div className="text-secondary" style={{ fontSize: '0.7rem' }}>CYCLE</div>
                                                <div className="font-weight-bold text-primary" style={{ fontSize: '1rem', fontFamily: 'monospace' }}>
                                                    {live.status?.cycle_no ?? 0}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Live Logs panel */}
                            <div className="card d-flex flex-column" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                                <div className="card-header d-flex align-items-center justify-content-between py-2">
                                    <h3 className="card-title mb-0" style={{ fontSize: '0.85rem' }}>
                                        Live Logs
                                    </h3>
                                    {live.wsConnected && (
                                        <span className="d-flex align-items-center gap-1" style={{ fontSize: '0.7rem', color: '#3ecf6e' }}>
                                            <span className="rounded-circle" style={{ width: 7, height: 7, display: 'inline-block', background: '#3ecf6e' }} />
                                            Connected
                                        </span>
                                    )}
                                    {live.wsReconnecting && (
                                        <span className="d-flex align-items-center gap-1" style={{ fontSize: '0.7rem', color: '#e0b23c' }}>
                                            <span className="spinner-border spinner-border-sm" style={{ width: 8, height: 8, borderWidth: '1.5px' }} />
                                            Reconnecting…
                                        </span>
                                    )}
                                </div>
                                <div
                                    className="card-body p-2 sidebar-scrollable"
                                    style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}
                                    ref={(el) => {
                                        // Auto-scroll to bottom when new logs arrive
                                        if (el) el.scrollTop = el.scrollHeight;
                                    }}
                                >
                                    {live.logs.length === 0 ? (
                                        <div className="text-secondary text-center py-4" style={{ fontSize: '0.8rem' }}>
                                            {inferenceStatus === 'idle'
                                                ? 'Upload a video to begin inference.'
                                                : 'Waiting for logs…'}
                                        </div>
                                    ) : (
                                        [...live.logs].reverse().map((log: LiveLog) => (
                                            <div key={log.id} className="log-entry">
                                                <span className={`log-icon ${logLevelStyle(log.level)}`}>
                                                    <Icon name={logLevelIcon(log.level)} size={12} />
                                                </span>
                                                <span className={`log-msg ${logLevelStyle(log.level)}`}>
                                                    {log.message}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </LayoutShell>
    );
}
