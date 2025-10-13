'use client';

import { useState, useEffect } from 'react';
import { getAllFeeds } from '../services/feedManagerService';
import { Cross2Icon, ChevronDownIcon } from '@radix-ui/react-icons';
import { normalizeDate } from '../services/feedService';

export default function InactiveFeedsModal({ isOpen, onClose, inactiveFeeds, onReactivate }) {
  const [expandedFeed, setExpandedFeed] = useState(null);

  if (!isOpen) return null;

  const handleReactivate = (feedId) => {
    if (onReactivate) {
      onReactivate(feedId);
    }
  };

  const toggleExpanded = (feedId) => {
    setExpandedFeed(expandedFeed === feedId ? null : feedId);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Sources Inactives Détectées
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {inactiveFeeds.length} source(s) n'ont pas fourni de contenu récemment
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <Cross2Icon className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {inactiveFeeds.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Aucune source inactive
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Toutes vos sources d'intelligence sont actives et fonctionnelles.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {inactiveFeeds.map((feed) => (
                <div
                  key={feed.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                        <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {feed.title}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Inactive depuis {feed.daysInactive} jour(s)
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => toggleExpanded(feed.id)}
                        className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      >
                        <ChevronDownIcon className={`w-4 h-4 transition-transform ${
                          expandedFeed === feed.id ? 'rotate-180' : ''
                        }`} />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {expandedFeed === feed.id && (
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">URL:</span>
                          <p className="text-gray-900 dark:text-white font-mono text-xs break-all">
                            {feed.url}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Dernier article:</span>
                          <p className="text-gray-900 dark:text-white">
                            {feed.lastArticleDate ? (() => {
                              try {
                                const normalizedDate = normalizeDate(feed.lastArticleDate);
                                return normalizedDate ? normalizedDate.toLocaleDateString() : 'Date invalide';
                              } catch (error) {
                                return 'Date invalide';
                              }
                            })() : 'Aucun'}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Articles collectés:</span>
                          <p className="text-gray-900 dark:text-white">
                            {feed.totalArticles || 0}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Statut:</span>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-200">
                            Inactive
                          </span>
                        </div>
                      </div>

                      <div className="flex space-x-3">
                        <button
                          onClick={() => handleReactivate(feed.id)}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                        >
                          Réactiver
                        </button>
                        <button
                          onClick={() => {/* Handle delete */}}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}