import React from 'react';
import Link from 'next/link';
import Icon from '../ui/Icon';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer footer-transparent d-print-none">
      <div className="container-xl">
        <div className="row text-center align-items-center flex-row-reverse">
          <div className="col-lg-auto ms-lg-auto">
            <nav aria-label="Footer">
              <ul className="list-inline list-inline-dots mb-0">
                <li className="list-inline-item">
                  <a
                    href="https://tabler.io/docs"
                    target="_blank"
                    className="link-secondary"
                    rel="noopener noreferrer"
                  >
                    Documentation
                  </a>
                </li>
                <li className="list-inline-item">
                  <Link href="/license" className="link-secondary">
                    License
                  </Link>
                </li>
                <li className="list-inline-item">
                  <a
                    href="https://github.com/tabler/tabler"
                    target="_blank"
                    className="link-secondary"
                    rel="noopener noreferrer"
                  >
                    Source code
                  </a>
                </li>
                <li className="list-inline-item">
                  <a
                    href="https://github.com/sponsors/codecalm"
                    target="_blank"
                    className="link-secondary"
                    rel="noopener noreferrer"
                  >
                    <Icon name="heart" className="icon icon-inline me-1 text-pink" stroke={1.5} />
                    Sponsor
                  </a>
                </li>
              </ul>
            </nav>
          </div>
          <div className="col-12 col-lg-auto mt-3 mt-lg-0">
            <ul className="list-inline list-inline-dots mb-0">
              <li className="list-inline-item">
                Copyright &copy; {currentYear}{' '}
                <Link href="/" className="link-secondary">
                  Tabler
                </Link>
                . All rights reserved.
              </li>
              <li className="list-inline-item">
                <Link href="/changelog" className="link-secondary">
                  v1.4.0
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
