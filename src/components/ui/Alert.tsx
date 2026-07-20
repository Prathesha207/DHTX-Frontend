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
}) => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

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
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={alertClasses} role="alert">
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
          <button type="button" className={`btn btn-${type}`} onClick={() => setIsVisible(false)}>
            Okay
          </button>
          <button type="button" className="btn" onClick={() => setIsVisible(false)}>
            Cancel
          </button>
        </div>
      )}

      {showClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close"
          onClick={() => setIsVisible(false)}
        />
      )}
    </div>
  );
};

export default Alert;
