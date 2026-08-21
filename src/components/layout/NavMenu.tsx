'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from '../ui/Icon';

import { useTheme } from '@/context/ThemeContext';

interface MenuItem {
  title: string;
  url?: string;
  icon?: string;
  badge?: string;
  columns?: number;
  right?: boolean;
  active?: boolean;
  disabled?: boolean;
  color?: string;
  children?: Record<string, MenuItem>;
}

// Convert Eleventy html filenames to Next.js pathnames
export const cleanUrl = (url?: string): string => {
  if (!url) return '#';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  
  const clean = url.replace(/\.html$/, '');
  if (clean === 'index') return '/';
  
  // Group paths logically based on routes
  if (['form-elements', 'form-layout'].includes(clean)) {
    return `/forms/${clean}`;
  }
  if (['tables', 'datatables'].includes(clean)) {
    return `/tables/${clean}`;
  }
  if (['accordion', 'alerts', 'badges', 'avatars', 'buttons', 'cards', 'modals', 'toasts', 'tabs', 'pagination'].includes(clean)) {
    return `/ui/${clean}`;
  }
  if (['sign-in', 'sign-up', 'forgot-password', 'auth-lock', '2-step-verification', 'terms-of-service', '2-step-verification-code'].includes(clean)) {
    return `/auth/${clean}`;
  }
  if (['error-404', 'error-500', 'error-maintenance'].includes(clean)) {
    return `/errors/${clean.replace('error-', '')}`;
  }
  
  return `/${clean}`;
};

interface NavMenuProps {
  layout?: 'vertical' | 'horizontal';
  hideIcons?: boolean;
}

