"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LayoutShell from "@/components/layout/LayoutShell";

import EmptyState from "./components/EmptyState";
import UploadingState from "./components/UploadingState";
import InferenceView from "./components/InferenceView";
import { getBatchStatus } from "./services/batchApi";
import CompletedState from "./components/CompletedState";
import QueueSidebar from "./components/QueueSidebar";
import TerminalLogsCard, { LogLine } from "./components/TerminalLogsCard";
import InferenceSettingsModal from "./settings/InferenceSettingsModal";
import Icon from "@/components/ui/Icon";
import { showFloatingAlert } from "@/utils/alertUtils";
import { useSystemHealth } from "@/hooks/useSystemHealth";
import { useFolderQueue } from "./hooks/useFolderQueue";

import {
    uploadVideoFileWithProgress,
    fetchInferenceStatus,
    fetchActiveInference,
    stopInference,
    getWsUrl,
    getBaseUrl,
    UploadProgress,
    InferenceStatus,
    VideoUploadResponse,
} from "../demo/services/api";
import BatchStatusCard from "./components/BatchStatusCard";

// ─── Types ───────────────────────────────────────────────────────────────────
type PageState = "idle" | "uploading" | "processing" | "completed" | "failed" | "stopped";

/** 'single' = classic one-video flow, 'batch' = folder queue flow */
type UploadMode = "single" | "batch";

interface UploadState {
    progress: number;
    uploadedBytes: number;
    totalBytes: number;
    speedMBps: number;
    currentFileName: string;
}

