'use client';

import { useEffect, useState, useRef } from 'react';

/**
 * Système de cache instantané - Expérience Steve Jobs
 * 
 * Caractéristiques :
 * - Cache intelligent
 * - Chargement instantané
 * - Performance maximale
 * - Zéro latence
 */
export function useInstantCache() {
  const [cache, setCache] = useState(new Map());
  const initializedRef = useRef(false);

  const getCached = (key) => {
    return cache.get(key);
  };

  const setCached = (key, value) => {
    setCache(prev => new Map(prev).set(key, value));
  };

  const clearCache = () => {
    setCache(new Map());
  };

  return {
    getCached,
    setCached,
    clearCache,
    cache
  };
}

/**
 * Composant de cache intelligent
 */
export function IntelligentCache({ children }) {
  const { setCached } = useInstantCache();
  const initializedRef = useRef(false);

  useEffect(() => {
    // Préchargement des données critiques (une seule fois)
    if (!initializedRef.current) {
      const criticalData = {
        user: null,
        feeds: [],
        collections: []
      };

      // Cache des données critiques
      Object.entries(criticalData).forEach(([key, value]) => {
        setCached(key, value);
      });

      initializedRef.current = true;
    }
  }, []); // Pas de dépendances pour éviter les re-renders

  return children;
}

/**
 * Hook pour la gestion de cache instantané
 */
export function useSmartCache() {
  const [cache, setCache] = useState(new Map());

  const get = (key) => {
    return cache.get(key);
  };

  const set = (key, value) => {
    setCache(prev => new Map(prev).set(key, value));
  };

  const has = (key) => {
    return cache.has(key);
  };

  const remove = (key) => {
    setCache(prev => {
      const newCache = new Map(prev);
      newCache.delete(key);
      return newCache;
    });
  };

  const clear = () => {
    setCache(new Map());
  };

  return {
    get,
    set,
    has,
    remove,
    clear,
    cache
  };
} 