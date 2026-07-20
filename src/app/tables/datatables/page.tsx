'use client';

import React, { useState, useMemo } from 'react';
import LayoutShell from '@/components/layout/LayoutShell';
import PageHeader from '@/components/layout/PageHeader';
import Icon from '@/components/ui/Icon';
import rollercoastersData from '@/data/rollercoasters.json';

interface Rollercoaster {
  name: string;
  city: string;
  type: string;
  score: string;
  date: string;
  quantity: number;
  progress: number;
}

type SortField = 'name' | 'city' | 'type' | 'score' | 'date' | 'quantity' | 'progress';
type SortOrder = 'asc' | 'desc';

export default function DatatablesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Enhance raw data with mock date, quantity, and progress values
  const dataset = useMemo((): (Rollercoaster & { rawDate: number })[] => {
    return rollercoastersData.map((item, idx) => {
      // Create reproducible dates/quantities based on index
      const date = new Date('2025-01-01');
      date.setDate(date.getDate() + idx * 3);
      
      return {
        name: item.name,
        city: item.city,
        type: item.type,
        score: item.score,
        date: date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        rawDate: date.getTime(),
        quantity: Math.floor(((idx + 1) * 31) % 200) + 1,
        progress: Math.floor(((idx + 1) * 17) % 100),
      };
    });
  }, []);

  // Filtered and sorted data
  const processedData = useMemo(() => {
    let result = [...dataset];

    // 1. Search filter
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.city.toLowerCase().includes(query) ||
          item.type.toLowerCase().includes(query)
      );
    }

    // 2. Sorting
    result.sort((a, b) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let aVal: any = a[sortField];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let bVal: any = b[sortField];

      // Custom comparisons for dates or progress
      if (sortField === 'date') {
        aVal = a.rawDate;
        bVal = b.rawDate;
      } else if (sortField === 'score') {
        aVal = parseFloat(a.score.replace('%', '').replace(',', '.'));
        bVal = parseFloat(b.score.replace('%', '').replace(',', '.'));
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [dataset, searchQuery, sortField, sortOrder]);

  // Paginated data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return processedData.slice(startIndex, startIndex + itemsPerPage);
  }, [processedData, currentPage]);

  const totalPages = Math.ceil(processedData.length / itemsPerPage);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <Icon name="selector" className="icon-sm ms-1 text-muted" />;
    return sortOrder === 'asc' 
      ? <Icon name="chevron-up" className="icon-sm ms-1" />
      : <Icon name="chevron-down" className="icon-sm ms-1" />;
  };

  return (
    <LayoutShell>
      <PageHeader 
        pretitle="Database" 
        title="Datatables" 
        className="mb-4"
      />

      <div className="card">
        {/* Search controls */}
        <div className="card-body border-bottom py-3">
          <div className="d-flex">
            <div className="text-secondary">
              Show
              <div className="mx-2 d-inline-block">
                <input type="text" className="form-control form-control-sm" defaultValue={itemsPerPage} size={3} readOnly />
              </div>
              entries
            </div>
            <div className="ms-auto text-secondary">
              Search:
              <div className="ms-2 d-inline-block">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Filter tables..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* Datatable */}
        <div className="table-responsive">
          <table className="table card-table table-vcenter text-nowrap datatable">
            <thead>
              <tr>
                <th>
                  <button className="table-sort btn btn-link p-0 text-decoration-none text-reset" onClick={() => handleSort('name')}>
                    Name {getSortIcon('name')}
                  </button>
                </th>
                <th>
                  <button className="table-sort btn btn-link p-0 text-decoration-none text-reset" onClick={() => handleSort('city')}>
                    City {getSortIcon('city')}
                  </button>
                </th>
                <th>
                  <button className="table-sort btn btn-link p-0 text-decoration-none text-reset" onClick={() => handleSort('type')}>
                    Type {getSortIcon('type')}
                  </button>
                </th>
                <th>
                  <button className="table-sort btn btn-link p-0 text-decoration-none text-reset" onClick={() => handleSort('score')}>
                    Score {getSortIcon('score')}
                  </button>
                </th>
                <th>
                  <button className="table-sort btn btn-link p-0 text-decoration-none text-reset" onClick={() => handleSort('date')}>
                    Date {getSortIcon('date')}
                  </button>
                </th>
                <th>
                  <button className="table-sort btn btn-link p-0 text-decoration-none text-reset" onClick={() => handleSort('quantity')}>
                    Quantity {getSortIcon('quantity')}
                  </button>
                </th>
                <th>
                  <button className="table-sort btn btn-link p-0 text-decoration-none text-reset" onClick={() => handleSort('progress')}>
                    Progress {getSortIcon('progress')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.map((item, index) => (
                <tr key={index}>
                  <td>{item.name}</td>
                  <td>{item.city}</td>
                  <td>{item.type}</td>
                  <td>{item.score}</td>
                  <td>{item.date}</td>
                  <td>{item.quantity}</td>
                  <td>
                    <div className="row align-items-center">
                      <div className="col-12 col-lg-auto" style={{ width: '40px' }}>{item.progress}%</div>
                      <div className="col">
                        <div className="progress progress-sm">
                          <div className="progress-bar bg-primary" style={{ width: `${item.progress}%` }} />
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer controls */}
        <div className="card-footer d-flex align-items-center">
          <p className="m-0 text-secondary">
            Showing <strong>{Math.min((currentPage - 1) * itemsPerPage + 1, processedData.length)}</strong> to{' '}
            <strong>{Math.min(currentPage * itemsPerPage, processedData.length)}</strong> of{' '}
            <strong>{processedData.length}</strong> entries
          </p>
          {totalPages > 1 && (
            <ul className="pagination m-0 ms-auto">
              <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                <a
                  className="page-link"
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage > 1) setCurrentPage(currentPage - 1);
                  }}
                >
                  <Icon name="chevron-left" /> prev
                </a>
              </li>
              {Array.from({ length: totalPages }).map((_, i) => (
                <li key={i} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                  <a
                    className="page-link"
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setCurrentPage(i + 1);
                    }}
                  >
                    {i + 1}
                  </a>
                </li>
              ))}
              <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                <a
                  className="page-link"
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
                  }}
                >
                  next <Icon name="chevron-right" />
                </a>
              </li>
            </ul>
          )}
        </div>
      </div>
    </LayoutShell>
  );
}
