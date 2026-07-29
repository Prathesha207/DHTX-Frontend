import React, { useRef, useEffect, useState } from 'react';

import { InferenceLiveState, VideoRunResponse, LiveLog } from '@/types/inference';
import LiveTerminalProgress from './LiveTerminalProgress';
import Icon from '../../ui/Icon';

interface LiveTerminalLogViewerProps {
  live: InferenceLiveState;
  batchId: number | null;
  activeVideo: VideoRunResponse | null;
  batchVideos: VideoRunResponse[];
  elapsedSeconds: number;
  inferenceStatus: string;
}

export const LiveTerminalLogViewer: React.FC<LiveTerminalLogViewerProps> = ({
  live,
  batchId,
  activeVideo,
  batchVideos,
  elapsedSeconds,
  inferenceStatus
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Auto-scroll logic
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [live.logs, live.status, live.currentFrame, autoScroll]);

  // Handle manual scroll to pause auto-scroll
  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 10;
    setAutoScroll(isAtBottom);
  };

  const clearTerminal = () => {
    // We can't clear the parent state directly, but we can clear it locally or just leave it.
    // Given React limitations without passing a clearLogs function, we'll dispatch an event or just not implement full clear if not possible.
    // Actually, we can dispatch a custom event if we want, but since we are replacing the view, we can just visually clear it.
    window.dispatchEvent(new CustomEvent('clear-live-logs'));
  };

  const copyLogs = () => {
    const text = live.logs.map(l => `[${formatTime(l.timestamp)}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(text).catch(() => { });
  };

  const downloadLogs = () => {
    const text = live.logs.map(l => `[${formatTime(l.timestamp)}] ${l.message}`).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inference-logs-${batchId || 'batch'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return new Date().toLocaleTimeString('en-US', { hour12: false });
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return new Date().toLocaleTimeString('en-US', { hour12: false });
    return d.toLocaleTimeString('en-US', { hour12: false });
  };

  const getLogStyle = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'error': return 'text-danger';
      case 'warning': return 'text-warning';
      case 'success': return 'text-success';
      case 'debug': return 'text-secondary opacity-75';
      case 'perf': return 'text-info';
      case 'info':
      default: return 'text-light';
    }
  };

  return (
    <div className="card d-flex flex-column" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
      <div className="card-header d-flex align-items-center justify-content-between py-2 border-bottom border-dark bg-dark">
        <div className="d-flex align-items-center gap-3">
          <h3 className="card-title mb-0  text-uppercase tracking-wide" style={{ fontSize: '0.8rem', letterSpacing: '0.05rem' }}>
            Terminal
          </h3>
          {live.wsConnected && (
            <span className="d-flex align-items-center gap-1" style={{ fontSize: '0.65rem', color: '#3ecf6e', letterSpacing: '0.05rem' }}>
              <span className="rounded-circle" style={{ width: 6, height: 6, display: 'inline-block', background: '#3ecf6e' }} />
              CONNECTED
            </span>
          )}
          {live.wsReconnecting && (
            <span className="d-flex align-items-center gap-1" style={{ fontSize: '0.65rem', color: '#e0b23c', letterSpacing: '0.05rem' }}>
              <span className="spinner-border spinner-border-sm" style={{ width: 8, height: 8, borderWidth: '1.5px' }} />
              RECONNECTING
            </span>
          )}
        </div>
        <div className="d-flex gap-2">
          <button onClick={copyLogs} className="btn btn-sm btn-link text-secondary p-0" title="Copy Logs">
            <Icon name="copy" size={14} />
          </button>
          <button onClick={downloadLogs} className="btn btn-sm btn-link text-secondary p-0" title="Download Logs">
            <Icon name="download" size={14} />
          </button>
          <button onClick={clearTerminal} className="btn btn-sm btn-link text-secondary p-0" title="Clear Terminal">
            <Icon name="trash" size={14} />
          </button>
        </div>
      </div>

      <div
        className="card-body p-2 sidebar-scrollable "
        style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', backgroundColor: '#0d1117', color: '#c9d1d9', fontSize: '0.8rem' }}
        ref={containerRef}
        onScroll={handleScroll}
      >
        {live.logs.length === 0 ? (
          <div className="text-secondary opacity-75 text-center mt-4">
            <div className="d-flex gap-2 mb-1 justify-content-center">
              <span className="text-warning">
                {inferenceStatus === 'idle' ? 'Ready. Upload a video to begin.' : 'Connecting to backend...'}
              </span>
            </div>
          </div>
        ) : (
          <>
            {live.logs.map((log: LiveLog) => (
              <div key={log.id} className="d-flex gap-2 mb-1 lh-sm" style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                <span className="text-secondary opacity-50 flex-shrink-0">
                  [{formatTime(log.timestamp)}]
                </span>
                <span className={`flex-grow-1 ${getLogStyle(log.level)}`} style={{ minWidth: 0 }}>
                  {log.message}
                </span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
export default LiveTerminalLogViewer;
