'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getBookmarks } from '../services/bookmarkService';
import ArticleDetail from '../components/ArticleDetail';
import BookmarkList from '../components/BookmarkList';

export default function BookmarksPage() {
  const [bookmarkedArticles, setBookmarkedArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    // Charger les articles mis en favoris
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
          pubDate: article.publishedAt || article.pubDate,
          publishedAt: article.publishedAt || article.pubDate,
          image: article.image,
          feedId: article.feedId
        }));
        
        setBookmarkedArticles(formattedArticles);
        setIsLoading(false);
      } catch (error) {
        console.error('Erreur lors du chargement des favoris:', error);
        setBookmarkedArticles([]);
        setIsLoading(false);
      }
    };

    loadBookmarkedArticles();
    
    // Écouter les changements dans localStorage (si l'utilisateur modifie les favoris dans un autre onglet)
    const handleStorageChange = (e) => {
      if (e.key === 'achatnews_bookmarks') {
        loadBookmarkedArticles();
      }
    };

    // Écouter aussi les événements personnalisés pour les changements de favoris
    const handleBookmarkChange = () => {
      loadBookmarkedArticles();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('bookmarkChanged', handleBookmarkChange);
    window.addEventListener('collections-changed', handleBookmarkChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('bookmarkChanged', handleBookmarkChange);
      window.removeEventListener('collections-changed', handleBookmarkChange);
    };
  }, []);

  // Sélectionner un article pour l'afficher en détail
  const handleArticleSelect = (article) => {
    setSelectedArticle(article);
  };

  // Revenir à la liste des favoris
  const handleBackToList = () => {
    setSelectedArticle(null);
  };

  return (
    <div className="h-full bg-white">
      {/* Header - Clean and Minimal */}
      <div className="bg-white border-b border-gray-100">
        <div className="px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-light text-gray-900 tracking-tight">Bookmarks</h1>
              <p className="text-gray-600 mt-2 font-light">Saved articles for later reading</p>
            </div>
            <div className="flex space-x-4">
              <Link
                href="/dashboard"
                className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-2 rounded-lg font-light transition-colors"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="p-8">
        {selectedArticle ? (
          <ArticleDetail 
            article={selectedArticle} 
            onBack={handleBackToList} 
          />
        ) : (
          <BookmarkList 
            bookmarkedArticles={bookmarkedArticles}
            isLoading={isLoading}
            onArticleSelect={handleArticleSelect}
          />
        )}
      </div>
    </div>
  );
}