'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getBookmarks } from '../services/bookmarkService';
import ArticleDetail from './ArticleDetail';
import BookmarkList from './BookmarkList';

export default function BookmarksClient({ initialBookmarks = [] }) {
  const [bookmarkedArticles, setBookmarkedArticles] = useState(initialBookmarks);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    if (initialBookmarks.length === 0) {
      loadBookmarkedArticles();
    }
  }, [initialBookmarks]);

  const loadBookmarkedArticles = () => {
    setIsLoading(true);
    try {
      // Récupérer directement les articles complets depuis localStorage
      const bookmarkedArticles = getBookmarks();
      
      // Transformer les données pour s'assurer qu'elles sont compatibles avec l'affichage
      const formattedArticles = bookmarkedArticles.map(article => ({
        id: article.id,
        title: article.title,
        link: article.url,
        url: article.url,
        content: article.content || '',
        sourceName: article.source,
        source: article.source,
        publishedAt: article.publishedAt || new Date().toISOString(),
        description: article.description || '',
        imageUrl: article.imageUrl || '',
        category: article.category || '',
        tags: article.tags || [],
        readTime: article.readTime || '5 min',
        isBookmarked: true
      }));
      
      setBookmarkedArticles(formattedArticles);
    } catch (error) {
      console.error('Erreur lors du chargement des favoris:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleArticleSelect = (article) => {
    setSelectedArticle(article);
  };

  const handleBackToList = () => {
    setSelectedArticle(null);
  };

  const handleBookmarkToggle = (articleId) => {
    setBookmarkedArticles(prev => 
      prev.filter(article => article.id !== articleId)
    );
    
    // Si l'article actuellement sélectionné est supprimé, revenir à la liste
    if (selectedArticle && selectedArticle.id === articleId) {
      setSelectedArticle(null);
    }
  };

  if (selectedArticle) {
    return (
      <ArticleDetail 
        article={selectedArticle} 
        onBack={handleBackToList}
        onBookmarkToggle={handleBookmarkToggle}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Mes Favoris</h1>
          <p className="mt-2 text-gray-600">
            {bookmarkedArticles.length} article{bookmarkedArticles.length > 1 ? 's' : ''} sauvegardé{bookmarkedArticles.length > 1 ? 's' : ''}
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : bookmarkedArticles.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun article en favori</h3>
            <p className="text-gray-500 mb-6">
              Commencez à explorer les articles et ajoutez vos favoris pour les retrouver facilement.
            </p>
            <Link 
              href="/feeds" 
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Explorer les articles
            </Link>
          </div>
        ) : (
          <BookmarkList 
            articles={bookmarkedArticles}
            onArticleSelect={handleArticleSelect}
            onBookmarkToggle={handleBookmarkToggle}
          />
        )}
      </div>
    </div>
  );
}
