// 'use client';

// import React, { useEffect, useRef, useState } from 'react';
// import { motion } from 'framer-motion';
// import Icon from '../../ui/Icon';

// // Real upload + inference pipeline — same hooks used by Dashboard
// import { useUpload } from '@/hooks/useUpload';
// import { useLiveInference } from '@/hooks/useWebSocket';
// import { connectionManager } from '@/services/ConnectionManager';

// // Clean canvas renderer (no overlays)
// import InferenceCanvas from './InferenceCanvas';
// import CompletedState from '@/components/domain/inference/CompletedState';

// // ─── Helpers ─────────────────────────────────────────────────────────────────

// const formatBytes = (bytes: number, decimals = 2): string => {
//   if (bytes === 0) return '0 Bytes';
//   const k = 1024;
//   const dm = decimals < 0 ? 0 : decimals;
//   const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
//   const i = Math.floor(Math.log(bytes) / Math.log(k));
//   return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
// };

// // ─── Component ───────────────────────────────────────────────────────────────

// import { InferenceLiveState, InferenceCardState } from '@/types/inference';
// import { UploadFile } from '@/types/upload';

// export interface UploadStateSnapshot {
//   live: InferenceLiveState;
//   batchId: number | null;
//   batchName: string | null;
//   videoRunId: number | null;
//   videoRunIds: number[];
//   inferenceStatus: InferenceCardState;
//   files: UploadFile[];
// }

// interface InferenceUploadCardProps {
//   onStateChange?: (state: UploadStateSnapshot) => void;
// }

// export const InferenceUploadCard: React.FC<InferenceUploadCardProps> = ({ onStateChange }) => {
//   // ── Real upload pipeline (same as Dashboard) ──────────────────────────────
//   const {
//     addFilesAndAutoStart,
//     addLocalPathAndAutoStart,
//     inferenceStatus,
//     setInferenceStatus,
//     progress,
//     speedMBps,
//     uploadedBytes,
//     totalSize,
//     files,
//     totalVideos,
//     error,
//     batchId,
//     batchName,
//     videoRunId,
//     videoRunIds,
//     isBackendOffline,
//     isHydrating,
//     reset: resetUpload,
//   } = useUpload({ streamHud: true });

//   // ── Real WebSocket inference stream (same as Dashboard) ───────────────────
//   const live = useLiveInference(batchId);

//   const [showRoi, setShowRoi] = useState(false);

//   const handleStopInference = async () => {
//     if (batchId) {
//       try {
//         const apiBase = connectionManager.getApiBase();
//         await fetch(`${apiBase}/batches/${batchId}/cancel`, { method: 'POST' });
//         // Immediately transition to interrupted state so UI is clean
//         setInferenceStatus('interrupted');
//       } catch (err) {
//         console.error('Failed to cancel batch:', err);
//       }
//     }
//   };

//   const handleToggleRoi = () => {
//     const nextState = !showRoi;
//     setShowRoi(nextState);
//     if (live.sendToggleRoi) {
//       live.sendToggleRoi(nextState);
//     }
//   };

//   // ── Bridge WS → state machine (identical to Dashboard) ───────────────────
//   useEffect(() => {
//     if (inferenceStatus === 'preparing') {
//       if (live.batchStatus === 'running' || live.hasStatus || (live.videoProgress ?? 0) > 0 || live.logs.length > 0) {
//         setInferenceStatus('running');
//       }
//     }
//     if (live.batchStatus === 'stopping') {
//       setInferenceStatus('stopping');
//     } else if (live.finished && (inferenceStatus === 'preparing' || inferenceStatus === 'running' || inferenceStatus === 'stopping')) {
//       if (live.batchStatus === 'interrupted' || live.batchStatus === 'cancelled' || live.batchStatus === 'stopped' || live.connectionState === 'INTERRUPTED') {
//         setInferenceStatus('interrupted');
//       } else if (live.batchStatus === 'failed') {
//         setInferenceStatus('failed');
//       } else {
//         // 'completed' OR 'failed-but-with-results': show CompletedState so the
//         // user can see cycle counts, verdict, and download the report.
//         setInferenceStatus('completed');
//       }
//     }
//   }, [live.batchStatus, live.hasStatus, live.videoProgress, live.logs.length, live.finished, live.connectionState, inferenceStatus, setInferenceStatus]);

