'use client';

import { useState, useEffect } from 'react';
import { 
  ExclamationTriangleIcon, 
  FileTextIcon, 
  UpdateIcon, 
  ClockIcon 
} from '@radix-ui/react-icons';
import AddToCollectionButton from './AddToCollectionButton';
import BookmarkButton from './BookmarkButton';

export default function GoogleNewsArticleList({ articles, loading, error, onRefresh }) {
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const handleArticleClick = (article) => {
    setSelectedArticle(article);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedArticle(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3">
          <UpdateIcon className="w-5 h-5 animate-spin text-gray-600" />
          <span className="text-gray-500 font-light">Loading articles...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <ExclamationTriangleIcon className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-light text-gray-900 mb-2">
            Loading Error
          </h3>
          <p className="text-gray-600 mb-4 font-light">
            {error}
          </p>
          <button
            onClick={onRefresh}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors font-light"
          >
            <UpdateIcon className="w-4 h-4" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  if (!articles || articles.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <FileTextIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-light text-gray-900 mb-2">
            No articles found
          </h3>
          <p className="text-gray-500 font-light">
            No articles match your search criteria.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {articles.map((article, index) => (
        <div
          key={index}
          className="bg-white border border-gray-200 rounded-lg p-6 hover:border-gray-300 transition-colors cursor-pointer"
          onClick={() => handleArticleClick(article)}
        >
          <div className="flex items-start space-x-4">
            {article.image && (
              <img
                src={article.image}
                alt={article.title}
                className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            )}
            
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-light text-gray-900 mb-2 line-clamp-2">
                {article.title}
              </h3>
              
              <p className="text-gray-600 text-sm mb-3 line-clamp-3 font-light">
                {article.description}
              </p>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <span className="font-light">{article.source}</span>
                  <span>•</span>
                  <span className="font-light">{article.publishedAt}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <BookmarkButton article={article} />
                  <AddToCollectionButton article={article} />
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}