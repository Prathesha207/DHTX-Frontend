import React from 'react';
import Link from 'next/link';

interface LogoProps {
  smallLogo?: boolean;
  showTitle?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ smallLogo = false, showTitle = false, className = '' }) => {
  return (
    <Link href="/" aria-label="Dhtx" className={`navbar-brand navbar-brand-autodark ${className}`}>
      {smallLogo ? (
        <img src="/Logo.png" alt="Dhtx Logo" width="28" height="28" className="navbar-brand-image" />
      ) : (
        <img src="/Logo.png" alt="Dhtx Logo" className="navbar-brand-image" style={{ width: 'auto', height: '28px', objectFit: 'contain' }} />
      )}
      {showTitle && <span>Dhtx</span>}
    </Link>
  );
};

export default Logo;
