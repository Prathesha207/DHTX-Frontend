export type UploadMode = 'video' | 'folder';

export interface UploadFile {
  id: string; // generated from name + size + lastModified
  file: File;
  name: string;
  size: number;
  status: 'Ready' | 'Uploading' | 'Complete' | 'Failed';
  error?: string;
}

/** Shape returned by POST /upload/video and POST /upload/folder */
export interface UploadResponse {
  /** Numeric batch ID — the backend returns an int, not a string */
  batch_id: number;
  /** Name of the batch derived from output folder */
  batch_name?: string;
  /** Set for single-video uploads */
  video_run_id?: number;
  /** Set for folder uploads */
  video_run_ids?: number[];
  message: string;
}
