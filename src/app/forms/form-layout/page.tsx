'use client';

import React from 'react';
import LayoutShell from '@/components/layout/LayoutShell';
import PageHeader from '@/components/layout/PageHeader';

export default function FormLayout() {
  return (
    <LayoutShell>
      <PageHeader 
        pretitle="Forms" 
        title="Form layout" 
        className="mb-4"
      />

      <div className="row row-cards row-cols-1 row-cols-md-3">
        {/* Column 1: Basic Forms */}
        <div className="col">
          <div className="row row-cards">
            {/* Basic Form */}
            <div className="col-12">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Basic Form</h3>
                </div>
                <div className="card-body">
                  <form className="space-y" onSubmit={(e) => e.preventDefault()}>
                    <div className="row">
                      <div className="col-6">
                        <label className="form-label visually-hidden" htmlFor="basic-name">Name</label>
                        <input type="text" placeholder="Name" className="form-control" id="basic-name" name="name" />
                      </div>
                      <div className="col-6">
                        <label className="form-label visually-hidden" htmlFor="basic-email">Email address</label>
                        <input type="email" placeholder="Email address" className="form-control" id="basic-email" name="email" />
                      </div>
                    </div>
                    <div>
                      <label className="form-label visually-hidden" htmlFor="basic-password">Password</label>
                      <input type="password" placeholder="Password" className="form-control" id="basic-password" name="password" />
                    </div>
                    <div>
                      <label className="form-label visually-hidden" htmlFor="basic-password-confirm">Confirm Password</label>
                      <input type="password" placeholder="Confirm Password" className="form-control" id="basic-password-confirm" name="password_confirm" />
                    </div>
                    <div>
                      <button type="submit" className="btn btn-primary w-100">Submit</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>

            {/* Example Form */}
            <div className="col-12">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Example Form</h3>
                </div>
                <div className="card-body">
                  <form className="space-y" onSubmit={(e) => e.preventDefault()}>
                    <div>
                      <label className="form-label" htmlFor="example-first-name">First Name</label>
                      <input type="text" placeholder="Enter first name" className="form-control" id="example-first-name" name="first_name" />
                    </div>
                    <div>
                      <label className="form-label" htmlFor="example-last-name">Last Name</label>
                      <input type="text" placeholder="Enter last name" className="form-control" id="example-last-name" name="last_name" />
                    </div>
                    <div>
                      <label className="form-label" htmlFor="example-email">Email</label>
                      <input type="email" placeholder="Enter email address" className="form-control" id="example-email" name="email" />
                    </div>
                    <div>
                      <label className="form-label" htmlFor="example-subject">Select Subject</label>
                      <select className="form-select" id="example-subject" name="subject">
                        <option>Option 1</option>
                        <option>Option 2</option>
                        <option>Option 3</option>
                      </select>
                    </div>
                    <div className="text-end">
                      <button type="submit" className="btn btn-primary">Submit</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: Horizontal Forms */}
        <div className="col">
          <div className="row row-cards">
            <div className="col-12">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Horizontal Form</h3>
                </div>
                <div className="card-body">
                  <form className="space-y" onSubmit={(e) => e.preventDefault()}>
                    <div className="form-group mb-3 row">
                      <label className="col-3 col-form-label required">Email address</label>
                      <div className="col">
                        <input type="email" className="form-control" placeholder="Enter email" />
                        <small className="form-hint">We&apos;ll never share your email with anyone else.</small>
                      </div>
                    </div>
                    <div className="form-group mb-3 row">
                      <label className="col-3 col-form-label required">Password</label>
                      <div className="col">
                        <input type="password" className="form-control" placeholder="Password" />
                      </div>
                    </div>
                    <div className="form-group row">
                      <label className="col-3 col-form-label">Payment Type</label>
                      <div className="col">
                        <select className="form-select">
                          <option>Credit Card</option>
                          <option>Paypal</option>
                          <option>Bitcoin</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-footer text-end">
                      <button type="submit" className="btn btn-primary">Submit</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Contact details Card Form */}
        <div className="col">
          <div className="row row-cards">
            <div className="col-12">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Billing Details</h3>
                </div>
                <div className="card-body">
                  <form className="space-y" onSubmit={(e) => e.preventDefault()}>
                    <div className="row g-2">
                      <div className="col-6">
                        <label className="form-label">First Name</label>
                        <input type="text" className="form-control" placeholder="First name" />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Last Name</label>
                        <input type="text" className="form-control" placeholder="Last name" />
                      </div>
                    </div>
                    <div>
                      <label className="form-label">Company Name</label>
                      <input type="text" className="form-control" placeholder="Company" />
                    </div>
                    <div>
                      <label className="form-label">Address</label>
                      <input type="text" className="form-control" placeholder="Street address" />
                    </div>
                    <div className="row g-2">
                      <div className="col-8">
                        <label className="form-label">City</label>
                        <input type="text" className="form-control" placeholder="City" />
                      </div>
                      <div className="col-4">
                        <label className="form-label">Postal Code</label>
                        <input type="text" className="form-control" placeholder="ZIP" />
                      </div>
                    </div>
                    <div className="form-footer">
                      <button type="submit" className="btn btn-primary w-100">Pay Now</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
