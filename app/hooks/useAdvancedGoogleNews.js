'use client';

import useSWR from 'swr';

// Fetcher function pour SWR
const fetcher = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
};

/**
 * Hook personnalisé pour la recherche avancée Google News
 * @param {Object} searchParams - Paramètres de recherche avancée
 * @returns {Object} État de la requête SWR
 */
export function useAdvancedGoogleNews(searchParams = {}) {
  const {
    query,
    dateFilter,
    startsWith,
    familleAchat,
    language = 'fr',
    country = 'FR',
    preview = false
  } = searchParams;

  // Construire l'URL de l'API avec la requête construite côté client
  const buildApiUrl = () => {
    if (!query) {
      return null;
    }

    const params = new URLSearchParams();
    
    // Paramètres de base
    params.append('query', query);
    if (preview) params.append('preview', 'true');
    params.append('language', language);
    params.append('country', country);
    
    // Paramètres de filtrage côté serveur
    if (dateFilter) params.append('dateFilter', dateFilter);
    if (startsWith) params.append('startsWith', startsWith);
    if (familleAchat) params.append('familleAchat', familleAchat);
    
    return `/api/simple-news?${params.toString()}`;
  };

  const url = buildApiUrl();
  
  // Configuration SWR
  const { data, error, mutate, isLoading } = useSWR(
    url,
    fetcher,
    {
      refreshInterval: 5 * 60 * 1000, // Actualisation toutes les 5 minutes
      revalidateOnFocus: false, // Ne pas revalider au focus
      revalidateOnReconnect: true, // Revalider à la reconnexion
      dedupingInterval: 60 * 1000, // Déduplication pendant 1 minute
      errorRetryCount: 3, // Retry 3 fois en cas d'erreur
      errorRetryInterval: 5000, // Attendre 5s entre les retries
      onError: (error) => {
        console.error('Erreur useAdvancedGoogleNews:', error);
      }
    }
  );
  
  // Gérer la nouvelle structure de réponse avec métadonnées
  const articles = data?.articles || data || [];
  const metadata = data?.metadata || {};
  
  return {
    articles,
    metadata,
    isLoading: !error && !data && !!url,
    isError: !!error,
    error,
    refresh: mutate,
    // Méthodes utilitaires
    isEmpty: articles && articles.length === 0,
    count: articles ? articles.length : 0,
    // Informations sur la recherche
    searchQuery: metadata.query || query,
    familleAchat: metadata.familleAchat || familleAchat,
    appliedFilters: metadata.filters || {}
  };
}

/**
 * Hook pour rechercher avec des paramètres simplifiés
 * @param {string} query - Requête de recherche
 * @param {Object} filters - Filtres à appliquer
 * @param {Object} options - Options de configuration
 * @returns {Object} État de la requête
 */
export function useSimpleAdvancedSearch(query, filters = {}, options = {}) {
  const searchParams = {
    query,
    ...filters,
    ...options
  };
  
  return useAdvancedGoogleNews(searchParams);
}

/**
 * Hook pour rechercher par famille d'achat avec filtres
 * @param {string} familleAchat - ID de la famille d'achat
 * @param {Object} filters - Filtres à appliquer
 * @param {Object} options - Options de configuration
 * @returns {Object} État de la requête
 */
export function useFamilleAchatSearch(familleAchat, filters = {}, options = {}) {
  const searchParams = {
    familleAchat,
    ...filters,
    ...options
  };
  
  return useAdvancedGoogleNews(searchParams);
}

export default useAdvancedGoogleNews;