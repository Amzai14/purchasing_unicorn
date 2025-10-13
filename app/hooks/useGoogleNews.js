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
 * Hook personnalisé pour récupérer les actualités Google News
 * @param {string} query - Requête de recherche
 * @param {Object} options - Options de configuration
 * @returns {Object} État de la requête SWR
 */
export function useGoogleNews(query, { lang = 'fr', country = 'FR', preview = false } = {}) {
  // Construire l'URL de l'API
  const url = query 
    ? `/api/simple-news?query=${encodeURIComponent(query)}&preview=${preview}&language=${lang}&country=${country}`
    : null;
  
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
        console.error('Erreur useGoogleNews:', error);
      }
    }
  );
  
  // Gérer la nouvelle structure de réponse avec métadonnées
  const articles = data?.articles || data || [];
  const metadata = data?.metadata || {};
  
  return {
    articles,
    metadata,
    isLoading: !error && !data && !!query,
    isError: !!error,
    error,
    refresh: mutate,
    // Méthodes utilitaires
    isEmpty: articles && articles.length === 0,
    count: articles ? articles.length : 0
  };
}

/**
 * Hook pour rechercher dans plusieurs sources simultanément
 * @param {Array} queries - Liste des requêtes
 * @param {Object} options - Options de configuration
 * @returns {Object} État agrégé des requêtes
 */
export function useMultipleGoogleNews(queries, options = {}) {
  const results = queries.map(query => useGoogleNews(query, options));
  
  const allArticles = results.reduce((acc, result) => {
    if (result.articles) {
      acc.push(...result.articles);
    }
    return acc;
  }, []);
  
  // Déduplication simple par URL
  const uniqueArticles = allArticles.filter((article, index, self) => 
    index === self.findIndex(a => a.link === article.link)
  );
  
  // Tri par date de publication (plus récent en premier)
  uniqueArticles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
  
  return {
    articles: uniqueArticles,
    isLoading: results.some(r => r.isLoading),
    isError: results.some(r => r.isError),
    errors: results.filter(r => r.error).map(r => r.error),
    refresh: () => results.forEach(r => r.refresh()),
    count: uniqueArticles.length,
    isEmpty: uniqueArticles.length === 0
  };
}

/**
 * Hook pour la recherche avec filtrage avancé
 * @param {string} query - Requête de recherche
 * @param {Object} filters - Filtres à appliquer
 * @param {Object} options - Options de configuration
 * @returns {Object} État de la requête avec filtrage
 */
export function useFilteredGoogleNews(query, filters = {}, options = {}) {
  const { exclude = [] } = filters;
  
  // Construire l'URL avec les filtres
  const excludeParam = exclude.length > 0 ? `&exclude=${exclude.join(',')}` : '';
  const url = query 
    ? `/api/simple-news?query=${encodeURIComponent(query)}${excludeParam}&preview=${options.preview || false}`
    : null;
  
  const { data, error, mutate, isLoading } = useSWR(
    url,
    fetcher,
    {
      refreshInterval: 5 * 60 * 1000,
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 60 * 1000,
      errorRetryCount: 3,
      errorRetryInterval: 5000
    }
  );
  
  return {
    articles: data || [],
    isLoading: !error && !data && !!query,
    isError: !!error,
    error,
    refresh: mutate,
    isEmpty: data && data.length === 0,
    count: data ? data.length : 0,
    filters: filters
  };
}