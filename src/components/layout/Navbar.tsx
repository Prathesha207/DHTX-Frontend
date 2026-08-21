'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Logo from './Logo';
import Icon from '../ui/Icon';
import { useTheme } from '@/context/ThemeContext';

import ConnectionStatusIndicator from './ConnectionStatusIndicator';
import InferenceSettingsModal from '@/app/inference/settings/InferenceSettingsModal';

interface NavbarProps {
  condensed?: boolean;
  children?: React.ReactNode;
  className?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ condensed = false, children, className = '' }) => {
  const { theme, setTheme, setSettingsOpen, navbarSticky } = useTheme();
  const [inferenceSettingsOpen, setInferenceSettingsOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className={navbarSticky ? 'sticky-top' : ''}>
      <nav
        className={`d-print-none px-3 ${className}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--tblr-border-color, var(--line))',
          background: 'var(--tblr-bg-surface, var(--panel))',
          height: '55px'
        }}
      >
        <div className="d-flex align-items-center gap-2">
          <Logo showTitle={true} className="navbar-brand pe-0 me-3" />
        </div>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          {children ? children : (
            <>
              <ConnectionStatusIndicator />

              <a
                href="#"
                suppressHydrationWarning
                onClick={(e) => {
                  e.preventDefault();
                  setTheme(theme === 'dark' ? 'light' : 'dark');
                }}
                className="text-secondary transition-colors hover:text-body"
                title={mounted ? (theme === 'dark' ? 'Enable light mode' : 'Enable dark mode') : 'Toggle theme'}
                style={{ display: 'flex', alignItems: 'center' }}
              >
                {mounted ? <Icon name={theme === 'dark' ? 'sun' : 'moon'} stroke={1.5} /> : <div style={{ width: 24, height: 24 }}></div>}
              </a>

              <a
                href="#"
                onClick={(e) => { e.preventDefault(); setSettingsOpen(true); }}
                className="text-secondary transition-colors hover:text-body"
                title="Theme Settings"
                style={{ display: 'flex', alignItems: 'center' }}
              >
                <Icon name="palette" stroke={1.5} />
              </a>

              <a
                href="#"
                onClick={(e) => { e.preventDefault(); setInferenceSettingsOpen(true); }}
                className="text-secondary transition-colors hover:text-body"
                title="Inference Settings"
                style={{ display: 'flex', alignItems: 'center' }}
              >
                <Icon name="settings" stroke={1.5} />
              </a>

              <Link
                href="/auth/sign-in"
                className="btn btn-primary"

              >
                <Icon name="user" className="icon me-2" stroke={2} />
                {isLoggedIn ? 'Logout' : 'Login'}
              </Link>
            </>
          )}
        </div>
      </nav>

      <InferenceSettingsModal
        isOpen={inferenceSettingsOpen}
        onClose={() => setInferenceSettingsOpen(false)}
      />
    </div>
  );
};

export default Navbar;