const POLL_INTERVAL_MS = 2000;
const MAX_LOG_LINES = 200;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const nowStr = () =>
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function InferencePage() {
    const { isOffline } = useSystemHealth();
    const [pageState, setPageState] = useState<PageState>("idle");
    const [isInitializing, setIsInitializing] = useState(true);
    const [settingsOpen, setSettingsOpen] = useState(false);

    // ── Mode ───────────────────────────────────────────────────────────────────
    const [uploadMode, setUploadMode] = useState<UploadMode>("single");

    // ── Single-video upload state ──────────────────────────────────────────────
    const [uploadState, setUploadState] = useState<UploadState>({
        progress: 0, uploadedBytes: 0, totalBytes: 0, speedMBps: 0, currentFileName: "",
    });
    const uploadAbortControllerRef = useRef<AbortController | null>(null);

    // ── Inference state ────────────────────────────────────────────────────────
    const [videoId, setVideoId] = useState<string | null>(null);
    const [inferenceStatus, setInferenceStatus] = useState<InferenceStatus | null>(null);

    // ── WebSocket / stream ─────────────────────────────────────────────────────
    const [currentFrame, setCurrentFrame] = useState<string | null>(null);
    const [telemetry, setTelemetry] = useState<any>(null);
    const wsRef = useRef<WebSocket | null>(null);

    // ── Stop / error ───────────────────────────────────────────────────────────
    const [isStopping, setIsStopping] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // ── Terminal logs ──────────────────────────────────────────────────────────
    const [logs, setLogs] = useState<LogLine[]>([]);
    const addLog = useCallback((msg: string) => {
        setLogs((prev) => {
            const next = [...prev, { ts: nowStr(), msg }];
            return next.length > MAX_LOG_LINES ? next.slice(next.length - MAX_LOG_LINES) : next;
        });
    }, []);

    // ── Batch / folder queue state ─────────────────────────────────────────────
    const folderQueue = useFolderQueue();
    const [activeBatchId, setActiveBatchId] = useState<string | null>(null);

    // ── Restore active state on mount ─────────────────────────────────────────
    useEffect(() => {
        const checkActive = async () => {
            try {
                const active = await fetchActiveInference();
                if (active?.is_active && active.video_id) {
                    console.log("Found active inference, restoring state:", active);
                    setUploadMode(active.batch_id ? "batch" : "single");
                    setActiveBatchId(active.batch_id || null);
                    setVideoId(active.video_id);
                    setPageState("processing");
                    openWebSocket(active.video_id);
                    startPolling(active.video_id);
                }
            } finally {
                setIsInitializing(false);
            }
        };
        checkActive();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── Polling ────────────────────────────────────────────────────────────────
    const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const startPolling = useCallback(
        (vid: string) => {
            if (pollingRef.current) clearInterval(pollingRef.current);

            const poll = async () => {
                try {
                    const status = await fetchInferenceStatus(vid);
                    setInferenceStatus(status);

                    if (status.status === "COMPLETED") {
                        addLog(`✅ Inference COMPLETED — verdict: ${status.result.verdict ?? "—"}`);
                        // In batch mode: QueueSidebar drives next video; don't flip to 'completed' page
                        if (uploadMode === "single") {
                            setPageState("completed");
                            stopPollingAndWs();
                        } else {
                            // Stay in 'processing' state; QueueSidebar will trigger onCurrentVideoChange
                            stopPollingAndWs();
                        }
                    } else if (status.status === "FAILED") {
                        addLog("❌ Inference FAILED on the backend.");
                        if (uploadMode === "single") {
                            setPageState("failed");
                            stopPollingAndWs();
                        } else {
                            stopPollingAndWs();
                        }
                    } else if (status.status === "STOPPED") {
                        addLog("🛑 Inference STOPPED.");
                        if (uploadMode === "single") {
                            setPageState("stopped");
                            stopPollingAndWs();
                        } else {
                            stopPollingAndWs();
                        }
                    }
                } catch { /* ignore transient poll errors */ }
            };

            pollingRef.current = setInterval(poll, POLL_INTERVAL_MS);
            poll();
        },
        [addLog, uploadMode]
    );

    const stopPollingAndWs = useCallback(() => {
        if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
        }
        if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
            wsRef.current.close();
            wsRef.current = null;
        }
    }, []);

    // ── WebSocket ──────────────────────────────────────────────────────────────
    const openWebSocket = useCallback(
        (vid: string) => {
            if (wsRef.current) wsRef.current.close();

            const url = getWsUrl() + `?video_id=${vid}`;
            addLog(`🔌 Connecting to stream: ${url}`);
            const ws = new WebSocket(url);
            wsRef.current = ws;

            ws.onopen = () => addLog("🔌 Stream connected.");

            ws.onmessage = (event) => {
                try {
                    const payload = JSON.parse(event.data);
                    if (payload.telemetry?.video_id && payload.telemetry.video_id !== vid) return;

                    // Dispatch event for InferenceView to bypass React re-renders
                    window.dispatchEvent(new CustomEvent('inference-stream', { detail: payload }));

                    if (payload.image) setCurrentFrame(payload.image);
                    if (payload.telemetry) setTelemetry(payload.telemetry);
                } catch { /* ignore bad frames */ }
            };

            ws.onerror = () => addLog("⚠️ Stream connection error.");
            ws.onclose = () => {
                addLog("🔌 Stream disconnected.");
                if (wsRef.current === ws) {
                    addLog("🔄 Reconnecting in 2s...");
                    setTimeout(() => {
                        if (wsRef.current === ws) openWebSocket(vid);
                    }, 2000);
                }
            };
        },
        [addLog]
    );

    // ── Batch: when QueueSidebar reports a new current_video ──────────────────
    const handleCurrentVideoChange = useCallback((newVideoId: string | null) => {
        if (!newVideoId || newVideoId === videoId) return;
        addLog(`🎬 Next video: ${newVideoId}`);
        setVideoId(newVideoId);
        setCurrentFrame(null);
        setTelemetry(null);
        setInferenceStatus(null);
        setPageState("processing");
        openWebSocket(newVideoId);
        startPolling(newVideoId);
    }, [videoId, addLog, openWebSocket, startPolling]);

    const handleBatchComplete = useCallback(() => {
        addLog(`✅ Batch completely finished!`);
        setPageState("completed");
        stopPollingAndWs();
    }, [addLog, stopPollingAndWs]);

    // ── Folder selected ────────────────────────────────────────────────────────
    const handleFolderSelected = useCallback(
        async (files: FileList | File[]) => {
            if (isOffline) {
                showFloatingAlert("Backend Offline", "Cannot start inference while backend is disconnected.", "warning");
                return;
            }

            const fileList = files instanceof FileList ? files : (() => {
                const dt = new DataTransfer();
                files.forEach(f => dt.items.add(f));
                return dt.files;
            })();

            // Determine folder name from webkitRelativePath
            const firstFile = fileList[0] as any;
            const folderName = firstFile?.webkitRelativePath
                ? firstFile.webkitRelativePath.split("/")[0]
                : "Folder Upload";

            setUploadMode("batch");
            setVideoId(null);
            setActiveBatchId(null);
            setInferenceStatus(null);
            setCurrentFrame(null);
            setTelemetry(null);
            setIsStopping(false);
            setErrorMsg(null);
            setLogs([]);
            stopPollingAndWs();

            addLog(`📂 Starting folder upload: ${folderName} (${fileList.length} files)`);

            // Don't set pageState here — wait for firstVideoId to be known
            await folderQueue.startFolderUpload(fileList, folderName);
        },
        [isOffline, folderQueue, addLog, stopPollingAndWs]
    );

    // When folderQueue.batchId becomes available, show the sidebar but stay on idle
    useEffect(() => {
        if (folderQueue.batchId && !activeBatchId) {
            setActiveBatchId(folderQueue.batchId);
            // Don't set pageState yet — wait for firstVideoId
        }
    }, [folderQueue.batchId, activeBatchId]);

    // When folderQueue.firstVideoId is known, connect WS + start polling
    useEffect(() => {
        if (folderQueue.firstVideoId && !videoId && uploadMode === "batch") {
            const fvid = folderQueue.firstVideoId;
            addLog(`▶️ First video queued: ${fvid}`);
            setVideoId(fvid);
            setPageState("processing");
            openWebSocket(fvid);
            startPolling(fvid);
        }
    }, [folderQueue.firstVideoId, videoId, uploadMode, addLog, openWebSocket, startPolling]);

    // ── Tab visibility: force-reconnect WS + poll on reactivation ─────────────
    // Browsers throttle setInterval heavily on backgrounded tabs (sometimes to
    // ~once/minute). After minimizing overnight, the queue and live frame can go
    // stale. Force an immediate WS reconnect + poll when the tab becomes visible
    // or regains focus, instead of waiting for the next throttled tick.
    useEffect(() => {
        const handleVisibility = () => {
            if (document.visibilityState === "visible" && videoId && pageState === "processing") {
                // Only reconnect if the socket is actually closed/closing.
                // Avoid tearing down a perfectly healthy connection just because the window got focused!
                const ws = wsRef.current;
                if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
                    openWebSocket(videoId);
                }
                // It's safe to restart polling anytime, since it clears the old interval
                startPolling(videoId);
            }
        };
        document.addEventListener("visibilitychange", handleVisibility);
        window.addEventListener("focus", handleVisibility);
        return () => {
            document.removeEventListener("visibilitychange", handleVisibility);
            window.removeEventListener("focus", handleVisibility);
        };
    }, [videoId, pageState, openWebSocket, startPolling]);

    // ── Single file selected ──────────────────────────────────────────────────
    const handleFilesSelected = useCallback(
        async (files: FileList | File[], mode?: "video" | "folder") => {
            if (mode === "folder") {
                return handleFolderSelected(files);
            }

            if (isOffline) {
                showFloatingAlert("Backend Offline", "Cannot start inference while backend is disconnected.", "warning");
                return;
            }

            const file = Array.from(files)[0];
            if (!file) return;

            setUploadMode("single");
            setErrorMsg(null);
            setCurrentFrame(null);
            setTelemetry(null);
            setInferenceStatus(null);
            setVideoId(null);
            setLogs([]);
            setIsStopping(false);
            setActiveBatchId(null);

            setUploadState({
                progress: 0,
                uploadedBytes: 0,
                totalBytes: file.size,
                speedMBps: 0,
                currentFileName: file.name,
            });
            setPageState("uploading");
            addLog(`📤 Uploading: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`);

            const controller = new AbortController();
            uploadAbortControllerRef.current = controller;

            let result: VideoUploadResponse;
            try {
                result = await uploadVideoFileWithProgress(file, (prog: UploadProgress) => {
                    const pct = prog.totalBytes > 0 ? Math.round((prog.uploadedBytes / prog.totalBytes) * 100) : 0;
                    setUploadState({
                        progress: pct,
                        uploadedBytes: prog.uploadedBytes,
                        totalBytes: prog.totalBytes,
                        speedMBps: prog.speedMBps,
                        currentFileName: file.name,
                    });
                }, controller.signal);
            } catch (err: any) {
                if (controller.signal.aborted) {
                    addLog("🛑 Upload cancelled by user.");
                    setPageState("idle");
                    return;
                }
                const msg = err?.message ?? "Upload failed.";
                addLog(`❌ Upload error: ${msg}`);
                setErrorMsg(msg);
                showFloatingAlert("Upload Failed", msg, "danger");
                setPageState("failed");
                return;
            } finally {
                uploadAbortControllerRef.current = null;
            }

            const vid = result.id;
            addLog(`✅ Upload complete — video_id: ${vid}`);
            addLog(`🔄 Inference queued (${result.message})`);

            setVideoId(vid);
            if (result.batch_id) {
                setActiveBatchId(result.batch_id);
            }
            setPageState("processing");
            openWebSocket(vid);
            startPolling(vid);
        },
        [isOffline, addLog, openWebSocket, startPolling, handleFolderSelected]
    );

    // ── Cancel upload during uploading state ──────────────────────────────────
    const handleCancelUpload = useCallback(async () => {
        addLog("🛑 Cancelling active upload…");
        if (uploadAbortControllerRef.current) {
            uploadAbortControllerRef.current.abort();
            uploadAbortControllerRef.current = null;
        }

        if (uploadMode === "batch") {
            folderQueue.cancelUpload();
            if (activeBatchId) {
                try {
                    const { stopBatch } = await import("./services/batchApi");
                    await stopBatch(activeBatchId);
                } catch { /* ignore */ }
            }
        } else {
            try {
                await stopInference();
            } catch { /* ignore */ }
        }

        stopPollingAndWs();
        setPageState("idle");
        setVideoId(null);
        setActiveBatchId(null);
        showFloatingAlert("Upload Cancelled", "Upload and inference were cancelled.", "info");
    }, [addLog, uploadMode, activeBatchId, folderQueue, stopPollingAndWs]);

    // ── Stop button ────────────────────────────────────────────────────────────
    const handleStop = useCallback(async () => {
        setIsStopping(true);
        addLog("🛑 Stop requested…");

        if (uploadAbortControllerRef.current) {
            uploadAbortControllerRef.current.abort();
            uploadAbortControllerRef.current = null;
        }

        if (uploadMode === "batch") {
            folderQueue.cancelUpload();
        }

        try {
            if (uploadMode === "batch" && activeBatchId) {
                const { stopBatch } = await import("./services/batchApi");
                await stopBatch(activeBatchId);
                addLog("🛑 Batch stop command sent to backend.");
            } else {
                await stopInference();
                addLog("🛑 Single stop command sent to backend.");
            }
            setPageState("stopped");
            stopPollingAndWs();
        } catch (err: any) {
            addLog(`⚠️ Stop error: ${err?.message ?? "unknown"}`);
            showFloatingAlert("Stop Failed", "Could not stop the inference.", "danger");
            setIsStopping(false);
        }
    }, [addLog, stopPollingAndWs, uploadMode, activeBatchId, folderQueue]);

    // ── Reset to idle ──────────────────────────────────────────────────────────
    const handleReset = useCallback(() => {
        stopPollingAndWs();
        setPageState("idle");
        setVideoId(null);
        setInferenceStatus(null);
        setCurrentFrame(null);
        setTelemetry(null);
        setIsStopping(false);
        setErrorMsg(null);
        setUploadMode("single");
        setActiveBatchId(null);
    }, [stopPollingAndWs]);

    // ── Cleanup on unmount ─────────────────────────────────────────────────────
    useEffect(() => {
        return () => { stopPollingAndWs(); };
    }, [stopPollingAndWs]);

    // ── Telemetry → terminal log ────────────────────────────────────────────────
    const lastLoggedFrame = useRef<number>(-1);
    useEffect(() => {
        if (!telemetry?.video?.frame) return;
        const frame = telemetry.video.frame;
        if (frame - lastLoggedFrame.current >= 30) {
            lastLoggedFrame.current = frame;
            const state = telemetry.cycle?.state ?? "?";
            const fps = telemetry.video?.fps ?? 0;
            addLog(`🎬 Frame ${frame} | ${state} | ${fps.toFixed(1)} FPS`);
        }
    }, [telemetry, addLog]);

    // ── Derive sidebar props ───────────────────────────────────────────────────
    const batchName = inferenceStatus?.batch ?? undefined;
    const filename = (inferenceStatus?.filename ?? uploadState.currentFileName) || undefined;
    const dbStatus = inferenceStatus?.status ?? (pageState === "uploading" ? "QUEUED" : undefined);
    const verdict = inferenceStatus?.result?.verdict ?? null;

    // ── Folder upload progress pill ───────────────────────────────────────────
    const { progress: fqProgress, isDiscovering } = folderQueue;

    if (isInitializing) {
        return (
            <LayoutShell hideFooter fullHeight noContainer>
                <div className="d-flex align-items-center justify-content-center h-100">
                    <div className="spinner-border text-primary" role="status" />
                </div>
            </LayoutShell>
        );
    }

    // ─── Render ────────────────────────────────────────────────────────────────
    return (
        <LayoutShell hideFooter fullHeight noContainer>
            <InferenceSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

            <style>{`
                @media (min-width: 992px) {
                    .inference-viewport-lock {
                        overflow-y: hidden !important;
                    }
                    .inference-desktop-h-100 {
                        height: 100% !important;
                    }
                }
            `}</style>
            <div
                className="container-fluid d-flex flex-column p-3 inference-viewport-lock"
                style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden" }}
            >
                {/* Folder discovery progress pill */}
                {isDiscovering && (
                    <div className="alert alert-info py-2 mb-3 d-flex align-items-center gap-2 flex-shrink-0">
                        <span className="spinner-border spinner-border-sm" />
                        <span>
                            Uploading to queue: <strong>{fqProgress.enqueued}</strong> / <strong>{fqProgress.total}</strong> videos
                            {fqProgress.totalChunks > 1 && ` (chunk ${fqProgress.currentChunk}/${fqProgress.totalChunks})`}
                        </span>
                    </div>
                )}

                <div className="row flex-fill m-0 inference-desktop-h-100" style={{ minHeight: 0 }}>
                    {/* Main panel */}
                    <div
                        className="col-12 col-lg-9 d-flex flex-column p-0 pe-lg-3 pb-3 pb-lg-0 inference-desktop-h-100"
                        style={{ minHeight: 0 }}
                    >
                        <AnimatePresence mode="wait">
                            {pageState === "idle" && (
                                <EmptyState key="idle" onFilesSelected={handleFilesSelected} disabled={isOffline} />
                            )}

                            {pageState === "uploading" && (
                                <motion.div
                                    key="uploading"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="d-flex align-items-center justify-content-center w-100 h-100 flex-fill"
                                    style={{ minHeight: 0 }}
                                >
                                    <div
                                        className="card position-relative rounded-4 shadow-sm d-flex flex-column align-items-center justify-content-center"
                                        style={{
                                            width: "10000px",
                                            maxWidth: "100%",
                                            maxHeight: "100%",
                                            aspectRatio: "16/9",
                                            backgroundColor: 'var(--tblr-bg-surface)'
                                        }}
                                    >
                                        <UploadingState
                                            progress={uploadState.progress}
                                            totalSize={uploadState.totalBytes}
                                            uploadedBytes={uploadState.uploadedBytes}
                                            speedMBps={uploadState.speedMBps}
                                            currentFileName={uploadState.currentFileName}
                                            onCancel={handleCancelUpload}
                                        />
                                    </div>
                                </motion.div>
                            )}

                            {pageState === "processing" && (
                                <InferenceView
                                    key={videoId ?? "processing"}
                                    videoId={videoId!}
                                    filename={filename}
                                    onStop={handleStop}
                                    isStopping={isStopping}
                                    status={dbStatus}
                                />
                            )}

                            {(pageState === "completed" || pageState === "stopped" || pageState === "failed") && (
                                <motion.div
                                    key="result"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="d-flex align-items-center justify-content-center w-100 h-100 flex-fill"
                                    style={{ minHeight: 0 }}
                                >
                                    <div
                                        className="position-relative d-flex flex-column align-items-center justify-content-center p-4 text-center gap-2"
                                        style={{
                                            width: "10000px",
                                            maxWidth: "100%",
                                            maxHeight: "100%",
                                            aspectRatio: "16/9",
                                            border: '1.5px dashed var(--tblr-border-color)',
                                            backgroundColor: 'var(--tblr-bg-surface-secondary)',
                                            borderRadius: '0.5rem',
                                        }}
                                    >
                                        {pageState === "completed" && (
                                            <CompletedState
                                                uploadMode={uploadMode}
                                                activeBatchId={activeBatchId}
                                                verdict={verdict}
                                                onReset={handleReset}
                                            />
                                        )}
                                        {pageState === "stopped" && (
                                            <div
                                                className="d-flex flex-column align-items-center justify-content-center w-100 flex-fill gap-3 text-center p-4"
                                            >
                                                <span className="avatar avatar-xl bg-yellow-lt text-yellow rounded-circle">
                                                    <Icon name="player-stop" size={36} />
                                                </span>
                                                <div>
                                                    <h4 className="fw-bold mb-1">Inference Stopped</h4>
                                                    <p className="text-secondary mb-0" style={{ maxWidth: '360px' }}>
                                                        Inference was stopped manually. All completed cycles have been saved.
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-danger rounded-3 px-4"
                                                    onClick={handleReset}
                                                >
                                                    <Icon name="refresh" className="icon me-1" />
                                                    Start New Run
                                                </button>
                                            </div>
                                        )}
                                        {pageState === "failed" && (
                                            <div
                                                className="d-flex flex-column align-items-center justify-content-center w-100 flex-fill gap-3 text-center p-4"
                                            >
                                                <span className="avatar avatar-xl bg-danger-lt text-danger rounded-circle">
                                                    <Icon name="alert-circle" size={36} />
                                                </span>
                                                <div>
                                                    <h4 className="fw-bold mb-1 text-danger">Inference Failed</h4>
                                                    <p className="text-secondary mb-0" style={{ maxWidth: '360px' }}>
                                                        {errorMsg || 'An error occurred during inference. Please try again.'}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn btn-primary rounded-3 px-4"
                                                    onClick={handleReset}
                                                >
                                                    <Icon name="refresh" className="icon me-1" />
                                                    Try Again
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Sidebar */}
                    <motion.div
                        className="col-12 col-lg-3 d-flex flex-column p-0 inference-desktop-h-100"
                        style={{ minHeight: 0 }}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.1 }}
                    >
                        {/* Batch mode: show QueueSidebar */}
                        {uploadMode === "batch" && activeBatchId ? (
                            <QueueSidebar
                                batchId={activeBatchId}
                                onCurrentVideoChange={handleCurrentVideoChange}
                                onBatchComplete={handleBatchComplete}
                                telemetry={telemetry}
                            />
                        ) : (
                            /* Single-video mode: show classic BatchStatusCard */
                            <BatchStatusCard
                                batchName={batchName}
                                filename={filename}
                                status={dbStatus}
                                verdict={verdict}
                                onSettings={() => setSettingsOpen(true)}
                                onNewUpload={handleReset}
                                showNewUpload={pageState === "completed" || pageState === "failed" || pageState === "stopped"}
                            />
                        )}
                        <TerminalLogsCard lines={logs} onClear={() => setLogs([])} />
                    </motion.div>
                </div>
            </div>
        </LayoutShell>
    );
}