//   // Sync state to parent
//   useEffect(() => {
//     if (onStateChange) {
//       onStateChange({ live, batchId, batchName, videoRunId, videoRunIds, inferenceStatus, files });
//     }
//   }, [live, batchId, batchName, videoRunId, videoRunIds, inferenceStatus, files, onStateChange]);


//   // ── File input refs ───────────────────────────────────────────────────────
//   const fileInputRef = useRef<HTMLInputElement>(null);
//   const folderInputRef = useRef<HTMLInputElement>(null);

//   // Detect Electron environment
//   const isElectron = typeof window !== 'undefined' && !!(window as any).electron;

//   const handleFileClick = async () => {
//     if (isElectron) {
//       try {
//         const paths: string[] = await (window as any).electron.selectFile({
//           filters: [{ name: 'Videos', extensions: ['mp4', 'avi', 'mov', 'mkv', 'wmv', 'mpeg', 'mpg', 'm4v', 'webm', 'flv', '3gp', 'ts'] }],
//         });
//         if (paths && paths.length > 0) {
//           const videoPath = paths[0];
//           await addLocalPathAndAutoStart(videoPath, 'video');
//         }
//       } catch (e) {
//         console.error('Electron file select error', e);
//       }
//     } else {
//       fileInputRef.current?.click();
//     }
//   };

//   const handleFolderClick = async () => {
//     if (isElectron) {
//       try {
//         const paths: string[] = await (window as any).electron.selectFolder({});
//         if (paths && paths.length > 0) {
//           const folderPath = paths[0];
//           await addLocalPathAndAutoStart(folderPath, 'folder');
//         }
//       } catch (e) {
//         console.error('Electron folder select error', e);
//       }
//     } else {
//       folderInputRef.current?.click();
//     }
//   };

//   const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     if (e.target.files && e.target.files.length > 0) {
//       addFilesAndAutoStart(Array.from(e.target.files), 'video');
//     }
//     e.target.value = '';
//   };

//   const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     if (e.target.files && e.target.files.length > 0) {
//       addFilesAndAutoStart(Array.from(e.target.files), 'folder');
//     }
//     e.target.value = '';
//   };

//   const handleReset = () => {
//     resetUpload();
//   };

//   // ── Circular progress geometry ────────────────────────────────────────────
//   const radius = 55;
//   const stroke = 6;
//   const normalizedRadius = radius - stroke / 2;
//   const circumference = normalizedRadius * 2 * Math.PI;
//   const strokeDashoffset = circumference - (progress / 100) * circumference;

//   const currentFileName =
//     totalVideos === 1 ? (files[0]?.name ?? '') : `${totalVideos} files`;

//   // ─── Render ────────────────────────────────────────────────────────────────
//   return (
//     <div
//       className={`card w-100 h-100 d-flex flex-column position-relative border-0 shadow-sm ${inferenceStatus === 'running' ? 'p-0' : 'p-3'
//         }`}
//       style={{ backgroundColor: 'transparent' }}
//     >
//       {/* Hidden file inputs */}
//       <input
//         type="file"
//         ref={fileInputRef}
//         onChange={handleFileChange}
//         className="d-none"
//         accept=".mp4,.avi,.mov,.mkv,.wmv,.mpeg,.mpg"
//       />
//       <input
//         type="file"
//         ref={folderInputRef}
//         onChange={handleFolderChange}
//         className="d-none"
//         {...({
//           webkitdirectory: '',
//           directory: '',
//           multiple: true,
//         } as unknown as React.InputHTMLAttributes<HTMLInputElement>)}
//       />

//       <style>{`
//         @keyframes uc-float {
//           0%, 100% { transform: translateY(0px); }
//           50%       { transform: translateY(-5px); }
//         }
//         .uc-floating-icon { animation: uc-float 2.8s ease-in-out infinite; }

//         .uc-pill {
//           display: inline-flex;
//           align-items: center;
//           gap: 8px;
//           color: var(--tblr-secondary);
//           padding: 8px 14px;
//           border-radius: 999px;
//           text-align: center;
//           font-size: clamp(0.7rem, 1vw + 0.3rem, 0.85rem);
//         }

//         .uc-inner-box {
//           padding: clamp(0.75rem, 2vh + 0.5vw, 3rem);
//           gap: clamp(0.6rem, 1.5vh + 0.5vw, 2.5rem);
//         }

