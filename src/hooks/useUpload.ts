import { useState, useCallback, useRef, useEffect } from 'react';
import { UploadFile, UploadMode } from '../types/upload';
import { InferenceCardState } from '../types/inference';
import { isSupportedVideo, MAX_FILE_SIZE } from '../utils/fileValidation';
import { uploadVideo, uploadFolder, uploadLocalFolder, uploadLocalVideo } from '../services/upload';
import { startBatch } from '../services/batchService';
import { getBatchVideoRuns } from '../services/videoService';
import { showFloatingAlert } from '../utils/alertUtils';
import { connectionManager } from '../services/ConnectionManager';

export interface UseUploadOptions {
  streamHud?: boolean;
}

export const useUpload = (options: UseUploadOptions = {}) => {
  const [mode, setMode] = useState<UploadMode>('video');
  const [files, setFiles] = useState<UploadFile[]>([]);
  
  // New unified state machine
  const [inferenceStatus, setInferenceStatus] = useState<InferenceCardState>('idle');
  
  const [progress, setProgress] = useState<number>(0);
  const [speedMBps, setSpeedMBps] = useState<number>(0);
  const [uploadedBytes, setUploadedBytes] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  
  const [batchId, setBatchId] = useState<number | null>(null);
  const [batchName, setBatchName] = useState<string | null>(null);
  const [videoRunId, setVideoRunId] = useState<number | null>(null); // For single video uploads
  const [videoRunIds, setVideoRunIds] = useState<number[]>([]); // For folder uploads
  const [isBackendOffline, setIsBackendOffline] = useState<boolean>(false);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const apiBase = connectionManager.getApiBase();
        const res = await fetch(`${apiBase}/`, { method: 'GET', signal: AbortSignal.timeout(10000) as unknown as RequestInit['signal'] });
        setIsBackendOffline(!res.ok);
      } catch {
        setIsBackendOffline(true);
      }
    };
    checkBackend();
    const timer = setInterval(checkBackend, 5000);
    return () => clearInterval(timer);
  }, []);

  // Refs for speed calculation
  const lastTimeRef = useRef<number>(0);
  const lastBytesRef = useRef<number>(0);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem('active_batch_id');
      localStorage.removeItem('active_mode');
      localStorage.removeItem('active_video_run_id');
    } catch {}
    setFiles([]);
    setInferenceStatus('idle');
    setProgress(0);
    setSpeedMBps(0);
    setUploadedBytes(0);
    setError(null);
    setBatchId(null);
    setBatchName(null);
    setVideoRunId(null);
    setVideoRunIds([]);
  }, []);

  // On mount, check if there's an active batch in local storage that we should resume watching
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const activeBatchId = localStorage.getItem('active_batch_id');
        const activeMode = localStorage.getItem('active_mode') as UploadMode;
        const activeVideoRunId = localStorage.getItem('active_video_run_id');

        if (activeBatchId && activeMode) {
          setBatchId(Number(activeBatchId));
          setMode(activeMode);
          if (activeVideoRunId) {
            setVideoRunId(Number(activeVideoRunId));
            setVideoRunIds([Number(activeVideoRunId)]);
          }
          // Fetch initial batch state to verify it still exists or has finished
          const apiBase = connectionManager.getApiBase();
          fetch(`${apiBase}/batches/${activeBatchId}`)
            .then(res => res.json())
            .then(batch => {
              if (batch && batch.status === 'completed') {
                setInferenceStatus('completed');
                setProgress(100);
              } else if (batch && (batch.status === 'interrupted' || batch.status === 'cancelled')) {
                setInferenceStatus('interrupted');
              } else if (batch && batch.status === 'failed') {
                setInferenceStatus('failed');
                setError('Batch failed during previous session.');
              } else if (batch && batch.status === 'running') {
                setInferenceStatus('running');
              } else {
                setInferenceStatus('idle'); // Default if unknown state
              }
            })
            .catch(() => {
              // If fetch fails (e.g. 404 or backend down), clear stale localStorage so the
              // user is returned to the idle upload screen instead of stuck in 'preparing'.
              try {
                localStorage.removeItem('active_batch_id');
                localStorage.removeItem('active_mode');
                localStorage.removeItem('active_video_run_id');
              } catch {}
              setInferenceStatus('idle');
            })
            .finally(() => {
              setIsHydrating(false);
            });
        } else {
          setIsHydrating(false);
        }
      } catch {
        setIsHydrating(false);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Sync video run list across tabs when batchId is active
  useEffect(() => {
    if (!batchId) return;
    let cancelled = false;
    const syncVideos = () => {
      getBatchVideoRuns(batchId)
        .then((videos) => {
          if (cancelled || !videos || videos.length === 0) return;

          setVideoRunIds(prev => {
            const newIds = videos.map(v => v.id);
            if (prev.length === newIds.length && prev.every((id, idx) => id === newIds[idx])) {
              return prev;
            }
            return newIds;
          });

          setFiles(prevFiles => {
            if (prevFiles.length === videos.length && prevFiles.every((f, i) => f.name === videos[i].input_filename)) {
              return prevFiles;
            }
            return videos.map(v => ({
              id: String(v.id),
              file: new File([], v.input_filename),
              name: v.input_filename,
              size: 0,
              status: v.status === 'completed' ? 'Complete' : (v.status === 'failed' ? 'Failed' : 'Ready')
            }));
          });

          setVideoRunId(prev => prev || (videos.length > 0 ? videos[0].id : null));
        })
        .catch(() => {});
    };
    syncVideos();
    const timer = setInterval(syncVideos, 3000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [batchId]);

  const setUploadMode = useCallback((newMode: UploadMode) => {
    setMode(newMode);
    reset();
  }, [reset]);

  const addFilesAndAutoStart = useCallback(async (newFileList: FileList | File[], selectedMode?: UploadMode) => {
    if (inferenceStatus !== 'idle' && inferenceStatus !== 'failed') return;

    // Convert newFileList to Array SYNCHRONOUSLY before any async/await!
    // Why? Because newFileList is often a live DOM FileList (e.target.files),
    // and onChange handlers clear e.target.value = '' immediately after calling addFilesAndAutoStart.
    // If we wait until after `await fetch(...)`, e.target.files is already empty!
    const fileArray = Array.from(newFileList);
    const activeMode = selectedMode || mode;

    if (fileArray.length === 0) {
      const msg = activeMode === 'folder' ? 'Selected folder is empty.' : 'No files selected.';
      setError(msg);
      showFloatingAlert('Selection Error', msg, 'warning');
      return;
    }

    const apiBase = connectionManager.getApiBase();
    try {
      const ping = await fetch(`${apiBase}/`, { method: 'GET', signal: AbortSignal.timeout(3000) as unknown as RequestInit['signal'] });
      if (!ping.ok) throw new Error('OFFLINE');
    } catch {
      setInferenceStatus('failed');
      const msg = 'Cannot start inference. The backend server is unavailable. Please start the backend and try again.';
      setError(msg);
      showFloatingAlert('Server Offline', msg, 'danger');
      return;
    }

    if (selectedMode && selectedMode !== mode) {
      setMode(selectedMode);
    }

    setError(null);

    const processedFiles: UploadFile[] = [];
    fileArray.forEach((file) => {
      if (file.size > MAX_FILE_SIZE) return;
      if (!isSupportedVideo(file.name)) return;
      
      const fileId = `${file.name}-${file.size}-${file.lastModified}`;
      processedFiles.push({ id: fileId, file, name: file.name, size: file.size, status: 'Ready' });
    });

    if (processedFiles.length === 0) {
      const msg = 'No valid video files found (check size limits and supported formats).';
      setError(msg);
      showFloatingAlert('Unsupported File', msg, 'warning');
      return;
    }

    if (activeMode === 'video' && processedFiles.length > 1) {
      // Just take the first one for single video mode
      processedFiles.splice(1);
    }

    setFiles(processedFiles);
    
    // --- Auto Start Upload ---
    setInferenceStatus('uploading');
    setProgress(0);
    setSpeedMBps(0);
    setUploadedBytes(0);
    setError(null);

    lastTimeRef.current = Date.now();
    lastBytesRef.current = 0;

    try {
      const batchName = 'auto_batch_' + Date.now();
      
      const onProgress = (percent: number, loaded: number) => {
        setProgress(percent);
        setUploadedBytes(loaded);
        
        const now = Date.now();
        const timeDiff = (now - lastTimeRef.current) / 1000; // seconds
        if (timeDiff >= 0.5) { // update speed every 500ms
          const bytesDiff = loaded - lastBytesRef.current;
          const speed = bytesDiff / timeDiff / (1024 * 1024); // MB/s
          setSpeedMBps(Number(speed.toFixed(1)));
          
          lastTimeRef.current = now;
          lastBytesRef.current = loaded;
        }
      };

      let response;
      if (activeMode === 'video') {
        response = await uploadVideo(processedFiles[0].file, batchName, null, onProgress);
      } else {
        const fileObjs = processedFiles.map(f => f.file);
        response = await uploadFolder(fileObjs, batchName, null, onProgress);
      }

      setBatchId(response.batch_id);
      if (response.batch_name) setBatchName(response.batch_name);
      
      if (response.video_run_id) {
        setVideoRunId(response.video_run_id);
        setVideoRunIds([response.video_run_id]);
      }
      else if (response.video_run_ids && response.video_run_ids.length > 0) {
         // for simplicity in UI if needed, grab the first one
         setVideoRunId(response.video_run_ids[0]);
         setVideoRunIds(response.video_run_ids);
      }

      try {
        localStorage.setItem('active_batch_id', String(response.batch_id));
        localStorage.setItem('active_mode', activeMode);
        if (response.video_run_id) {
          localStorage.setItem('active_video_run_id', String(response.video_run_id));
        } else if (response.video_run_ids && response.video_run_ids.length > 0) {
          localStorage.setItem('active_video_run_id', String(response.video_run_ids[0]));
        }
      } catch {}

      // --- Auto Start Batch ---
      setInferenceStatus('starting');
      
      const streamHud = options.streamHud ?? true;
      await startBatch(response.batch_id, streamHud);
      
      setInferenceStatus('preparing'); // Waiting for WS to confirm running

    } catch (err: unknown) {
      setInferenceStatus('failed');
      const errMsg = err instanceof Error ? err.message : String(err);
      if (errMsg === 'OFFLINE' ||
          errMsg.toLowerCase().includes('fetch') || 
          errMsg.toLowerCase().includes('network') || 
          errMsg.toLowerCase().includes('connect') || 
          errMsg.toLowerCase().includes('refused') ||
          errMsg.toLowerCase().includes('load failed') ||
          errMsg.toLowerCase().includes('offline')) {
        const msg = 'Cannot start inference. The backend server is unavailable. Please start the backend and try again.';
        setError(msg);
        showFloatingAlert('Server Offline', msg, 'danger');
      } else {
        const msg = errMsg || 'An error occurred during upload or startup.';
        setError(msg);
        showFloatingAlert('Upload Error', msg, 'danger');
      }
    }
  }, [mode, inferenceStatus, options.streamHud]);

  /**
   * Electron-only: start inference from a path already on disk.
   * Calls POST /upload/local-video or /upload/local-folder — no file bytes sent.
   * @param localPath  absolute path string from window.electron.selectFile/selectFolder
   * @param localMode  'video' | 'folder'
   */
  const addLocalPathAndAutoStart = useCallback(async (localPath: string, localMode: 'video' | 'folder') => {
    if (inferenceStatus !== 'idle' && inferenceStatus !== 'failed') return;

    const apiBase = connectionManager.getApiBase();
    try {
      const ping = await fetch(`${apiBase}/`, { method: 'GET', signal: AbortSignal.timeout(10000) as unknown as RequestInit['signal'] });
      if (!ping.ok) throw new Error('OFFLINE');
    } catch {
      setInferenceStatus('failed');
      const msg = 'Cannot start inference. The backend server is unavailable. Please start the backend and try again.';
      setError(msg);
      return;
    }

    if (localMode !== mode) setMode(localMode);
    setError(null);

    // Create a synthetic UploadFile so the UI shows the name
    const displayName = localPath.replace(/\\/g, '/').split('/').pop() ?? localPath;
    const syntheticFile: import('../types/upload').UploadFile = {
      id: localPath,
      file: new File([], displayName),
      name: displayName,
      size: 0,
      status: 'Ready',
    };
    setFiles([syntheticFile]);
    setInferenceStatus('uploading'); // show progress spinner briefly
    setProgress(50);

    try {
      const batchName = 'auto_batch_' + Date.now();
      let response;

      if (localMode === 'video') {
        response = await uploadLocalVideo(localPath, batchName);
      } else {
        response = await uploadLocalFolder(localPath, batchName);
      }

      setProgress(100);
      setBatchId(response.batch_id);
      if (response.batch_name) setBatchName(response.batch_name);

      if (response.video_run_id) {
        setVideoRunId(response.video_run_id);
        setVideoRunIds([response.video_run_id]);
      } else if (response.video_run_ids && response.video_run_ids.length > 0) {
        setVideoRunId(response.video_run_ids[0]);
        setVideoRunIds(response.video_run_ids);
      }

      try {
        localStorage.setItem('active_batch_id', String(response.batch_id));
        localStorage.setItem('active_mode', localMode);
      } catch {}

      setInferenceStatus('starting');
      const streamHud = options.streamHud ?? true;
      await startBatch(response.batch_id, streamHud);
      setInferenceStatus('preparing');

    } catch (err: unknown) {
      setInferenceStatus('failed');
      const errMsg = err instanceof Error ? err.message : String(err);
      const msg = errMsg || 'An error occurred while registering the local path.';
      setError(msg);
    }
  }, [mode, inferenceStatus, options.streamHud]);


  const totalVideos = files.length;
  const totalSize = files.reduce((acc, f) => acc + f.size, 0);

  return {
    mode,
    setUploadMode,
    files,
    addFilesAndAutoStart,
    addLocalPathAndAutoStart,
    inferenceStatus,
    setInferenceStatus, // Expose setter so WS hook can transition to 'running' or 'completed'
    progress,
    speedMBps,
    uploadedBytes,
    error,
    batchId,
    batchName,
    videoRunId,
    videoRunIds,
    totalVideos,
    totalSize,
    isBackendOffline,
    reset
  };
};
