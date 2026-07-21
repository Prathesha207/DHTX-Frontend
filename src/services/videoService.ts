import type { VideoRunResponse } from '@/types/inference';

const getApiBase = (): string =>
  (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) ||
  'http://localhost:8000';

/** GET /video-runs/{id} */
export async function getVideoRun(videoRunId: number): Promise<VideoRunResponse> {
  const res = await fetch(`${getApiBase()}/video-runs/${videoRunId}`);
  if (!res.ok) throw new Error(`Failed to fetch video run ${videoRunId}: ${res.status}`);
  return res.json();
}

/** GET /video-runs/?batch_id={id} — every video in a folder-mode batch */
export async function getBatchVideoRuns(batchId: number): Promise<VideoRunResponse[]> {
  const res = await fetch(`${getApiBase()}/video-runs/?batch_id=${batchId}`);
  if (!res.ok) throw new Error(`Failed to fetch video runs for batch ${batchId}: ${res.status}`);
  return res.json();
}

/**
 * Build the full URL for a processed video.
 * The backend stores paths as  outputs/<uuid>/... (Windows or POSIX separators).
 * The StaticFiles mount at /outputs serves them at http://host/outputs/<uuid>/...
 */
export function outputVideoUrl(outputVideoPath: string): string {
  const normalized = outputVideoPath.replace(/\\/g, '/');
  const base = (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) || 'http://localhost:8000';
  // Strip a leading slash if already present to avoid double-slash
  return `${base}/${normalized.replace(/^\//, '')}`;
}

/**
 * Real, live download link for the inspection_log.xlsx of a single video run.
 * Backed by GET /video-runs/{id}/report, which 404s until the excel file has
 * actually been located on disk after inference completes — the frontend
 * should only render/enable this once video.status === 'completed' (or
 * check for excel_report_path being non-null on the VideoRunResponse).
 */
export function excelReportUrl(videoRunId: number): string {
  return `${getApiBase()}/video-runs/${videoRunId}/report`;
}

/**
 * Open the batch's output folder in Windows Explorer (if server supports it).
 */
export async function openBatchFolder(batchId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/batches/${batchId}/open`);
  if (!res.ok) throw new Error(`Failed to open folder: ${res.status}`);
}

/**
 * Get URL to download the batch's summary.json.
 */
export function batchSummaryUrl(batchId: number): string {
  return `${getApiBase()}/batches/${batchId}/summary`;
}
