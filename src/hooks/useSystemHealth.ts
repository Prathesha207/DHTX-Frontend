import { useState, useEffect } from 'react';
import { connectionManager } from '../services/ConnectionManager';

export interface SystemHealth {
  status: 'healthy' | 'unhealthy';
  hardware: {
    gpu: string;
    gpu_memory: string;
    ram: string;
  };
  worker: {
    status: 'processing' | 'idle';
    active_batch: number | null;
  };
  queue_length: number;
  heartbeat: number;
  uptime: number;
  version: string;
}

export function useSystemHealth(pollIntervalMs = 5000) {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    
    const fetchHealth = async () => {
      try {
        const apiBase = connectionManager.getApiBase();
        const res = await fetch(`${apiBase}/health`, {
          signal: AbortSignal.timeout(3000) as unknown as RequestInit['signal'],
        });
        
        if (res.ok) {
          const data = await res.json();
          if (mounted) {
            setHealth(data);
            setIsOffline(false);
          }
        } else {
          if (mounted) setIsOffline(true);
        }
      } catch (err) {
        if (mounted) setIsOffline(true);
      }
    };

    fetchHealth();
    const id = setInterval(fetchHealth, pollIntervalMs);
    
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, [pollIntervalMs]);

  return { health, isOffline };
}
