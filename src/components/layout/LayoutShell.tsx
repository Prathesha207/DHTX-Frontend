'use client';

import React, { useEffect } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import Footer from './Footer';
import SettingsDrawer from './SettingsDrawer';
import { useTheme } from '@/context/ThemeContext';

interface LayoutShellProps {
  children: React.ReactNode;
  noContainer?: boolean;
  hideFooter?: boolean;
  fullHeight?: boolean;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({ children, noContainer = false, hideFooter = false, fullHeight = false }) => {
  const { layout } = useTheme();

  // When fullHeight is true, pin html+body to the viewport so the page-level
  // scrollbar gutter is never allocated, eliminating the white strip on the right.
  useEffect(() => {
    if (fullHeight) {
      document.documentElement.classList.add('layout-full-height');
    }
    return () => {
      document.documentElement.classList.remove('layout-full-height');
    };
  }, [fullHeight]);

  // Determine visibility configurations
  const showSidebar = ['vertical', 'combo'].includes(layout);
  const showNavbar = ['horizontal', 'combo', 'condensed', 'boxed', 'fluid', 'vertical'].includes(layout);
  
  // In vertical layout, navbar acts as header-only (no menu links, brand logo is hidden or small)
  const isVerticalLayout = layout === 'vertical';
  
  return (
    <div className="page" style={fullHeight ? { height: '100vh', display: 'flex', flexDirection: 'column' } : {}}>
      {/* Sidebar */}
      {showSidebar && <Sidebar />}

      {/* Main Layout Area */}
      <div className="page-wrapper" style={fullHeight ? { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } : {}}>
        {/* Header/Navbar */}
        {showNavbar && (
          <Navbar 
            condensed={layout === 'condensed' || isVerticalLayout} 
          />
        )}

        {/* Page Content Body */}
        <main id="content" className="page-body" style={fullHeight ? { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', margin: 0 } : {}}>
          {noContainer ? (
            children
          ) : (
            <div className="container-xl">
              {children}
            </div>
          )}
        </main>

        {/* Footer */}
        {!hideFooter && <Footer />}
      </div>

      {/* Floating Theme Customizer */}
      <SettingsDrawer />
    </div>
  );
};

export default LayoutShell;
