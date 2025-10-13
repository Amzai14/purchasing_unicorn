'use client';

import { useState, useEffect } from 'react';
import { formatRelativeTime, normalizeDate, resolveArticleSourceName, resolveArticleDateValue } from '../services/feedService';
import { isBookmarked, toggleBookmark } from '../services/bookmarkService';
import AddToCollectionButton from './AddToCollectionButton';

export default function ArticleDetail({ article }) {
  const [isArticleBookmarked, setIsArticleBookmarked] = useState(false);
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
  // Compute metadata for the header (source + dates)
  const sourceLabel = resolveArticleSourceName(safeArticle);
  const articleDateValue = resolveArticleDateValue(safeArticle);
  const normalizedDate = articleDateValue ? normalizeDate(articleDateValue) : null;
  const relativeDate = articleDateValue ? formatRelativeTime(articleDateValue) : '';
  const absoluteDate = normalizedDate
    ? normalizedDate.toLocaleString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null;
  
  // VÃ©rifier l'Ã©tat du marque-page au chargement et quand l'article change
  useEffect(() => {
    if (safeArticle) {
      setIsArticleBookmarked(isBookmarked(safeArticle.id));
    }
  }, [safeArticle]);

  // GÃ©rer le clic sur le bouton de marque-page
  const handleBookmarkToggle = () => {
    if (safeArticle) {
      const newState = toggleBookmark(safeArticle.id);
      setIsArticleBookmarked(newState);
    }
  };
  
  if (!safeArticle) {
  return (
      <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
        <div className="text-center p-8">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
          </svg>
          <h3 className="text-xl font-medium mb-2">SÃ©lectionnez un article</h3>
          <p className="text-sm max-w-md mx-auto">
            Choisissez un article dans la liste pour afficher son contenu ici
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
          <span className="font-medium text-gray-900 dark:text-white">{sourceLabel}</span>
          <span className="mx-2">-</span>
          <span title={absoluteDate || undefined}>{relativeDate}</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <button 
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={handleBookmarkToggle}
            aria-label="Favoris"
          >
            {isArticleBookmarked ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            )}
          </button>
          
          <div className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
            <AddToCollectionButton article={article} />
          </div>
          
          <a 
            href={article.link} 
            target="_blank" 
            rel="noopener noreferrer"
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Ouvrir dans un nouvel onglet"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
          
          <button 
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Partager"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
          </button>
        </div>
      </div>
      
      <div className="overflow-y-auto flex-grow p-4 md:p-6">
        <h1 className="text-xl md:text-2xl font-bold mb-4">{safeArticle.title}</h1>
        
        {safeArticle.image && (
          <div className="mb-6 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
            <img 
              src={safeArticle.image} 
              alt="" 
              className="w-full h-auto max-h-96 object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        )}
        
        <div className="prose dark:prose-invert max-w-none">
          {/* Si le contenu est du HTML, on l'affiche avec dangerouslySetInnerHTML */}
          {safeArticle.contentType === 'html' ? (
            <div dangerouslySetInnerHTML={{ __html: safeArticle.content }} />
          ) : (
            // Sinon on affiche le texte brut avec des sauts de ligne
            <p className="whitespace-pre-line">{safeArticle.content}</p>
          )}
        </div>
        

      </div>
    </div>
  );
}

