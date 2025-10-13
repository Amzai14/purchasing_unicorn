'use client';

/**
 * Service de gestion des marque-pages (bookmarks) pour AchatNews
 * Utilise localStorage pour persister les articles favoris
 */

const STORAGE_KEY = 'achatnews_bookmarks';

/**
 * Récupère tous les articles mis en favoris avec leurs détails complets
 * @returns {Array} Liste des articles en favoris avec détails
 */
export function getBookmarks() {
  if (typeof window === 'undefined') return [];
  
  try {
    const bookmarks = localStorage.getItem(STORAGE_KEY);
    return bookmarks ? JSON.parse(bookmarks) : [];
  } catch (error) {
    console.error('Erreur lors de la récupération des favoris:', error);
    return [];
  }
}

/**
 * Récupère seulement les IDs des articles en favoris
 * @returns {Array} Liste des IDs des articles en favoris
 */
export function getBookmarkIds() {
  if (typeof window === 'undefined') return [];
  
  try {
    const bookmarks = getBookmarks();
    return bookmarks.map(bookmark => bookmark.id || bookmark);
  } catch (error) {
    console.error('Erreur lors de la récupération des IDs favoris:', error);
    return [];
  }
}

/**
 * Ajoute un article aux favoris
 * @param {Object} article - Article complet à ajouter aux favoris
 * @returns {Array} Liste mise à jour des articles en favoris
 */
export function addBookmark(article) {
  if (typeof window === 'undefined') return [];
  
  try {
    const bookmarks = getBookmarks();
    const articleId = article.id || article.hash;
    
    // Vérifier si l'article n'est pas déjà en favoris
    const exists = bookmarks.some(bookmark => 
      (bookmark.id || bookmark.hash) === articleId
    );
    
    if (!exists) {
      const bookmarkEntry = {
        id: articleId,
        title: article.title,
        url: article.url,
        source: article.source,
        publishedAt: article.publishedAt,
        savedAt: new Date().toISOString()
      };
      
      const updatedBookmarks = [...bookmarks, bookmarkEntry];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBookmarks));
      
      // Émettre un événement pour notifier les composants du changement
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bookmarkChanged', { detail: { action: 'add', article: bookmarkEntry } }));
      }
      
      return updatedBookmarks;
    }
    return bookmarks;
  } catch (error) {
    console.error('Erreur lors de l\'ajout aux favoris:', error);
    return getBookmarks();
  }
}

/**
 * Supprime un article des favoris
 * @param {string} articleId - ID de l'article à supprimer des favoris
 * @returns {Array} Liste mise à jour des articles en favoris
 */
export function removeBookmark(articleId) {
  if (typeof window === 'undefined') return [];
  
  try {
    const bookmarks = getBookmarks();
    const updatedBookmarks = bookmarks.filter(bookmark => 
      (bookmark.id || bookmark.hash || bookmark) !== articleId
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBookmarks));
    
    // Émettre un événement pour notifier les composants du changement
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bookmarkChanged', { detail: { action: 'remove', articleId } }));
    }
    
    return updatedBookmarks;
  } catch (error) {
    console.error('Erreur lors de la suppression des favoris:', error);
    return getBookmarks();
  }
}

/**
 * Vérifie si un article est en favoris
 * @param {string} articleId - ID de l'article à vérifier
 * @returns {boolean} true si l'article est en favoris, false sinon
 */
export function isBookmarked(articleId) {
  if (typeof window === 'undefined') return false;
  
  try {
    const bookmarks = getBookmarks();
    return bookmarks.some(bookmark => 
      (bookmark.id || bookmark.hash || bookmark) === articleId
    );
  } catch (error) {
    console.error('Erreur lors de la vérification des favoris:', error);
    return false;
  }
}

/**
 * Bascule l'état de favori d'un article (ajoute ou supprime)
 * @param {Object|string} article - Article complet ou ID de l'article à basculer
 * @returns {boolean} Nouvel état (true si ajouté, false si supprimé)
 */
export function toggleBookmark(article) {
  const articleId = typeof article === 'string' ? article : (article.id || article.hash);
  
  if (isBookmarked(articleId)) {
    removeBookmark(articleId);
    return false;
  } else {
    // Si c'est juste un ID, on ne peut pas ajouter aux favoris sans les détails
    if (typeof article === 'string') {
      console.warn('Impossible d\'ajouter aux favoris sans les détails de l\'article');
      return false;
    }
    addBookmark(article);
    return true;
  }
}