'use client';

import React, { createContext, useContext, useState, useEffect, useLayoutEffect } from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type ThemeMode = 'light' | 'dark';
export type LayoutOrientation = 'vertical' | 'horizontal' | 'combo' | 'boxed' | 'fluid' | 'condensed';
export type AccentColor = 'blue' | 'azure' | 'indigo' | 'purple' | 'pink' | 'red' | 'orange' | 'yellow' | 'lime' | 'green' | 'teal' | 'cyan';

interface ThemeContextType {
  theme: ThemeMode;
  layout: LayoutOrientation;
  themePrimary: AccentColor;
  themeRadius: string;
  themeBorderStyle: string;
  themeShadowStyle: string;
  themeFontFamily: string;
  themeCardStyle: string;
  sidebarDark: boolean;
  sidebarRight: boolean;
  navbarDark: boolean;
  navbarSticky: boolean;
  isSettingsOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  setLayout: (layout: LayoutOrientation) => void;
  setThemePrimary: (color: AccentColor) => void;
  setThemeRadius: (radius: string) => void;
  setThemeBorderStyle: (style: string) => void;
  setThemeShadowStyle: (style: string) => void;
  setThemeFontFamily: (font: string) => void;
  setThemeCardStyle: (style: string) => void;
  setSidebarDark: (dark: boolean) => void;
  setSidebarRight: (right: boolean) => void;
  setNavbarDark: (dark: boolean) => void;
  setNavbarSticky: (sticky: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Helper to get initial value safely in SSR environments
const getInitialValue = (key: string, defaultValue: string): string => {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const paramVal = params.get(key);
    if (paramVal) {
      localStorage.setItem('dhtx-' + key, paramVal);
      return paramVal;
    }
    return localStorage.getItem('dhtx-' + key) || defaultValue;
  }
  return defaultValue;
};

const getInitialBool = (key: string, defaultValue: boolean): boolean => {
  const val = getInitialValue(key, defaultValue ? 'true' : 'false');
  return val === 'true';
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize state with lazy initializers to resolve ESLint warnings and prevent flash
  const [theme, setThemeState] = useState<ThemeMode>(() => getInitialValue('theme', 'dark') as ThemeMode);
  const [layout, setLayoutState] = useState<LayoutOrientation>(() => getInitialValue('layout', 'horizontal') as LayoutOrientation);
  const [themePrimary, setThemePrimaryState] = useState<AccentColor>(() => getInitialValue('theme-primary', 'blue') as AccentColor);
  const [themeRadius, setThemeRadiusState] = useState<string>(() => getInitialValue('theme-radius', '6'));
  const [themeBorderStyle, setThemeBorderStyleState] = useState<string>(() => getInitialValue('theme-border-style', 'solid'));
  const [themeShadowStyle, setThemeShadowStyleState] = useState<string>(() => getInitialValue('theme-shadow-style', 'regular'));
  const [themeFontFamily, setThemeFontFamilyState] = useState<string>(() => getInitialValue('theme-font-family', 'inter'));
  const [themeCardStyle, setThemeCardStyleState] = useState<string>(() => getInitialValue('theme-card-style', 'default'));

  const [sidebarDark, setSidebarDarkState] = useState<boolean>(() => getInitialBool('sidebar-dark', true));
  const [sidebarRight, setSidebarRightState] = useState<boolean>(() => getInitialBool('sidebar-right', false));
  const [navbarDark, setNavbarDarkState] = useState<boolean>(() => getInitialBool('navbar-dark', true));
  const [navbarSticky, setNavbarStickyState] = useState<boolean>(() => getInitialBool('navbar-sticky', false));
  const [isSettingsOpen, setSettingsOpen] = useState<boolean>(false);

  // Sync state across different tabs and pages
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'dhtx-theme' && e.newValue) setThemeState(e.newValue as ThemeMode);
      if (e.key === 'dhtx-layout' && e.newValue) setLayoutState(e.newValue as LayoutOrientation);
      if (e.key === 'dhtx-theme-primary' && e.newValue) setThemePrimaryState(e.newValue as AccentColor);
      if (e.key === 'dhtx-theme-radius' && e.newValue) setThemeRadiusState(e.newValue);
      if (e.key === 'dhtx-theme-border-style' && e.newValue) setThemeBorderStyleState(e.newValue);
      if (e.key === 'dhtx-theme-shadow-style' && e.newValue) setThemeShadowStyleState(e.newValue);
      if (e.key === 'dhtx-theme-font-family' && e.newValue) setThemeFontFamilyState(e.newValue);
      if (e.key === 'dhtx-theme-card-style' && e.newValue) setThemeCardStyleState(e.newValue);
      if (e.key === 'dhtx-sidebar-dark' && e.newValue !== null) setSidebarDarkState(e.newValue === 'true');
      if (e.key === 'dhtx-sidebar-right' && e.newValue !== null) setSidebarRightState(e.newValue === 'true');
      if (e.key === 'dhtx-navbar-dark' && e.newValue !== null) setNavbarDarkState(e.newValue === 'true');
      if (e.key === 'dhtx-navbar-sticky' && e.newValue !== null) setNavbarStickyState(e.newValue === 'true');
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Sync state with HTML document properties on update
  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;

