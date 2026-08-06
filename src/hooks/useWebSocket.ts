import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { connectBatchSocket } from '../services/websocketService';
import { connectionManager } from '../services/ConnectionManager';
import { InferenceLiveState, WSMessage, Verdict, BatchStatus, LiveLog, InspectionStatus } from '../types/inference';

const INITIAL_STATE: InferenceLiveState = {
  batchStatus: null,
  currentFrame: 0,
  progress: 0,
  cycles: [],
  logs: [],
  events: [],
  capabilities: null,
  status: null,
  hasStatus: false,
  statusByVideo: {},
  progressByVideo: {},
  finished: false,
  wsConnected: false,
  wsReconnecting: false,
  reconnectAttempt: 0,
  currentVideoRunId: null,
  connectionState: 'CONNECTED',
  latestFrameBase64: null,
};

export function useLiveInference(batchId: number | null) {
  const [liveState, setLiveState] = useState<InferenceLiveState>(INITIAL_STATE);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectedBannerTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastPongRef = useRef<number>(0);
  const maxReconnectAttempts = 10;

  useEffect(() => {
    const handleClearLogs = () => {
      setLiveState(prev => ({ ...prev, logs: [] }));
    };
    window.addEventListener('clear-live-logs', handleClearLogs);
    return () => window.removeEventListener('clear-live-logs', handleClearLogs);
  }, []);

  const connect = useCallback(function connectFn(attempt: number = 0) {
    if (!batchId) return;

    // 10. Single WebSocket Per Batch: Clean up existing socket and timers
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onclose = null; // prevent triggering reconnect loop during cleanup
      wsRef.current.close();
      wsRef.current = null;
    }

    setLiveState(prev => {
      if (attempt === 0) {
        return {
          ...INITIAL_STATE,
          wsReconnecting: false,
          reconnectAttempt: 0,
          connectionState: 'CONNECTED',
          latestFrameBase64: prev.latestFrameBase64, // retain last frame across connect
        };
      } else {
        return {
          ...prev,
          wsReconnecting: true,
          reconnectAttempt: attempt,
          connectionState: 'RECONNECTING',
        };
      }
    });

    const ws = connectBatchSocket(
      batchId,
      // onMessage
      (msg: WSMessage) => {
        lastPongRef.current = Date.now();
        if (msg.type === 'PONG') return;

        setLiveState(prev => {
          const next = { ...prev };
          switch (msg.type) {
            case 'batch_state': {
              next.batchStatus = msg.status as BatchStatus;
              next.progress = msg.batch_progress ?? msg.progress ?? prev.progress;
              next.batchProgress = msg.batch_progress;
              next.videoProgress = msg.video_progress;
              if (msg.total_frames !== undefined) next.totalFrames = msg.total_frames;
              if (msg.current_frame !== undefined) next.currentFrame = msg.current_frame;
              if (msg.current_filename !== undefined) next.currentFilename = msg.current_filename;
              if (msg.total_videos !== undefined) next.totalVideos = msg.total_videos;
              if (msg.completed_videos !== undefined) next.completedVideos = msg.completed_videos;
              if (msg.current_video !== undefined) next.currentVideo = msg.current_video;
              if (msg.fps !== undefined) next.fps = msg.fps;
              if (msg.elapsed_seconds !== undefined) next.elapsed_seconds = msg.elapsed_seconds;
              if (msg.eta_seconds !== undefined) next.eta_seconds = msg.eta_seconds;
              if (msg.latest_frame) {
                next.latestFrameBase64 = msg.latest_frame;
                const event = new CustomEvent('inference-frame', {
                  detail: { videoId: (msg as any).current_video_run_id || (msg as any).video_run_id || null, base64: msg.latest_frame, invisible_roi: (msg as any).invisible_roi }
                });
                window.dispatchEvent(event);
              }
              if (msg.cycles && Array.isArray(msg.cycles)) {
                next.cycles = (msg.cycles as Array<{ cycle: number; verdict: Verdict }>).map(c => ({ cycle: c.cycle, verdict: c.verdict }));
              }
              if (msg.latest_logs && Array.isArray(msg.latest_logs)) {
                next.logs = (msg.latest_logs as Array<{ level?: LiveLog['level']; message?: string; timestamp?: string }>).map((l, idx) => ({
                  id: (l.timestamp || "") + "-" + idx,
                  level: l.level || 'info',
                  message: l.message || '',
                  timestamp: l.timestamp || new Date().toISOString()
                }));
              }
              if (msg.videos_queued !== undefined) next.videos_queued = msg.videos_queued;
              if (msg.videos_processing !== undefined) next.videos_processing = msg.videos_processing;
              if (msg.videos_completed !== undefined) next.videos_completed = msg.videos_completed;
              if (msg.videos_failed !== undefined) next.videos_failed = msg.videos_failed;
              if (msg.videos_cancelled !== undefined) next.videos_cancelled = msg.videos_cancelled;
              
              if (msg.status === 'completed') {
                next.finished = true;
                next.connectionState = 'COMPLETED';
              } else if (msg.status === 'interrupted' || msg.status === 'cancelled') {
                next.finished = true;
                next.connectionState = 'INTERRUPTED';
              } else if (msg.status === 'failed') {
                next.finished = true;
                next.connectionState = 'FAILED';
              } else if (msg.status === 'running' || msg.status === 'queued' || msg.status === 'starting' || msg.status === 'preparing') {
                next.connectionState = 'CONNECTED';
              }
              break;
            }
            case 'batch':
              next.batchStatus = msg.status;
              if (msg.videos_queued !== undefined) next.videos_queued = msg.videos_queued;
              if (msg.videos_processing !== undefined) next.videos_processing = msg.videos_processing;
              if (msg.videos_completed !== undefined) next.videos_completed = msg.videos_completed;
              if (msg.videos_failed !== undefined) next.videos_failed = msg.videos_failed;
              if (msg.videos_cancelled !== undefined) next.videos_cancelled = msg.videos_cancelled;
              
              if (msg.status === 'completed') {
                next.finished = true;
                next.connectionState = 'COMPLETED';
              } else if (msg.status === 'interrupted' || msg.status === 'cancelled') {
                next.finished = true;
                next.connectionState = 'INTERRUPTED';
              } else if (msg.status === 'failed') {
                next.finished = true;
                next.connectionState = 'FAILED';
              } else if (msg.status === 'running') {
                next.connectionState = 'CONNECTED';
              }
              break;
            case 'video_started':
              next.currentFilename = msg.filename;
              next.totalFrames = msg.total_frames;
              next.currentVideoRunId = msg.video_id;
              next.currentFrame = 0;
              next.videoProgress = 0;
              next.currentVideo = msg.video_index;
              next.totalVideos = msg.total_videos;
              if (msg.fps !== undefined) next.fps = msg.fps;
              
              // 1. Hard reset transient session states (USER REQUIREMENT)
              next.cycles = [];
              next.status = null;
              next.hasStatus = false;
              next.logs = [];
              next.elapsed_seconds = 0;
              next.eta_seconds = 0;
              // NOTE: Deliberately NOT resetting next.latestFrameBase64 to prevent blank flashes
              break;
            case 'progress':
              next.currentFrame = msg.current_frame;
              next.progress = msg.batch_progress ?? msg.progress;
              next.videoProgress = msg.progress;
              if (msg.fps !== undefined) next.fps = msg.fps;
              if (msg.elapsed_seconds !== undefined) next.elapsed_seconds = msg.elapsed_seconds;
              if (msg.eta_seconds !== undefined) next.eta_seconds = msg.eta_seconds;
              if (msg.total_frames !== undefined) next.totalFrames = msg.total_frames;
              next.currentVideoRunId = msg.video_id;
              next.progressByVideo = {
                ...prev.progressByVideo,
                [msg.video_id]: { progress: msg.progress, current_frame: msg.current_frame },
              };
              break;
            case 'frame': {
              const event = new CustomEvent('inference-frame', {
                detail: { videoId: msg.video_run_id, base64: msg.base64, invisible_roi: msg.invisible_roi }
              });
              window.dispatchEvent(event);
              // don't update React state
              return prev;
            }
            case 'cycle': {
              const existingIndex = prev.cycles.findIndex(c => c.cycle === msg.cycle);
              if (existingIndex >= 0) {
                const updatedCycles = [...prev.cycles];
                updatedCycles[existingIndex] = { cycle: msg.cycle, verdict: msg.verdict };
                next.cycles = updatedCycles;
              } else {
                next.cycles = [...prev.cycles, { cycle: msg.cycle, verdict: msg.verdict }];
              }
              break;
            }
            case 'status': {
              const { video_run_id, ...rest } = msg;
              const statusData = rest as unknown as InspectionStatus;
              next.status = statusData;
              next.hasStatus = true;
              next.currentFrame = statusData.frame_stats?.frames_read ?? next.currentFrame;
              next.currentVideoRunId = video_run_id;
              next.statusByVideo = { ...prev.statusByVideo, [video_run_id]: statusData };
              break;
            }
            case 'event': {
              const { video_run_id, timestamp, event, ...rest } = msg;
              const payload = rest as Record<string, unknown>;
              if (video_run_id) next.currentVideoRunId = video_run_id;
              next.events = [...prev.events, {
                id: `${timestamp}-${Math.random()}`,
                event,
                payload,
                timestamp
              }];
              break;
            }
            case 'capabilities': {
              next.capabilities = { models: msg.models };
              break;
            }
            case 'log':
              next.logs = [...prev.logs, {
                id: Date.now() + Math.random(),
                level: msg.level,
                message: msg.message,
                timestamp: msg.timestamp || new Date().toISOString()
              }].slice(-1000);
              break;
            case 'finished':
              next.finished = true;
              break;
            case 'error':
              next.logs = [...prev.logs, {
                id: Date.now() + Math.random(),
                level: 'error',
                message: `Backend Error: ${msg.message}`,
                timestamp: new Date().toISOString()
              }];
              break;
          }
          return next;
        });
      },
      // onOpen
      () => {
        lastPongRef.current = Date.now();

        // Start Ping/Pong Heartbeat (Requirement 4)
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = setInterval(() => {
          if (Date.now() - lastPongRef.current > 12000) {
            console.warn('[Heartbeat] Heartbeat timeout on frontend, closing socket to reconnect.');
            wsRef.current?.close();
            return;
          }
          try {
            if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({ type: 'PING' }));
            }
          } catch (e) {
            console.error('[Heartbeat] Failed to send ping:', e);
          }
        }, 5000);

        // Requirement 6: REST Synchronization after reconnect
        if (attempt > 0) {
          setLiveState(prev => ({
            ...prev,
            wsConnected: true,
            wsReconnecting: false,
            reconnectAttempt: 0,
            connectionState: 'RECONNECTED',
          }));

          // Dismiss RECONNECTED banner after 2 seconds
          if (reconnectedBannerTimeoutRef.current) clearTimeout(reconnectedBannerTimeoutRef.current);
          reconnectedBannerTimeoutRef.current = setTimeout(() => {
            setLiveState(prev => prev.connectionState === 'RECONNECTED' ? { ...prev, connectionState: 'CONNECTED' } : prev);
          }, 2000);

          // Authoritative REST Sync
          const apiBase = connectionManager.getApiBase();
          fetch(`${apiBase}/batches/${batchId}`)
            .then(res => res.json())
            .then((batch) => {
              setLiveState(prev => {
                if (batch.status === 'completed') {
                  return { ...prev, finished: true, progress: 100, connectionState: 'COMPLETED' };
                } else if (batch.status === 'interrupted' || batch.status === 'cancelled') {
                  return { ...prev, finished: true, connectionState: 'INTERRUPTED', batchStatus: 'interrupted' };
                } else if (batch.status === 'failed') {
                  return { ...prev, finished: true, connectionState: 'FAILED' };
                }
                return prev;
              });
            })
            .catch(err => console.error('[REST Sync] Failed to sync batch after reconnect:', err));
        } else {
          setLiveState(prev => ({ ...prev, wsConnected: true, wsReconnecting: false, reconnectAttempt: 0, connectionState: 'CONNECTED' }));
        }
      },
      // onClose
      () => {
        if (heartbeatIntervalRef.current) {
          clearInterval(heartbeatIntervalRef.current);
          heartbeatIntervalRef.current = null;
        }

        setLiveState(prev => {
          if (prev.finished || prev.connectionState === 'COMPLETED' || prev.connectionState === 'INTERRUPTED' || prev.connectionState === 'FAILED') {
            return { ...prev, wsConnected: false }; // Normal disconnect when finished
          }

          // Exponential backoff up to maxReconnectAttempts, then ping every 10s
          const delay = attempt < maxReconnectAttempts ? Math.min(1000 * Math.pow(2, attempt), 16000) : 10000;
          console.log(`[Reconnect] Attempt ${attempt + 1} in ${delay}ms...`);
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = setTimeout(() => {
            connectFn(attempt >= maxReconnectAttempts ? attempt : attempt + 1);
          }, delay);
          const nextState = {
            ...prev,
            wsConnected: false,
            wsReconnecting: true,
            reconnectAttempt: attempt + 1,
            connectionState: attempt === 0 ? 'CONNECTION_LOST' : 'RECONNECTING',
          } as InferenceLiveState;
          return nextState;
        });
      },
      // onError
      (err) => {
        console.error('WebSocket Error', err);
      }
    );

    wsRef.current = ws;
  }, [batchId]);

  useEffect(() => {
    if (batchId) {
      connect(0);
    }
    
    const handleRetry = () => {
      if (batchId) {
        if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        connect(0);
      }
    };
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && batchId) {
        lastPongRef.current = Date.now();
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          connect(0);
        }
      }
    };
    
    window.addEventListener('retry-connection', handleRetry);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('retry-connection', handleRetry);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      if (reconnectedBannerTimeoutRef.current) clearTimeout(reconnectedBannerTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [batchId, connect]);

  // Synchronize WebSocket connection state to the DOM for independent global UI components (Navbar)
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('ws-connection-state', { detail: liveState.connectionState }));
  }, [liveState.connectionState]);

  const lastVerdict = liveState.cycles.length > 0 
    ? liveState.cycles[liveState.cycles.length - 1].verdict 
    : ('UNKNOWN' as Verdict);

  const sendToggleRoi = useCallback((showRoi: boolean) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'TOGGLE_ROI', show_roi: showRoi }));
    }
  }, []);

  return useMemo(() => ({
    ...liveState,
    lastVerdict,
    sendToggleRoi
  }), [liveState, lastVerdict, sendToggleRoi]);
}
