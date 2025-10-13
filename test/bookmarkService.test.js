/**
 * Tests pour le service de gestion des favoris (bookmarks)
 */

import { addBookmark, removeBookmark, isBookmarked, getBookmarks, toggleBookmark } from '../app/services/bookmarkService';

// Mock localStorage pour les tests
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => store[key] = value.toString(),
    removeItem: (key) => delete store[key],
    clear: () => store = {}
  };
})();

// Remplacer localStorage par notre mock
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('BookmarkService', () => {
  beforeEach(() => {
    // Nettoyer le localStorage avant chaque test
    localStorage.clear();
  });

  const sampleArticle = {
    id: 'test-article-1',
    hash: 'hash-123',
    title: 'Article de test',
    url: 'https://example.com/article',
    source: 'Test Source',
    publishedAt: '2024-01-01T00:00:00Z',
    content: 'Contenu de test'
  };

  describe('addBookmark', () => {
    test('devrait ajouter un article aux favoris', () => {
      const result = addBookmark(sampleArticle);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(sampleArticle.id);
      expect(result[0].title).toBe(sampleArticle.title);
    });

    test('ne devrait pas ajouter un doublon', () => {
      addBookmark(sampleArticle);
      const result = addBookmark(sampleArticle);
      expect(result).toHaveLength(1);
    });

    test('devrait ajouter savedAt timestamp', () => {
      const result = addBookmark(sampleArticle);
      expect(result[0].savedAt).toBeDefined();
      expect(new Date(result[0].savedAt)).toBeInstanceOf(Date);
    });
  });

  describe('removeBookmark', () => {
    test('devrait supprimer un article des favoris', () => {
      addBookmark(sampleArticle);
      const result = removeBookmark(sampleArticle.id);
      expect(result).toHaveLength(0);
    });

    test('devrait gérer la suppression d\'un article inexistant', () => {
      const result = removeBookmark('inexistant-id');
      expect(result).toHaveLength(0);
    });
  });

  describe('isBookmarked', () => {
    test('devrait retourner true pour un article en favoris', () => {
      addBookmark(sampleArticle);
      expect(isBookmarked(sampleArticle.id)).toBe(true);
    });

    test('devrait retourner false pour un article non en favoris', () => {
      expect(isBookmarked('inexistant-id')).toBe(false);
    });

    test('devrait fonctionner avec hash comme identifiant', () => {
      addBookmark(sampleArticle);
      expect(isBookmarked(sampleArticle.hash)).toBe(true);
    });
  });

  describe('getBookmarks', () => {
    test('devrait retourner une liste vide initialement', () => {
      const result = getBookmarks();
      expect(result).toEqual([]);
    });

    test('devrait retourner tous les articles en favoris', () => {
      const article2 = { ...sampleArticle, id: 'test-article-2' };
      addBookmark(sampleArticle);
      addBookmark(article2);
      
      const result = getBookmarks();
      expect(result).toHaveLength(2);
    });
  });

  describe('toggleBookmark', () => {
    test('devrait ajouter un article non en favoris', () => {
      const result = toggleBookmark(sampleArticle);
      expect(result).toBe(true);
      expect(isBookmarked(sampleArticle.id)).toBe(true);
    });

    test('devrait supprimer un article déjà en favoris', () => {
      addBookmark(sampleArticle);
      const result = toggleBookmark(sampleArticle);
      expect(result).toBe(false);
      expect(isBookmarked(sampleArticle.id)).toBe(false);
    });

    test('devrait gérer les articles avec seulement un ID', () => {
      addBookmark(sampleArticle);
      const result = toggleBookmark(sampleArticle.id);
      expect(result).toBe(false);
      expect(isBookmarked(sampleArticle.id)).toBe(false);
    });
  });

  describe('Gestion des erreurs', () => {
    test('devrait gérer les erreurs de localStorage', () => {
      // Simuler une erreur de localStorage
      const originalGetItem = localStorage.getItem;
      localStorage.getItem = () => { throw new Error('localStorage error'); };
      
      const result = getBookmarks();
      expect(result).toEqual([]);
      
      // Restaurer la fonction originale
      localStorage.getItem = originalGetItem;
    });

    test('devrait gérer les données corrompues dans localStorage', () => {
      localStorage.setItem('achatnews_bookmarks', 'invalid json');
      const result = getBookmarks();
      expect(result).toEqual([]);
    });
  });
});