'use client';

import React, { useState } from 'react';
import Icon from './Icon';

interface AccordionItem {
  title: string;
  content: React.ReactNode;
  icon?: string;
}

interface AccordionProps {
  id: string;
  items: AccordionItem[];
  type?: string; // e.g. "flush", "tabs", "inverted", "inverted,plus"
  toggleIcon?: string;
  showIcon?: boolean;
  defaultActiveIndex?: number;
}

export const Accordion: React.FC<AccordionProps> = ({
  id,
  items,
  type = '',
  toggleIcon = 'chevron-down',
  showIcon = false,
  defaultActiveIndex = 0,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(defaultActiveIndex);

  const handleToggle = (index: number) => {
    setActiveIndex(activeIndex === index ? -1 : index);
  };

  const types = type ? type.split(',') : [];
  const accordionClasses = types.map((t) => `accordion-${t.trim()}`).join(' ');

  return (
    <div className={`accordion ${accordionClasses}`} id={`accordion-${id}`}>
      {items.map((item, index) => {
        const isExpanded = activeIndex === index;
        return (
          <div key={index} className="accordion-item">
            <div className="accordion-header">
              <button
                className={`accordion-button ${isExpanded ? '' : 'collapsed'}`}
                type="button"
                aria-expanded={isExpanded}
                onClick={() => handleToggle(index)}
              >
                {showIcon && (
                  <div className="accordion-button-icon">
                    <Icon name={item.icon || 'link'} />
                  </div>
                )}

                {item.title}

                <div className={`accordion-button-toggle ${toggleIcon === 'plus' ? 'accordion-button-toggle-plus' : ''}`}>
                  <Icon name={toggleIcon} />
                </div>
              </button>
            </div>
            <div
              id={`collapse-${index}-${id}`}
              className={`accordion-collapse collapse ${isExpanded ? 'show' : ''}`}
              style={{
                display: isExpanded ? 'block' : 'none',
              }}
            >
              <div className="accordion-body">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Accordion;
