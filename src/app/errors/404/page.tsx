import React from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/Icon';

export default function Error404() {
  return (
    <div className="page page-center">
      <div className="container-tight py-4">
        <div className="empty">
          <div className="empty-header">404</div>
          <p className="empty-title">Oops… You just found an error page</p>
          <p className="empty-subtitle text-secondary">
            We are sorry but the page you are looking for was not found…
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
