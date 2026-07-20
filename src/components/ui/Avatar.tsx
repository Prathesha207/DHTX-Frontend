import React from 'react';
import Icon from './Icon';
import peopleData from '@/data/people.json';

interface AvatarProps {
  personId?: number | string;
  src?: string;
  placeholder?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'circle';
  square?: boolean;
  color?: string;
  status?: 'success' | 'warning' | 'danger' | 'info';
  statusIcon?: string;
  brand?: string;
  className?: string;
  onClick?: () => void;
}

export const Avatar: React.FC<AvatarProps> = ({
  personId,
  src,
  placeholder,
  size,
  shape,
  square = false,
  color,
  status,
  statusIcon,
  brand,
  className = '',
  onClick,
}) => {
  let avatarSrc = src;
  let avatarPlaceholder = placeholder;

  // Resolve person details if personId is passed
  if (personId !== undefined) {
    const idx = typeof personId === 'number' ? personId - 1 : parseInt(personId) - 1;
    const person = peopleData[idx];
    if (person) {
      avatarSrc = person.photo;
      if (!avatarSrc) {
        // Initials placeholder
        const parts = person.full_name.split(' ');
        avatarPlaceholder = parts.map((p) => p[0]).join('').substring(0, 2);
      }
    }
  }

  const avatarClasses = [
    'avatar',
    size ? `avatar-${size}` : '',
    shape ? `avatar-${shape}` : '',
    square ? 'avatar-square' : '',
    color ? `bg-${color}-lt` : '',
    className,
  ].filter(Boolean).join(' ');

  const inlineStyles: React.CSSProperties = avatarSrc
    ? { backgroundImage: `url(/${avatarSrc.startsWith('/') ? avatarSrc.substring(1) : avatarSrc})` }
    : {};

  const content = (
    <>
      {status && (
        <span className={`badge bg-${status}`}>
          {statusIcon && <Icon name={statusIcon} className="avatar-status-icon" />}
        </span>
      )}
      
      {brand && (
        <span 
          className="avatar-brand" 
          style={{ backgroundImage: `url(/static/brands/${brand}.svg)` }} 
        />
      )}

      {!avatarSrc && (
        <>
          {avatarPlaceholder ? (
            avatarPlaceholder
          ) : (
            <Icon name="user" className="avatar-icon" />
          )}
        </>
      )}
    </>
  );

  if (onClick) {
    return (
      <a className={avatarClasses} style={inlineStyles} onClick={onClick}>
        {content}
      </a>
    );
  }

  return (
    <span className={avatarClasses} style={inlineStyles}>
      {content}
    </span>
  );
};

export default Avatar;
