'use client';

import { useState, useEffect } from 'react';
import { getBookmarks, removeBookmark } from '../services/bookmarkService';
import { formatRelativeTime } from '../services/feedService';
import BookmarkButton from './BookmarkButton';
import AddToCollectionButton from './AddToCollectionButton';
import Link from 'next/link';

export default function BookmarkList({ bookmarkedArticles = [], onArticleSelect, isLoading = false }) {

  // Supprimer un article des favoris
  const handleRemoveBookmark = (articleId, e) => {
    e.stopPropagation(); // Empêcher la sélection de l'article
    removeBookmark(articleId);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-500 font-light">Loading bookmarks...</p>
        </div>
      </div>
    );
  }

  if (!bookmarkedArticles || bookmarkedArticles.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
          <h3 className="text-lg font-light text-gray-900 mb-2">No bookmarks</h3>
          <p className="text-gray-500 font-light">
            You haven't bookmarked any articles yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookmarkedArticles.map(article => (
        <div 
          key={article.id}
          className="p-6 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors cursor-pointer"
          onClick={() => onArticleSelect(article)}
        >
          <div className="flex justify-between items-start">
            <div className="flex-1 min-w-0 pr-4">
              <h3 className="text-lg font-light text-gray-900 mb-2 line-clamp-2">
                {article.title}
              </h3>
              <div className="flex items-center text-sm text-gray-500 mb-3">
                <span className="font-light">{article.sourceName}</span>
                <span className="mx-2">•</span>
                <span className="font-light">{formatRelativeTime(article.pubDate || article.date || article.publishedDate)}</span>
              </div>
              <p className="text-sm text-gray-600 font-light line-clamp-3">
                {article.content.replace(/<[^>]*>/g, '')}
              </p>
            </div>
            
            {article.image && (
              <div className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden bg-gray-50">
                <img 
                  src={article.image} 
                  alt="" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>
          
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div onClick={(e) => e.stopPropagation()}>
                <BookmarkButton article={article} />
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <AddToCollectionButton article={article} />
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Link 
                href={article.link} 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 rounded-lg hover:bg-gray-50 transition-colors"
                aria-label="Open in new tab"
                onClick={(e) => e.stopPropagation()}
              >
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
