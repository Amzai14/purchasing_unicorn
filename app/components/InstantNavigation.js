'use client';

import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';
import navigationThrottle from '../utils/navigationThrottle';

/**
 * Système de navigation instantanée - Expérience Steve Jobs
 * 
 * Caractéristiques :
 * - Navigation instantanée
 * - Aucun délai de chargement
 * - Transitions fluides
 * - Performance maximale
 */
export function useInstantNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  const navigate = (href) => {
    // Navigation avec throttling pour éviter les appels rapides
    navigationThrottle.navigate(() => {
      router.push(href);
    }, 10);
  };

  const navigateWithPrefetch = (href) => {
    // Préchargement + navigation avec throttling
    navigationThrottle.navigate(() => {
      router.prefetch(href);
      router.push(href);
    }, 10);
  };

  return {
    navigate,
    navigateWithPrefetch,
    currentPath: pathname
  };
}

/**
 * Composant de lien instantané
 */
export function InstantLink({ href, children, className = "", ...props }) {
  const { navigate } = useInstantNavigation();

  return (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        navigate(href);
      }}
      className={className}
      {...props}
    >
      {children}
    </a>
  );
}

/**
 * Hook pour la navigation avec préchargement
 */
export function usePrefetchNavigation() {
  const router = useRouter();

  const prefetch = (href) => {
    router.prefetch(href);
  };

  const navigate = (href) => {
    router.push(href);
  };

  return {
    prefetch,
    navigate
  };
} 