// ─── Batch / Video status ─────────────────────────────────────────────────
export type BatchStatus = 'queued' | 'running' | 'completed' | 'failed';
export type VideoStatus = 'queued' | 'running' | 'completed' | 'failed';
export type Verdict    = 'NORMAL' | 'ANOMALY' | 'UNKNOWN';

// ─── Card state machine ───────────────────────────────────────────────────
export type InferenceCardState =
  | 'idle'
  | 'uploading'
  | 'starting'
  | 'preparing'
  | 'running'
  | 'completed'
  | 'failed';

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
// Replaced hardcoded ENUMs with dynamic interfaces populated by backend telemetry.

export interface InspectionStatus {
  state: string; // E.g., 'MODEL1_VALIDATION'
  progress: {
    current: number;
    target: number;
    label: string;
  };
  models: Record<string, {
    running: boolean;
    elapsed_ms: number;
    confidence?: number;
    result?: string;
  }>;
  decision: {
    socket: string;
    hand: string;
    tubes: Record<string, string>;
    sequence: string[];
    vote: string;
  };
  recording: {
    active: boolean;
    output: string;
    frames_written: number;
  };
  perf: {
    gpu: any;
    cpu: number;
    fps: number;
    frame_time_ms: number;
    encode_ms: number;
  };
  frame_stats: {
    frames_read: number;
    hand_ignored: number;
    socket_lost: number;
    m2_skipped: number;
  };
  cycle_stats: {
    cycle: number;
    current_verdict: string;
    ok_votes: number;
    anomaly_votes: number;
    elapsed_s: number;
  };
}

export interface LiveEvent {
  id: string;
  event: string;
  payload: Record<string, any>;
  timestamp: string;
}

// ─── WebSocket message shapes ─────────────────────────────────────────────
export type WSMessage =
  | { type: 'batch'; status: BatchStatus }
  | { type: 'progress'; video_id: number; progress: number; current_frame: number }
  | { type: 'cycle'; cycle: number; verdict: Verdict }
  | ({ type: 'status'; batch_id: number; video_run_id: number; timestamp: string } & InspectionStatus)
  | { type: 'event'; batch_id: number; video_run_id: number; timestamp: string; event: string; [key: string]: any }
  | { type: 'capabilities'; batch_id: number; video_run_id: number; timestamp: string; models: string[] }
  | { type: 'log'; level: 'info' | 'warning' | 'error' | 'debug' | 'perf'; message: string; timestamp?: string }
  | { type: 'finished' }
  | { type: 'error'; message: string }
  | { type: 'frame'; batch_id: number; video_run_id: number; timestamp: string; base64: string };

// ─── Live WS accumulated state ────────────────────────────────────────────
export interface LiveLog {
  id: number;
  level: 'info' | 'warning' | 'error' | 'debug' | 'perf';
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
  events: LiveEvent[];
  capabilities: { models: string[] } | null;
  status: InspectionStatus | null;
  hasStatus: boolean;
  statusByVideo: Record<number, InspectionStatus>;
  progressByVideo: Record<number, { progress: number; current_frame: number }>;
  finished: boolean;
  wsConnected: boolean;
  wsReconnecting: boolean;
  reconnectAttempt: number;
}

