import { useState, useCallback, useRef } from 'react';
import { UploadFile, UploadMode } from '../types/upload';
import { InferenceCardState } from '../types/inference';
import { isSupportedVideo, MAX_FILE_SIZE } from '../utils/fileValidation';
import { uploadVideo, uploadFolder } from '../services/upload';
import { startBatch } from '../services/batchService';

export const useUpload = () => {
  const [mode, setMode] = useState<UploadMode>('video');
  const [files, setFiles] = useState<UploadFile[]>([]);
  
  // New unified state machine
  const [inferenceStatus, setInferenceStatus] = useState<InferenceCardState>('idle');
  
  const [progress, setProgress] = useState<number>(0);
  const [speedMBps, setSpeedMBps] = useState<number>(0);
  const [uploadedBytes, setUploadedBytes] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  
  const [batchId, setBatchId] = useState<number | null>(null);
  const [videoRunId, setVideoRunId] = useState<number | null>(null); // For single video uploads

  // Refs for speed calculation
  const lastTimeRef = useRef<number>(0);
  const lastBytesRef = useRef<number>(0);

  const reset = useCallback(() => {
    setFiles([]);
    setInferenceStatus('idle');
    setProgress(0);
    setSpeedMBps(0);
    setUploadedBytes(0);
    setError(null);
    setBatchId(null);
    setVideoRunId(null);
  }, []);

  const setUploadMode = useCallback((newMode: UploadMode) => {
    setMode(newMode);
    reset();
  }, [reset]);

  const addFilesAndAutoStart = useCallback(async (newFileList: FileList | File[]) => {
    if (inferenceStatus !== 'idle' && inferenceStatus !== 'failed') return;

    setError(null);
    const fileArray = Array.from(newFileList);
    
    if (fileArray.length === 0) {
      setError(mode === 'folder' ? 'Selected folder is empty.' : 'No files selected.');
      return;
    }

    const processedFiles: UploadFile[] = [];
    fileArray.forEach((file) => {
      if (file.size > MAX_FILE_SIZE) return;
      if (!isSupportedVideo(file.name)) return;
      
      const fileId = `${file.name}-${file.size}-${file.lastModified}`;
      processedFiles.push({ id: fileId, file, name: file.name, size: file.size, status: 'Ready' });
    });

    if (processedFiles.length === 0) {
      setError('No valid video files found (check size limits and supported formats).');
      return;
    }

    if (mode === 'video' && processedFiles.length > 1) {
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
      if (mode === 'video') {
        response = await uploadVideo(processedFiles[0].file, batchName, onProgress);
      } else {
        const fileObjs = processedFiles.map(f => f.file);
        response = await uploadFolder(fileObjs, batchName, onProgress);
      }

      setBatchId(response.batch_id);
      if (response.video_run_id) setVideoRunId(response.video_run_id);
      else if (response.video_run_ids && response.video_run_ids.length > 0) {
         // for simplicity in UI if needed, grab the first one
         setVideoRunId(response.video_run_ids[0]);
      }

      // --- Auto Start Batch ---
      setInferenceStatus('starting');
      await startBatch(response.batch_id);
      
      setInferenceStatus('preparing'); // Waiting for WS to confirm running

    } catch (err: unknown) {
      setInferenceStatus('failed');
      setError(err instanceof Error ? err.message : 'An error occurred during upload or startup.');
    }
  }, [mode, inferenceStatus]);


  const totalVideos = files.length;
  const totalSize = files.reduce((acc, f) => acc + f.size, 0);

  return {
    mode,
    setUploadMode,
    files,
    addFilesAndAutoStart,
    inferenceStatus,
    setInferenceStatus, // Expose setter so WS hook can transition to 'running' or 'completed'
    progress,
    speedMBps,
    uploadedBytes,
    error,
    batchId,
    videoRunId,
    totalVideos,
    totalSize,
    reset
  };
};
