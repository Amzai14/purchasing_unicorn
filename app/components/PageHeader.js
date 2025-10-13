'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  CheckCircledIcon,
  CrossCircledIcon,
  ExclamationTriangleIcon,
  ChevronLeftIcon,
  PlusIcon,
  LightningBoltIcon,
  ActivityLogIcon,
  BookmarkIcon,
  ArchiveIcon,
  PersonIcon,
  GearIcon,
  Cross2Icon,
  HamburgerMenuIcon,
  ChevronRightIcon,
  DotsHorizontalIcon,
  UpdateIcon,
  MagnifyingGlassIcon,
  MixerHorizontalIcon,
  CalendarIcon,
  FileTextIcon
} from '@radix-ui/react-icons';

export default function PageHeader({
  title,
  subtitle,
  showBackButton = false,
  backUrl = '/dashboard',
  showShareButton = false,
  showExportButton = false,
  onShare,
  onExport,
  customActions = [],
  breadcrumbs = []
}) {
  const router = useRouter();
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleBack = () => {
    if (backUrl) {
      router.push(backUrl);
    } else {
      router.back();
    }
  };

  const handleShare = (type) => {
    if (onShare) {
      onShare(type);
    }
    setShowShareMenu(false);
  };

  const handleExport = (format) => {
    if (onExport) {
      onExport(format);
    }
    setShowExportMenu(false);
  };

  const shareOptions = [
    {
      id: 'link',
      label: 'Lien public',
      icon: <MagnifyingGlassIcon className="w-4 h-4" />
    },
    {
      id: 'email',
      label: 'Par email',
      icon: <MixerHorizontalIcon className="w-4 h-4" />
    },
    {
      id: 'digest',
      label: 'Digest hebdomadaire',
      icon: <CalendarIcon className="w-4 h-4" />
    }
  ];

  const exportOptions = [
    {
      id: 'json',
      label: 'JSON',
      icon: <FileTextIcon className="w-4 h-4" />
    },
    {
      id: 'csv',
      label: 'CSV',
      icon: <UpdateIcon className="w-4 h-4" />
    },
    {
      id: 'pdf',
      label: 'PDF',
      icon: <CheckCircledIcon className="w-4 h-4" />
    },
    {
      id: 'rss',
      label: 'RSS',
      icon: <CrossCircledIcon className="w-4 h-4" />
    }
  ];

  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Section gauche - Navigation et titre */}
          <div className="flex items-center space-x-4">
            {showBackButton && (
              <button
                onClick={handleBack}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                aria-label="Retour"
              >
                <ChevronLeftIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            )}

            <div>
              {/* Breadcrumbs */}
              {breadcrumbs.length > 0 && (
                <nav className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 mb-1">
                  {breadcrumbs.map((crumb, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      {index > 0 && (
                        <ChevronRightIcon className="w-3 h-3" />
                      )}
                      {crumb.href ? (
                        <button
                          onClick={() => router.push(crumb.href)}
                          className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                        >
                          {crumb.label}
                        </button>
                      ) : (
                        <span className={index === breadcrumbs.length - 1 ? 'text-gray-900 dark:text-white font-medium' : ''}>
                          {crumb.label}
                        </span>
                      )}
                    </div>
                  ))}
                </nav>
              )}

              {/* Titre et sous-titre */}
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h1>
                {subtitle && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
                )}
              </div>
            </div>
          </div>

          {/* Section droite - Actions */}
          <div className="flex items-center space-x-3">
            {/* Actions personnalisées */}
            {customActions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className={`inline-flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  action.variant === 'primary'
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : action.variant === 'danger'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300'
                }`}
                disabled={action.disabled}
                title={action.title}
              >
                {action.icon}
                <span className="hidden sm:inline">{action.label}</span>
              </button>
            ))}

            {/* Bouton Partager */}
            {showShareButton && (
              <div className="relative">
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  className="inline-flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                  <DotsHorizontalIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Partager</span>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showShareMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50">
                    {shareOptions.map((option) => (
                      <button
                        key={option.id}
                        onClick={() => handleShare(option.id)}
                        className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        {option.icon}
                        <span>{option.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bouton Exporter */}
            {showExportButton && (
              <div className="relative">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="inline-flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition-colors"
                >
                  <LightningBoltIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Exporter</span>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showExportMenu && (
                  <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50">
                    {exportOptions.map((option) => (
                      <button
                        key={option.id}
                        onClick={() => handleExport(option.id)}
                        className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        {option.icon}
                        <span>{option.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}