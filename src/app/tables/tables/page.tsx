'use client';

import React from 'react';
import LayoutShell from '@/components/layout/LayoutShell';
import PageHeader from '@/components/layout/PageHeader';
import Avatar from '@/components/ui/Avatar';
import peopleData from '@/data/people.json';
import urlsData from '@/data/urls.json';

export default function TablesPage() {
  const tablePeople1 = peopleData.slice(0, 8);
  const tablePeople2 = peopleData.slice(8, 16);
  const tablePeople3 = peopleData.slice(16, 24);
  const tablePeople4 = peopleData.slice(24, 30);
  const topPages = urlsData.slice(0, 8);

  const roles = ['User', 'Admin', 'Owner'];

  return (
    <LayoutShell>
      <PageHeader 
        pretitle="Database" 
        title="Tables" 
        className="mb-4"
      />

      <div className="row row-cards">
        {/* Column 1: Standard Table */}
        <div className="col-lg-8">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Standard Table</h3>
            </div>
            <div className="table-responsive">
              <table className="table table-vcenter card-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Title</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th className="w-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {tablePeople1.map((person, idx) => (
                    <tr key={person.id}>
                      <td>{person.full_name}</td>
                      <td className="text-secondary">
                        {person.job_title}, {person.department}
                      </td>
                      <td className="text-secondary">
                        <a href={`mailto:${person.email}`} className="text-reset">{person.email}</a>
                      </td>
                      <td className="text-secondary">{roles[idx % 3]}</td>
                      <td>
                        <a href="#">Edit</a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Column 2: Top Pages with Progressbg */}
        <div className="col-lg-4">
          <div className="card">
            <div className="card-body">
              <h3 className="card-title">Top Pages</h3>
              <table className="table table-sm table-borderless">
                <thead>
                  <tr>
                    <th>Page</th>
                    <th className="text-end">Visitors</th>
                  </tr>
                </thead>
                <tbody>
                  {topPages.map((page, idx) => {
                    const percentage = parseInt(page.bounce) || 0;
                    return (
                      <tr key={idx}>
                        <td>
                          <div className="progressbg">
                            <div className="progress progressbg-progress">
                              <div className="progress-bar bg-primary-lt" style={{ width: `${percentage}%` }} />
                            </div>
                            <div className="progressbg-text">{page.uri}</div>
                          </div>
                        </td>
                        <td className="w-1 fw-medium text-end">{page.visitors}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Column 3: Striped Table */}
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Striped Table</h3>
            </div>
            <div className="table-responsive">
              <table className="table table-vcenter table-striped card-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Title</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th className="w-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {tablePeople2.map((person, idx) => (
                    <tr key={person.id}>
                      <td>{person.full_name}</td>
                      <td className="text-secondary">
                        {person.job_title}, {person.department}
                      </td>
                      <td className="text-secondary">
                        <a href={`mailto:${person.email}`} className="text-reset">{person.email}</a>
                      </td>
                      <td className="text-secondary">{roles[idx % 3]}</td>
                      <td>
                        <a href="#">Edit</a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Column 4: Avatars & Status Table */}
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">User Avatars</h3>
            </div>
            <div className="table-responsive">
              <table className="table table-vcenter card-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Title</th>
                    <th>Role</th>
                    <th className="w-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {tablePeople3.map((person, idx) => (
                    <tr key={person.id}>
                      <td>
                        <div className="d-flex py-1 align-items-center">
                          <Avatar personId={person.id} className="me-2" />
                          <div className="flex-fill">
                            <div className="fw-medium">{person.full_name}</div>
                            <div className="text-secondary">
                              <a href={`mailto:${person.email}`} className="text-reset">{person.email}</a>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{person.job_title}</div>
                        <div className="text-secondary">{person.department}</div>
                      </td>
                      <td className="text-secondary">{roles[idx % 3]}</td>
                      <td>
                        <a href="#">Edit</a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Column 5: Responsive Mobile Table */}
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Responsive Mobile Table</h3>
            </div>
            <div className="table-responsive">
              <table className="table table-vcenter table-mobile-md card-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Title</th>
                    <th>Role</th>
                    <th className="w-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {tablePeople4.map((person, idx) => (
                    <tr key={person.id}>
                      <td data-label="Name">
                        <div className="d-flex py-1 align-items-center">
                          <Avatar personId={person.id} className="me-2" size="sm" />
                          <div className="flex-fill">
                            <div className="fw-medium">{person.full_name}</div>
                            <div className="text-secondary">{person.email}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Title">
                        <div>{person.job_title}</div>
                        <div className="text-secondary">{person.department}</div>
                      </td>
                      <td data-label="Role" className="text-secondary">
                        {roles[idx % 3]}
                      </td>
                      <td>
                        <div className="btn-list flex-nowrap">
                          <button className="btn btn-sm btn-white">Edit</button>
                          <button className="btn btn-sm btn-white">Actions</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
