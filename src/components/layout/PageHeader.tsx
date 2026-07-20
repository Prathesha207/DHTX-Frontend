import React from 'react';
import Icon from '../ui/Icon';

interface PageHeaderProps {
  pretitle?: string;
  title: string;
  icon?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  pretitle,
  title,
  icon,
  description,
  actions,
  className = '',
}) => {
  return (
    <div className={`page-header d-print-none ${className}`}>
      <div className="container-xl">
        <div className="row g-2 align-items-center">
          <div className="col">
            {pretitle && <div className="page-pretitle">{pretitle}</div>}
            <h1 className="page-title">
              {icon && <Icon name={icon} className="icon me-2" />}
              {title}
            </h1>
            {description && <div className="text-secondary mt-1">{description}</div>}
          </div>
          {actions && (
            <div className="col-auto ms-auto d-print-none">
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PageHeader;
