import React from 'react';
import { useSystemHealth } from '@/hooks/useSystemHealth';
import Icon from '@/components/ui/Icon';

export const GlobalHealthBanner: React.FC = () => {
  const { health, isOffline } = useSystemHealth(3000); // poll every 3s

  if (isOffline || !health) {
    return (
      <div className="alert alert-danger m-3 d-flex align-items-center" role="alert">
        <Icon name="wifi-off" size={24} className="me-2" />
        <div>
          <strong>Backend Offline</strong>
          <div className="text-secondary small">Cannot reach the MINT inference server.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="card m-3 border-0 bg-dark-lt">
      <div className="card-body p-3 py-2">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          
          <div className="d-flex align-items-center gap-2">
            <span className={`status-indicator ${health.status === 'healthy' ? 'status-green' : 'status-red'} status-indicator-animated`}>
              <span className="status-indicator-circle"></span>
              <span className="status-indicator-circle"></span>
              <span className="status-indicator-circle"></span>
            </span>
            <span className="fw-medium text-uppercase text-muted" style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>
              System Status: {health.status}
            </span>
          </div>

          <div className="d-flex align-items-center gap-4">
            <div className="d-flex align-items-center text-secondary small">
              <Icon name="cpu" size={16} className="me-1" />
              <span>{health.hardware?.gpu !== 'None' ? health.hardware.gpu : 'No GPU'}</span>
            </div>
            
            <div className="d-flex align-items-center text-secondary small">
              <Icon name="device-desktop-analytics" size={16} className="me-1" />
              <span>GPU VRAM: <strong className="text-white">{health.hardware?.gpu_memory}</strong></span>
            </div>

            <div className="d-flex align-items-center text-secondary small">
              <Icon name="server" size={16} className="me-1" />
              <span>RAM: <strong className="text-white">{health.hardware?.ram}</strong></span>
            </div>

            <div className="d-flex align-items-center text-secondary small">
              <Icon name="stack-2" size={16} className="me-1" />
              <span>Queue: <strong className="text-white">{health.queue_length}</strong></span>
            </div>

            <div className="d-flex align-items-center text-secondary small">
              <Icon name="activity" size={16} className="me-1" />
              <span>Worker: <strong className={health.worker?.status === 'processing' ? 'text-success' : 'text-white'}>{health.worker?.status}</strong></span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default GlobalHealthBanner;
