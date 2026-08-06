// ─── Batch / Video status ─────────────────────────────────────────────────
export type BatchStatus = 'queued' | 'running' | 'completed' | 'failed' | 'interrupted' | 'cancelled' | 'stopping' | 'stopped';
export type VideoStatus = 'queued' | 'running' | 'completed' | 'failed' | 'interrupted' | 'cancelled' | 'stopping' | 'stopped';
export type Verdict    = 'NORMAL' | 'ANOMALY' | 'UNKNOWN';

// ─── Card state machine ───────────────────────────────────────────────────
export type InferenceCardState =
  | 'idle'
  | 'uploading'
  | 'starting'
  | 'preparing'
  | 'running'
  | 'completed'
  | 'failed'
  | 'interrupted'
  | 'stopping'
  | 'cancelled'
  | 'upload_timeout';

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
  duration_seconds: number | null;
  started_at?: string | null;
  completed_at?: string | null;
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

export interface GpuPerfStats {
  gpu_utilization_pct?: number;
  gpu_allocated_gb?: number;
  gpu_reserved_gb?: number;
  gpu_total_gb?: number;
  [key: string]: unknown;
}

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
    state_label?: string;
    progress_pct?: number;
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
    gpu?: GpuPerfStats | null;
    cpu: number;
    fps: number;
    eta_s?: number;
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
  input_filename?: string;
}

export interface LiveEvent {
  id: string;
  event: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

// ─── WebSocket message shapes ─────────────────────────────────────────────
export type WSMessage =
  | { type: 'batch'; status: BatchStatus; videos_queued?: number; videos_processing?: number; videos_completed?: number; videos_failed?: number; videos_cancelled?: number }
  | { type: 'progress'; video_id: number; progress: number; batch_progress?: number; current_frame: number; total_frames?: number; fps?: number; elapsed_seconds?: number; eta_seconds?: number }
  | { type: 'cycle'; cycle: number; verdict: Verdict }
  | ({ type: 'status'; batch_id: number; video_run_id: number; timestamp: string } & InspectionStatus)
  | { type: 'event'; batch_id: number; video_run_id: number; timestamp: string; event: string; [key: string]: unknown }
  | { type: 'capabilities'; batch_id: number; video_run_id: number; timestamp: string; models: string[] }
  | { type: 'log'; level: 'info' | 'warning' | 'error' | 'debug' | 'perf'; message: string; timestamp?: string }
  | { type: 'finished' }
  | { type: 'error'; message: string }
  | { type: 'frame'; batch_id: number; video_run_id: number; timestamp: string; base64: string; invisible_roi?: [number, number, number, number] | null }
  | { type: 'batch_state'; status: string; progress: number; batch_progress?: number; video_progress?: number; current_video?: number; total_videos?: number; completed_videos?: number; current_filename?: string; current_frame?: number; total_frames?: number; fps?: number; elapsed_seconds?: number; eta_seconds?: number; latest_frame?: string | null; latest_logs?: unknown[]; statistics?: Record<string, unknown>; current_cycle?: number | null; cycles?: unknown[]; output_path?: string; summary?: string; videos_queued?: number; videos_processing?: number; videos_completed?: number; videos_failed?: number; videos_cancelled?: number }
  | { type: 'video_started'; filename: string; video_id: number; total_frames: number; fps: number; width: number; height: number; video_index: number; total_videos: number }
  | { type: 'PONG'; timestamp?: string };

// ─── Live WS accumulated state ────────────────────────────────────────────
export interface LiveLog {
  id: number | string;
  level: 'info' | 'warning' | 'error' | 'debug' | 'perf';
  message: string;
  timestamp: string;
}

export interface LiveCycle {
  cycle: number;
  verdict: Verdict;
}

export type ConnectionState = 'CONNECTED' | 'CONNECTION_LOST' | 'RECONNECTING' | 'RECONNECTED' | 'SERVER_UNAVAILABLE' | 'COMPLETED' | 'INTERRUPTED' | 'FAILED';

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
  currentVideoRunId: number | null;
  connectionState: ConnectionState;
  latestFrameBase64?: string | null;
  totalVideos?: number;
  completedVideos?: number;
  currentVideo?: number;
  totalFrames?: number;
  batchProgress?: number;
  videoProgress?: number;
  currentFilename?: string;
  fps?: number;
  elapsed_seconds?: number;
  eta_seconds?: number;
  sendToggleRoi?: (showRoi: boolean) => void;
  
  videos_queued?: number;
  videos_processing?: number;
  videos_completed?: number;
  videos_failed?: number;
  videos_cancelled?: number;
}
