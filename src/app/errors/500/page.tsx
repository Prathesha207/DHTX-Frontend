import React from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/Icon';

export default function Error500() {
  return (
    <div className="page page-center">
      <div className="container-tight py-4">
        <div className="empty">
          <div className="empty-header">500</div>
          <p className="empty-title">Oops… Something went wrong</p>
          <p className="empty-subtitle text-secondary">
            We are sorry but our server encountered an internal error and was unable to complete your request…
          </p>
          <div className="empty-action">
            <Link href="/" className="btn btn-primary">
              <Icon name="arrow-left" className="icon me-2" />
              Take me home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
