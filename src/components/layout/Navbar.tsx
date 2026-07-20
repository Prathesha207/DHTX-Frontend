'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Logo from './Logo';
import NavMenu from './NavMenu';
import Icon from '../ui/Icon';
import Dropdown from '../ui/Dropdown';
import { useTheme } from '@/context/ThemeContext';


interface NavbarProps {
  condensed?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ condensed = false }) => {
  const { theme, navbarSticky, setSettingsOpen } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(false);


  return (
    <div className={navbarSticky ? 'sticky-top' : ''}>
      {/* Top Header */}
      <header
        className={`navbar navbar-expand-md d-print-none`}
      >
        <div className="container-xl">
          {/* Toggler */}
          <button
            className={`navbar-toggler ${mobileMenuOpen ? '' : 'collapsed'}`}
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>

          {/* Logo */}
          <Logo className="navbar-brand-autodark pe-0 pe-md-3" showTitle={true} />

          {/* Right-side Utilities */}
          <div className="navbar-nav flex-row order-md-last">


            <div className="d-flex me-3">
              {/* Theme Settings */}
              <div className="nav-item ">
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setSettingsOpen(true);
                  }}
                  className="nav-link px-0"
                  title="Theme Settings"
                  aria-label="Theme Settings"
                >
                  <Icon name="palette" />
                </a>
              </div>

              {/* Extra Settings Icon */}
              <div className="nav-item ">
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                  }}
                  className="nav-link px-0"
                  title="Extra Settings"
                  aria-label="Extra Settings"
                >
                  <Icon name="settings" />
                </a>
              </div>


            </div>

            {/* Auth Button */}
            <div className="nav-item d-flex align-items-center">
              <Link href="/auth/sign-in" className="btn btn-primary">
                <Icon name="user" className="icon me-2" />
                {isLoggedIn ? 'Logout' : 'Login'}
              </Link>
            </div>
          </div>


        </div>
      </header>


    </div>
  );
};

export default Navbar;