//         .uc-icon-wrapper {
//           width: clamp(60px, 8vh + 4vw, 140px);
//           height: clamp(60px, 8vh + 4vw, 140px);
//         }
//         .uc-icon-svg {
//           width: clamp(32px, 4vh + 2vw, 72px);
//           height: clamp(32px, 4vh + 2vw, 72px);
//         }

//         .uc-btn {
//           padding-top: clamp(0.5rem, 1vh + 0.2rem, 0.8rem);
//           padding-bottom: clamp(0.5rem, 1vh + 0.2rem, 0.8rem);
//         }
//       `}</style>

//       {/* ── HYDRATING / LOADING ─────────────────────────────────────────── */}
//       {isHydrating && (
//         <div className="d-flex flex-column w-100 h-100 bg-surface rounded-3 overflow-hidden placeholder-glow" style={{ border: '1px solid var(--tblr-border-color)' }}>
//           <div className="card-header d-flex justify-content-between align-items-center py-2 px-3 border-bottom">
//             <div className="d-flex align-items-center w-50">
//               <div className="placeholder rounded flex-shrink-0 me-2" style={{ width: 18, height: 18 }}></div>
//               <div className="placeholder col-8 rounded" style={{ height: 18 }}></div>
//             </div>
//             <div className="d-flex gap-2">
//               <div className="placeholder rounded" style={{ width: 85, height: 32 }}></div>
//               <div className="placeholder rounded" style={{ width: 125, height: 32 }}></div>
//             </div>
//           </div>
//           <div className="card-body p-0 flex-fill d-flex align-items-center justify-content-center bg-black">
//             <div className="spinner-border text-secondary opacity-50" role="status" style={{ width: '3rem', height: '3rem' }}></div>
//           </div>
//         </div>
//       )}

//       {/* ── IDLE ─────────────────────────────────────────────────────────── */}
//       {!isHydrating && inferenceStatus === 'idle' && (
//         <div
//           className="d-flex flex-column align-items-center justify-content-center rounded-3 w-100 flex-fill text-center uc-inner-box"
//           style={{
//             border: '1.5px dashed var(--tblr-border-color)',
//             backgroundColor: 'var(--tblr-bg-surface)',
//             transition: 'border-color 0.2s ease, background-color 0.2s ease',
//             overflow: 'hidden',
//             minHeight: 0,
//           }}
//         >
//           {/* Upload illustration */}
//           <div
//             className="d-flex align-items-center justify-content-center flex-shrink-0 position-relative uc-icon-wrapper"
//             style={{ color: 'var(--tblr-primary)' }}
//           >
//             <svg viewBox="0 0 800 600" className="position-absolute w-100 h-100" style={{ top: 0, left: 0, pointerEvents: 'none', transform: 'scale(1.4)' }}>
//               <path
//                 d="M125.93 300.392C125.93 346.056 174.224 379.274 195.614 416.213C217.61 454.339 222.991 512.425 260.996 534.543C297.935 555.933 350.519 532.034 396.183 532.034C441.848 532.034 494.432 555.945 531.371 534.543C569.376 512.547 574.757 454.339 596.753 416.213C618.143 379.274 666.437 346.165 666.437 300.392C666.437 254.618 618.034 221.509 596.753 184.57C574.757 146.444 569.376 88.2364 531.371 66.2405C494.432 44.8504 441.848 68.7491 396.183 68.7491C350.519 68.7491 297.935 44.8383 260.996 66.2405C222.87 88.2364 217.61 146.444 195.614 184.57C174.224 221.618 125.93 254.727 125.93 300.392Z"
//                 fill="#066FD1"
//                 style={{ fill: 'var(--tblr-illustrations-primary, var(--tblr-primary, #066FD1))' }}
//                 opacity="0.1"
//               />
//             </svg>
//             <Icon name="cloud-upload" stroke={1.5} className="uc-floating-icon m-0 position-relative uc-icon-svg" style={{ zIndex: 1 }} />
//           </div>

//           <div className="d-flex flex-column gap-1 align-items-center">
//             <h3 className="h2 mb-0">Upload or Browse</h3>
//             <p className="text-secondary mb-0" style={{ maxWidth: '420px' }}>
//               Upload a single video or select an entire folder to begin AI inference.
//             </p>
//           </div>

