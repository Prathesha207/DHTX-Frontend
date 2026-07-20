'use client';

import React, { useState, useEffect, useRef } from 'react';

interface DropdownProps {
  toggle: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  menuClassName?: string;
  align?: 'left' | 'right';
  keepOpen?: boolean;
}

export const Dropdown: React.FC<DropdownProps> = ({
  toggle,
  children,
  className = '',
  menuClassName = '',
  align = 'left',
  keepOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('click', handleClickOutside);
    }
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsOpen(!isOpen);
  };

  const handleMenuClick = () => {
    if (!keepOpen) {
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`dropdown ${isOpen ? 'show' : ''} ${className}`}
    >
      <div onClick={handleToggleClick} className="d-inline-block">
        {toggle}
      </div>
      <div
        onClick={handleMenuClick}
        className={`dropdown-menu ${align === 'right' ? 'dropdown-menu-end' : ''} ${isOpen ? 'show' : ''} ${menuClassName}`}
        style={{
          position: 'absolute',
          inset: '100% auto auto 0px',
          margin: '0px',
          transform: 'translate3d(0px, 10px, 0px)',
          display: isOpen ? 'block' : 'none',
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default Dropdown;
