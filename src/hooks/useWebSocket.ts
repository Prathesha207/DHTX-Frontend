import { useState, useEffect, useCallback, useRef } from 'react';
import { connectBatchSocket } from '../services/websocketService';
import { InferenceLiveState, WSMessage, Verdict } from '../types/inference';

export function useLiveInference(batchId: number | null) {
  const [liveState, setLiveState] = useState<InferenceLiveState>({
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
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxReconnectAttempts = 5;

  useEffect(() => {
    const handleClearLogs = () => {
      setLiveState(prev => ({ ...prev, logs: [] }));
    };
    window.addEventListener('clear-live-logs', handleClearLogs);
    return () => window.removeEventListener('clear-live-logs', handleClearLogs);
  }, []);

  const connect = useCallback(function connectFn(attempt: number = 0) {
    if (!batchId) return;

    // Cleanup previous
    if (wsRef.current) {
      wsRef.current.close();
    }

    setLiveState(prev => ({
      ...prev,
      wsReconnecting: attempt > 0,
      reconnectAttempt: attempt,
    }));

    const ws = connectBatchSocket(
      batchId,
      // onMessage
      (msg: WSMessage) => {
        setLiveState(prev => {
          const next = { ...prev };
          switch (msg.type) {
            case 'batch':
              next.batchStatus = msg.status;
              if (msg.status === 'completed' || msg.status === 'failed') {
                next.finished = true;
              }
              break;
            case 'progress':
              next.currentFrame = msg.current_frame;
              next.progress = msg.progress;
              next.progressByVideo = {
                ...prev.progressByVideo,
                [msg.video_id]: { progress: msg.progress, current_frame: msg.current_frame },
              };
              break;
            case 'cycle':
              next.cycles = [...prev.cycles, { cycle: msg.cycle, verdict: msg.verdict }];
              break;
            case 'status': {
              const { type, batch_id, video_run_id, timestamp, ...rest } = msg as any;
              next.status = rest as any;
              next.hasStatus = true;
              next.currentFrame = rest.frame_stats?.frames_read ?? next.currentFrame;
              next.statusByVideo = { ...prev.statusByVideo, [video_run_id]: rest as any };
              break;
            }
            case 'event': {
              const { type, batch_id, video_run_id, timestamp, event, ...payload } = msg as any;
              next.events = [...prev.events, {
                id: `${timestamp}-${Math.random()}`,
                event,
                payload,
                timestamp
              }];
              break;
            }
            case 'capabilities': {
              next.capabilities = { models: (msg as any).models };
              break;
            }
            case 'log':
              next.logs = [...prev.logs, {
                id: Date.now() + Math.random(),
                level: (msg as any).level,
                message: (msg as any).message,
                timestamp: (msg as any).timestamp || new Date().toISOString()
              }];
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
            case 'frame':
              window.dispatchEvent(new CustomEvent('inference-frame', { 
                detail: { videoId: msg.video_run_id, base64: msg.base64 } 
              }));
              return prev; // Do not trigger a re-render for every frame
          }
          return next;
        });
      },
      // onOpen
      () => {
        setLiveState(prev => ({ ...prev, wsConnected: true, wsReconnecting: false, reconnectAttempt: 0 }));
      },
      // onClose
      () => {
        setLiveState(prev => {
          if (prev.finished) return { ...prev, wsConnected: false }; // Normal disconnect
          
          // Reconnect logic
          if (attempt < maxReconnectAttempts) {
            reconnectTimeoutRef.current = setTimeout(() => {
              connectFn(attempt + 1);
            }, 2000 * Math.pow(1.5, attempt)); // Exponential backoff
            return { ...prev, wsConnected: false, wsReconnecting: true };
          }
          return { ...prev, wsConnected: false, wsReconnecting: false }; // Max retries reached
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
    
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [batchId, connect]);

  const lastVerdict = liveState.cycles.length > 0 
    ? liveState.cycles[liveState.cycles.length - 1].verdict 
    : ('UNKNOWN' as Verdict);

  return {
    ...liveState,
    lastVerdict
  };
}
