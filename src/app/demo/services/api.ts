import { connectionManager } from "../../../service/ConnectionManager";

export interface InferenceStatus {
  video_id: string;
  filename: string;
  batch: string;
  status: string;
  result: { verdict: string | null; [key: string]: any };
  output: { path: string | null };
}

export interface RecentInferenceItem {
  video_id: string;
  filename: string;
  batch: string;
  status: string;
  verdict: string | null;
  uploaded_at: string | null;
  has_output_video: boolean;
}

export interface RejectedItem {
  filename: string;
  reason: string;
}

export interface VideoUploadResponse {
  id: string;
  batch_id: string;
  filename: string;
  status: string;
  message: string;
  total_queued: number;
  rejected?: RejectedItem[];
}

export interface UploadProgress {
  uploadedBytes: number;
  totalBytes: number;
  speedMBps: number;
}

export const getBaseUrl = () => {
  return connectionManager.getApiBase() + "/api";
};

export const getWsUrl = () => {
  return connectionManager.getWsBase() + "/api/live";
};

/**
 * Upload a single video file with progress tracking via XHR.
 * Returns a Promise that resolves with the VideoUploadResponse.
 * onProgress is called with live progress info.
 */
export const uploadVideoFileWithProgress = (
  file: File,
  onProgress: (progress: UploadProgress) => void,
  signal?: AbortSignal
): Promise<VideoUploadResponse> => {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();

    if (signal) {
      if (signal.aborted) {
        reject(new Error("Upload cancelled by user"));
        return;
      }
      signal.addEventListener("abort", () => {
        xhr.abort();
        reject(new Error("Upload cancelled by user"));
      });
    }

    const startTime = Date.now();
    let lastBytes = 0;
    let lastTime = startTime;

    xhr.upload.addEventListener("progress", (e) => {
      if (!e.lengthComputable) return;
      const now = Date.now();
      const elapsedSec = (now - lastTime) / 1000;
      const bytesDelta = e.loaded - lastBytes;
      const speedMBps =
        elapsedSec > 0 ? parseFloat((bytesDelta / 1024 / 1024 / elapsedSec).toFixed(1)) : 0;

      lastBytes = e.loaded;
      lastTime = now;

      onProgress({
        uploadedBytes: e.loaded,
        totalBytes: e.total,
        speedMBps,
      });
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error("Invalid JSON response from server"));
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.detail || `Upload failed: ${xhr.statusText}`));
        } catch {
          reject(new Error(`Upload failed: ${xhr.statusText}`));
        }
      }
    });

    xhr.addEventListener("error", () => reject(new Error("Network error during upload")));
    xhr.addEventListener("abort", () => reject(new Error("Upload was aborted")));

    xhr.open("POST", `${getBaseUrl()}/upload`);
    xhr.send(formData);
  });
};

export const fetchInferenceStatus = async (videoId: string): Promise<InferenceStatus> => {
  const response = await fetch(`${getBaseUrl()}/inference/${videoId}/status`);
  if (!response.ok) {
    throw new Error(`Fetch status failed: ${response.statusText}`);
  }
  return response.json();
};

export const stopInference = async (): Promise<void> => {
  const response = await fetch(`${getBaseUrl()}/inference/stop`, {
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(`Stop inference failed: ${response.statusText}`);
  }
};

export const fetchRecentInferences = async (): Promise<RecentInferenceItem[]> => {
  try {
    const response = await fetch(`${getBaseUrl()}/inference/history/list`);
    if (!response.ok) {
      console.warn(`Fetch recent inferences failed: ${response.statusText}`);
      return [];
    }
    return await response.json();
  } catch {
    console.warn("Backend unavailable, returning empty history.");
    return [];
  }
};

export interface ActiveInferenceResponse {
  is_active: boolean;
  video_id?: string;
  batch_id?: string;
}

export const fetchActiveInference = async (): Promise<ActiveInferenceResponse | null> => {
  try {
    const response = await fetch(`${getBaseUrl()}/inference/active`);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
};

export const getVideoStreamUrl = (videoId: string): string => {
  return `${getBaseUrl()}/inference/${videoId}/video`;
};

// ─── Backward-compatibility aliases (used by demo/page.tsx) ───────────────────

/** Simple fetch-based upload (no progress). Used by the legacy demo page. */
export const uploadVideoFile = async (file: File): Promise<VideoUploadResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${getBaseUrl()}/upload`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.detail || `Upload failed: ${response.statusText}`);
  }
  return response.json();
};

/** Upload a video by server-side local path. Used by the legacy demo page. */
export const uploadLocalVideoPath = async (filePath: string): Promise<VideoUploadResponse> => {
  const response = await fetch(`${getBaseUrl()}/upload/local-video`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ file_path: filePath }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.detail || `Upload local path failed: ${response.statusText}`);
  }
  return response.json();
};
