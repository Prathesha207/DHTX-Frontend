"use client";

/**
 * useFolderQueue.ts
 *
 * Manages the complete folder → batch upload pipeline.
 * - Filters video files from the FileList (no blob content read up front)
 * - Creates a batch
 * - Builds adaptive chunks (≤25 files, ≤MAX_CHUNK_BYTES)
 * - Uploads one chunk at a time (sequential, not parallel)
 * - Exposes progress and batchId
 *
 * Once a video is QUEUED on the backend, the DB owns its state.
 * This hook only tracks the upload/discovery phase.
 */

import { useCallback, useRef, useState } from "react";
import { createBatch, enqueueBulk } from "../services/batchApi";
import { showFloatingAlert } from "@/utils/alertUtils";

const ALLOWED_EXTENSIONS = new Set([
  ".mp4", ".avi", ".mov", ".mkv", ".wmv", ".mpeg", ".mpg", ".m4v", ".webm", ".ts",
]);

const MAX_FILES_PER_CHUNK = 25;
const MAX_CHUNK_BYTES = 200 * 1024 * 1024; // 200 MB

export interface FolderQueueProgress {
  total: number;         // total video files discovered in folder
  enqueued: number;      // successfully sent to backend queue
  failedToEnqueue: number;
  currentChunk: number;
  totalChunks: number;
}

export interface FolderQueueResult {
  batchId: string | null;
  firstVideoId: string | null;
  progress: FolderQueueProgress;
  isDiscovering: boolean;
  startFolderUpload: (files: FileList, folderName?: string) => Promise<void>;
  cancelUpload: () => void;
}

function isVideoFile(file: File): boolean {
  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext);
}

/**
 * Build chunks from a list of File objects.
 * Each chunk: ≤ MAX_FILES_PER_CHUNK files AND ≤ MAX_CHUNK_BYTES total.
 * Oversized single files get their own chunk (never dropped).
 */
function buildChunks(files: File[]): File[][] {
  const chunks: File[][] = [];
  let i = 0;
  while (i < files.length) {
    const chunk: File[] = [];
    let chunkBytes = 0;

    while (i < files.length) {
      const file = files[i];
      // If chunk is empty and this single file exceeds limit — send it alone
      if (chunk.length === 0 && file.size > MAX_CHUNK_BYTES) {
        chunk.push(file);
        i++;
        break;
      }
      // Would adding this file exceed limits?
      if (
        chunk.length >= MAX_FILES_PER_CHUNK ||
        chunkBytes + file.size > MAX_CHUNK_BYTES
      ) {
        break;
      }
      chunk.push(file);
      chunkBytes += file.size;
      i++;
    }

    if (chunk.length > 0) chunks.push(chunk);
  }
  return chunks;
}

export function useFolderQueue(): FolderQueueResult {
  const [batchId, setBatchId] = useState<string | null>(null);
  const [firstVideoId, setFirstVideoId] = useState<string | null>(null);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [progress, setProgress] = useState<FolderQueueProgress>({
    total: 0,
    enqueued: 0,
    failedToEnqueue: 0,
    currentChunk: 0,
    totalChunks: 0,
  });

  const cancelRef = useRef(false);

  const cancelUpload = useCallback(() => {
    cancelRef.current = true;
  }, []);

  const startFolderUpload = useCallback(async (files: FileList, folderName?: string) => {
    // Reset
    cancelRef.current = false;
    setBatchId(null);
    setFirstVideoId(null);
    setIsDiscovering(true);
    setProgress({ total: 0, enqueued: 0, failedToEnqueue: 0, currentChunk: 0, totalChunks: 0 });

    // 1. Filter video files (no blob reading — just metadata)
    const videoFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Exclude files in subdirectories (webkitRelativePath has more than 2 parts: FolderName/Subfolder/...)
      const pathParts = (file as any).webkitRelativePath ? (file as any).webkitRelativePath.split('/') : [];
      const isInSubfolder = pathParts.length > 2;
      
      if (isVideoFile(file) && !isInSubfolder) {
        videoFiles.push(file);
      }
    }

    if (videoFiles.length === 0) {
      showFloatingAlert("No videos found", "The selected folder contains no supported video files.", "warning");
      setIsDiscovering(false);
      return;
    }

    // 2. Create batch on backend
    let newBatchId: string;
    try {
      const resp = await createBatch(folderName || "Folder Upload");
      newBatchId = resp.batch_id;
      setBatchId(newBatchId);
    } catch (err: any) {
      showFloatingAlert("Batch creation failed", err?.message ?? "Could not create batch", "danger");
      setIsDiscovering(false);
      return;
    }

    // 3. Build chunks
    const chunks = buildChunks(videoFiles);
    setProgress({
      total: videoFiles.length,
      enqueued: 0,
      failedToEnqueue: 0,
      currentChunk: 0,
      totalChunks: chunks.length,
    });

    // 4. Upload one chunk at a time
    let totalEnqueued = 0;
    let totalFailed = 0;
    let capturedFirstId: string | null = null;

    for (let ci = 0; ci < chunks.length; ci++) {
      if (cancelRef.current) break;

      const chunk = chunks[ci];
      setProgress((p) => ({ ...p, currentChunk: ci + 1 }));

      // Collect relative paths and last_modified for dedup/resume
      const relativePaths = chunk.map((f) => {
        // webkitRelativePath includes the folder name, e.g. "MyVideos/cam1/video.mp4"
        return (f as any).webkitRelativePath || f.name;
      });
      const lastModifieds = chunk.map((f) => f.lastModified);

      try {
        const result = await enqueueBulk(newBatchId, chunk, relativePaths, lastModifieds);
        totalEnqueued += result.enqueued.length;
        totalFailed += result.rejected.length;

        // Capture the first successfully enqueued video ID
        if (!capturedFirstId && result.enqueued.length > 0) {
          capturedFirstId = result.enqueued[0].video_id;
          setFirstVideoId(capturedFirstId);
        }

        setProgress((p) => ({
          ...p,
          enqueued: totalEnqueued,
          failedToEnqueue: totalFailed,
        }));
      } catch (err: any) {
        // Chunk upload failed — mark all files in this chunk as failed to enqueue
        totalFailed += chunk.length;
        setProgress((p) => ({
          ...p,
          failedToEnqueue: totalFailed,
        }));
        // Log but continue with next chunk
        console.warn(`Chunk ${ci + 1} failed:`, err?.message);
      }
    }

    setIsDiscovering(false);

    if (totalFailed > 0) {
      showFloatingAlert(
        "Some files failed to queue",
        `${totalFailed} file(s) could not be uploaded to the queue.`,
        "warning"
      );
    }
  }, []);

  return {
    batchId,
    firstVideoId,
    progress,
    isDiscovering,
    startFolderUpload,
    cancelUpload,
  };
}
