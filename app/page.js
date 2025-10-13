'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './hooks/useAuth';
import LandingPage from './components/LandingPage';
import LoadingSpinner from './components/LoadingSpinner';

export default function Home() {
  const { isAuthenticated, isInitialized } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Si l'utilisateur est connecté et que l'authentification est initialisée, rediriger vers le dashboard
    if (isInitialized && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isInitialized, router]);

  // Afficher un spinner pendant la vérification d'authentification
  if (!isInitialized) {
    return <LoadingSpinner />;
  }

  // Si l'utilisateur est connecté, ne pas afficher la landing page
  if (isAuthenticated) {
    return <LoadingSpinner />;
  }

  // Afficher la landing page seulement pour les utilisateurs non connectés
  return <LandingPage />;
}
