import type { VideoRunResponse } from '@/types/inference';

import { connectionManager } from './ConnectionManager';

const getApiBase = (): string => connectionManager.getApiBase();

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
  // Static files (/outputs/...) are served directly from the backend, not through the proxy.
  // Use the backend's direct base URL (always http://ip:port regardless of proxy).
  const settings = connectionManager.getSettings();
  const protocol = settings.https ? 'https' : 'http';
  const directBase = `${protocol}://${settings.ip}:${settings.port}`;
  return `${directBase}/${normalized.replace(/^\//, '')}`;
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

/**
 * Fetch the batch summary statistics.
 */
export async function getBatchSummary(batchId: number) {
  const res = await fetch(`${getApiBase()}/batches/${batchId}/summary`);
  if (!res.ok) throw new Error(`Failed to fetch batch summary: ${res.status}`);
  return res.json();
}
