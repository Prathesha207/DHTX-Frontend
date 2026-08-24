'use client';

import React, { useState } from 'react';
import Icon from './Icon';

interface AlertProps {
  type?: 'success' | 'warning' | 'danger' | 'info' | 'primary' | 'secondary';
  important?: boolean;
  minor?: boolean;
  icon?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  list?: string[];
  showClose?: boolean;
  buttons?: boolean;
  actionText?: string;
  onAction?: () => void;
  linkText?: string;
  onLink?: () => void;
  className?: string;
  autoClose?: boolean | number;
  floating?: boolean;
  onClose?: () => void;
}

export const Alert: React.FC<AlertProps> = ({
  type = 'success',
  important = false,
  minor = false,
  icon,
  title,
  description,
  list,
  showClose = false,
  buttons = false,
  actionText,
  onAction,
  linkText,
  onLink,
  className = '',
  autoClose = false,
  floating = false,
  onClose,
}) => {
  const [isVisible, setIsVisible] = useState(true);

  React.useEffect(() => {
    if (autoClose && isVisible) {
      const duration = typeof autoClose === 'number' ? autoClose : 5000;
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onClose) onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [autoClose, isVisible, onClose]);

  if (!isVisible) return null;

  const handleClose = () => {
    setIsVisible(false);
    if (onClose) onClose();
  };

  // Resolve default icons if not provided
  let alertIcon = icon;
  if (!alertIcon) {
    if (type === 'success') alertIcon = 'check';
    else if (type === 'warning') alertIcon = 'alert-triangle';
    else if (type === 'danger') alertIcon = 'alert-circle';
    else if (type === 'info') alertIcon = 'info-circle';
    else alertIcon = 'info-circle';
  }

  const alertClasses = [
    'alert',
    important ? 'alert-important' : '',
    minor ? 'alert-minor' : '',
    `alert-${type}`,
    showClose ? 'alert-dismissible' : '',
    floating ? 'position-fixed shadow-lg m-3' : '',
    className,
  ].filter(Boolean).join(' ');

  const floatingStyles: React.CSSProperties = floating ? {
    top: '20px',
    right: '20px',
    zIndex: 1060,
    width: 'auto',
    maxWidth: '450px'
  } : {};

  return (
    <div className={alertClasses} role="alert" style={floatingStyles}>
      {alertIcon && (
        <div className="alert-icon">
          <Icon name={alertIcon} />
        </div>
      )}
      
      {description || list ? (
        <div>
          <h4 className="alert-heading">{title}</h4>
          <div className="alert-description">
            {description}
            {list && list.length > 0 && (
              <ul className="alert-list">
                {list.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="d-flex align-items-center flex-fill">
            <div>{title}</div>
            {actionText && (
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (onAction) onAction();
                }}
                className="alert-action ms-2"
              >
                {actionText}
              </a>
            )}
            {linkText && (
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (onLink) onLink();
                }}
                className="alert-link ms-2"
              >
                {linkText}
              </a>
            )}
          </div>
        </>
      )}

      {buttons && (
        <div className="btn-list mt-2">
          <button type="button" className={`btn btn-${type}`} onClick={handleClose}>
            Okay
          </button>
          <button type="button" className="btn" onClick={handleClose}>
            Cancel
          </button>
        </div>
      )}

      {showClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close"
          onClick={handleClose}
        />
      )}
    </div>
  );
};

export default Alert;
