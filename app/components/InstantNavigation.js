'use client';

import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';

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
    // Navigation instantanée sans délai
    router.push(href);
  };

  const navigateWithPrefetch = (href) => {
    // Préchargement + navigation instantanée
    router.prefetch(href);
    router.push(href);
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