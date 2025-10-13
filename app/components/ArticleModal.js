'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { formatRelativeTime, normalizeDate, resolveArticleSourceName, resolveArticleDateValue } from '../services/feedService';
import { 
  Cross2Icon,
  FileTextIcon,
  ClockIcon
} from '@radix-ui/react-icons';
import { Tag } from 'lucide-react';
import { shareArticle } from '../services/sharingService';
import { addBookmark, removeBookmark, isBookmarked } from '../services/bookmarkService';
import { getUserSettings } from '../services/userService';
import AddToCollectionButton from './AddToCollectionButton';

export default function ArticleModal({ article, isOpen, onClose }) {
  const [imageError, setImageError] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summary, setSummary] = useState('');
  const [summaryError, setSummaryError] = useState('');
  const [mounted, setMounted] = useState(false);

  const sanitizeDate = (v) => (v instanceof Date ? v.toISOString() : v);
  const safeArticle = article ? {
    ...article,
    pubDate: sanitizeDate(article.pubDate),
    publishedDate: sanitizeDate(article.publishedDate),
    date: sanitizeDate(article.date),
    createdAt: sanitizeDate(article.createdAt),
    updatedAt: sanitizeDate(article.updatedAt),
    publishedAt: sanitizeDate(article.publishedAt)
  } : article;

  useEffect(() => {
    setMounted(true);
    if (isOpen) {
      setImageError(false);
      setSummary('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const handleSummarize = async () => {
    if (!article || isSummarizing) return;

    setIsSummarizing(true);
    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: article.description || article.content || article.title,
          maxLength: 200
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setSummary(data.summary);
      } else {
        console.error('Erreur lors de la génération du résumé');
      }
    } catch (error) {
      console.error('Erreur lors de la génération du résumé:', error);
    } finally {
      setIsSummarizing(false);
    }
  };

  if (!isOpen || !safeArticle || !mounted) {
    return null;
  }

  const sourceLabel = resolveArticleSourceName(safeArticle);
  const articleDateValue = resolveArticleDateValue(safeArticle);
  const normalizedArticleDate = articleDateValue ? normalizeDate(articleDateValue) : null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const formatDate = (dateInput) => {
    const date = normalizeDate(dateInput);
    if (!date) return 'Date inconnue';
    
    try {
      return date.toLocaleString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return formatRelativeTime(dateInput);
    }
  };

  const modalContent = (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1000] p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Aperçu de l'article
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <Cross2Icon className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* Image */}
          {safeArticle.image && !imageError && (
            <div className="mb-6">
              <img
                src={safeArticle.image}
                alt={safeArticle.title}
                className="w-full h-64 object-cover rounded-lg"
                onError={handleImageError}
              />
            </div>
          )}

          {/* Title */}
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {safeArticle.title}
          </h1>

          {/* Meta information */}
          <div className="flex flex-wrap items-center gap-4 mb-6 text-sm text-gray-600 dark:text-gray-400">
            {sourceLabel && (
              <div className="flex items-center">
                <FileTextIcon className="w-4 h-4 mr-1" />
                <span>{sourceLabel}</span>
              </div>
            )}
            {articleDateValue && (
              <div className="flex items-center">
                <ClockIcon className="w-4 h-4 mr-1" />
                <span title={normalizedArticleDate ? normalizedArticleDate.toLocaleString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : undefined}>
                  {String(formatDate(articleDateValue))}
                </span>
              </div>
            )}
            {article.category && (
              <div className="flex items-center">
                <Tag className="w-4 h-4 mr-1" />
                <span>{article.category}</span>
              </div>
            )}
          </div>

          {/* Description/Content */}
          {safeArticle.description && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Résumé
              </h3>
              <div 
                className="text-gray-700 dark:text-gray-300 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: safeArticle.description }}
              />
            </div>
          )}

          {/* Content if available */}
          {safeArticle.content && safeArticle.content !== safeArticle.description && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Contenu
              </h3>
              <div 
                className="text-gray-700 dark:text-gray-300 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: safeArticle.content }}
              />
            </div>
          )}

          {/* Résumé IA */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Résumé IA
                </h3>
              </div>
              <button
                onClick={handleSummarize}
                disabled={isSummarizing || summary}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-500 text-white rounded-lg transition-all duration-200 flex items-center text-sm font-medium disabled:cursor-not-allowed"
              >
                {isSummarizing ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Résumé en cours...
                  </>
                ) : summary ? (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Résumé généré
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    Résumé IA
                  </>
                )}
              </button>
            </div>
            
            {/* Affichage du résumé */}
            {summary && (
              <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg border border-purple-200 dark:border-purple-700">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-purple-900 dark:text-purple-100">Résumé automatique</h4>
                  <span className="text-xs text-purple-600 dark:text-purple-300 bg-purple-100 dark:bg-purple-800 px-2 py-1 rounded">IA</span>
                </div>
                <div className="flex items-start">
                  <svg className="w-5 h-5 text-purple-600 dark:text-purple-400 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <div className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {summary}
                  </div>
                </div>
              </div>
            )}
            
            {/* Affichage des erreurs */}
            {summaryError && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-700">
                <div className="flex items-start">
                  <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="text-red-700 dark:text-red-300 text-sm">
                    <strong>Erreur:</strong> {summaryError}

                  </div>
                </div>
              </div>
            )}


          </div>

          {/* Tags if available */}
          {article.tags && article.tags.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag, index) => (
                  <span 
                    key={index}
                    className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 text-sm rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
            >
              Fermer
            </button>
            <AddToCollectionButton article={article} />
          </div>
          <a
            href={safeArticle.link}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Lire l'article complet
          </a>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