//           {isBackendOffline && (
//             <div className="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mb-1" style={{ maxWidth: '480px', borderRadius: '0.5rem' }}>
//               <Icon name="server-off" size={18} className="text-danger flex-shrink-0" />
//               <span className="small text-danger fw-semibold">Unable to connect to the backend server. Please ensure the backend is running.</span>
//             </div>
//           )}

//           <div className="row g-3 w-100 justify-content-center" style={{ maxWidth: '480px' }}>
//             <div className="col-6">
//               <button
//                 onClick={handleFileClick}
//                 type="button"
//                 disabled={isBackendOffline}
//                 className="btn btn-primary w-100 px-2 px-sm-3 d-flex align-items-center justify-content-center gap-1 gap-sm-2 rounded-3 shadow-sm h-100 uc-btn"
//               >
//                 <Icon name="video" className="icon m-0" />
//                 <span className="fw-semibold text-truncate">Upload Video</span>
//               </button>
//             </div>
//             <div className="col-6">
//               <button
//                 onClick={handleFolderClick}
//                 type="button"
//                 disabled={isBackendOffline}
//                 className="btn btn-white w-100 px-2 px-sm-3 d-flex align-items-center justify-content-center gap-1 gap-sm-2 rounded-3 h-100 uc-btn"
//               >
//                 <Icon name="folder" className="icon m-0 text-primary" />
//                 <span className="fw-semibold text-body text-truncate">Select Folder</span>
//               </button>
//             </div>
//           </div>

//           {/* Divider — hidden on mobile */}
//           <div
//             className="d-none d-sm-block w-100 border-top"
//             style={{ maxWidth: '720px', borderColor: 'var(--tblr-border-color)' }}
//           />

//           {/* Features row — hidden on mobile */}
//           <div className="d-none d-sm-flex row g-2 g-md-3 w-100 justify-content-center" style={{ maxWidth: '800px' }}>
//             <div className="col-6 col-lg-4">
//               <div className="d-flex align-items-center justify-content-center justify-content-lg-start gap-2 text-start h-100">
//                 <span className="bg-blue text-white avatar flex-shrink-0"><Icon name="video" /></span>
//                 <div className="d-flex flex-column text-truncate">
//                   <span className="fw-bold lh-sm text-body">Multiple Formats</span>
//                   <span className="text-secondary small opacity-75">MP4, AVI, MOV</span>
//                 </div>
//               </div>
//             </div>
//             <div className="col-6 col-lg-4">
//               <div className="d-flex align-items-center justify-content-center justify-content-lg-start gap-2 text-start h-100">
//                 <span className="bg-green text-white avatar flex-shrink-0"><Icon name="shield-check" /></span>
//                 <div className="d-flex flex-column text-truncate">
//                   <span className="fw-bold lh-sm text-body">Secure Upload</span>
//                   <span className="text-secondary small opacity-75">Files are private</span>
//                 </div>
//               </div>
//             </div>
//             <div className="col-6 col-lg-4">
//               <div className="d-flex align-items-center justify-content-center justify-content-lg-start gap-2 text-start h-100">
//                 <span className="bg-yellow text-white avatar flex-shrink-0"><Icon name="map" /></span>
//                 <div className="d-flex flex-column text-truncate">
//                   <span className="fw-bold lh-sm text-body">Fast Processing</span>
//                   <span className="text-secondary small opacity-75">Quick AI results</span>
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* Info pill — hidden on mobile */}
//           <div className="d-none d-sm-inline-flex uc-pill text-secondary">
//             <Icon name="info-circle" className="icon m-0 flex-shrink-0" />
//             <span>Large files are supported&nbsp;•&nbsp;Best results with 720p or higher</span>
//           </div>
//         </div>
//       )}

//       {/* ── UPLOADING / STARTING ─────────────────────────────────────────── */}
//       {(inferenceStatus === 'uploading' || inferenceStatus === 'starting') && (
//         <motion.div
//           initial={{ opacity: 0, scale: 0.95 }}
//           animate={{ opacity: 1, scale: 1 }}
//           className="d-flex flex-column align-items-center justify-content-center w-100 flex-fill text-center p-3"
//           style={{
//             border: '1.5px dashed var(--tblr-border-color)',
//             backgroundColor: 'var(--tblr-bg-surface)',
//             borderRadius: '0.5rem',
//           }}
//         >
//           <div className="w-100 d-flex justify-content-center align-items-center mb-3">
//             <h4 className="fw-bold mb-0 text-body me-2">
//               {inferenceStatus === 'starting' ? 'Starting Inference' : 'Active Upload'}
//             </h4>
//             <span className="badge bg-blue-lt px-2 py-1 rounded-pill">{totalVideos} file(s)</span>
//           </div>

