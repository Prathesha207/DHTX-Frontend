'use client';

export type AlertType = 'success' | 'warning' | 'danger' | 'info' | 'primary' | 'secondary';

export interface FloatingAlertDetail {
  id: string;
  type: AlertType;
  title: string;
  description?: string;
  duration?: number;
}

export const showFloatingAlert = (
  title: string,
  description?: string,
  type: AlertType = 'danger',
  duration = 6000
) => {
  if (typeof window !== 'undefined') {
    const id = 'alert-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    window.dispatchEvent(
      new CustomEvent<FloatingAlertDetail>('show-floating-alert', {
        detail: { id, title, description, type, duration },
      })
    );
  }
};
