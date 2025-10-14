// Service Google News robuste avec RSS officiel et cache
import { XMLParser } from 'fast-xml-parser';
import { randomUUID } from 'crypto';
import { buildGoogleQuery } from '../../utils/googleQueryBuilder.js';

/**
 * Extrait le nom de domaine depuis une URL pour l'utiliser comme source
 * @param {string} url - URL de l'article
 * @returns {string} Nom de domaine formaté
 */
function extractSourceFromUrl(url) {
  if (!url) return 'Source inconnue';
  
  try {
    const urlObj = new URL(url);
    let hostname = urlObj.hostname;
    
    // Supprimer le 'www.' si présent
    hostname = hostname.replace(/^www\./i, '');
    
    // Capitaliser la première lettre
    return hostname.charAt(0).toUpperCase() + hostname.slice(1);
  } catch (error) {
    console.warn('Erreur lors de l\'extraction de la source depuis l\'URL:', error.message);
    return 'Source inconnue';
  }
}



function toTrimmedString(value) {

  if (typeof value === 'string') {

    const trimmed = value.trim();

    return trimmed.length > 0 ? trimmed : '';

  }

  if (value !== undefined && value !== null) {

    const str = String(value).trim();

    return str.length > 0 ? str : '';

  }

  return '';

}



function resolveSourceNameFromArticle(article, fallback = '') {

  if (!article) {

    const fallbackTrimmed = toTrimmedString(fallback);

    return fallbackTrimmed || 'Source inconnue';

  }



  const directSourceName = toTrimmedString(article.sourceName);

  if (directSourceName && directSourceName.toLowerCase() !== 'source inconnue') {

    return directSourceName;

  }



  if (article.source) {

    if (typeof article.source === 'string') {

      const sourceString = toTrimmedString(article.source);

      if (sourceString && sourceString.toLowerCase() !== 'source inconnue') {

        return sourceString;

      }

    } else if (typeof article.source === 'object') {

      const objectCandidates = [

        article.source.name,

        article.source.title,

        article.source.label,

        article.source.text,

        article.source.value,

        article.source['#text']

      ];

      for (const candidate of objectCandidates) {

        const trimmedCandidate = toTrimmedString(candidate);

        if (trimmedCandidate && trimmedCandidate.toLowerCase() !== 'source inconnue') {

          return trimmedCandidate;

        }

      }

    }

  }



  const linkCandidate = toTrimmedString(article.sourceUrl || article.link);

  if (linkCandidate) {

    const fromLink = extractSourceFromUrl(linkCandidate);

    if (fromLink && fromLink.toLowerCase() !== 'source inconnue') {

      return fromLink;

    }

  }



  if (article.feed && typeof article.feed === 'object') {

    const feedName = toTrimmedString(article.feed.name || article.feed.title);

    if (feedName) {

      return feedName;

    }

  }



  const fallbackTrimmed = toTrimmedString(fallback);

  if (fallbackTrimmed) {

    return fallbackTrimmed;

  }



  return 'Source inconnue';

}



function resolveArticleDateValue(article) {

  if (!article) return null;

  const candidates = [

    article.pubDate,

    article.publishedDate,

    article.date,

    article.isoDate,

    article.updatedAt,

    article.createdAt,

    article.publicationDate,

    article.timestamp

  ];

  for (const candidate of candidates) {

    if (candidate) {

      return candidate;

    }

  }

  return null;

}



// Cache en mémoire simple (en production, utiliser Redis)
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Parser XML optimisé
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: false, // Préserver les namespaces pour media:content
  isArray: name => name === 'item'
});

/**
 * Construit l'URL RSS officielle de Google News
 * @param {string} q - Requête de recherche
 * @param {Object} options - Options de recherche
 * @returns {string} URL RSS
 */