//           <div className="d-flex flex-column align-items-center justify-content-center w-100" style={{ maxWidth: '400px' }}>
//             <div className="position-relative d-flex align-items-center justify-content-center mb-2" style={{ width: 120, height: 120 }}>
//               <svg height="120" width="120" className="position-absolute" style={{ top: 0, left: 0 }}>
//                 <circle stroke="var(--tblr-border-color)" fill="transparent" strokeWidth="2" strokeDasharray="6 6" r={normalizedRadius - 8} cx="60" cy="60" />
//                 <circle stroke="var(--tblr-border-color)" fill="transparent" strokeWidth={stroke} r={normalizedRadius} cx="60" cy="60" opacity={0.5} />
//                 <motion.circle
//                   stroke="var(--tblr-primary)"
//                   fill="transparent"
//                   strokeWidth={stroke}
//                   strokeDasharray={circumference + ' ' + circumference}
//                   strokeLinecap="round"
//                   r={normalizedRadius}
//                   cx="60"
//                   cy="60"
//                   initial={{ strokeDashoffset: circumference }}
//                   animate={{ strokeDashoffset }}
//                   transition={{ duration: 0.3, ease: 'easeOut' }}
//                   transform="rotate(-90 60 60)"
//                 />
//               </svg>
//               <div className="d-flex flex-column align-items-center justify-content-center position-absolute w-100 h-100 mt-2">
//                 <div className="h2 mb-0" style={{ fontWeight: 800, lineHeight: 1 }}>
//                   {inferenceStatus === 'starting' ? '✓' : `${Math.round(progress)}%`}
//                 </div>
//                 <div className="text-secondary" style={{ fontSize: '0.75rem', fontWeight: 500 }}>
//                   {inferenceStatus === 'starting' ? 'Queued' : 'Uploading...'}
//                 </div>
//               </div>
//             </div>

//             {inferenceStatus === 'uploading' && (
//               <div className="text-center mb-2 w-100">
//                 <span className="text-secondary fw-medium" style={{ fontSize: '0.85rem' }}>
//                   {formatBytes(uploadedBytes)} / {formatBytes(totalSize)}&nbsp;•&nbsp;{speedMBps.toFixed(1)} MB/s
//                 </span>
//               </div>
//             )}

//             <div className="d-flex align-items-center justify-content-center gap-2 text-secondary fw-medium w-100 px-3">
//               <Icon name="file-video" size={16} className="text-primary flex-shrink-0" />
//               <span className="text-truncate" style={{ maxWidth: '100%' }}>{currentFileName || 'Uploading...'}</span>
//             </div>
//           </div>
//         </motion.div>
//       )}

//       {/* ── PREPARING ───────────────────────────────────────────────────── */}
//       {inferenceStatus === 'preparing' && (
//         <motion.div
//           initial={{ opacity: 0 }}
//           animate={{ opacity: 1 }}
//           className="d-flex flex-column align-items-center justify-content-center w-100 flex-fill gap-3"
//           style={{
//             border: '1.5px dashed var(--tblr-border-color)',
//             backgroundColor: 'var(--tblr-bg-surface)',
//             borderRadius: '0.5rem',
//           }}
//         >
//           <div className="spinner-border text-primary" role="status" style={{ width: '2.5rem', height: '2.5rem' }} />
//           <div className="text-center">
//             <div className="fw-semibold mb-1">
//               {live.batchStatus === 'queued' ? 'Queued for inference…' : 'Preparing inference…'}
//             </div>
//             <div className="text-secondary small font-monospace">
//               {live.batchStatus === 'queued' ? 'Waiting for previous batch to finish' : 'Waiting for model to initialise'}
//             </div>
//           </div>
//         </motion.div>
//       )}

//       {/* ── RUNNING ─────────────────────────────────────────────────────── */}
//       {inferenceStatus === 'running' && (
//         <div className="d-flex flex-column w-100 h-100 bg-surface rounded-3 overflow-hidden" style={{ border: '1px solid var(--tblr-border-color)' }}>
//           <div className="card-header d-flex justify-content-between align-items-center py-2 px-3 border-bottom">
//             <h3 className="card-title text-truncate mb-0" style={{ maxWidth: '50%', fontSize: '0.95rem' }}>
//               <Icon name="video" className="me-2 text-primary" size={18} />
//               {currentFileName}
//             </h3>

