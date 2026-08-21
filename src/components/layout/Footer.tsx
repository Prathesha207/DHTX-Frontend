import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer 
      className="d-print-none"
      style={{ 
        flexShrink: 0, 
        textAlign: 'center', 
        padding: '12px', 
        fontSize: '.7rem', 
        color: 'var(--tblr-secondary)', 
        borderTop: '1px solid var(--tblr-border-color)',
        background: 'var(--tblr-bg-surface)'
      }}
    >
      © {new Date().getFullYear()} DHTX Vision AI — built for the factory floor.
    </footer>
  );
};

export default Footer;
