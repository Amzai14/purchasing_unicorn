'use client';

import { useState } from 'react';
import { Cross2Icon, HamburgerMenuIcon } from '@radix-ui/react-icons';

export default function MobileMenu({ children }) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className="lg:hidden">
      {/* Menu button */}
      <button
        onClick={toggleMenu}
        className="p-2 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
        aria-label="Toggle menu"
      >
        {isOpen ? (
          <Cross2Icon className="w-6 h-6" />
        ) : (
          <HamburgerMenuIcon className="w-6 h-6" />
        )}
      </button>

      {/* Mobile menu */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shadow-lg z-50">
          <div className="px-4 py-2 space-y-1">
            {children}
          </div>
        </div>
      )}
    </div>
  );
}