export function buildSearchRSS(q, { language = 'fr', country = 'FR', dateFilter = '' } = {}) {
  let finalQuery = q;
  
  // Ajouter le filtre de date si spécifié et pas déjà présent dans la requête
  if (dateFilter && !q.includes('when:')) {
    // Convertir les filtres de date en paramètres Google News
    const dateParams = {
      '1d': 'when:1d',
      '1w': 'when:7d', 
      '1m': 'when:1m',
      '3m': 'when:3m',
      '1y': 'when:1y'
    };
    
    if (dateParams[dateFilter]) {
      // Ajouter le paramètre de date à la requête
      finalQuery = `${q} ${dateParams[dateFilter]}`;
    }
  }
  
  // Construire les paramètres pour le proxy
  const params = new URLSearchParams({
    q: finalQuery,
    hl: language,
    gl: country,
    ceid: `${country}:${language}`
  });

  // Construire l'URL Google News directe (plus de proxy)
  const googleNewsUrl = `https://news.google.com/rss/search?${params.toString()}`;
  
  return googleNewsUrl;
}

/**
 * Ingère les actualités depuis Google News RSS
 * @param {string} fullQuery - Requête de recherche complète construite côté client
 * @param {Object} options - Options de recherche
 * @returns {Promise<Array>} Articles trouvés
 */
export async function ingestGoogleNews(fullQuery, options = {}) {
  const { language = 'fr', country = 'FR', dateFilter = '' } = options;
  
  // Utiliser la requête telle quelle, sans reconstruction
  const url = buildSearchRSS(fullQuery, { language, country, dateFilter });
  const cacheKey = `gn:${fullQuery}:${language}:${country}:${dateFilter}`;
  
  // Vérifier le cache
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log(`Cache hit pour: ${fullQuery}`);
    return cached.data;
  }
  
  try {
    console.log(`Récupération Google News pour: ${fullQuery}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AchatNews/1.0; +https://achatnews.com)'
      },
      signal: AbortSignal.timeout(15000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const xml = await response.text();
    const json = parser.parse(xml);
    
    const items = json.rss?.channel?.item || [];
    console.log(`Nombre d'items bruts reçus de Google News: ${items.length}`); // Ajout du log avant filtrage
    
    // Filtrage robuste des articles valides (temporairement assoupli pour débogage)
    const filtered = items.filter(item => 
      item.link?.startsWith('http') &&
      // !item.link.includes('/topics/') && // Temporairement commenté
      // !item.link.includes('google.com/search') && // Temporairement commenté
      typeof item.pubDate === 'string' &&
      (item.source?.['#text'] || typeof item.source === 'string') && 
      item.title &&
      item.title.length > 10
    );
    console.log(`Nombre d'items après filtrage (assoupli): ${filtered.length}`); // Ajout du log après filtrage
    
    // Transformation en format standardisé
    const articles = filtered.map(item => {
    // Utiliser item.source.url si disponible et valide, sinon fallback sur item.link
    // item.link semble être l'URL de redirection de Google News, pas l'URL finale de l'article.
    // item.source.url (ou item.sourceUrl) devrait contenir l'URL de l'article original.
    let actualArticleUrl = item.source && item.source.url ? item.source.url : item.link;
    if (!actualArticleUrl || typeof actualArticleUrl !== 'string' || !actualArticleUrl.startsWith('http')) {
        // Fallback si source.url n'est pas une URL valide, on essaie item.guid si c'est une URL
        if (item.guid && typeof item.guid === 'string' && item.guid.startsWith('http')) {
            actualArticleUrl = item.guid;
        } else {
            // En dernier recours, si item.link est aussi mauvais, on met une chaîne pour éviter les erreurs
            // mais cela sera probablement dédupliqué si plusieurs articles ont ce problème.
            actualArticleUrl = item.link || `invalid_url_${item.title ? item.title.replace(/\s+/g, '_') : new Date().getTime()}`;
            console.warn(`[ingestGoogleNews] URL de l'article non trouvée ou invalide pour '${item.title}'. Utilisation de fallback: ${actualArticleUrl}`);
        }
    }

    console.log(`[ingestGoogleNews] Transformation: actualArticleUrl = ${actualArticleUrl}, item.title = ${item.title}, original item.link = ${item.link}`);
    // Extraire sourceName et sourceUrl depuis l'objet source
    const sourceNode = item.source || {};
    const sourceName = (typeof sourceNode === 'object' ? (sourceNode['#text'] || sourceNode.$text || '') : sourceNode) || 'Google News';
    const sourceUrl = (typeof sourceNode === 'object' ? (sourceNode['@_url'] || sourceNode.url || '') : '') || '';
    
    return {
      id: item.guid || actualArticleUrl, // Utiliser guid ou actualArticleUrl comme id
      title: item.title,
      link: actualArticleUrl, // C'est L'URL à utiliser pour la déduplication
      googleNewsLink: item.link, // On garde l'URL de Google News au cas où
      pubDate: item.isoDate || item.pubDate,
      contentSnippet: item.contentSnippet || item.content,
      sourceName: sourceName, // Maintenant une string
      sourceUrl: sourceUrl,   // Maintenant une string
      // ... autres champs si nécessaire
    };
    }).sort((a, b) => b.pubDate - a.pubDate);
    
    // Déduplication par URL et titre similaire
    const deduplicated = deduplicateArticles(articles);
    
    // Mise en cache
    cache.set(cacheKey, {
      data: deduplicated,
      timestamp: Date.now()
    });
    
    console.log(`Récupéré ${deduplicated.length} articles uniques pour: ${fullQuery}`);
    return deduplicated;
    
  } catch (error) {
    console.error(`Erreur Google News pour "${fullQuery}" avec l'URL "${url}":`, error.message, error.stack);
    
    // Retourner le cache expiré si disponible
    if (cached) {
      console.log('Utilisation du cache expiré en fallback');
      return cached.data;
    }
    
    // Essayer de récupérer des articles réels via d'autres méthodes
    console.log(`[ingestGoogleNews] Tentative de récupération d'articles réels pour "${fullQuery}"`);
    try {
      const realArticles = await getRealGoogleNewsArticles(fullQuery);
      if (realArticles.length > 0) {
        console.log(`[ingestGoogleNews] ${realArticles.length} articles réels récupérés`);
        return realArticles;
      }
    } catch (realError) {
      console.error(`[ingestGoogleNews] Erreur lors de la récupération d'articles réels:`, realError.message);
    }
    
    // En cas d'échec, retourner un tableau vide
    console.log(`[ingestGoogleNews] Aucun article trouvé pour "${fullQuery}"`);
    return [];
  }
}

