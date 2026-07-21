// ─── Batch / Video status ─────────────────────────────────────────────────
export type BatchStatus = 'queued' | 'running' | 'completed' | 'failed';
export type VideoStatus = 'queued' | 'running' | 'completed' | 'failed';
export type Verdict    = 'NORMAL' | 'ANOMALY' | 'UNKNOWN';

// ─── Card state machine ───────────────────────────────────────────────────
export type InferenceCardState =
  | 'idle'       // waiting for user to drop / browse
  | 'uploading'  // XHR in flight
  | 'starting'   // POST /batches/{id}/start in flight
  | 'preparing'  // WS connected, waiting for 'batch: running' (models loading)
  | 'running'    // live inference — frames + logs arriving
  | 'completed'  // finished, REST data fetched
  | 'failed';    // any error

// ─── REST response shapes ─────────────────────────────────────────────────
export interface BatchResponse {
  id: number;
  batch_name: string | null;
  input_type: 'video' | 'folder';
  status: BatchStatus;
  total_videos: number;
  completed_videos: number;
  failed_videos: number;
  progress: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface VideoRunResponse {
  id: number;
  batch_id: number;
  input_filename: string;
  output_video_path: string | null;
  excel_report_path: string | null;
  status: VideoStatus;
  progress: number;
  current_frame: number;
  total_frames: number | null;
  error_message: string | null;
}

export interface CycleResponse {
  id: number;
  video_run_id: number;
  cycle_number: number;
  final_verdict: Verdict;
  output_video_path: string;
  anomaly_ratio: number | null;
  detected_sequence: string | null;
}

// ─── Live inspection HUD state ─────────────────────────────────────────────
// Mirrors exactly what the inference script used to only draw onto the video
// frame (draw_hud / draw_production_status_bar) — now emitted as a [STATUS]
// JSON line per ~5 frames (and on every state change) and broadcast here so
// the UI can render it as real components instead of baked-in pixels.
export type InspectionState =
  | 'IDLE' | 'WARMUP' | 'INSPECT' | 'NORMAL' | 'ANOMALY' | 'PARTIAL' | 'HAND';

export type TubeLabel = 'Yel' | 'Blu' | 'Pnk';

export interface InspectionStatus {
  frame: number;
  fps: number;
  state: InspectionState;
  cycle_no: number;
  passed: number;
  failed: number;
  unknown: number;
  hand_in_roi: boolean;
  socket_present: boolean;
  tubes: Record<TubeLabel, 'Present' | 'Absent'>;
  sequence: TubeLabel[];
  order_status: 'OK' | 'ANOMALY' | 'PARTIAL' | 'N/A';
  anomaly_counter: number;
  warmup_frame: number;
  warmup_retry: number;
  infer_frames: number;
  seq_stable: number;
  seq_stable_min: number;
  ok_votes: number;
  anomaly_votes: number;
}

// ─── WebSocket message shapes ─────────────────────────────────────────────
export type WSMessage =
  | { type: 'batch';    status: BatchStatus }
  | { type: 'progress'; video_id: number; progress: number; current_frame: number }
  | { type: 'cycle';    cycle: number; verdict: Verdict }
  | ({ type: 'status'; video_id: number } & InspectionStatus)
  | { type: 'log';      level: 'info' | 'warning' | 'error'; message: string }
  | { type: 'finished' }
  | { type: 'error';    message: string }
  | { type: 'frame';    video_id: number; base64: string };

// ─── Live WS accumulated state ────────────────────────────────────────────
export interface LiveLog {
  id: number;
  level: 'info' | 'warning' | 'error';
  message: string;
  timestamp: string;
}

export interface LiveCycle {
  cycle: number;
  verdict: Verdict;
}

export interface InferenceLiveState {
  batchStatus: BatchStatus | null;
  currentFrame: number;
  progress: number;
  cycles: LiveCycle[];
  logs: LiveLog[];
  status: InspectionStatus | null;
  /** True once at least one real [STATUS] message has arrived for the
   *  active video. Use this (not `status !== null`) to decide whether to
   *  render the HUD or a "waiting for inference to start" loading state —
   *  a video can be 'running' for a while (model load, warmup) before the
   *  first status line lands. */
  hasStatus: boolean;
  /** Per-video-id snapshots, for folder/multi-video batches where several
   *  video_runs share one batch websocket. */
  statusByVideo: Record<number, InspectionStatus>;
  progressByVideo: Record<number, { progress: number; current_frame: number }>;
  finished: boolean;
  wsConnected: boolean;
  wsReconnecting: boolean;
  reconnectAttempt: number;
}
