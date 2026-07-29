'use client';

import React, { useEffect, useState } from 'react';
import { Alert } from './Alert';
import { FloatingAlertDetail } from '@/utils/alertUtils';

export const FloatingAlerts: React.FC = () => {
  const [alerts, setAlerts] = useState<FloatingAlertDetail[]>([]);

  useEffect(() => {
    const handleShowAlert = (e: Event) => {
      const customEvent = e as CustomEvent<FloatingAlertDetail>;
      if (!customEvent.detail) return;
      const newAlert = customEvent.detail;
      setAlerts((prev) => [...prev, newAlert]);

      const duration = newAlert.duration || (newAlert.type === 'danger' ? 7000 : 5000);
      setTimeout(() => {
        setAlerts((prev) => prev.filter((a) => a.id !== newAlert.id));
      }, duration);
    };

    window.addEventListener('show-floating-alert', handleShowAlert);
    return () => {
      window.removeEventListener('show-floating-alert', handleShowAlert);
    };
  }, []);

  if (alerts.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        zIndex: 99999,
        width: '380px',
        maxWidth: '90vw',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        pointerEvents: 'none',
      }}
    >
      {alerts.map((alert) => (
        <div key={alert.id} style={{ pointerEvents: 'auto' }} className="animate__animated animate__fadeInRight">
          <Alert
            type={alert.type}
            title={alert.title}
            description={alert.description}
            showClose={true}
            important={true}
            className="mb-0 shadow-lg border"
          />
        </div>
      ))}
    </div>
  );
};

export default FloatingAlerts;
