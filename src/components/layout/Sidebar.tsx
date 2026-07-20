'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Logo from './Logo';
import NavMenu from './NavMenu';
import Icon from '../ui/Icon';
import Dropdown from '../ui/Dropdown';
import { useTheme } from '@/context/ThemeContext';
import notificationsData from '@/data/notifications.json';
import peopleData from '@/data/people.json';

export const Sidebar: React.FC = () => {
  const { theme, layout, sidebarRight, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // User details (Paweł Kuna, ID 1)
  const user = peopleData[0] || {
    full_name: 'Paweł Kuna',
    job_title: 'UI Designer',
    photo: 'static/avatars/000m.jpg',
  };

  const notifications = notificationsData.slice(0, 4);

  const toggleTheme = (e: React.MouseEvent) => {
    e.preventDefault();
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };


  return (
    <aside
      className={`navbar navbar-vertical navbar-expand-lg d-print-none ${sidebarRight ? 'navbar-right' : ''}`}
    >
      <div className="container-fluid">
        {/* Toggle Button */}
        <button
          className={`navbar-toggler ${mobileMenuOpen ? '' : 'collapsed'}`}
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        {/* Brand Logo */}
        <Logo className="navbar-brand-autodark pe-0 pe-md-3" showTitle={false} />

        {/* Mobile Header Utilities (visible under lg) */}
        <div className="navbar-nav flex-row d-lg-none">
          {/* Theme Switcher */}
          <div className="nav-item">
            <a href="#" onClick={toggleTheme} className="nav-link px-0" title="Toggle theme">
              {theme === 'dark' ? <Icon name="sun" /> : <Icon name="moon" />}
            </a>
          </div>

          {/* Notifications */}
          <Dropdown
            toggle={
              <a href="#" className="nav-link px-0" aria-label="Notifications">
                <Icon name="bell" />
                {notifications.some((n) => n.status === 'unread') && <span className="badge bg-red" />}
              </a>
            }
            menuClassName="dropdown-menu-card"
            align="right"
            keepOpen
          >
            <div className="card" style={{ width: '350px' }}>
              <div className="card-header">
                <h3 className="card-title">Notifications</h3>
              </div>
              <div className="list-group list-group-flush list-group-hoverable">
                {notifications.map((notif) => (
                  <div key={notif.id} className="list-group-item">
                    <div className="row align-items-center">
                      <div className="col-auto">
                        <span className={`status-dot bg-${notif.color} d-block`} />
                      </div>
                      <div className="col text-truncate">
                        <a href="#" className="text-body d-block">
                          {notif.title}
                        </a>
                        <div className="d-block text-secondary text-truncate mt-n1">
                          {notif.description}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Dropdown>

          {/* User Profile */}
          <Dropdown
            toggle={
              <a href="#" className="nav-link d-flex lh-1 p-0 px-2" aria-label="User menu">
                <span
                  className="avatar avatar-sm"
                  style={{ backgroundImage: `url(/${user.photo})` }}
                />
              </a>
            }
            align="right"
          >
            <Link className="dropdown-item" href="/profile">
              Profile
            </Link>
            <Link className="dropdown-item" href="/settings">
              Settings
            </Link>
            <div className="dropdown-divider" />
            <Link className="dropdown-item" href="/auth/sign-in">
              Sign out
            </Link>
          </Dropdown>
        </div>

        {/* Sidebar Menu Links */}
        <div className={`collapse navbar-collapse ${mobileMenuOpen ? 'show' : ''}`} id="sidebar-menu">
          <NavMenu layout="vertical" />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