//             <div className="d-flex gap-2">
//               <button
//                 type="button"
//                 className={`btn btn-sm ${showRoi ? 'btn-primary' : 'btn-outline-secondary'}`}
//                 style={{ fontWeight: 600 }}
//                 onClick={handleToggleRoi}
//               >
//                 <Icon name="focus-centered" size={16} className="me-1" />
//                 {showRoi ? 'Hide ROI' : 'Show ROI'}
//               </button>
//               <button
//                 type="button"
//                 className="btn btn-danger btn-sm"
//                 style={{ fontWeight: 600 }}
//                 onClick={handleStopInference}
//               >
//                 <Icon name="player-stop" size={16} className="me-1" />
//                 Stop Inference
//               </button>
//             </div>
//           </div>

//           <div className="card-body p-0 flex-fill position-relative bg-black">
//             <InferenceCanvas
//               videoRunId={live.currentVideoRunId ?? videoRunId}
//               anomalyStatus={live.status?.decision?.vote}
//               onReset={handleReset}
//               live={live}
//               showRoi={showRoi}
//             />
//           </div>
//         </div>
//       )}

//       {/* ── COMPLETED ───────────────────────────────────────────────────── */}
//       {inferenceStatus === 'completed' && (
//         <CompletedState
//           live={live}
//           videoRunId={live.currentVideoRunId ?? videoRunId}
//           onReset={handleReset}
//           batchFailed={live.batchStatus === 'failed'}
//           batchId={batchId}
//           totalVideos={totalVideos}
//         />
//       )}

//       {/* ── FAILED ──────────────────────────────────────────────────────── */}
//       {inferenceStatus === 'failed' && (
//         <motion.div
//           initial={{ opacity: 0 }}
//           animate={{ opacity: 1 }}
//           className="d-flex flex-column align-items-center justify-content-center w-100 flex-fill gap-3 text-center p-4"
//           style={{
//             border: '1.5px dashed var(--tblr-border-color)',
//             backgroundColor: 'var(--tblr-bg-surface)',
//             borderRadius: '0.5rem',
//           }}
//         >
//           <span className="avatar avatar-xl bg-danger-lt text-danger rounded-circle">
//             <Icon name="alert-circle" size={36} />
//           </span>
//           <div>
//             <h4 className="fw-bold mb-1 text-danger">Inference Failed</h4>
//             <p className="text-secondary mb-0" style={{ maxWidth: '360px' }}>
//               {error || 'An error occurred during inference. Please try again.'}
//             </p>
//           </div>
//           <button
//             type="button"
//             className="btn btn-primary rounded-3 px-4"
//             onClick={handleReset}
//           >
//             <Icon name="refresh" className="icon me-1" />
//             Try Again
//           </button>
//         </motion.div>
//       )}

//       {/* ── INTERRUPTED ─────────────────────────────────────────────────── */}
//       {inferenceStatus === 'interrupted' && (
//         <motion.div
//           initial={{ opacity: 0 }}
//           animate={{ opacity: 1 }}
//           className="d-flex flex-column align-items-center justify-content-center w-100 flex-fill gap-3 text-center p-4"
//           style={{
//             border: '1.5px dashed var(--tblr-border-color)',
//             backgroundColor: 'var(--tblr-bg-surface)',
//             borderRadius: '0.5rem',
//           }}
//         >
//           <span className="avatar avatar-xl bg-yellow-lt text-yellow rounded-circle">
//             <Icon name="player-stop" size={36} />
//           </span>
//           <div>
//             <h4 className="fw-bold mb-1">Inference Stopped</h4>
//             <p className="text-secondary mb-0" style={{ maxWidth: '360px' }}>
//               Inference was stopped. All completed cycles and results have been saved.
//             </p>
//           </div>
//           <button
//             type="button"
//             className="btn btn-outline-danger rounded-3 px-4"
//             onClick={handleReset}
//           >
//             <Icon name="refresh" className="icon me-1" />
//             Start New Batch
//           </button>
//         </motion.div>
//       )}
//     </div>
//   );
// };

// export default InferenceUploadCard;
