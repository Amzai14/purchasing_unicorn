'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Composant de transition fluide pour les redirections
 * 
 * Gère les redirections de manière élégante :
 * - Transitions fluides
 * - Pas de flash de contenu
 * - Expérience utilisateur premium
 * - Redirection immédiate et transparente
 */
export default function SmoothTransition({ 
  children, 
  shouldRedirect = false, 
  redirectTo = '/signin',
  transitionDuration = 0 // Délai minimal pour une redirection immédiate
}) {
  const router = useRouter();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (shouldRedirect && !redirectedRef.current) {
      // Redirection immédiate sans transition visible
      redirectedRef.current = true;
      router.push(redirectTo);
    }
  }, [shouldRedirect, redirectTo]); // Dépendances stables

  // Si on doit rediriger, ne rien afficher du tout
  if (shouldRedirect) {
    return null;
  }

  return children;
}

/**
 * Hook pour une transition fluide
 */
export function useSmoothTransition(shouldRedirect = false, redirectTo = '/signin') {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (shouldRedirect && !redirectedRef.current) {
      redirectedRef.current = true;
      setIsTransitioning(true);
    }
  }, [shouldRedirect]); // Dépendance stable

  return {
    isTransitioning,
    transitionClass: isTransitioning 
      ? 'opacity-0' 
      : ''
  };
} 