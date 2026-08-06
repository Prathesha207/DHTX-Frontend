'use client';

import React, { useEffect, useState } from 'react';
import { useSystemHealth } from '@/hooks/useSystemHealth';

export const ConnectionStatusIndicator: React.FC = () => {
  const { isOffline } = useSystemHealth();
  const [wsState, setWsState] = useState<string>('CONNECTED');

  useEffect(() => {
    const handleWsState = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      setWsState(customEvent.detail);
    };

    window.addEventListener('ws-connection-state', handleWsState);
    return () => {
      window.removeEventListener('ws-connection-state', handleWsState);
    };
  }, []);

  let statusText = 'Backend Connected';
  let dotColor = 'bg-success';
  let textColor = 'text-success';

  if (isOffline || wsState === 'SERVER_UNAVAILABLE') {
    statusText = 'Backend Offline';
    dotColor = 'bg-danger';
    textColor = 'text-danger';
  } else if (wsState === 'RECONNECTING' || wsState === 'CONNECTION_LOST') {
    statusText = 'Reconnecting...';
    dotColor = 'bg-warning';
    textColor = 'text-warning';
  } else {
    statusText = 'Backend Connected';
    dotColor = 'bg-success';
    textColor = 'text-success';
  }

  return (
    <div className="d-flex align-items-center me-3" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
      <span className={`badge ${dotColor} badge-blink me-2`} style={{ width: '8px', height: '8px', borderRadius: '50%', padding: 0 }}></span>
      <span className={textColor}>{statusText}</span>
    </div>
  );
};

export default ConnectionStatusIndicator;