/**
 * Fetches articles from Google News based on keywords in the feed.
 * @param {Feed} feed - The feed object containing title and keywords.
 * @returns {Promise<Array<Object>>} A promise that resolves to an array of articles.
 */
export async function fetchGoogleNewsArticles(feed) {
  if (!feed) {
    console.error('Google News fetch: Feed object is required.');
    return [];
  }

  // Construire la requête en utilisant buildGoogleQuery avec tous les filtres
  let includeKeywords = '';
  
  // Priorité 1: Utiliser feed.query.include s'il existe (format compatible avec le système existant)
  if (feed.query && Array.isArray(feed.query.include) && feed.query.include.length > 0) {
    includeKeywords = feed.query.include.join(' ');
  } 
  // Priorité 2: Utiliser feed.includeKeywords s'il existe
  else if (Array.isArray(feed.includeKeywords) && feed.includeKeywords.length > 0) {
    includeKeywords = feed.includeKeywords.join(' ');
  } else if (typeof feed.includeKeywords === 'string') {
    includeKeywords = feed.includeKeywords;
  }
  
  // Si aucun mot-clé n'est trouvé, utiliser le titre comme fallback
  const queryKeywords = includeKeywords || feed.title;

  if (!queryKeywords || queryKeywords.trim() === '') {
    console.error('Google News fetch: Impossible de déterminer les mots-clés de recherche.');
    return [];
  }

  // Construire la requête complète avec tous les filtres
  const fullQuery = buildGoogleQuery({
    keywords: queryKeywords,
    exactPhrase: feed.exactPhrase || '',
    excludeWords: feed.excludeWords || '',
    website: feed.website || '',
    intitle: feed.intitle || ''
  });

  console.log('Constructed Google News query:', fullQuery);
  
  // Utiliser buildSearchRSS pour construire l'URL avec support du dateFilter
  const language = feed.language || 'fr';
  const country = feed.country || 'FR';
  const dateFilter = feed.dateFilter || '';
  
  const googleNewsUrl = buildSearchRSS(fullQuery, { 
    language, 
    country, 
    dateFilter 
  });

  console.log('Google News RSS URL:', googleNewsUrl);
  console.log(`Fetching Google News for query: "${fullQuery}" from URL: ${googleNewsUrl}`);

  try {
    // Utiliser l'API interne pour éviter les problèmes CORS
    // IMPORTANT: Utiliser une URL absolue côté serveur
    const origin = typeof window === 'undefined'
      ? (process.env.NEXT_PUBLIC_BASE_URL
         || process.env.NEXT_PUBLIC_API_URL
         || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'))
      : '';
    const apiUrl = `${origin}/api/rss?url=${encodeURIComponent(googleNewsUrl)}&feedId=${encodeURIComponent(feed.id || 'google-news')}`;
    
    console.log(`Using internal API: ${apiUrl}`);
    console.log(`[fetchGoogleNewsArticles] Origin resolved: ${origin}`);
    console.log(`[fetchGoogleNewsArticles] Environment check:`, {
      isServer: typeof window === 'undefined',
      NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      VERCEL_URL: process.env.VERCEL_URL
    });
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(20000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const responseData = await response.json();
    console.log('[fetchGoogleNewsArticles] Received', responseData.length, 'articles from API');
    
    // L'API interne retourne déjà les articles parsés
    const articles = responseData;
     
     // Vérifier que la réponse est valide
     if (!Array.isArray(articles)) {
       console.error('Invalid response format from internal API:', response.data);
       return [];
     }
     
     // S'assurer que chaque article a les propriétés nécessaires
     const formattedArticles = articles.map(item => ({
       id: item.id || item.link || randomUUID(),
       title: item.title || 'Sans titre',
       link: item.link || '',
       pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
       content: item.contentSnippet || item.content || '',
       sourceName: item.source?.name || item.sourceName || 'Google News',
       sourceUrl: item.sourceUrl || item.source?.url || item.link || '',
       feedId: feed.id,
       hash: item.id || item.link,
       image: item.image || null, // Ajout du champ image
     }));

    console.log(`Fetched ${formattedArticles.length} articles from Google News for "${fullQuery}"`);
    
    if (formattedArticles.length === 0) {
      console.warn('[fetchGoogleNewsArticles] Zero articles returned for query:', fullQuery);
    }
    
    return formattedArticles;
  } catch (error) {
    console.error(`Error fetching or parsing Google News feed for "${fullQuery}":`, error);
    
    if (error.name === 'TypeError' || error.message.includes('fetch')) {
      console.error('Fetch error details:', {
        message: error.message,
        name: error.name
      });
      
      // En cas d'erreur avec l'API interne, essayer avec une URL simplifiée
      if (error.message.includes('500') || error.message.includes('Network')) {
        console.log('Tentative de retry avec une URL simplifiée via l\'API interne...');
        try {
          const simpleUrl = `https://news.google.com/rss?hl=${language}&gl=${country}`;
          const retryApiUrl = `/api/rss?url=${encodeURIComponent(simpleUrl)}&feedId=${encodeURIComponent(feed.id || 'google-news')}`;
          
          console.log(`Retry avec URL simplifiée via API interne: ${retryApiUrl}`);
          
          const retryResponse = await fetch(retryApiUrl, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json'
            },
            signal: AbortSignal.timeout(20000)
          });
          
          if (!retryResponse.ok) {
            throw new Error(`HTTP ${retryResponse.status}: ${retryResponse.statusText}`);
          }
          
          const retryArticles = await retryResponse.json();
          
          if (Array.isArray(retryArticles)) {
            const formattedRetryArticles = retryArticles.map(item => ({
              id: item.id || randomUUID(),
              title: item.title || 'Titre non disponible',
              link: item.link || '#',
              pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
              content: item.contentSnippet || item.content || '',
              sourceName: item.sourceName || 'Google News',
              sourceUrl: item.sourceUrl || item.source?.url || item.link || '',
              feedId: feed.id,
              hash: item.id || item.link,
              image: item.image || null, // Ajout du champ image
            }));
            
            console.log(`Retry réussi: ${formattedRetryArticles.length} articles récupérés`);
            return formattedRetryArticles;
          }
          
        } catch (retryError) {
          console.error('Retry également échoué:', retryError.message);
        }
      }
    }
    
    // En cas d'échec total, retourner un tableau vide
    console.log('Aucun article trouvé - échec de toutes les tentatives');
    return [];
  }
}

