import { useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';

const CollapsibleSection = ({ 
  title, 
  icon: Icon, 
  defaultExpanded = true, 
  children, 
  className = '' 
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const toggleSection = () => {
    setIsExpanded(!isExpanded);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleSection();
    }
  };

  return (
    <div className={`border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden ${className}`}>
      <div
        className="section-header"
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? 'Fermer' : 'Ouvrir'} la section ${title}`}
        onClick={toggleSection}
        onKeyDown={handleKeyDown}
      >
        <div className="section-header-title">
          {Icon && <Icon className="section-header-icon" />}
          {title}
        </div>
        {isExpanded ? (
          <ChevronUpIcon className="section-header-icon" />
        ) : (
          <ChevronDownIcon className="section-header-icon" />
        )}
      </div>
      
      <div className={`collapsible-content ${isExpanded ? 'expanded' : 'collapsed'}`}>
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  );
};

export default CollapsibleSection;
