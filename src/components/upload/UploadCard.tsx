import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';

import { useUpload } from '@/hooks/useUpload';
import { useLiveInference } from '@/hooks/useWebSocket';

import { EmptyState } from './EmptyState';
import { UploadingState } from './UploadingState';
import { PreparingState } from './PreparingState';
import { LiveInferenceState } from './LiveInferenceState';
import { CompletedState } from './CompletedState';
import { BatchFileList } from './BatchFileList';
import { BatchResultsList } from './BatchResultsList';

import { getVideoRun, getBatchVideoRuns, outputVideoUrl } from '@/services/videoService';
import { getCyclesByVideoRun } from '@/services/cycleService';
import { CycleResponse, VideoRunResponse } from '@/types/inference';

/**
 * Top-level upload card that composes useUpload() + useLiveInference() with
 * every upload/* sub-component into one working flow.
 *
 * Key contract:
 *  - LiveInferenceState receives the real `status` (InspectionStatus | null)
 *    and `hasStatus` from the websocket hook — NOT zeros from old currentFrame/cycle props.
 *  - CompletedState receives a real `videoRunId` and `reportAvailable` flag.
 *  - Folder mode renders BatchFileList / BatchResultsList.
 */
export const UploadCard: React.FC = () => {
  const {
    mode,
    files,
    addFilesAndAutoStart,
    inferenceStatus,
    setInferenceStatus,
    progress,
    speedMBps,
    uploadedBytes,
    error,
    batchId,
    videoRunId,
    totalVideos,
    totalSize,
    reset,
  } = useUpload();

  const live = useLiveInference(batchId);

  // ── Elapsed time, running while anything is in flight ────────────────
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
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
        setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [inferenceStatus]);

  // ── Bridge websocket batch/finished events into the upload state machine ──
  useEffect(() => {
    if (inferenceStatus === 'preparing' && live.batchStatus === 'running') {
      setInferenceStatus('running');
    }
    if (live.finished && (inferenceStatus === 'preparing' || inferenceStatus === 'running')) {
      setInferenceStatus(live.batchStatus === 'failed' ? 'failed' : 'completed');
    }
  }, [live.batchStatus, live.finished, inferenceStatus, setInferenceStatus]);

  // ── Folder-mode: fetch the video list once we have a batch, refresh on completion ──
  const [batchVideos, setBatchVideos] = useState<VideoRunResponse[]>([]);
  useEffect(() => {
    if (!batchId || mode !== 'folder') return;
    let cancelled = false;
    const load = () => {
      getBatchVideoRuns(batchId)
        .then((v) => { if (!cancelled) setBatchVideos(v); })
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 3000);
    return () => { cancelled = true; clearInterval(id); };
  }, [batchId, mode, inferenceStatus]);

  // ── Single-video mode: fetch the completed run + cycles once finished ──
  const [singleVideo, setSingleVideo] = useState<VideoRunResponse | null>(null);
  const [cycles, setCycles] = useState<CycleResponse[]>([]);
  useEffect(() => {
    if (inferenceStatus !== 'completed' || mode !== 'video' || !videoRunId) return;
    getVideoRun(videoRunId).then(setSingleVideo).catch(() => {});
    getCyclesByVideoRun(videoRunId).then(setCycles).catch(() => {});
  }, [inferenceStatus, mode, videoRunId]);

  const handleReset = () => {
    setSingleVideo(null);
    setCycles([]);
    setBatchVideos([]);
    setElapsedSeconds(0);
    startTimeRef.current = null;
    reset();
  };

  const lastLog = live.logs.length > 0 ? live.logs[live.logs.length - 1].message : undefined;

  return (
    <AnimatePresence mode="wait">
      {inferenceStatus === 'idle' && (
        <EmptyState key="empty" onFilesSelected={addFilesAndAutoStart} />
      )}

      {inferenceStatus === 'uploading' && (
        <UploadingState
          key="uploading"
          progress={progress}
          totalSize={totalSize}
          uploadedBytes={uploadedBytes}
          speedMBps={speedMBps}
          currentFileName={
            totalVideos === 1 ? files[0]?.name ?? '' : `${totalVideos} files`
          }
        />
      )}

      {(inferenceStatus === 'starting' || inferenceStatus === 'preparing') && (
        <PreparingState key="preparing" />
      )}

      {inferenceStatus === 'running' && mode === 'video' && (
        <LiveInferenceState
          key="running-video"
          videoFile={files[0]?.file}
          status={live.status}
          hasStatus={live.hasStatus}
          lastLog={lastLog}
          elapsedSeconds={elapsedSeconds}
          progress={live.progress}
        />
      )}

      {inferenceStatus === 'running' && mode === 'folder' && (
        <BatchFileList
          key="running-folder"
          videos={batchVideos}
          statusByVideo={live.statusByVideo}
          progressByVideo={live.progressByVideo}
        />
      )}

      {inferenceStatus === 'completed' && mode === 'video' && (
        <CompletedState
          key="completed-video"
          cycles={cycles}
          outputVideoUrl={singleVideo?.output_video_path ? outputVideoUrl(singleVideo.output_video_path) : null}
          elapsedSeconds={elapsedSeconds}
          videoRunId={videoRunId}
          reportAvailable={!!singleVideo?.excel_report_path}
          onReset={handleReset}
        />
      )}

      {inferenceStatus === 'completed' && mode === 'folder' && (
        <BatchResultsList
          key="completed-folder"
          videos={batchVideos}
          elapsedSeconds={elapsedSeconds}
          onReset={handleReset}
        />
      )}

      {inferenceStatus === 'failed' && (
        <div key="failed" className="d-flex flex-column align-items-center justify-content-center py-5" style={{ flex: 1 }}>
          <h3 className="text-danger mb-2">Inference Failed</h3>
          <p className="text-secondary text-center" style={{ maxWidth: '420px' }}>
            {error || 'The batch failed. Check the logs below for details.'}
          </p>
          <button type="button" className="btn btn-primary rounded-3 mt-3" onClick={handleReset}>
            Try Again
          </button>
        </div>
      )}
    </AnimatePresence>
  );
};

export default UploadCard;
