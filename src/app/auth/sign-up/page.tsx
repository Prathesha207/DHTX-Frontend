'use client';

import React from 'react';
import Link from 'next/link';
import Logo from '@/components/layout/Logo';

export default function SignUp() {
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
            <h2 className="card-title text-center mb-4">Create new account</h2>
            <div className="mb-3">
              <label className="form-label">Name</label>
              <input type="text" className="form-control" placeholder="Enter name" />
            </div>
            <div className="mb-3">
              <label className="form-label">Email address</label>
              <input type="email" className="form-control" placeholder="Enter email" />
            </div>
            <div className="mb-3">
              <label className="form-label">Password</label>
              <input type="password" className="form-control" placeholder="Password" />
            </div>
            <div className="mb-3">
              <label className="form-check">
                <input type="checkbox" className="form-check-input" />
                <span className="form-check-label">Agree the <a href="#" tabIndex={-1}>terms and policy</a>.</span>
              </label>
            </div>
            <div className="form-footer">
              <Link href="/" className="btn btn-primary w-100">
                Create new account
              </Link>
            </div>
          </div>
        </form>

        <div className="text-center text-secondary mt-3">
          Already have account? <Link href="/auth/sign-in">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
