'use client';

import { useSession } from 'next-auth/react';
import { usePremiumAuth } from './PremiumAuthGuard';
import SmoothTransition from './SmoothTransition';

/**
 * Composant de protection de route premium
 * 
 * Combine toutes les améliorations UX :
 * - Authentification transparente
 * - Transitions fluides
 * - Aucun loader visible
 * - Redirections élégantes
 * - Aucun message visible
 */
export default function PremiumRouteGuard({ 
  children, 
  requireAuth = true,
  redirectTo = '/signin',
  fallback = null,
  className = ""
}) {
  const { status } = useSession();
  const isInitialized = status !== 'loading';
  const { shouldShowContent } = usePremiumAuth(redirectTo);

  // Si l'authentification n'est pas requise, afficher directement
  if (!requireAuth) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  // Si l'authentification n'est pas encore initialisée, afficher le contenu
  // (évite les flashs de contenu)
  if (!isInitialized) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  // Si l'utilisateur n'est pas authentifié, utiliser la transition fluide
  // sans afficher de contenu visible
  if (!shouldShowContent) {
    return (
      <SmoothTransition shouldRedirect={true} redirectTo={redirectTo}>
        <div className="opacity-0">
          {children}
        </div>
      </SmoothTransition>
    );
  }

  // Sinon, afficher le contenu normalement
  return (
    <div className={className}>
      {children}
    </div>
  );
}

/**
 * Hook pour une protection de route premium
 */
export function usePremiumRouteGuard(requireAuth = true, redirectTo = '/signin') {
  const { isAuthenticated, isInitialized } = useAuth();
  const { shouldShowContent } = usePremiumAuth(redirectTo);

  return {
    isAuthenticated,
    isInitialized,
    shouldShowContent: requireAuth ? shouldShowContent : true,
    isReady: isInitialized,
    shouldRedirect: requireAuth && isInitialized && !shouldShowContent
  };
} 