    // Apply color mode (light / dark)
    root.setAttribute('data-bs-theme', theme);
    root.setAttribute('data-bs-theme-primary', themePrimary);
    root.setAttribute('data-bs-theme-radius', themeRadius);
    root.setAttribute('data-bs-theme-font', themeFontFamily);
    localStorage.setItem('dhtx-theme', theme);

    // Apply primary color scheme
    root.style.setProperty('--tblr-primary', `var(--tblr-${themePrimary})`);
    root.style.setProperty('--tblr-primary-rgb', `var(--tblr-${themePrimary}-rgb)`);
    localStorage.setItem('dhtx-theme-primary', themePrimary);

    // Apply corner border radius dynamically
    // The user requested a completely flat, centralized radius system where ALL components 
    // inherit the exact same radius setting without exceptions (outer cards, inner cards, inputs, etc.)
    const radiusPx = parseFloat(themeRadius) || 0;
    const r = `${radiusPx}px`;

    // Core scale variables (forced to the same single radius value)
    root.style.setProperty('--tblr-border-radius', r);
    root.style.setProperty('--tblr-border-radius-sm', r);
    root.style.setProperty('--tblr-border-radius-lg', r);
    root.style.setProperty('--tblr-border-radius-xl', r);
    root.style.setProperty('--tblr-border-radius-xxl', r);
    root.style.setProperty('--tblr-border-radius-2xl', r);
    root.style.setProperty('--tblr-border-radius-3xl', r);

    // Component-specific radius vars
    root.style.setProperty('--tblr-card-border-radius', r);
    // Inner card radius needs -1px to avoid clipping/bleeding at the corners with 1px borders
    root.style.setProperty('--tblr-card-inner-border-radius', `${Math.max(0, radiusPx - 1)}px`);
    root.style.setProperty('--tblr-btn-border-radius', r);
    root.style.setProperty('--tblr-nav-radius', r);
    root.style.setProperty('--tblr-nav-pills-border-radius', r);
    root.style.setProperty('--tblr-accordion-border-radius', r);
    root.style.setProperty('--tblr-alert-border-radius', r);
    root.style.setProperty('--tblr-badge-border-radius', r);
    root.style.setProperty('--tblr-dropdown-border-radius', r);
    root.style.setProperty('--tblr-list-group-border-radius', r);
    root.style.setProperty('--tblr-modal-border-radius', r);
    root.style.setProperty('--tblr-navbar-toggler-border-radius', r);
    root.style.setProperty('--tblr-pagination-border-radius', r);
    root.style.setProperty('--tblr-ribbon-border-radius', r);
    root.style.setProperty('--tblr-form-imagecheck-radius', r);
    root.style.setProperty('--tblr-signature-border-radius', r);
    // Avatar stays as pill (50% / 100rem) — never forced to the flat radius to keep intentionally circular elements intact
    localStorage.setItem('dhtx-theme-radius', themeRadius);

    // Apply border style override
    root.style.setProperty('--tblr-border-style', themeBorderStyle);
    localStorage.setItem('dhtx-theme-border-style', themeBorderStyle);

