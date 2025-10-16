'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';

/**
 * Composant de protection d'authentification premium
 * 
 * Gère l'authentification de manière transparente :
 * - Aucun loader visible
 * - Redirections fluides
 * - Interface immédiatement utilisable
 * - Vérification en arrière-plan
 * - Aucun message visible
 */
export default function PremiumAuthGuard({ children, fallback = null }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [shouldRedirect, setShouldRedirect] = useState(false);
  const redirectedRef = useRef(false);

  const isAuthenticated = !!session?.user;
  const isInitialized = status !== 'loading';

  useEffect(() => {
    // Ne pas rediriger si on est sur la homepage, signin, ou signup
    const isHomePage = pathname === '/';
    const isAuthPage = pathname === '/signin' || pathname === '/signup';
    if (isInitialized && !isAuthenticated && !redirectedRef.current && !isHomePage && !isAuthPage) {
      // Redirection immédiate sans délai visible
      redirectedRef.current = true;
      setShouldRedirect(true);
      router.push('/signin');
    }
  }, [isAuthenticated, isInitialized, pathname]); // Dépendances stables

  // Si on doit rediriger, ne rien afficher du tout
  if (shouldRedirect) {
    return null;
  }

  // Sinon, afficher le contenu immédiatement
  return children;
}

/**
 * Hook pour une protection d'authentification transparente
 */
export function usePremiumAuth(redirectTo = '/signin') {
  const { data: session, status } = useSession();
  const router = useRouter();
  const redirectedRef = useRef(false);
  const pathname = usePathname();

  const isAuthenticated = !!session?.user;
  const isInitialized = status !== 'loading';

  useEffect(() => {
    // Ne pas rediriger si on est sur la homepage, signin, ou signup
    const isHomePage = pathname === '/';
    const isAuthPage = pathname === '/signin' || pathname === '/signup';
    if (isInitialized && !isAuthenticated && !redirectedRef.current && !isHomePage && !isAuthPage) {
      // Redirection immédiate sans délai
      redirectedRef.current = true;
      router.push(redirectTo);
    }
  }, [isAuthenticated, isInitialized, redirectTo, pathname]); // Dépendances stables

  const isAuthPage = pathname === '/signin' || pathname === '/signup';
  
  return {
    isAuthenticated,
    isInitialized,
    shouldShowContent: isInitialized && (isAuthenticated || isAuthPage)
  };
} 