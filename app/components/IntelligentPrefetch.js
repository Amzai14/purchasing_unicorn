'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';

/**
 * Système de préchargement intelligent - Expérience Steve Jobs
 * 
 * Caractéristiques :
 * - Préchargement automatique
 * - Navigation instantanée
 * - Performance optimisée
 * - Zéro latence
 */
export function useIntelligentPrefetch() {
  const router = useRouter();
  const pathname = usePathname();
  const prefetchedRef = useRef(new Set());

  // Routes principales à précharger
  const mainRoutes = [
    '/dashboard',
    '/feeds',
    '/feeds/add',
    '/collections',
    '/search',

    '/bookmarks'
  ];

  useEffect(() => {
    // Préchargement intelligent des routes principales avec throttling
    const prefetchRoutes = () => {
      mainRoutes.forEach(route => {
        if (route !== pathname && !prefetchedRef.current.has(route)) {
          router.prefetch(route);
          prefetchedRef.current.add(route);
        }
      });
    };

    // Throttle prefetching to prevent rapid calls
    const timeoutId = setTimeout(prefetchRoutes, 100);
    return () => clearTimeout(timeoutId);
  }, [pathname, router]); // Dépendance stable

  const prefetchRoute = (route) => {
    if (!prefetchedRef.current.has(route)) {
      // Throttle prefetch calls
      setTimeout(() => {
        router.prefetch(route);
        prefetchedRef.current.add(route);
      }, 50);
    }
  };

  const navigateInstantly = (route) => {
    // Add small delay to prevent rapid navigation
    setTimeout(() => {
      router.push(route);
    }, 10);
  };

  return {
    prefetchRoute,
    navigateInstantly,
    currentPath: pathname
  };
}

/**
 * Composant de préchargement automatique
 */
export function AutoPrefetch({ children }) {
  const { prefetchRoute } = useIntelligentPrefetch();
  const prefetchedRef = useRef(new Set());

  useEffect(() => {
    // Préchargement des routes les plus utilisées (une seule fois)
    const commonRoutes = [
      '/feeds/add',
      '/dashboard',
      '/collections'
    ];

    commonRoutes.forEach(route => {
      if (!prefetchedRef.current.has(route)) {
        prefetchRoute(route);
        prefetchedRef.current.add(route);
      }
    });
  }, []); // Pas de dépendances pour éviter les re-renders

  return children;
}

/**
 * Hook pour la navigation avec préchargement intelligent
 */
export function useSmartNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  const navigateWithPrefetch = (href) => {
    // Préchargement + navigation instantanée
    router.prefetch(href);
    router.push(href);
  };

  const navigateInstantly = (href) => {
    // Navigation immédiate
    router.push(href);
  };

  return {
    navigateWithPrefetch,
    navigateInstantly,
    currentPath: pathname
  };
} 