    // Apply shadow override
    if (themeShadowStyle === 'none') {
      root.style.setProperty('--tblr-box-shadow', 'none');
      root.style.setProperty('--tblr-box-shadow-sm', 'none');
      root.style.setProperty('--tblr-box-shadow-lg', 'none');
      root.style.setProperty('--tblr-card-box-shadow', 'none');
    } else if (themeShadowStyle === 'small') {
      root.style.setProperty('--tblr-box-shadow', 'rgba(0, 0, 0, 0.04) 0px 2px 4px');
      root.style.setProperty('--tblr-box-shadow-sm', 'rgba(0, 0, 0, 0.02) 0px 1px 2px');
      root.style.setProperty('--tblr-box-shadow-lg', 'rgba(0, 0, 0, 0.08) 0px 4px 8px');
      root.style.setProperty('--tblr-card-box-shadow', 'rgba(0, 0, 0, 0.04) 0px 2px 4px');
    } else if (themeShadowStyle === 'large') {
      root.style.setProperty('--tblr-box-shadow', 'rgba(0, 0, 0, 0.12) 0px 8px 24px');
      root.style.setProperty('--tblr-box-shadow-sm', 'rgba(0, 0, 0, 0.06) 0px 4px 12px');
      root.style.setProperty('--tblr-box-shadow-lg', 'rgba(0, 0, 0, 0.2) 0px 16px 48px');
      root.style.setProperty('--tblr-card-box-shadow', 'rgba(0, 0, 0, 0.12) 0px 8px 24px');
    } else {
      root.style.removeProperty('--tblr-box-shadow');
      root.style.removeProperty('--tblr-box-shadow-sm');
      root.style.removeProperty('--tblr-box-shadow-lg');
      root.style.removeProperty('--tblr-card-box-shadow');
    }
    localStorage.setItem('dhtx-theme-shadow-style', themeShadowStyle);

    // Apply font family
    if (themeFontFamily === 'serif') {
      root.style.setProperty('--tblr-font-sans-serif', 'Georgia, Cambria, "Times New Roman", Times, serif');
    } else if (themeFontFamily === 'monospace') {
      root.style.setProperty('--tblr-font-sans-serif', '\'Fira Code\', Fira Mono, Consolas, Monaco, monospace');
    } else if (themeFontFamily === 'open-sans') {
      root.style.setProperty('--tblr-font-sans-serif', '\'Open Sans\', sans-serif');
    } else {
      root.style.setProperty('--tblr-font-sans-serif', '\'Inter var\', -apple-system, BlinkMacSystemFont, sans-serif');
    }
    localStorage.setItem('dhtx-theme-font-family', themeFontFamily);

    // Apply custom gray scales dynamically when theme changes
    const base = localStorage.getItem('dhtx-theme-gray-base') || 'gray';
    const activeGray = {
      slate: {
        bg: theme === 'dark' ? '#0f172a' : '#f8fafc',
        surf: theme === 'dark' ? '#1e293b' : '#ffffff',
        sec: theme === 'dark' ? '#0f172a' : '#f1f5f9',
        tert: theme === 'dark' ? '#334155' : '#cbd5e1',
        border: theme === 'dark' ? '#334155' : '#e2e8f0',
        col: theme === 'dark' ? '#f8fafc' : '#0f172a'
      },
      zinc: {
        bg: theme === 'dark' ? '#09090b' : '#fafafa',
        surf: theme === 'dark' ? '#18181b' : '#ffffff',
        sec: theme === 'dark' ? '#09090b' : '#f4f4f5',
        tert: theme === 'dark' ? '#27272a' : '#d4d4d8',
        border: theme === 'dark' ? '#27272a' : '#e4e4e7',
        col: theme === 'dark' ? '#fafafa' : '#09090b'
      },
      neutral: {
        bg: theme === 'dark' ? '#0a0a0a' : '#fafafa',
        surf: theme === 'dark' ? '#171717' : '#ffffff',
        sec: theme === 'dark' ? '#0a0a0a' : '#f5f5f5',
        tert: theme === 'dark' ? '#262626' : '#d4d4d4',
        border: theme === 'dark' ? '#262626' : '#e5e5e5',
        col: theme === 'dark' ? '#fafafa' : '#0a0a0a'
      },
      stone: {
        bg: theme === 'dark' ? '#0c0a09' : '#fafaf9',
        surf: theme === 'dark' ? '#1c1917' : '#ffffff',
        sec: theme === 'dark' ? '#0c0a09' : '#f5f5f4',
        tert: theme === 'dark' ? '#292524' : '#d6d3d1',
        border: theme === 'dark' ? '#292524' : '#e7e5e4',
        col: theme === 'dark' ? '#fafaf9' : '#0c0a09'
      },
      gray: {
        bg: theme === 'dark' ? '#0c111d' : '#f6f8fb',
        surf: theme === 'dark' ? '#141a27' : '#ffffff',
        sec: theme === 'dark' ? '#0c111d' : '#f3f4f6',
        tert: theme === 'dark' ? '#1c2533' : '#d1d5db',
        border: theme === 'dark' ? '#1f2a3c' : '#e6e7e9',
        col: theme === 'dark' ? '#f4f6fa' : '#182433'
      }
    }[base] || {
      bg: theme === 'dark' ? '#0c111d' : '#f6f8fb',
      surf: theme === 'dark' ? '#141a27' : '#ffffff',
      sec: theme === 'dark' ? '#0c111d' : '#f3f4f6',
      tert: theme === 'dark' ? '#1c2533' : '#d1d5db',
      border: theme === 'dark' ? '#1f2a3c' : '#e6e7e9',
      col: theme === 'dark' ? '#f4f6fa' : '#182433'
    };

