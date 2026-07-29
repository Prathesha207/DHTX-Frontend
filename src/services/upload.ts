import type { UploadResponse } from '../types/upload';

import { connectionManager } from './ConnectionManager';

const getApiBase = (): string => connectionManager.getApiBase();

/**
 * onProgress receives:
 *   percent     – 0–100
 *   loadedBytes – bytes transferred so far
 *   totalBytes  – full file size in bytes
 *
 * The caller is responsible for computing MB/s from loadedBytes over time.
 */
export const uploadVideo = (
  file: File,
  batchName: string,
  onProgress?: (percent: number, loadedBytes: number, totalBytes: number) => void
): Promise<UploadResponse> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd  = new FormData();
    fd.append('file', file);
    fd.append('batch_name', batchName);

    xhr.open('POST', `${getApiBase()}/upload/video`, true);

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100), e.loaded, e.total);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as UploadResponse);
        } catch {
          reject(new Error('Failed to parse server response.'));
        }
      } else {
        let msg = `Server error ${xhr.status}`;
        try {
          const body = JSON.parse(xhr.responseText);
          if (body.detail) msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
        } catch {
          if (xhr.responseText) msg = xhr.responseText.slice(0, 120);
        }
        reject(new Error(msg));
      }
    };

    xhr.onerror   = () => reject(new Error('Network error — cannot reach backend server.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out.'));
    xhr.send(fd);
  });

export const uploadFolder = (
  files: File[],
  batchName: string,
  onProgress?: (percent: number, loadedBytes: number, totalBytes: number) => void
): Promise<UploadResponse> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd  = new FormData();
    files.forEach((f) => fd.append('files', f));
    fd.append('batch_name', batchName);

    xhr.open('POST', `${getApiBase()}/upload/folder`, true);

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100), e.loaded, e.total);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as UploadResponse);
        } catch {
          reject(new Error('Failed to parse server response.'));
        }
      } else {
        let msg = `Server error ${xhr.status}`;
        try {
          const body = JSON.parse(xhr.responseText);
          if (body.detail) msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
        } catch {
          if (xhr.responseText) msg = xhr.responseText.slice(0, 120);
        }
        reject(new Error(msg));
      }
    };

    xhr.onerror   = () => reject(new Error('Network error — cannot reach backend server.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out.'));
    xhr.send(fd);
  });

/**
 * Register a local folder by path (Electron only).
 * No file bytes are transferred — the backend reads directly from disk.
 */
export const uploadLocalFolder = async (
  folderPath: string,
  batchName: string,
): Promise<UploadResponse> => {
  const apiBase = (await import('./ConnectionManager')).connectionManager.getApiBase();
  const res = await fetch(`${apiBase}/upload/local-folder`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder_path: folderPath, batch_name: batchName }),
  });
  if (!res.ok) {
    let msg = `Server error ${res.status}`;
    try {
      const body = await res.json();
      if (body.detail) msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<UploadResponse>;
};

/**
 * Register a single local video file by path (Electron only).
 * No file bytes are transferred — the backend reads directly from disk.
 */
export const uploadLocalVideo = async (
  filePath: string,
  batchName: string,
): Promise<UploadResponse> => {
  const apiBase = (await import('./ConnectionManager')).connectionManager.getApiBase();
  const res = await fetch(`${apiBase}/upload/local-video`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_path: filePath, batch_name: batchName }),
  });
  if (!res.ok) {
    let msg = `Server error ${res.status}`;
    try {
      const body = await res.json();
      if (body.detail) msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<UploadResponse>;
};