export const NavMenu: React.FC<NavMenuProps> = ({ layout = 'horizontal', hideIcons = false }) => {
  const pathname = usePathname();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const {
    setLayout,
    setSidebarRight,
    setNavbarSticky,
    setNavbarDark,
  } = useTheme();

  const handleDropdownToggle = (key: string, e: React.MouseEvent) => {
    e.preventDefault();
    setOpenDropdown(openDropdown === key ? null : key);
  };

  const handleLayoutClick = (childKey: string, e: React.MouseEvent) => {
    e.preventDefault();
    setOpenDropdown(null);

    switch (childKey) {
      case 'boxed':
        setLayout('boxed');
        break;
      case 'combo':
        setLayout('combo');
        break;
      case 'condensed':
        setLayout('condensed');
        break;
      case 'fluid':
        setLayout('fluid');
        break;
      case 'vertical':
        setLayout('vertical');
        break;
      case 'horizontal':
        setLayout('horizontal');
        break;
      case 'fluid-vertical':
        setLayout('fluid');
        break;
      case 'navbar-dark':
        setNavbarDark(true);
        break;
      case 'navbar-sticky':
        setNavbarSticky(true);
        break;
      case 'vertical-right':
        setSidebarRight(true);
        break;
      case 'rtl-mode': {
        const currentDir = document.documentElement.getAttribute('dir');
        document.documentElement.setAttribute('dir', currentDir === 'rtl' ? 'ltr' : 'rtl');
        break;
      }
      case 'vertical-transparent':
        // Not implemented in Next.js theme context
        break;
      case 'navbar-overlap':
        setLayout('horizontal');
        setNavbarSticky(true);
        break;
      default:
        break;
    }
  };

  const isRouteActive = (item: MenuItem): boolean => {
    if (item.url && pathname === cleanUrl(item.url)) return true;
    if (item.children) {
      return Object.values(item.children).some(child => isRouteActive(child));
    }
    return false;
  };

  const menu: Record<string, MenuItem> = {
    "home": { "title": "Dashboard", "url": "/" },
    "inference": { "title": "Inference", "url": "/inference" }
  };

  return (
    <ul className={layout === 'vertical' ? 'navbar-nav pt-lg-3' : 'navbar-nav'}>
      {Object.entries(menu).map(([key, level1]) => {
        const hasChildren = !!level1.children;
        const isActive = isRouteActive(level1);
        const isOpen = openDropdown === key;

        return (
          <li
            key={key}
            className={`nav-item ${isActive ? 'active' : ''} ${hasChildren ? 'dropdown' : ''}`}
          >
            {hasChildren ? (
              <>
                <a
                  className="nav-link dropdown-toggle"
                  href={`#navbar-${key}`}
                  onClick={(e) => handleDropdownToggle(key, e)}
                  aria-expanded={isOpen}
                  role="button"
                >
                  {!hideIcons && level1.icon && (
                    <span className="nav-link-icon d-md-none d-lg-inline-block">
                      <Icon name={level1.icon} />
                    </span>
                  )}
                  <span className="nav-link-title">{level1.title}</span>
                </a>
                <div
                  className={`dropdown-menu ${level1.right ? 'dropdown-menu-end' : ''} ${isOpen ? 'show' : ''}`}
                  style={{ display: isOpen ? 'block' : 'none' }}
                >
                  {level1.columns ? (
                    <div className="dropdown-menu-columns">
                      {Array.from({ length: level1.columns }).map((_, colIdx) => {
                        const childArray = Object.entries(level1.children || {});
                        const itemsPerCol = Math.ceil(childArray.length / level1.columns!);
                        const colItems = childArray.slice(colIdx * itemsPerCol, (colIdx + 1) * itemsPerCol);

                        return (
                          <div key={colIdx} className="dropdown-menu-column">
                            {colItems.map(([childKey, level2]) => {
                              const isChildActive = pathname === cleanUrl(level2.url);
                              if (key === 'layout') {
                                return (
                                  <a
                                    key={childKey}
                                    href="#"
                                    className={`dropdown-item ${level2.color ? `text-${level2.color}` : ''}`}
                                    onClick={(e) => handleLayoutClick(childKey, e)}
                                  >
                                    {level2.icon && (
                                      <Icon name={level2.icon} className="icon-inline me-1" />
                                    )}
                                    {level2.title}
                                    {level2.badge && (
                                      <span className="badge badge-sm bg-green-lt text-uppercase ms-auto">
                                        {level2.badge}
                                      </span>
                                    )}
                                  </a>
                                );
                              }
                              return (
                                <Link
                                  key={childKey}
                                  className={`dropdown-item ${isChildActive ? 'active' : ''} ${level2.color ? `text-${level2.color}` : ''}`}
                                  href={cleanUrl(level2.url)}
                                  onClick={() => setOpenDropdown(null)}
                                >
                                  {level2.icon && (
                                    <Icon name={level2.icon} className="icon-inline me-1" />
                                  )}
                                  {level2.title}
                                  {level2.badge && (
                                    <span className="badge badge-sm bg-green-lt text-uppercase ms-auto">
                                      {level2.badge}
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    Object.entries(level1.children || {}).map(([childKey, level2]) => {
                      const hasL3 = !!level2.children;
                      const isChildActive = pathname === cleanUrl(level2.url);
                      
                      return (
                        <div key={childKey} className={hasL3 ? 'dropend' : ''}>
                          {hasL3 ? (
                            <>
                              <a
                                className="dropdown-item dropdown-toggle"
                                href={`#sidebar-${childKey}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  setOpenDropdown(openDropdown === childKey ? null : childKey);
                                }}
                              >
                                {level2.title}
                              </a>
                              <div
                                className={`dropdown-menu ${openDropdown === childKey ? 'show' : ''}`}
                                style={{ display: openDropdown === childKey ? 'block' : 'none' }}
                              >
                                {Object.entries(level2.children || {}).map(([l3Key, level3]) => {
                                  const isL3Active = pathname === cleanUrl(level3.url);
                                  return (
                                    <Link
                                      key={l3Key}
                                      className={`dropdown-item ${isL3Active ? 'active' : ''}`}
                                      href={cleanUrl(level3.url)}
                                      onClick={() => setOpenDropdown(null)}
                                    >
                                      {level3.title}
                                      {level3.badge && (
                                        <span className="badge badge-sm bg-green-lt text-uppercase ms-auto">
                                          {level3.badge}
                                        </span>
                                      )}
                                    </Link>
                                  );
                                })}
                              </div>
                            </>
                          ) : key === 'layout' ? (
                            <a
                              className={`dropdown-item ${level2.color ? `text-${level2.color}` : ''}`}
                              href="#"
                              onClick={(e) => handleLayoutClick(childKey, e)}
                            >
                              {level2.icon && (
                                <Icon name={level2.icon} className="icon-inline me-1" />
                              )}
                              {level2.title}
                              {level2.badge && (
                                <span className="badge badge-sm bg-green-lt text-uppercase ms-auto">
                                  {level2.badge}
                                </span>
                              )}
                            </a>
                          ) : (
                            <Link
                              className={`dropdown-item ${isChildActive ? 'active' : ''} ${level2.color ? `text-${level2.color}` : ''}`}
                              href={cleanUrl(level2.url)}
                              onClick={() => setOpenDropdown(null)}
                            >
                              {level2.icon && (
                                <Icon name={level2.icon} className="icon-inline me-1" />
                              )}
                              {level2.title}
                              {level2.badge && (
                                <span className="badge badge-sm bg-green-lt text-uppercase ms-auto">
                                  {level2.badge}
                                </span>
                              )}
                            </Link>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <Link className="nav-link" href={cleanUrl(level1.url)}>
                {!hideIcons && level1.icon && (
                  <span className="nav-link-icon d-md-none d-lg-inline-block">
                    <Icon name={level1.icon} />
                  </span>
                )}
                <span className="nav-link-title">{level1.title}</span>
                {level1.badge && (
                  <span className="badge badge-sm bg-red text-red-fg">{level1.badge}</span>
                )}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
};
export default NavMenu;
