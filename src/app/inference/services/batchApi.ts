/**
 * batchApi.ts — Type-safe API client for all batch endpoints.
 * Purely API communication; no business logic here.
 */
import { connectionManager } from "@/service/ConnectionManager";

const getBase = () => connectionManager.getApiBase() + "/api/batch";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CreateBatchResponse {
  batch_id: string;
  batch_number: number;
}

export interface EnqueuedItem {
  filename: string;
  video_id: string;
}

export interface RejectedItem {
  filename: string;
  reason: string;
}

export interface EnqueueBulkResponse {
  enqueued: EnqueuedItem[];
  rejected: RejectedItem[];
}

export interface CurrentVideo {
  video_id: string;
  filename: string;
  status: string;
}

export interface BatchStatus {
  batch_id: string;
  folder_name: string | null;
  total: number;
  queued: number;
  processing: number;
  completed: number;
  failed: number;
  stopped: number;
  current_video: CurrentVideo | null;
}

export interface VideoQueueItem {
  id: string;
  filename: string;
  relative_path: string | null;
  file_size: number;
  status: string;
  verdict: string | null;
}

export interface QueuePage {
  items: VideoQueueItem[];
  page: number;
  page_size: number;
  total: number;
}

export interface ManifestItem {
  filename: string;
  relative_path: string | null;
  file_size: number;
  last_modified: number | null;
}

export interface BatchManifest {
  batch_id: string;
  items: ManifestItem[];
}

export interface RetryResponse {
  re_queued: number;
}

// ─── API Functions ────────────────────────────────────────────────────────────

export async function createBatch(folderName?: string): Promise<CreateBatchResponse> {
  const url = `${getBase()}/create`;
  const query = folderName
    ? `?${new URLSearchParams({ folder_name: folderName }).toString()}`
    : "";

  const res = await fetch(`${url}${query}`, { method: "POST" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `createBatch failed: ${res.statusText}`);
  }
  return res.json();
}

export async function enqueueBulk(
  batchId: string,
  files: File[],
  relativePaths: (string | null)[],
  lastModifieds: (number | null)[],
  onProgress?: (sent: number, total: number) => void
): Promise<EnqueueBulkResponse> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  form.append("relative_paths", JSON.stringify(relativePaths));
  form.append("last_modifieds", JSON.stringify(lastModifieds));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    if (onProgress) {
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) onProgress(e.loaded, e.total);
      });
    }
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { resolve(JSON.parse(xhr.responseText)); }
        catch { reject(new Error("Invalid JSON response")); }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.detail || `Enqueue failed: ${xhr.statusText}`));
        } catch { reject(new Error(`Enqueue failed: ${xhr.statusText}`)); }
      }
    });
    xhr.addEventListener("error", () => reject(new Error("Network error during enqueue")));
    xhr.addEventListener("abort", () => reject(new Error("Enqueue aborted")));
    xhr.open("POST", `${getBase()}/${batchId}/enqueue-bulk`);
    xhr.send(form);
  });
}

export async function getBatchStatus(batchId: string): Promise<BatchStatus> {
  const res = await fetch(`${getBase()}/${batchId}/status`);
  if (!res.ok) throw new Error(`getBatchStatus failed: ${res.statusText}`);
  return res.json();
}

export async function getBatchQueue(
  batchId: string,
  page = 1,
  pageSize = 50
): Promise<QueuePage> {
  const res = await fetch(
    `${getBase()}/${batchId}/queue?page=${page}&page_size=${pageSize}`
  );
  if (!res.ok) throw new Error(`getBatchQueue failed: ${res.statusText}`);
  return res.json();
}

export async function getBatchManifest(batchId: string): Promise<BatchManifest> {
  const res = await fetch(`${getBase()}/${batchId}/manifest`);
  if (!res.ok) throw new Error(`getBatchManifest failed: ${res.statusText}`);
  return res.json();
}

export async function stopBatch(batchId: string): Promise<void> {
  const res = await fetch(`${getBase()}/${batchId}/stop`, { method: "POST" });
  if (!res.ok) throw new Error(`stopBatch failed: ${res.statusText}`);
}

export async function retryBatch(
  batchId: string,
  statuses: string[] = ["FAILED", "STOPPED"]
): Promise<RetryResponse> {
  const res = await fetch(`${getBase()}/${batchId}/retry`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ statuses }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `retryBatch failed: ${res.statusText}`);
  }
  return res.json();
}