/**
 * Génère l'URL RSS pour une recherche Google News
 * @param {string} query - Terme de recherche
 * @param {Object} options - Options (language, country, etc.)
 * @returns {string} URL RSS
 */
export function getSearchRSS(query, options = {}) {
  const { language = 'fr', country = 'FR' } = options;
  const encodedQuery = encodeURIComponent(query);
  return `https://news.google.com/rss/search?q=${encodedQuery}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * Génère l'URL RSS pour un sujet Google News
 * @param {string} topic - Identifiant du sujet (CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtWnlHZ0pGVXlnQVAB = Business)
 * @param {Object} options - Options (language, country, etc.)
 * @returns {string} URL RSS
 */
export function getTopicRSS(topic, options = {}) {
  const { language = 'fr', country = 'FR' } = options;
  return `https://news.google.com/rss/topics/${topic}?hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * Récupère les articles d'un sujet Google News
 * @param {string} topic - Identifiant du sujet
 * @param {Object} options - Options (language, country, etc.)
 * @returns {Promise<Array<Object>>} Articles
 */
export async function getTopicArticles(topic, options = {}) {
  const url = getTopicRSS(topic, options);
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(20000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const xmlData = await response.text();
    const result = await parseStringPromise(xmlData, { explicitArray: false, trim: true });
    let articles = [];
    if (result.rss && result.rss.channel && result.rss.channel.item) {
      const items = Array.isArray(result.rss.channel.item) ? result.rss.channel.item : [result.rss.channel.item];
      articles = items.map(item => ({
        id: (item.guid && typeof item.guid === 'object' ? item.guid._ : item.guid) || item.link || randomUUID(),
        title: item.title || 'Sans titre',
        link: item.link || '',
        pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
        content: item.description || '',
        sourceName: (item.source && typeof item.source === 'object' ? (item.source['#text'] || item.source.$text || '') : item.source) || 'Google News',
        sourceUrl: (item.source && typeof item.source === 'object' ? (item.source['@_url'] || item.source.url || '') : '') || '',
        image: null, // Ajout du champ image
      }));
    }
    return articles;
  } catch (error) {
    console.error(`Error fetching Google News topic ${topic}:`, error);
    return [];
  }
}

/**
 * Nettoie le texte HTML
 * @param {string} text - Texte à nettoyer
 * @returns {string} Texte nettoyé
 */
function cleanText(text) {
  if (!text) return '';
  
  return text
    .replace(/<[^>]*>/g, '') // Supprimer HTML
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&[a-zA-Z0-9#]+;/g, '') // Autres entités
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Déduplique les articles par URL et similarité de titre
 * @param {Array} articles - Articles à dédupliquer
 * @returns {Array} Articles dédupliqués
 */
function deduplicateArticles(articles) {
  const seen = new Set();
  const deduplicated = [];
  console.log(`[deduplicateArticles] Début de la déduplication avec ${articles.length} articles.`);

  for (const article of articles) {
    const urlKey = article.link;
    // Log de l'URL originale et du titre original de l'article courant
    console.log(`[deduplicateArticles] Article courant: URL='${urlKey}', Titre='${article.title}'`);

    const titleKey = article.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    console.log(`[deduplicateArticles] Clé de titre normalisée: '${titleKey}'`);

    // Vérifier URL exacte
    if (seen.has(urlKey)) {
      console.log(`[deduplicateArticles] Doublon URL EXACTE trouvé: '${urlKey}'. Article ignoré.`);
      continue;
    }

    // Vérifier titre similaire (80% de similarité)
    let isDuplicateByTitle = false;
    for (const existing of deduplicated) {
      const existingTitleKey = existing.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      const similarity = calculateSimilarity(titleKey, existingTitleKey);
      
      // Log de la comparaison de titres
      console.log(`[deduplicateArticles] Comparaison: '${titleKey}' (courant) vs '${existingTitleKey}' (existant) -> Similarité: ${similarity.toFixed(2)}`);

      if (similarity > 0.8) {
        console.log(`[deduplicateArticles] Doublon par TITRE SIMILAIRE trouvé (Similarité: ${similarity.toFixed(2)}):`);
        console.log(`  - Courant: '${article.title}' (URL: ${urlKey})`);
        console.log(`  - Existant: '${existing.title}' (URL: ${existing.link})`);
        isDuplicateByTitle = true;
        break;
      }
    }

    if (!isDuplicateByTitle) {
      console.log(`[deduplicateArticles] Article ajouté (pas de doublon trouvé): URL='${urlKey}', Titre='${article.title}'`);
      seen.add(urlKey);
      deduplicated.push(article);
    } else {
      console.log(`[deduplicateArticles] Article ignoré (doublon par titre): URL='${urlKey}', Titre='${article.title}'`);
    }
  }
  
  console.log(`[deduplicateArticles] Fin de la déduplication. ${deduplicated.length} articles uniques retenus.`);
  console.log(deduplicated.length);
  return deduplicated;
}



/**
 * Calcule la similarité entre deux chaînes
 * @param {string} str1 - Première chaîne
 * @param {string} str2 - Deuxième chaîne
 * @returns {number} Score de similarité (0-1)
 */
function calculateSimilarity(str1, str2) {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1.0;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

/**
 * Calcule la distance de Levenshtein
 * @param {string} str1 - Première chaîne
 * @param {string} str2 - Deuxième chaîne
 * @returns {number} Distance de Levenshtein
 */
function levenshteinDistance(str1, str2) {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}



/**
 * Nettoie le cache (à appeler périodiquement)
 */
export function cleanCache() {
  const now = Date.now();
  for (const [key, value] of cache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      cache.delete(key);
    }
  }
}

// Nettoyage automatique du cache toutes les 10 minutes
setInterval(cleanCache, 10 * 60 * 1000);

/**
 * Récupère les articles d'une recherche Google News
 * @param {string} query - Terme de recherche
 * @param {Object} options - Options (language, country, etc.)
 * @returns {Promise<Array<Object>>} Articles
 */
export async function getSearchArticles(query, options = {}) {
  const url = getSearchRSS(query, options);
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(20000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const xmlData = await response.text();
    const result = await parseStringPromise(xmlData, { explicitArray: false, trim: true });
    let articles = [];
    if (result.rss && result.rss.channel && result.rss.channel.item) {
      const items = Array.isArray(result.rss.channel.item) ? result.rss.channel.item : [result.rss.channel.item];
      articles = items.map(item => ({
        id: (item.guid && typeof item.guid === 'object' ? item.guid._ : item.guid) || item.link || randomUUID(),
        title: item.title || 'Sans titre',
        link: item.link || '',
        pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
        content: item.description || '',
        sourceName: (item.source && typeof item.source === 'object' ? (item.source['#text'] || item.source.$text || '') : item.source) || 'Google News',
        sourceUrl: (item.source && typeof item.source === 'object' ? (item.source['@_url'] || item.source.url || '') : '') || '',
        image: null, // Ajout du champ image
      }));
    }
    return articles;
  } catch (error) {
    console.error(`Error fetching Google News search for ${query}:`, error);
    return [];
  }
}





/**
 * Génère l'URL RSS pour un site spécifique sur Google News
 * @param {string} site - Nom du site (ex: 'lemonde.fr')
 * @param {string} language - Code de langue (par défaut: 'fr')
 * @param {string} country - Code pays (par défaut: 'FR')
 * @returns {string} URL RSS
 */
export function getSiteRSS(site, language = 'fr', country = 'FR') {
  const encodedSite = encodeURIComponent(`site:${site}`);
  return `https://news.google.com/rss/search?q=${encodedSite}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * Génère l'URL RSS pour une localisation spécifique sur Google News
 * @param {string} location - Nom de la localisation (ex: 'Paris')
 * @param {string} language - Code de langue (par défaut: 'fr')
 * @param {string} country - Code pays (par défaut: 'FR')
 * @returns {string} URL RSS
 */
export function getLocationRSS(location, language = 'fr', country = 'FR') {
  const encodedLocation = encodeURIComponent(location);
  return `https://news.google.com/rss/search?q=location:${encodedLocation}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * Récupère les articles d'un site spécifique avec des mots-clés
 * @param {string} domain - Domaine du site (ex: 'lemonde.fr')
 * @param {string} keywords - Mots-clés de recherche
 * @param {Object} options - Options (language, country, etc.)
 * @param {string} feedId - ID du feed
 * @param {string} feedTitle - Titre du feed
 * @returns {Promise<Array<Object>>} Articles
 */
export async function fetchArticlesBySite(domain, keywords, options = {}, feedId = null, feedTitle = null) {
  const { language = 'fr', country = 'FR' } = options;

  const query = `${keywords} site:${domain}`;
  const articles = await ingestGoogleNews(query, { language, country });

  return articles.map(article => {
    const resolvedSourceName = resolveSourceNameFromArticle(article, feedTitle || extractSourceFromUrl(article.link));
    const resolvedDate = resolveArticleDateValue(article);

    return {
      ...article,
      feedId: feedId || article.feedId,
      sourceName: resolvedSourceName,
      pubDate: article.pubDate || resolvedDate,
      publishedDate: article.publishedDate || resolvedDate,
      isoDate: article.isoDate || resolvedDate
    };
  });
}

/**
 * RAccupA"re les articles pour une requA�te spAccifique
 * @param {string} query - RequA�te de recherche
 * @param {Object} options - Options (language, country, etc.)
 * @param {string} feedId - ID du feed
 * @param {string} feedTitle - Titre du feed
 * @returns {Promise<Array<Object>>} Articles
 */
export async function fetchArticlesByQuery(query, options = {}, feedId = null, feedTitle = null) {
  const { language = 'fr', country = 'FR' } = options;

  const articles = await ingestGoogleNews(query, { language, country });

  return articles.map(article => {
    const resolvedSourceName = resolveSourceNameFromArticle(article, feedTitle || 'Google News');
    const resolvedDate = resolveArticleDateValue(article);

    return {
      ...article,
      feedId: feedId || article.feedId,
      sourceName: resolvedSourceName,
      pubDate: article.pubDate || resolvedDate,
      publishedDate: article.publishedDate || resolvedDate,
      isoDate: article.isoDate || resolvedDate
    };
  });
}