    root.style.setProperty('--tblr-body-bg', activeGray.bg);
    root.style.setProperty('--tblr-bg-surface', activeGray.surf);
    root.style.setProperty('--tblr-bg-surface-secondary', activeGray.sec);
    root.style.setProperty('--tblr-bg-surface-tertiary', activeGray.tert);
    root.style.setProperty('--tblr-border-color', activeGray.border);
    root.style.setProperty('--tblr-body-color', activeGray.col);

    // Apply layout custom properties and layout states
    localStorage.setItem('dhtx-layout', layout);
    localStorage.setItem('dhtx-sidebar-dark', String(sidebarDark));
    localStorage.setItem('dhtx-sidebar-right', String(sidebarRight));
    localStorage.setItem('dhtx-navbar-dark', String(navbarDark));
    localStorage.setItem('dhtx-navbar-sticky', String(navbarSticky));
    localStorage.setItem('dhtx-theme-card-style', themeCardStyle);

    // Apply Card Style
    root.setAttribute('data-card-style', themeCardStyle);

    // Apply body layouts
    if (layout === 'boxed') {
      document.body.classList.add('layout-boxed');
    } else {
      document.body.classList.remove('layout-boxed');
    }

    if (layout === 'condensed') {
      document.body.classList.add('layout-condensed');
    } else {
      document.body.classList.remove('layout-condensed');
    }
  }, [
    theme, layout, themePrimary, themeRadius, themeBorderStyle,
    themeShadowStyle, themeFontFamily,
    themeCardStyle, sidebarDark, sidebarRight, navbarDark, navbarSticky
  ]);

  const setTheme = (t: ThemeMode) => setThemeState(t);
  const setLayout = (l: LayoutOrientation) => setLayoutState(l);
  const setThemePrimary = (c: AccentColor) => setThemePrimaryState(c);
  const setThemeRadius = (r: string) => setThemeRadiusState(r);
  const setThemeBorderStyle = (s: string) => setThemeBorderStyleState(s);
  const setThemeShadowStyle = (s: string) => setThemeShadowStyleState(s);
  const setThemeFontFamily = (f: string) => setThemeFontFamilyState(f);
  const setThemeCardStyle = (s: string) => setThemeCardStyleState(s);
  const setSidebarDark = (d: boolean) => setSidebarDarkState(d);
  const setSidebarRight = (r: boolean) => setSidebarRightState(r);
  const setNavbarDark = (d: boolean) => setNavbarDarkState(d);
  const setNavbarSticky = (s: boolean) => setNavbarStickyState(s);
  return (
    <ThemeContext.Provider value={{
      theme, layout, themePrimary, themeRadius, themeBorderStyle,
      themeShadowStyle, themeFontFamily,
      themeCardStyle, sidebarDark, sidebarRight, navbarDark, navbarSticky,
      isSettingsOpen, setTheme, setLayout, setThemePrimary,
      setThemeRadius, setThemeBorderStyle, setThemeShadowStyle,
      setThemeFontFamily,
      setThemeCardStyle, setSidebarDark, setSidebarRight, setNavbarDark,
      setNavbarSticky, setSettingsOpen
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Inline blocking script to set dark theme attribute immediately in document head
export const themeInitScript = `
  (function() {
    try {
      const getVal = (key, def) => {
        const urlParams = new URLSearchParams(window.location.search);
        const param = urlParams.get(key);
        if (param) {
          localStorage.setItem('dhtx-' + key, param);
          return param;
        }
        return localStorage.getItem('dhtx-' + key) || def;
      };
      
      const theme = getVal('theme', 'dark');
      const primary = getVal('theme-primary', 'blue');
      const radius = getVal('theme-radius', '6');
      const borderStyle = getVal('theme-border-style', 'solid');
      const shadowStyle = getVal('theme-shadow-style', 'regular');
      const fontFamily = getVal('theme-font-family', 'inter');
      const layout = getVal('layout', 'horizontal');
      const cardStyle = getVal('theme-card-style', 'default');

      document.documentElement.setAttribute('data-bs-theme', theme);
      document.documentElement.setAttribute('data-card-style', cardStyle);
      document.documentElement.setAttribute('data-bs-theme-primary', primary);
      document.documentElement.setAttribute('data-bs-theme-radius', radius);
      document.documentElement.setAttribute('data-bs-theme-font', fontFamily);
      
      document.documentElement.style.setProperty('--tblr-primary', 'var(--tblr-' + primary + ')');
      document.documentElement.style.setProperty('--tblr-primary-rgb', 'var(--tblr-' + primary + '-rgb)');
      
      // Flat radius logic for all components
      const radiusPx = parseFloat(radius) || 0;
      const r = radiusPx + 'px';

      // Core scale
      document.documentElement.style.setProperty('--tblr-border-radius',     r);
      document.documentElement.style.setProperty('--tblr-border-radius-sm',  r);
      document.documentElement.style.setProperty('--tblr-border-radius-lg',  r);
      document.documentElement.style.setProperty('--tblr-border-radius-xl',  r);
      document.documentElement.style.setProperty('--tblr-border-radius-xxl', r);
      document.documentElement.style.setProperty('--tblr-border-radius-2xl', r);
      document.documentElement.style.setProperty('--tblr-border-radius-3xl', r);

      // Component-specific overrides
      document.documentElement.style.setProperty('--tblr-card-border-radius',           r);
      document.documentElement.style.setProperty('--tblr-card-inner-border-radius',     Math.max(0, radiusPx - 1) + 'px');
      document.documentElement.style.setProperty('--tblr-btn-border-radius',            r);
      document.documentElement.style.setProperty('--tblr-nav-radius',                   r);
      document.documentElement.style.setProperty('--tblr-nav-pills-border-radius',      r);
      document.documentElement.style.setProperty('--tblr-accordion-border-radius',      r);
      document.documentElement.style.setProperty('--tblr-alert-border-radius',          r);
      document.documentElement.style.setProperty('--tblr-badge-border-radius',          r);
      document.documentElement.style.setProperty('--tblr-dropdown-border-radius',       r);
      document.documentElement.style.setProperty('--tblr-list-group-border-radius',     r);
      document.documentElement.style.setProperty('--tblr-modal-border-radius',          r);
      document.documentElement.style.setProperty('--tblr-navbar-toggler-border-radius', r);
      document.documentElement.style.setProperty('--tblr-pagination-border-radius',     r);
      document.documentElement.style.setProperty('--tblr-ribbon-border-radius',         r);
      document.documentElement.style.setProperty('--tblr-form-imagecheck-radius',       r);
      document.documentElement.style.setProperty('--tblr-signature-border-radius',      r);

      
      document.documentElement.style.setProperty('--tblr-border-style', borderStyle);

      if (shadowStyle === 'none') {
        document.documentElement.style.setProperty('--tblr-box-shadow', 'none');
        document.documentElement.style.setProperty('--tblr-box-shadow-sm', 'none');
        document.documentElement.style.setProperty('--tblr-box-shadow-lg', 'none');
        document.documentElement.style.setProperty('--tblr-card-box-shadow', 'none');
      }

      if (fontFamily === 'serif') {
        document.documentElement.style.setProperty('--tblr-font-sans-serif', 'Georgia, Cambria, "Times New Roman", Times, serif');
      } else if (fontFamily === 'monospace') {
        document.documentElement.style.setProperty('--tblr-font-sans-serif', "Fira Code, Fira Mono, Consolas, Monaco, monospace");
      } else if (fontFamily === 'open-sans') {
        document.documentElement.style.setProperty('--tblr-font-sans-serif', "Open Sans, sans-serif");
      }

      const base = getVal('theme-gray-base', 'gray');
      
      const activeGray = {
        slate: {
          bg: theme === 'dark' ? '#0f172a' : '#f8fafc',
          surf: theme === 'dark' ? '#1e293b' : '#ffffff',
          sec: theme === 'dark' ? '#0f172a' : '#f1f5f9',
          tert: theme === 'dark' ? '#334155' : '#cbd5e1',
          border: theme === 'dark' ? '#334155' : '#e2e8f0',
          col: theme === 'dark' ? '#f8fafc' : '#0f172a'
        },
        zinc: {
          bg: theme === 'dark' ? '#09090b' : '#fafafa',
          surf: theme === 'dark' ? '#18181b' : '#ffffff',
          sec: theme === 'dark' ? '#09090b' : '#f4f4f5',
          tert: theme === 'dark' ? '#27272a' : '#d4d4d8',
          border: theme === 'dark' ? '#27272a' : '#e4e4e7',
          col: theme === 'dark' ? '#fafafa' : '#09090b'
        },
        neutral: {
          bg: theme === 'dark' ? '#0a0a0a' : '#fafafa',
          surf: theme === 'dark' ? '#171717' : '#ffffff',
          sec: theme === 'dark' ? '#0a0a0a' : '#f5f5f5',
          tert: theme === 'dark' ? '#262626' : '#d4d4d4',
          border: theme === 'dark' ? '#262626' : '#e5e5e5',
          col: theme === 'dark' ? '#fafafa' : '#0a0a0a'
        },
        stone: {
          bg: theme === 'dark' ? '#0c0a09' : '#fafaf9',
          surf: theme === 'dark' ? '#1c1917' : '#ffffff',
          sec: theme === 'dark' ? '#0c0a09' : '#f5f5f4',
          tert: theme === 'dark' ? '#292524' : '#d6d3d1',
          border: theme === 'dark' ? '#292524' : '#e7e5e4',
          col: theme === 'dark' ? '#fafaf9' : '#0c0a09'
        },
        gray: {
          bg: theme === 'dark' ? '#0c111d' : '#f6f8fb',
          surf: theme === 'dark' ? '#141a27' : '#ffffff',
          sec: theme === 'dark' ? '#0c111d' : '#f3f4f6',
          tert: theme === 'dark' ? '#1c2533' : '#d1d5db',
          border: theme === 'dark' ? '#1f2a3c' : '#e6e7e9',
          col: theme === 'dark' ? '#f4f6fa' : '#182433'
        }
      }[base] || {
        bg: theme === 'dark' ? '#0c111d' : '#f6f8fb',
        surf: theme === 'dark' ? '#141a27' : '#ffffff',
        sec: theme === 'dark' ? '#0c111d' : '#f3f4f6',
        tert: theme === 'dark' ? '#1c2533' : '#d1d5db',
        border: theme === 'dark' ? '#1f2a3c' : '#e6e7e9',
        col: theme === 'dark' ? '#f4f6fa' : '#182433'
      };

      document.documentElement.style.setProperty('--tblr-body-bg', activeGray.bg);
      document.documentElement.style.setProperty('--tblr-bg-surface', activeGray.surf);
      document.documentElement.style.setProperty('--tblr-bg-surface-secondary', activeGray.sec);
      document.documentElement.style.setProperty('--tblr-bg-surface-tertiary', activeGray.tert);
      document.documentElement.style.setProperty('--tblr-border-color', activeGray.border);
      document.documentElement.style.setProperty('--tblr-body-color', activeGray.col);
    } catch (e) {}
  })();
`;
