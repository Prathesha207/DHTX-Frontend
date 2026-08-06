'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Logo from '@/components/layout/Logo';
import Icon from '@/components/ui/Icon';
import SettingsDrawer from '@/components/layout/SettingsDrawer';
import InferenceSettingsModal from '@/components/settings/InferenceSettingsModal';
import { useTheme } from '@/context/ThemeContext';
import { InferenceUploadCard, UploadStateSnapshot } from '@/components/features/isolated-inference/InferenceUploadCard';
import { getVideoRun } from '@/services/videoService';
import { useSystemHealth } from '@/hooks/useSystemHealth';
import ConnectionStatusIndicator from '@/components/layout/ConnectionStatusIndicator';
import { connectionManager } from '@/services/ConnectionManager';

export default function InferencePage() {
    const { theme, setTheme, setSettingsOpen } = useTheme();
    const [inferenceSettingsOpen, setInferenceSettingsOpen] = useState(false);
    const { health } = useSystemHealth();
    const [uploadState, setUploadState] = useState<UploadStateSnapshot | null>(null);
    const [elapsedSecs, setElapsedSecs] = useState(0);
    const startTimeRef = useRef<number | null>(null);
    const terminalRef = useRef<HTMLDivElement>(null);

    // Auto-scroll terminal logs
    useEffect(() => {
        if (terminalRef.current) {
            terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
        }
    }, [uploadState?.live?.logs]);

    useEffect(() => {
        let isMounted = true;
        const active = uploadState?.inferenceStatus === 'running' || uploadState?.inferenceStatus === 'starting' || uploadState?.inferenceStatus === 'uploading' || uploadState?.inferenceStatus === 'preparing';

        if (active && startTimeRef.current === null) {
            if (uploadState?.batchId && uploadState?.inferenceStatus === 'running') {
                import('@/services/batchService').then(({ getBatch }) => {
                    getBatch(uploadState.batchId!).then(batch => {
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
            if (uploadState?.inferenceStatus === 'idle') {
                startTimeRef.current = null;
                const timer = setTimeout(() => setElapsedSecs(0), 0);
                return () => clearTimeout(timer);
            }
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
    }, [uploadState?.inferenceStatus, uploadState?.batchId]);

    const totalFrames = uploadState?.live?.totalFrames ?? 0;

    // Track mounted state for hydration-safe theme toggle rendering
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, []);



    const toggleTheme = (e: React.MouseEvent) => {
        e.preventDefault();
        setTheme(theme === 'dark' ? 'light' : 'dark');
    };

    const currentFrame = uploadState?.live?.currentFrame ?? 0;
    const videoPctRaw = uploadState?.live?.videoProgress ?? (totalFrames > 0 ? Math.min(100, (currentFrame / totalFrames) * 100) : 0);
    const videoPct = Number.isInteger(videoPctRaw) ? videoPctRaw : Number(videoPctRaw.toFixed(1));

    const totalFiles = uploadState?.live?.totalVideos ?? 1;
    const completedVideos = uploadState?.live?.completedVideos ?? 0;
    const processingVideoNum = uploadState?.live?.currentVideo ?? 1;
    const batchPct = uploadState?.live?.batchProgress ?? (totalFiles > 0 ? Math.round((completedVideos / totalFiles) * 100) : 0);

    const currentFileName = uploadState?.live?.currentFilename ?? '---';

    return (
        <div className="page" style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Header */}
            <header className="navbar navbar-expand-md d-print-none flex-shrink-0">
                <div className="container-fluid px-3 px-md-4 d-flex align-items-center justify-content-between">

                    {/* Logo & Name */}
                    <div className="d-flex align-items-center gap-2">
                        <Logo showTitle={true} className="navbar-brand pe-0 me-3" />
                    </div>

                    {/* Right Utilities: Theme Icon, Settings Icon, Login Button */}
                    <div className="navbar-nav flex-row align-items-center gap-2 flex-nowrap flex-shrink-0" style={{ minWidth: 0 }}>
                        <ConnectionStatusIndicator />
                        {/* Live Inference Chips */}
                        {uploadState?.inferenceStatus === 'running' && (
                            <div className="d-none d-lg-flex align-items-center gap-2 me-2 flex-nowrap flex-shrink-0">
                                <div className="hchip flex-shrink-0 text-nowrap" style={{ width: '90px', justifyContent: 'center' }}><span className="dot" style={{ width: 6, height: 6, backgroundColor: '#33d17e', borderRadius: '50%', display: 'inline-block', boxShadow: '0 0 6px #33d17e' }}></span> Model <b className="ms-1">v2.4.1</b></div>
                                <div className="hchip flex-shrink-0 text-nowrap" style={{ width: '120px', justifyContent: 'center' }}>Elapsed <b className="ms-1">{
                                    (() => {
                                        const sec = elapsedSecs;
                                        const h = Math.floor(sec / 3600);
                                        const m = Math.floor((sec % 3600) / 60);
                                        const s = Math.floor(sec % 60);
                                        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                                    })()
                                }</b></div>
                                <div className="hchip flex-shrink-0 text-nowrap" style={{ width: '120px', justifyContent: 'center' }}>ETA <b className="ms-1">{
                                    (() => {
                                        if (completedVideos === 0) {
                                            const fps = uploadState?.live?.status?.perf?.fps ?? uploadState?.live?.fps ?? 0;
                                            if (fps > 0 && totalFrames > currentFrame) {
                                                const sec = Math.floor((totalFrames - currentFrame) / fps);
                                                const h = Math.floor(sec / 3600);
                                                const m = Math.floor((sec % 3600) / 60);
                                                const s = Math.floor(sec % 60);
                                                return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                                            }
                                            return 'Estimating...';
                                        }

                                        const remainingVideos = totalFiles - completedVideos;
                                        if (remainingVideos <= 0) return '00:00:00';

                                        const avgPerVideo = elapsedSecs / completedVideos;
                                        const sec = Math.floor(avgPerVideo * remainingVideos);

                                        const h = Math.floor(sec / 3600);
                                        const m = Math.floor((sec % 3600) / 60);
                                        const s = Math.floor(sec % 60);
                                        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                                    })()
                                }</b></div>
                            </div>
                        )}

                        {uploadState?.inferenceStatus !== 'running' && uploadState?.inferenceStatus !== 'preparing' && uploadState?.inferenceStatus !== 'starting' && health && (
                            <div className="d-none d-lg-flex align-items-center gap-2 me-2 flex-nowrap flex-shrink-0">
                                <div className="hchip flex-shrink-0 text-nowrap" style={{ justifyContent: 'center' }}>
                                    <Icon name="device-desktop-analytics" size={14} className="me-1" /> GPU: <b className="ms-1">{health.hardware?.gpu_memory || '0MB'}</b>
                                </div>
                                <div className="hchip flex-shrink-0 text-nowrap" style={{ justifyContent: 'center' }}>
                                    <Icon name="activity" size={14} className="me-1" /> Queue: <b className="ms-1">{health.queue_length || 0}</b>
                                </div>
                            </div>
                        )}

                        {/* Theme Toggle Icon */}
                        <div className="nav-item">
                            {mounted && (
                                <a
                                    href="#"
                                    onClick={toggleTheme}
                                    className="nav-link px-2 d-flex align-items-center justify-content-center"
                                    title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                                    aria-label="Toggle theme"
                                >
                                    <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} className="m-0" />
                                </a>
                            )}
                            {!mounted && (
                                <div className="nav-link px-2 d-flex align-items-center justify-content-center" style={{ width: 36 }}>
                                </div>
                            )}
                        </div>

                        {/* Settings Icon */}
                        <div className="nav-item">
                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setSettingsOpen(true);
                                }}
                                className="nav-link px-2 d-flex align-items-center justify-content-center"
                                title="Theme Settings"
                                aria-label="Theme Settings"
                            >
                                <Icon name="palette" size={20} className="m-0" />
                            </a>
                        </div>

                        {/* Inference Settings Icon */}
                        <div className="nav-item">
                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setInferenceSettingsOpen(true);
                                }}
                                className="nav-link px-2 d-flex align-items-center justify-content-center"
                                title="Inference Settings"
                                aria-label="Inference Settings"
                            >
                                <Icon name="settings" size={20} className="m-0" />
                            </a>
                        </div>

                        {/* Login Button */}
                        <div className="nav-item ms-1">
                            <Link href="/auth/sign-in" className="btn btn-primary d-flex align-items-center px-3" style={{ gap: '5px' }}>
                                <Icon name="user" size={18} className="m-0" />
                                <span>Login</span>
                            </Link>
                        </div>

                    </div>
                </div>
            </header>

            {/* Page Body: 2-Column Responsive Dashboard Layout */}
            <main className="page-body flex-fill my-0 py-3 px-3 px-md-4 overflow-auto" style={{ minHeight: 0 }}>
                <style dangerouslySetInnerHTML={{
                    __html: `
                  /*
                   * Responsive column heights for the inference page.
                   * On mobile/tablet the columns stack, so we use vh to give them
                   * a sensible height instead of the full-screen h-100 chain.
                   */
                  /* Mobile (< 576px): upload card = 50% viewport height */
                  @media (max-width: 575.98px) {
                    .col-upload-main { height: 50vh !important; }
                    .col-upload-side { height: auto !important; }
                  }
                  /* Tablet (576px – 991px): upload card = 75% viewport height */
                  @media (min-width: 576px) and (max-width: 991.98px) {
                    .col-upload-main { height: 75vh !important; }
                    .col-upload-side { height: auto !important; }
                  }
                  /* Desktop (≥ 992px): columns fill available height via h-100 chain */
                  
                  /* Header Chips */
                  .hchip {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    border-radius: 50px;
                    font-size: 0.75rem;
                    font-weight: 500;
                    background: var(--bs-tertiary-bg, rgba(120, 130, 140, 0.1));
                    color: var(--bs-body-color);
                    border: 1px solid var(--bs-border-color, rgba(120, 130, 140, 0.2));
                    white-space: nowrap;
                  }
                  .hchip b { font-weight: 700; }
                `}} />
                <div className="container-fluid h-100 p-0">
                    <div className="row g-3 h-100">

                        {/* Left Column (75-80% Width on Desktop) - Upload Card */}
                        <div className="col-upload-main col-12 col-lg-9 d-flex flex-column h-100">
                            <InferenceUploadCard onStateChange={setUploadState} />
                        </div>

                        {/* Right Column (20-25% Width on Desktop) - 2 Stacked Cards */}
                        <div className="col-upload-side col-12 col-lg-3 d-flex flex-column gap-3 h-100">

                            {(uploadState?.inferenceStatus === 'running' || uploadState?.inferenceStatus === 'preparing') ? (
                                <>
                                    {/* Card 1: BATCH STATUS (Running) */}
                                    <div className="card d-flex flex-column">
                                        <div className="card-header py-2 px-3 d-flex justify-content-between align-items-center">
                                            <h3 className="card-title text-secondary small m-0 d-flex align-items-center gap-2" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                                                    <rect x="3" y="3" width="18" height="18" rx="2" />
                                                    <path d="M3 9h18" />
                                                </svg>
                                                BATCH STATUS
                                            </h3>
                                            {(uploadState?.batchName || uploadState?.batchId) && (
                                                <span className="badge bg-secondary-lt">
                                                    {uploadState.batchName ? uploadState.batchName : `#${uploadState.batchId}`}
                                                </span>
                                            )}
                                        </div>
                                        <div className="card-body p-3 small d-flex flex-column justify-content-center">
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                <span className="text-secondary">Video:</span>
                                                <span className="fw-bold">{processingVideoNum} / {totalFiles}</span>
                                            </div>
                                            {/* <div className="d-flex justify-content-between align-items-center mb-2">
                                                <span className="text-secondary">Progress:</span>
                                                <span className="fw-bold text-primary">{batchPct}%</span>
                                            </div>
                                            <div className="progress progress-sm mb-3">
                                                <div className="progress-bar bg-primary" style={{ width: `${batchPct}%` }}></div>
                                            </div> */}
                                            <div className="mt-2 pt-3 border-top">
                                                <div className="text-secondary mb-1" style={{ fontSize: '0.7rem' }}>Current File</div>
                                                <div className="text-break text-primary fw-medium" title={currentFileName}>
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="icon icon-tabler icon-tabler-file-video me-2 text-secondary flex-shrink-0" width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                                        <path stroke="none" d="M0 0h24v24H0z" fill="none"></path>
                                                        <path d="M14 3v4a1 1 0 0 0 1 1h4"></path>
                                                        <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"></path>
                                                        <path d="M9 12l6 -3l-3 -3z" transform="rotate(90 12 11)"></path>
                                                    </svg>
                                                    {currentFileName}
                                                </div>
                                                <div className="d-flex justify-content-between align-items-center mt-2">
                                                    <span className="text-secondary" style={{ fontSize: '0.75rem' }}>Current Video:</span>
                                                    <span className="fw-bold" style={{ fontSize: '0.75rem' }}>{currentFrame} / {totalFrames} Frames ({videoPct}%)</span>
                                                </div>
                                                <div className="progress progress-sm mt-1">
                                                    <div className="progress-bar bg-info" style={{ width: `${videoPct}%` }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {/* Card 1: BATCH STATUS (Idle) */}
                                    <div className="card d-flex flex-column">
                                        <div className="card-header py-2 px-3">
                                            <h3 className="card-title text-secondary small m-0" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                                                BATCH STATUS
                                            </h3>
                                        </div>
                                        <div className="card-body p-3 small d-flex flex-column justify-content-center">
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary">AI Engine:</span>
                                                <span className="badge bg-success-lt text-success fw-semibold">Ready</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary">Device:</span>
                                                <span className="fw-bold">CUDA (GPU)</span>
                                            </div>
                                            <div className="d-flex justify-content-between">
                                                <span className="text-secondary">Pipeline:</span>
                                                <span>YOLO + SegNet</span>
                                            </div>
                                        </div>
                                    </div>

                                </>
                            )}
                            {/* Card 2: TERMINAL LOGS */}
                            <div className="card d-flex flex-column flex-grow-1 overflow-hidden" style={{ minHeight: '220px' }}>
                                <div className="card-header py-2 px-3 d-flex justify-content-between align-items-center">
                                    <h3 className="card-title text-secondary small m-0 d-flex align-items-center gap-2" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                                            <path d="M4 17l6-6-6-6M12 19h8" />
                                        </svg>
                                        TERMINAL LOGS
                                    </h3>
                                    <div className="d-flex align-items-center gap-2">
                                        <button 
                                            className="btn btn-sm btn-link text-secondary text-decoration-none p-0" 
                                            onClick={() => window.dispatchEvent(new Event('clear-live-logs'))}
                                            title="Clear Terminal"
                                        >
                                            <Icon name="trash" size={14} />
                                        </button>
                                        <button 
                                            className="btn btn-sm btn-link text-secondary text-decoration-none p-0" 
                                            onClick={() => {
                                                if (uploadState?.live?.currentVideoRunId) {
                                                    const apiBase = connectionManager.getApiBase();
                                                    window.open(`${apiBase}/logs/video/${uploadState.live.currentVideoRunId}`, '_blank');
                                                }
                                            }}
                                            title="Download Logs"
                                        >
                                            <Icon name="download" size={14} />
                                        </button>
                                        {uploadState?.inferenceStatus === 'running' && (
                                            <div className="d-flex align-items-center gap-1 text-success fw-bold ms-2" style={{ fontSize: '0.62rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                                <span className="spinner-grow spinner-grow-sm text-success" style={{ width: '6px', height: '6px' }}></span> LIVE
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="terminal-wrap theme-terminal-wrap" style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
                                    <div className="terminal-bg theme-terminal-bg" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.5 }}></div>
                                    <div className="terminal theme-terminal-text" ref={terminalRef} style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '10px 12px', fontSize: '0.72rem', position: 'relative', zIndex: 1 }}>
                                        {uploadState?.live?.logs?.map((log, i: number) => {
                                            const lvl = log.level?.toLowerCase() || 'info';
                                            const isError = lvl === 'error' || lvl === 'fail';
                                            const isWarn = lvl === 'warning' || lvl === 'warn';
                                            const isSuccess = lvl === 'success' || lvl === 'pass';

                                            // Fallback to info color, or perf color for others
                                            const tagColor = isError ? '#ff4d5e' : (isWarn ? '#ffb020' : (isSuccess ? '#33d17e' : (lvl === 'perf' ? '#22d3ee' : '#3fa9ff')));

                                            // Extract time
                                            const timeMatch = log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';

                                            return (
                                                <div key={log.id || i} className="term-line" style={{ lineHeight: 1.75, whiteSpace: 'pre-wrap', wordBreak: 'break-word', display: 'flex', gap: '8px', animation: 'fadeIn .3s ease forwards' }}>
                                                    {timeMatch && <span className="term-time" style={{ color: '#5b6577', flexShrink: 0 }}>{timeMatch}</span>}
                                                    <span className="term-tag" style={{ color: tagColor, flexShrink: 0, fontWeight: 800, width: '52px' }}>[{log.level.toUpperCase()}]</span>
                                                    <span className="term-msg flex-grow-1" style={{ minWidth: 0 }}>{log.message}</span>
                                                </div>
                                            );
                                        })}
                                        {uploadState?.inferenceStatus === 'running' && (
                                            <div className="term-line" style={{ lineHeight: 1.75 }}>
                                                <span className="term-cursor" style={{ display: 'inline-block', width: '6px', height: '12px', background: '#22d3ee', marginLeft: '2px', animation: 'blink 1s step-end infinite', verticalAlign: 'middle' }}></span>
                                            </div>
                                        )}
                                        {(!uploadState?.live?.logs || uploadState.live.logs.length === 0) && uploadState?.inferenceStatus !== 'running' && (
                                            <div className="text-secondary opacity-50 d-flex flex-column align-items-center justify-content-center h-100" style={{ fontSize: '0.7rem' }}>
                                                <Icon name="terminal" size={24} className="mb-2" />
                                                Waiting for logs...
                                            </div>
                                        )}
                                    </div>
                                    <style dangerouslySetInnerHTML={{
                                        __html: `
                                        @keyframes fadeIn{from{opacity:0; transform:translateY(2px);} to{opacity:1; transform:translateY(0);}}
                                        @keyframes blink{50%{opacity:0;}}
                                        .terminal::-webkit-scrollbar { width: 8px; height: 8px; }
                                        .terminal::-webkit-scrollbar-thumb { background: #2a3240; border-radius: 4px; }
                                        .terminal::-webkit-scrollbar-thumb:hover { background: #3a4457; }
                                        .terminal::-webkit-scrollbar-track { background: transparent; }
                                        
                                        /* Theme-aware terminal styles */
                                        .theme-terminal-wrap { background: #f8f9fa; }
                                        .theme-terminal-bg { background: repeating-linear-gradient(0deg, rgba(0,0,0,0.03) 0px, rgba(0,0,0,0.03) 1px, transparent 1px, transparent 3px); }
                                        .theme-terminal-text { color: #343a40; }
                                        
                                        [data-bs-theme="dark"] .theme-terminal-wrap { background: #070a0f; }
                                        [data-bs-theme="dark"] .theme-terminal-bg { background: repeating-linear-gradient(0deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 3px); }
                                        [data-bs-theme="dark"] .theme-terminal-text { color: #c7cede; }
                                    `}} />
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </main>

            {/* Slide-out Theme Customizer Drawer */}
            <SettingsDrawer />

            {/* Inference Settings Modal */}
            <InferenceSettingsModal
                isOpen={inferenceSettingsOpen}
                onClose={() => setInferenceSettingsOpen(false)}
            />
        </div>
    );
}
