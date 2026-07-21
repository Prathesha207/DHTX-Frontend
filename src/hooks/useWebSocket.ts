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
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              const { type, video_id, ...rest } = msg;
              next.status = rest;
              next.hasStatus = true;
              next.currentFrame = rest.frame;
              next.statusByVideo = { ...prev.statusByVideo, [video_id]: rest };
              break;
            }
            case 'log':
              next.logs = [...prev.logs, {
                id: Date.now() + Math.random(),
                level: msg.level,
                message: msg.message,
                timestamp: new Date().toISOString()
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
                detail: { videoId: msg.video_id, base64: msg.base64 } 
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
