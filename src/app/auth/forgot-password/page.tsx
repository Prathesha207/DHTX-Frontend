'use client';

import React from 'react';
import Link from 'next/link';
import Logo from '@/components/layout/Logo';
import Icon from '@/components/ui/Icon';

export default function ForgotPassword() {
  return (
    <div className="page page-center">
      <div className="container container-tight py-4">
        {/* Logo */}
        <div className="text-center mb-4">
          <Logo className="navbar-brand-autodark" />
        </div>

        {/* Card */}
        <form className="card card-md" action="/" method="get" autoComplete="off" noValidate onSubmit={(e) => e.preventDefault()}>
          <div className="card-body">
            <h2 className="card-title text-center mb-4">Forgot password</h2>
            <p className="text-secondary text-center mb-4">Enter your email address and your password will be reset and emailed to you.</p>
            <div className="mb-3">
              <label className="form-label">Email address</label>
              <input type="email" className="form-control" placeholder="Enter email" />
            </div>
            <div className="form-footer">
              <button type="submit" className="btn btn-primary w-100">
                <Icon name="mail" className="icon me-2" />
                Send me new password
              </button>
            </div>
          </div>
        </form>

        <div className="text-center text-secondary mt-3">
          Forget it, <Link href="/auth/sign-in">send me back</Link> to the sign in screen.
        </div>
      </div>
    </div>
  );
}
