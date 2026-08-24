import React from 'react';
import Link from 'next/link';

interface LogoProps {
  smallLogo?: boolean;
  showTitle?: boolean;
  className?: string;
}

// Use a function to get the correct logo path — works in both dev server and
// Electron file:// mode. In static export, Next.js copies public/ to out/ so
// Logo.png sits next to index.html. We resolve it relative to the current URL.
function getLogoSrc() {
  if (typeof window === 'undefined') return '/Logo.png';
  // In Electron file:// context, build the path relative to the current HTML file
  if (window.location.protocol === 'file:') {
    const base = window.location.href.replace(/\/[^/]*$/, '');
    return `${base}/Logo.png`;
  }
  return '/Logo.png';
}

export const Logo: React.FC<LogoProps> = ({ smallLogo = false, showTitle = false, className = '' }) => {
  const logoSrc = getLogoSrc();
  return (
    <Link href="/" aria-label="Dhtx" className={`navbar-brand navbar-brand-autodark py-0 ${className}`}>
      {smallLogo ? (
        <img src={logoSrc} alt="Dhtx Logo" width="28" height="28" className="navbar-brand-image" />
      ) : (
        <img src={logoSrc} alt="Dhtx Logo" className="navbar-brand-image" style={{ width: 'auto', height: '28px', objectFit: 'contain' }} />
      )}
      {showTitle && <span>Dhtx</span>}
    </Link>
  );
};

export default Logo;
