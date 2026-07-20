import React from 'react';
import Link from 'next/link';
import Logo from '@/components/layout/Logo';
import Icon from '@/components/ui/Icon';

export default function Maintenance() {
  return (
    <div className="page page-center">
      <div className="container container-tight py-4">
        {/* Logo */}
        <div className="text-center mb-4">
          <Logo className="navbar-brand-autodark" />
        </div>

        <div className="empty">
          <div className="empty-img">
            <svg xmlns="http://www.w3.org/2000/svg" className="icon icon-lg text-secondary" width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path stroke="none" d="M0 0h24v24H0z" fill="none" />
              <path d="M7 10h3v-3l-3.5 -3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1 -3 3l-6 -6a6 6 0 0 1 -8 -8l3.5 3.5" />
            </svg>
          </div>
          <p className="empty-title">Temporary Maintenance</p>
          <p className="empty-subtitle text-secondary">
            Our website is currently undergoing scheduled maintenance. We should be back shortly. Thank you for your patience!
          </p>
          <div className="empty-action">
            <Link href="/" className="btn btn-primary">
              <Icon name="arrow-left" className="icon me-2" />
              Go back dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
