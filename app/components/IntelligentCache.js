'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Système de cache intelligent - Performance optimisée
 * 
 * Caractéristiques :
 * - Cache automatique des données
 * - Gestion intelligente de la mémoire
 * - Performance optimisée
 * - Expérience utilisateur fluide
 */
export function useIntelligentCache() {
  const cacheRef = useRef(new Map());
  const [cacheStats, setCacheStats] = useState({
    hits: 0,
    misses: 0,
    size: 0
  });

  const get = (key) => {
    const cached = cacheRef.current.get(key);
    if (cached) {
      setCacheStats(prev => ({ ...prev, hits: prev.hits + 1 }));
      return cached;
    }
    setCacheStats(prev => ({ ...prev, misses: prev.misses + 1 }));
    return null;
  };

  const set = (key, value, ttl = 300000) => { // 5 minutes par défaut
    const expiry = Date.now() + ttl;
    cacheRef.current.set(key, { value, expiry });
    setCacheStats(prev => ({ ...prev, size: cacheRef.current.size }));
  };

  const clear = () => {
    cacheRef.current.clear();
    setCacheStats({ hits: 0, misses: 0, size: 0 });
  };

  const cleanup = () => {
    const now = Date.now();
    for (const [key, { expiry }] of cacheRef.current.entries()) {
      if (expiry < now) {
        cacheRef.current.delete(key);
      }
    }
    setCacheStats(prev => ({ ...prev, size: cacheRef.current.size }));
  };

  useEffect(() => {
    // Nettoyage automatique toutes les 5 minutes
    const interval = setInterval(cleanup, 300000);
    return () => clearInterval(interval);
  }, []);

  return {
    get,
    set,
    clear,
    cleanup,
    stats: cacheStats
  };
}

/**
 * Composant de cache intelligent
 */
export function IntelligentCache({ children }) {
  const { cleanup } = useIntelligentCache();

  useEffect(() => {
    // Nettoyage initial
    cleanup();
  }, [cleanup]);

  return children;
}

/**
 * Hook pour le cache de données
 */
export function useDataCache() {
  const cache = useIntelligentCache();

  const cacheData = async (key, fetcher, ttl) => {
    const cached = cache.get(key);
    if (cached) {
      return cached;
    }

    try {
      const data = await fetcher();
      cache.set(key, data, ttl);
      return data;
    } catch (error) {
      console.error('[IntelligentCache] Error caching data:', error);
      throw error;
    }
  };

  const invalidate = (key) => {
    cache.clear();
  };

  return {
    cacheData,
    invalidate,
    stats: cache.stats
  };
}
