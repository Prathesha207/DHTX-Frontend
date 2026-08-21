'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/Icon';
import Logo from '@/components/layout/Logo';

export default function SignIn() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="page page-center">
      <div className="container container-tight py-4">
        {/* Logo */}
        <div className="text-center mb-4">
          <Logo className="navbar-brand-autodark" />
        </div>

        {/* Card */}
        <div className="card card-md">
          <div className="card-body">
            <h2 className="h2 text-center mb-4">Login to your account</h2>
            <form action="/" method="get" autoComplete="off" noValidate onSubmit={(e) => e.preventDefault()}>
              <div className="mb-3">
                <label className="form-label">Email address</label>
                <input type="email" className="form-control" placeholder="your@email.com" autoComplete="off" />
              </div>
              <div className="mb-2">
                <label className="form-label">
                  Password
                  <span className="form-label-description">
                    <Link href="/auth/forgot-password">I forgot password</Link>
                  </span>
                </label>
                <div className="input-group input-group-flat">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Your password"
                    autoComplete="off"
                  />
                  <span className="input-group-text">
                    <a
                      href="#"
                      className="link-secondary"
                      onClick={(e) => {
                        e.preventDefault();
                        setShowPassword(!showPassword);
                      }}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Icon name={showPassword ? 'eye-off' : 'eye'} className="icon" />
                    </a>
                  </span>
                </div>
              </div>
              <div className="mb-2">
                <label className="form-check">
                  <input type="checkbox" className="form-check-input" />
                  <span className="form-check-label">Remember me on this device</span>
                </label>
              </div>
              <div className="form-footer">
                <Link href="/" className="btn btn-primary w-100">
                  Sign in
                </Link>
              </div>
            </form>
          </div>

          <div className="hr-text">or</div>

          <div className="card-body">
            <div className="row">
              <div className="col">
                <a href="#" className="btn w-100">
                  <Icon name="brand-github" className="icon text-github me-1" />
                  Login with Github
                </a>
              </div>
              <div className="col">
                <a href="#" className="btn w-100">
                  <Icon name="brand-twitter" className="icon text-twitter me-1" />
                  Login with X
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center text-secondary mt-3">
          Don&apos;t have account yet? <Link href="/auth/sign-up">Sign up</Link>
        </div>
      </div>
    </div>
  );
}
