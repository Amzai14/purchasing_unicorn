// app/contexts/ReadArticlesContext.js
'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

/**
 * Contexte pour gérer l'état des articles lus de manière centralisée
 * Évite la duplication de logique entre Dashboard et ArticleList
 */
const ReadArticlesContext = createContext();

/**
 * Hook personnalisé pour utiliser le contexte des articles lus
 * @returns {Object} État et méthodes pour gérer les articles lus
 */
export const useReadArticles = () => {
  const context = useContext(ReadArticlesContext);
  if (!context) {
    throw new Error('useReadArticles must be used within a ReadArticlesProvider');
  }
  return context;
};

/**
 * Provider pour le contexte des articles lus
 * Centralise la logique de gestion des articles lus avec localStorage
 */
export const ReadArticlesProvider = ({ children }) => {
  const [readArticles, setReadArticles] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);

  // Clé pour le localStorage
  const STORAGE_KEY = 'achatnews_read_articles';

  /**
   * Charge les articles lus depuis le localStorage au montage du composant
   */
  useEffect(() => {
    const loadReadArticles = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsedData = JSON.parse(stored);
          // Convertir le tableau en Set pour une recherche plus rapide
          setReadArticles(new Set(parsedData));
        }
      } catch (error) {
        console.error('Erreur lors du chargement des articles lus:', error);
        // En cas d'erreur, initialiser avec un Set vide
        setReadArticles(new Set());
      } finally {
        setIsLoading(false);
      }
    };

    loadReadArticles();
  }, []);

  /**
   * Sauvegarde les articles lus dans le localStorage
   * @param {Set} articlesSet - Set des IDs d'articles lus
   */
  const saveToStorage = (articlesSet) => {
    try {
      // Convertir le Set en tableau pour la sérialisation JSON
      const articlesArray = Array.from(articlesSet);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(articlesArray));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des articles lus:', error);
    }
  };

  /**
   * Marque un article comme lu
   * @param {string} articleId - ID unique de l'article
   */
  const markAsRead = (articleId) => {
    if (!articleId) {
      console.warn('markAsRead: articleId est requis');
      return;
    }

    setReadArticles(prevReadArticles => {
      // Créer un nouveau Set pour déclencher le re-render
      const newReadArticles = new Set(prevReadArticles);
      newReadArticles.add(articleId);
      
      // Sauvegarder immédiatement dans le localStorage
      saveToStorage(newReadArticles);
      
      return newReadArticles;
    });
  };

  /**
   * Marque un article comme non lu
   * @param {string} articleId - ID unique de l'article
   */
  const markAsUnread = (articleId) => {
    if (!articleId) {
      console.warn('markAsUnread: articleId est requis');
      return;
    }

    setReadArticles(prevReadArticles => {
      // Créer un nouveau Set pour déclencher le re-render
      const newReadArticles = new Set(prevReadArticles);
      newReadArticles.delete(articleId);
      
      // Sauvegarder immédiatement dans le localStorage
      saveToStorage(newReadArticles);
      
      return newReadArticles;
    });
  };

  /**
   * Vérifie si un article est marqué comme lu
   * @param {string} articleId - ID unique de l'article
   * @returns {boolean} true si l'article est lu, false sinon
   */
  const isArticleRead = (articleId) => {
    return readArticles.has(articleId);
  };

  /**
   * Marque plusieurs articles comme lus en une seule opération
   * @param {Array<string>} articleIds - Tableau des IDs d'articles
   */
  const markMultipleAsRead = (articleIds) => {
    if (!Array.isArray(articleIds) || articleIds.length === 0) {
      console.warn('markMultipleAsRead: articleIds doit être un tableau non vide');
      return;
    }

    setReadArticles(prevReadArticles => {
      const newReadArticles = new Set(prevReadArticles);
      
      // Ajouter tous les nouveaux IDs
      articleIds.forEach(id => {
        if (id) newReadArticles.add(id);
      });
      
      // Sauvegarder immédiatement dans le localStorage
      saveToStorage(newReadArticles);
      
      return newReadArticles;
    });
  };

  /**
   * Efface tous les articles lus (utile pour le nettoyage)
   */
  const clearAllRead = () => {
    setReadArticles(new Set());
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Erreur lors de la suppression des articles lus:', error);
    }
  };

  /**
   * Obtient le nombre total d'articles lus
   * @returns {number} Nombre d'articles lus
   */
  const getReadCount = () => {
    return readArticles.size;
  };

  /**
   * Filtre une liste d'articles pour ne retourner que ceux non lus
   * @param {Array} articles - Liste des articles à filtrer
   * @returns {Array} Articles non lus
   */
  const getUnreadArticles = (articles) => {
    if (!Array.isArray(articles)) return [];
    return articles.filter(article => !isArticleRead(article.hash || article.id));
  };

  /**
   * Filtre une liste d'articles pour ne retourner que ceux lus
   * @param {Array} articles - Liste des articles à filtrer
   * @returns {Array} Articles lus
   */
  const getReadArticles = (articles) => {
    if (!Array.isArray(articles)) return [];
    return articles.filter(article => isArticleRead(article.hash || article.id));
  };

  // Valeur du contexte avec toutes les méthodes et l'état
  const contextValue = {
    // État
    readArticles,
    isLoading,
    
    // Méthodes de base
    markAsRead,
    markAsUnread,
    isArticleRead,
    
    // Méthodes avancées
    markMultipleAsRead,
    clearAllRead,
    getReadCount,
    getUnreadArticles,
    getReadArticles
  };

  return (
    <ReadArticlesContext.Provider value={contextValue}>
      {children}
    </ReadArticlesContext.Provider>
  );
};

export default ReadArticlesContext;