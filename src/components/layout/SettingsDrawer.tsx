'use client';

import React, { useEffect } from 'react';
import Icon from '../ui/Icon';
import { useTheme, ThemeMode, LayoutOrientation, AccentColor } from '@/context/ThemeContext';

export const SettingsDrawer: React.FC = () => {
  const {
    isSettingsOpen, setSettingsOpen,
    theme, setTheme,
    layout, setLayout,
    themePrimary, setThemePrimary,
    themeRadius, setThemeRadius,
    themeBorderStyle, setThemeBorderStyle,
    themeShadowStyle, setThemeShadowStyle,
    themeFontFamily, setThemeFontFamily,
    themeCardStyle, setThemeCardStyle,
    setSidebarDark,
    sidebarRight, setSidebarRight,
    setNavbarDark,
    navbarSticky, setNavbarSticky
  } = useTheme();

  // Close drawer on ESC press
  useEffect(() => {
    if (isSettingsOpen) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setSettingsOpen(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isSettingsOpen, setSettingsOpen]);

  const colors: AccentColor[] = [
    'blue', 'azure', 'indigo', 'purple', 'pink',
    'red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan'
  ];

  const handleReset = () => {
    setTheme('dark');
    setLayout('horizontal');
    setThemePrimary('blue');
    setThemeRadius('6');
    setThemeBorderStyle('solid');
    setThemeShadowStyle('regular');
    setThemeFontFamily('inter');
    setThemeCardStyle('default');
    setSidebarDark(true);
    setSidebarRight(false);
    setNavbarDark(true);
    setNavbarSticky(false);
  };

  return (
    <>
      {/* Settings offcanvas drawer */}
      <div
        className={`offcanvas offcanvas-start offcanvas-narrow ${isSettingsOpen ? 'show' : ''}`}
        tabIndex={-1}
        style={{
          visibility: isSettingsOpen ? 'visible' : 'hidden',
          display: isSettingsOpen ? 'flex' : 'none',
          zIndex: 1055,
          position: 'fixed',
          top: 0,
          bottom: 0,
          left: 0,
          width: '400px',
          maxWidth: '85vw',
          borderRadius: '0 2px 2px 0',
          transition: 'transform 0.3s ease-in-out',
        }}
        role="dialog"
        aria-modal="true"
      >
        <div className="offcanvas-header">
          <h2 className="offcanvas-title">Theme Settings</h2>
          <button
            type="button"
            className="btn-close"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close"
          />
        </div>
        <div className="offcanvas-body d-flex flex-column" style={{ overflowY: 'auto' }}>
          <div>
            {/* Color Mode */}
            <div className="mb-4">
              <label className="form-label">Color mode</label>
              <p className="form-hint">Choose the color theme (Dark default).</p>
              <div>
                {(['light', 'dark'] as ThemeMode[]).map((mode) => (
                  <label key={mode} className="form-check">
                    <input
                      type="radio"
                      name="radio-theme"
                      value={mode}
                      checked={theme === mode}
                      onChange={() => setTheme(mode)}
                      className="form-check-input"
                    />
                    <span className="form-check-label">{mode.charAt(0).toUpperCase() + mode.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Accent Color Scheme */}
            <div className="mb-4">
              <label className="form-label">Color scheme (Primary)</label>
              <p className="form-hint">Select primary color theme accent.</p>
              <div className="row g-2">
                {colors.map((color) => (
                  <div key={color} className="col-auto">
                    <label className="form-colorinput">
                      <input
                        name="radio-theme-primary"
                        type="radio"
                        value={color}
                        checked={themePrimary === color}
                        onChange={() => setThemePrimary(color)}
                        className="form-colorinput-input"
                      />
                      <span className={`form-colorinput-color bg-${color}`} />
                    </label>
                  </div>
                ))}
              </div>
            </div>



            {/* Global Border Radius */}
            <div className="mb-4">
              <label className="form-label">Global Border Radius</label>
              <p className="form-hint">Set the exact border radius for all UI elements.</p>
              <div>
                {[
                  { value: '0', label: '0px' },
                  { value: '2', label: '2px' },
                  { value: '4', label: '4px' },
                  { value: '6', label: '6px' },
                  { value: '8', label: '8px' },
                  { value: '12', label: '12px' }
                ].map((rad) => (
                  <label key={rad.value} className="form-check">
                    <input
                      type="radio"
                      name="radio-theme-radius"
                      value={rad.value}
                      checked={themeRadius === rad.value}
                      onChange={() => setThemeRadius(rad.value)}
                      className="form-check-input"
                    />
                    <span className="form-check-label">{rad.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Border Style */}
            {/* <div className="mb-4">
              <label className="form-label">Border Style</label>
              <p className="form-hint">Modify all container border outlines.</p>
              <div>
                {['solid', 'dashed', 'dotted', 'none'].map((style) => (
                  <label key={style} className="form-check">
                    <input
                      type="radio"
                      name="radio-theme-border-style"
                      value={style}
                      checked={themeBorderStyle === style}
                      onChange={() => setThemeBorderStyle(style)}
                      className="form-check-input"
                    />
                    <span className="form-check-label">{style.charAt(0).toUpperCase() + style.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div> */}

            {/* Shadow Style */}
            {/* <div className="mb-4">
              <label className="form-label">Shadow Style</label>
              <p className="form-hint">Modify the global card shadow opacity.</p>
              <div>
                {['none', 'small', 'regular', 'large'].map((style) => (
                  <label key={style} className="form-check">
                    <input
                      type="radio"
                      name="radio-theme-shadow-style"
                      value={style}
                      checked={themeShadowStyle === style}
                      onChange={() => setThemeShadowStyle(style)}
                      className="form-check-input"
                    />
                    <span className="form-check-label">{style.charAt(0).toUpperCase() + style.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div> */}

            {/* Font Family Selection */}
            <div className="mb-4">
              <label className="form-label">Font Family</label>
              <p className="form-hint">Select the text typography.</p>
              <div>
                {[
                  { id: 'inter', label: 'Inter (Sans)' },
                  { id: 'serif', label: 'Georgia (Serif)' },
                  { id: 'monospace', label: 'Fira Code' },
                  { id: 'open-sans', label: 'Open Sans' }
                ].map((font) => (
                  <label key={font.id} className="form-check">
                    <input
                      type="radio"
                      name="radio-theme-font-family"
                      value={font.id}
                      checked={themeFontFamily === font.id}
                      onChange={() => setThemeFontFamily(font.id)}
                      className="form-check-input"
                    />
                    <span className="form-check-label">{font.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Card Style Selection */}
            <div className="mb-4">
              <label className="form-label">Card Style</label>
              <p className="form-hint">Modify card borders and hover effects.</p>
              <div>
                {['bordered', 'flat', 'interactive'].map((style) => (
                  <label key={style} className="form-check">
                    <input
                      type="radio"
                      name="radio-theme-card-style"
                      value={style}
                      checked={themeCardStyle === style}
                      onChange={() => setThemeCardStyle(style)}
                      className="form-check-input"
                    />
                    <span className="form-check-label">{style.charAt(0).toUpperCase() + style.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Layout Orientation */}
            {/* <div className="mb-4">
              <label className="form-label">Layout</label>
              <p className="form-hint">Select layout wrapping format.</p>
              <div>
                {(['vertical', 'horizontal', 'combo', 'boxed', 'fluid', 'condensed'] as LayoutOrientation[]).map((lay) => (
                  <label key={lay} className="form-check">
                    <input
                      type="radio"
                      name="radio-layout"
                      value={lay}
                      checked={layout === lay}
                      onChange={() => setLayout(lay)}
                      className="form-check-input"
                    />
                    <span className="form-check-label">{lay.charAt(0).toUpperCase() + lay.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div> */}

            {/* Layout Toggles */}
            {/* <div className="mb-4">
              <label className="form-label">Layout Options</label>
              <div className="space-y-2">
                <label className="form-check form-switch">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={sidebarRight}
                    onChange={(e) => setSidebarRight(e.target.checked)}
                  />
                  <span className="form-check-label">Sidebar Right position</span>
                </label>
                <label className="form-check form-switch">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={navbarSticky}
                    onChange={(e) => setNavbarSticky(e.target.checked)}
                  />
                  <span className="form-check-label">Sticky top header</span>
                </label>
              </div>
            </div> */}
          </div>

          <div className="mt-auto d-flex flex-column gap-2 pt-4">
            <button type="button" className="btn w-100" onClick={handleReset}>
              <Icon name="rotate" className="icon me-1" />
              Reset changes
            </button>
            <button
              type="button"
              className="btn btn-primary w-100"
              onClick={() => setSettingsOpen(false)}
            >
              Save &amp; Close
            </button>
          </div>
        </div>
      </div>

      {/* Offcanvas backdrop */}
      {isSettingsOpen && (
        <div
          onClick={() => setSettingsOpen(false)}
          className="offcanvas-backdrop fade show"
        />
      )}
    </>
  );
};

export default SettingsDrawer;
