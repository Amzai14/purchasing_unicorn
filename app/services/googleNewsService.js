// Service Google News robuste avec RSS officiel et cache
import { XMLParser } from 'fast-xml-parser';
import { randomUUID } from 'crypto';
import { buildGoogleQuery } from '../../utils/googleQueryBuilder.js';

/**
 * Extrait le nom de domaine depuis une URL pour l'utiliser comme source
 * @param {string} url - URL de l'article
 * @returns {string} Nom de domaine format+�
 */
function extractSourceFromUrl(url) {
  if (!url) return 'Source inconnue';
  
  try {
    const urlObj = new URL(url);
    let hostname = urlObj.hostname;
    
    // Supprimer le 'www.' si pr+�sent
    hostname = hostname.replace(/^www\./i, '');
    
    // Capitaliser la premi+�re lettre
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



function resolveSourceMetadata(article, fallback = '') {
  const fallbackTrimmed = toTrimmedString(fallback) || 'Google News';
  const sourceName = resolveSourceNameFromArticle(article, fallbackTrimmed) || fallbackTrimmed;

  let sourceUrl = toTrimmedString(article.sourceUrl);

  if (!sourceUrl && article.source) {
    if (typeof article.source === 'string') {
      const sourceString = toTrimmedString(article.source);
      if (sourceString.startsWith('http')) {
        sourceUrl = sourceString;
      }
    } else if (typeof article.source === 'object' && article.source !== null) {
      const urlCandidates = [
        article.source.url,
        article.source.link,
        article.source.href,
        article.source.website,
        article.source.sourceUrl,
        article.source['@_url'],
        article.source['@_href'],
        article.source.value
      ];

      for (const candidate of urlCandidates) {
        const trimmedCandidate = toTrimmedString(candidate);
        if (trimmedCandidate && trimmedCandidate.startsWith('http')) {
          sourceUrl = trimmedCandidate;
          break;
        }
      }
    }
  }

  if (!sourceUrl) {
    const linkCandidate = toTrimmedString(article.link);
    if (linkCandidate) {
      sourceUrl = linkCandidate;
    }
  }

  return {
    sourceName,
    sourceUrl
  };
}

function resolveInternalApiBaseUrl() {
  const candidates = [
    process.env.INTERNAL_API_BASE_URL,
    process.env.API_BASE_URL,
    process.env.NEXT_PUBLIC_API_URL,
    process.env.NEXT_PUBLIC_BASE_URL,
    process.env.NEXTAUTH_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  ];

  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'string') {
      continue;
    }

    const trimmed = candidate.trim();
    if (!trimmed) {
      continue;
    }

    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    return normalized.replace(/\/$/, '');
  }

  const portCandidates = [
    process.env.PORT,
    process.env.NEXT_PUBLIC_PORT,
    process.env.NEXT_DEV_PORT
  ].filter(Boolean);

  for (const port of portCandidates) {
    const normalizedPort = port.toString().trim();
    if (!normalizedPort) {
      continue;
    }

    const hostCandidates = [
      process.env.HOST,
      process.env.NEXT_PUBLIC_HOST,
      'localhost',
      '127.0.0.1'
    ].filter(Boolean);

    for (const host of hostCandidates) {
      const trimmedHost = host.toString().trim();
      if (!trimmedHost) {
        continue;
      }

      return `http://${trimmedHost.replace(/\/$/, '')}:${normalizedPort}`;
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    return `http://localhost:${process.env.PORT || 3000}`;
  }

  return '';
}
// Cache en m+�moire simple (en production, utiliser Redis)
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Parser XML optimis+�
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: false, // Pr+�server les namespaces pour media:content
  isArray: name => name === 'item'
});

/**
 * Construit l'URL RSS officielle de Google News
 * @param {string} q - Requ+�te de recherche
 * @param {Object} options - Options de recherche
 * @returns {string} URL RSS
 */
export function buildSearchRSS(q, { language = 'fr', country = 'FR', dateFilter = '' } = {}) {
  let finalQuery = q;
  
  // Ajouter le filtre de date si sp+�cifi+� et pas d+�j+� pr+�sent dans la requ+�te
  if (dateFilter && !q.includes('when:')) {
    // Convertir les filtres de date en param+�tres Google News
    const dateParams = {
      '1d': 'when:1d',
      '1w': 'when:7d', 
      '1m': 'when:1m',
      '3m': 'when:3m',
      '1y': 'when:1y'
    };
    
    if (dateParams[dateFilter]) {
      // Ajouter le param+�tre de date +� la requ+�te
      finalQuery = `${q} ${dateParams[dateFilter]}`;
    }
  }
  
  // Construire les param+�tres pour le proxy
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
 * Ing+�re les actualit+�s depuis Google News RSS
 * @param {string} fullQuery - Requ+�te de recherche compl+�te construite c+�t+� client
 * @param {Object} options - Options de recherche
 * @returns {Promise<Array>} Articles trouv+�s
 */
export async function ingestGoogleNews(fullQuery, options = {}) {
  const { language = 'fr', country = 'FR', dateFilter = '' } = options;
  
  // Utiliser la requ+�te telle quelle, sans reconstruction
  const url = buildSearchRSS(fullQuery, { language, country, dateFilter });
  const cacheKey = `gn:${fullQuery}:${language}:${country}:${dateFilter}`;
  
  // V+�rifier le cache
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log(`Cache hit pour: ${fullQuery}`);
    return cached.data;
  }
  
  try {
    console.log(`R+�cup+�ration Google News pour: ${fullQuery}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AchatNews/1.0; +https://achatnews.com)'
      },
      signal: AbortSignal.timeout(10000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const xml = await response.text();
    const json = parser.parse(xml);
    
    const items = json.rss?.channel?.item || [];
    console.log(`Nombre d'items bruts re+�us de Google News: ${items.length}`); // Ajout du log avant filtrage
    
    // Filtrage robuste des articles valides (temporairement assoupli pour d+�bogage)
    const filtered = items.filter(item => 
      item.link?.startsWith('http') &&
      // !item.link.includes('/topics/') && // Temporairement comment+�
      // !item.link.includes('google.com/search') && // Temporairement comment+�
      typeof item.pubDate === 'string' &&
      (item.source?.['#text'] || typeof item.source === 'string') && 
      item.title &&
      item.title.length > 10
    );
    console.log(`Nombre d'items apr+�s filtrage (assoupli): ${filtered.length}`); // Ajout du log apr+�s filtrage
    
    // Transformation en format standardis+�
    const articles = await Promise.all(filtered.map(async (item) => {
    // Utiliser item.source.url si disponible et valide, sinon fallback sur item.link
    // item.link semble +�tre l'URL de redirection de Google News, pas l'URL finale de l'article.
    // item.source.url (ou item.sourceUrl) devrait contenir l'URL de l'article original.
    let actualArticleUrl = item.source && item.source.url ? item.source.url : item.link;
    if (!actualArticleUrl || typeof actualArticleUrl !== 'string' || !actualArticleUrl.startsWith('http')) {
        // Fallback si source.url n'est pas une URL valide, on essaie item.guid si c'est une URL
        if (item.guid && typeof item.guid === 'string' && item.guid.startsWith('http')) {
            actualArticleUrl = item.guid;
        } else {
            // En dernier recours, si item.link est aussi mauvais, on met une cha+�ne pour +�viter les erreurs
            // mais cela sera probablement d+�dupliqu+� si plusieurs articles ont ce probl+�me.
            actualArticleUrl = item.link || `invalid_url_${item.title ? item.title.replace(/\s+/g, '_') : new Date().getTime()}`;
            console.warn(`[ingestGoogleNews] URL de l'article non trouv+�e ou invalide pour '${item.title}'. Utilisation de fallback: ${actualArticleUrl}`);
        }
    }

    console.log(`[ingestGoogleNews] Transformation: actualArticleUrl = ${actualArticleUrl}, item.title = ${item.title}, original item.link = ${item.link}`);
    // Extraire sourceName et sourceUrl depuis l'objet source
    const sourceNode = item.source || {};
    const sourceName = (typeof sourceNode === 'object' ? (sourceNode['#text'] || sourceNode.$text || '') : sourceNode) || 'Google News';
    // CRITIQUE: Décoder le token Google News pour obtenir la VRAIE URL de l'article
    // item.source.url est souvent juste la homepage, pas l'URL de l'article
    let sourceUrl = '';
    if (item.link && item.link.includes('news.google.com')) {
      try {
        const { decodeGoogleNewsUrl } = await import('./articleScrapingService');
        const decoded = decodeGoogleNewsUrl(item.link);
        if (decoded && !decoded.includes('news.google.com')) {
          try {
            const urlObj = new URL(decoded);
            const isHomepage = urlObj.pathname === '/' || urlObj.pathname === '';
            if (!isHomepage) {
              sourceUrl = decoded;
              console.log(`[ingestGoogleNews] ✓ Decoded to real article URL: ${decoded}`);
            }
          } catch (e) {
            sourceUrl = decoded;
          }
        }
      } catch (error) {
        console.warn(`[ingestGoogleNews] Error decoding:`, error.message);
      }
    }
    // Fallback sur sourceNode si décodage échoué
    if (!sourceUrl) {
      const sourceUrlFromNode = (typeof sourceNode === 'object' ? (sourceNode['@_url'] || sourceNode.url || '') : '') || '';
      if (sourceUrlFromNode) {
        try {
          const urlObj = new URL(sourceUrlFromNode);
          const isHomepage = urlObj.pathname === '/' || urlObj.pathname === '';
          if (!isHomepage) {
            sourceUrl = sourceUrlFromNode;
          } else {
            sourceUrl = actualArticleUrl; // Use actualArticleUrl as fallback
          }
        } catch (e) {
          sourceUrl = sourceUrlFromNode;
        }
      } else {
        sourceUrl = actualArticleUrl;
      }
    }
    
    return {
      id: item.guid || actualArticleUrl, // Utiliser guid ou actualArticleUrl comme id
      title: toTrimmedString(item.title) || 'Sans titre',
      link: actualArticleUrl, // C'est L'URL +� utiliser pour la d+�duplication
      googleNewsLink: item.link, // On garde l'URL de Google News au cas o+�
      pubDate: item.isoDate || item.pubDate,
      contentSnippet: toTrimmedString(item.contentSnippet || item.content || item.description || item.snippet || ''),
      snippet: toTrimmedString(item.contentSnippet || item.content || item.description || item.snippet || ''),
      description: toTrimmedString(item.contentSnippet || item.content || item.description || item.snippet || ''),
      content: toTrimmedString(item.contentSnippet || item.content || item.description || item.snippet || ''),
      sourceName: toTrimmedString(sourceName) || 'Google News',
      url: actualArticleUrl,
      isoDate: item.isoDate || item.pubDate,
      sourceUrl: sourceUrl || actualArticleUrl, // URL réelle de l'article (PAS homepage)
      // ... autres champs si n+�cessaire
    };
    }));
    
    const sorted = articles.sort((a, b) => {
      const dateA = a.pubDate ? new Date(a.pubDate) : new Date(0);
      const dateB = b.pubDate ? new Date(b.pubDate) : new Date(0);
      return dateB - dateA;
    });
    
    // D+�duplication par URL et titre similaire
    const deduplicated = deduplicateArticles(sorted);
    
    // Mise en cache
    cache.set(cacheKey, {
      data: deduplicated,
      timestamp: Date.now()
    });
    
    console.log(`R+�cup+�r+� ${deduplicated.length} articles uniques pour: ${fullQuery}`);
    return deduplicated;
    
  } catch (error) {
    console.error(`Erreur Google News pour "${fullQuery}" avec l'URL "${url}":`, error.message, error.stack);
    
    // Retourner le cache expir+� si disponible
    if (cached) {
      console.log('Utilisation du cache expir+� en fallback');
      return cached.data;
    }
    
    // Essayer de r+�cup+�rer des articles r+�els via d'autres m+�thodes
    console.log(`[ingestGoogleNews] Tentative de r+�cup+�ration d'articles r+�els pour "${fullQuery}"`);
    try {
      const realArticles = await getRealGoogleNewsArticles(fullQuery);
      if (realArticles.length > 0) {
        console.log(`[ingestGoogleNews] ${realArticles.length} articles r+�els r+�cup+�r+�s`);
        return realArticles;
      }
    } catch (realError) {
      console.error(`[ingestGoogleNews] Erreur lors de la r+�cup+�ration d'articles r+�els:`, realError.message);
    }
    
    // En cas d'+�chec, retourner un tableau vide
    console.log(`[ingestGoogleNews] Aucun article trouv+� pour "${fullQuery}"`);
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

  let includeKeywords = '';
  if (feed.query && Array.isArray(feed.query.include) && feed.query.include.length > 0) {
    includeKeywords = feed.query.include.join(' ');
  } else if (Array.isArray(feed.includeKeywords) && feed.includeKeywords.length > 0) {
    includeKeywords = feed.includeKeywords.join(' ');
  } else if (typeof feed.includeKeywords === 'string') {
    includeKeywords = feed.includeKeywords;
  }

  const queryKeywords = includeKeywords || feed.title;
  if (!queryKeywords || queryKeywords.trim() === '') {
    console.error('Google News fetch: Impossible de d�terminer les mots-cl�s de recherche.');
    return [];
  }

  const fullQuery = buildGoogleQuery({
    keywords: queryKeywords,
    exactPhrase: feed.exactPhrase || '',
    excludeWords: feed.excludeWords || '',
    website: feed.website || '',
    intitle: feed.intitle || ''
  });

  console.log('Constructed Google News query:', fullQuery);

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
    const isServer = typeof window === 'undefined';
    const apiPath = `/api/rss?url=${encodeURIComponent(googleNewsUrl)}&feedId=${encodeURIComponent(feed.id || 'google-news')}`;
    let apiUrl = apiPath;
    let serverBaseUrl = '';
    let articles = null;

    if (isServer) {
      serverBaseUrl = resolveInternalApiBaseUrl();
      if (serverBaseUrl) {
        const normalizedBase = serverBaseUrl.replace(/\/$/, '');
        apiUrl = `${normalizedBase}${apiPath}`;
        console.log(`[fetchGoogleNewsArticles] Server base URL resolved: ${normalizedBase}`);
      } else {
        console.warn('[fetchGoogleNewsArticles] Unable to resolve internal API base URL on the server.');
        apiUrl = null;
      }
    }

    console.log('[fetchGoogleNewsArticles] Environment check:', {
      isServer,
      serverBaseUrl,
      NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      VERCEL_URL: process.env.VERCEL_URL
    });

    if (apiUrl) {
      try {
        console.log(`Using internal API: ${apiUrl}`);
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          },
          signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const responseData = await response.json();
        if (Array.isArray(responseData)) {
          console.log('[fetchGoogleNewsArticles] Received', responseData.length, 'articles from API');
          articles = responseData;
        } else {
          console.error('Invalid response format from internal API:', responseData);
        }
      } catch (internalError) {
        console.error('[fetchGoogleNewsArticles] Internal API fetch failed:', internalError);
      }
    } else {
      console.warn('[fetchGoogleNewsArticles] Skipping internal API fetch because no base URL could be resolved.');
    }

    if (!Array.isArray(articles) || articles.length === 0) {
      try {
        console.log('[fetchGoogleNewsArticles] Falling back to direct Google News ingestion');
        articles = await ingestGoogleNews(fullQuery, { language, country, dateFilter });
      } catch (fallbackError) {
        console.error('[fetchGoogleNewsArticles] Fallback ingestGoogleNews failed:', fallbackError);
        return [];
      }
    }

    if (!Array.isArray(articles)) {
      return [];
    }

    const formattedArticles = articles.map(item => {
      const { sourceName, sourceUrl } = resolveSourceMetadata(item, 'Google News');
      return {
        id: item.id || item.link || randomUUID(),
        title: item.title || 'Sans titre',
        link: item.link || '',
        pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
        content: item.contentSnippet || item.content || '',
        sourceName,
        sourceUrl,
        feedId: feed.id,
        hash: item.id || item.link,
        image: item.image || null
      };
    });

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

      if (error.message.includes('500') || error.message.includes('Network')) {
        console.log('Tentative de retry avec une URL simplifi�e via l\'API interne...');
        try {
          const simpleUrl = `https://news.google.com/rss?hl=${language}&gl=${country}`;
          const retryApiUrl = `/api/rss?url=${encodeURIComponent(simpleUrl)}&feedId=${encodeURIComponent(feed.id || 'google-news')}`;

          console.log(`Retry avec URL simplifi�e via API interne: ${retryApiUrl}`);

          const retryResponse = await fetch(retryApiUrl, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json'
            },
            signal: AbortSignal.timeout(10000)
          });

          if (!retryResponse.ok) {
            throw new Error(`HTTP ${retryResponse.status}: ${retryResponse.statusText}`);
          }

          const retryArticles = await retryResponse.json();

          if (Array.isArray(retryArticles)) {
            const formattedRetryArticles = retryArticles.map(item => {
              const { sourceName, sourceUrl } = resolveSourceMetadata(item, 'Google News');
              return {
                id: item.id || randomUUID(),
                title: item.title || 'Titre non disponible',
                link: item.link || '#',
                pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
                content: item.contentSnippet || item.content || '',
                sourceName,
                sourceUrl,
                feedId: feed.id,
                hash: item.id || item.link,
                image: item.image || null
              };
            });

            if (formattedRetryArticles.length > 0) {
              console.log(`[fetchGoogleNewsArticles] Retry r�ussi avec ${formattedRetryArticles.length} articles`);
              return formattedRetryArticles;
            }
          } else {
            console.error('Invalid response format from retry API:', retryArticles);
          }
        } catch (retryError) {
          console.error('Retry failed:', retryError);
        }
      }
    }

    try {
      console.log('[fetchGoogleNewsArticles] Dernier recours: ingestion directe (ingestGoogleNews)');
      const fallbackArticles = await ingestGoogleNews(fullQuery, { language, country, dateFilter });
      if (fallbackArticles.length > 0) {
        console.log(`[fetchGoogleNewsArticles] ${fallbackArticles.length} articles r�cup�r�s via ingestion directe`);
        return fallbackArticles;
      }
    } catch (finalError) {
      console.error('[fetchGoogleNewsArticles] Dernier recours �chou�:', finalError);
    }

    console.log('Aucun article trouv� - �chec de toutes les tentatives');
    return [];
  }
}

export function getSearchRSS(query, options = {}) {
  const { language = 'fr', country = 'FR' } = options;
  const encodedQuery = encodeURIComponent(query);
  return `https://news.google.com/rss/search?q=${encodedQuery}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * G+�n+�re l'URL RSS pour un sujet Google News
 * @param {string} topic - Identifiant du sujet (CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtWnlHZ0pGVXlnQVAB = Business)
 * @param {Object} options - Options (language, country, etc.)
 * @returns {string} URL RSS
 */
export function getTopicRSS(topic, options = {}) {
  const { language = 'fr', country = 'FR' } = options;
  return `https://news.google.com/rss/topics/${topic}?hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * R+�cup+�re les articles d'un sujet Google News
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
 * @param {string} text - Texte +� nettoyer
 * @returns {string} Texte nettoy+�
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
    .replace(/&[a-zA-Z0-9#]+;/g, '') // Autres entit+�s
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * D+�duplique les articles par URL et similarit+� de titre
 * @param {Array} articles - Articles +� d+�dupliquer
 * @returns {Array} Articles d+�dupliqu+�s
 */
function deduplicateArticles(articles) {
  const seen = new Set();
  const deduplicated = [];
  console.log(`[deduplicateArticles] D+�but de la d+�duplication avec ${articles.length} articles.`);

  for (const article of articles) {
    const urlKey = article.link;
    // Log de l'URL originale et du titre original de l'article courant
    console.log(`[deduplicateArticles] Article courant: URL='${urlKey}', Titre='${article.title}'`);

    const titleKey = article.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    console.log(`[deduplicateArticles] Cl+� de titre normalis+�e: '${titleKey}'`);

    // V+�rifier URL exacte
    if (seen.has(urlKey)) {
      console.log(`[deduplicateArticles] Doublon URL EXACTE trouv+�: '${urlKey}'. Article ignor+�.`);
      continue;
    }

    // V+�rifier titre similaire (80% de similarit+�)
    let isDuplicateByTitle = false;
    for (const existing of deduplicated) {
      const existingTitleKey = existing.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      const similarity = calculateSimilarity(titleKey, existingTitleKey);
      
      // Log de la comparaison de titres
      console.log(`[deduplicateArticles] Comparaison: '${titleKey}' (courant) vs '${existingTitleKey}' (existant) -> Similarit+�: ${similarity.toFixed(2)}`);

      if (similarity > 0.8) {
        console.log(`[deduplicateArticles] Doublon par TITRE SIMILAIRE trouv+� (Similarit+�: ${similarity.toFixed(2)}):`);
        console.log(`  - Courant: '${article.title}' (URL: ${urlKey})`);
        console.log(`  - Existant: '${existing.title}' (URL: ${existing.link})`);
        isDuplicateByTitle = true;
        break;
      }
    }

    if (!isDuplicateByTitle) {
      console.log(`[deduplicateArticles] Article ajout+� (pas de doublon trouv+�): URL='${urlKey}', Titre='${article.title}'`);
      seen.add(urlKey);
      deduplicated.push(article);
    } else {
      console.log(`[deduplicateArticles] Article ignor+� (doublon par titre): URL='${urlKey}', Titre='${article.title}'`);
    }
  }
  
  console.log(`[deduplicateArticles] Fin de la d+�duplication. ${deduplicated.length} articles uniques retenus.`);
  console.log(deduplicated.length);
  return deduplicated;
}



/**
 * Calcule la similarit+� entre deux cha+�nes
 * @param {string} str1 - Premi+�re cha+�ne
 * @param {string} str2 - Deuxi+�me cha+�ne
 * @returns {number} Score de similarit+� (0-1)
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
 * @param {string} str1 - Premi+�re cha+�ne
 * @param {string} str2 - Deuxi+�me cha+�ne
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
 * Nettoie le cache (+� appeler p+�riodiquement)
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
 * R+�cup+�re les articles d'une recherche Google News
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
 * G+�n+�re l'URL RSS pour un site sp+�cifique sur Google News
 * @param {string} site - Nom du site (ex: 'lemonde.fr')
 * @param {string} language - Code de langue (par d+�faut: 'fr')
 * @param {string} country - Code pays (par d+�faut: 'FR')
 * @returns {string} URL RSS
 */
export function getSiteRSS(site, language = 'fr', country = 'FR') {
  const encodedSite = encodeURIComponent(`site:${site}`);
  return `https://news.google.com/rss/search?q=${encodedSite}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * G+�n+�re l'URL RSS pour une localisation sp+�cifique sur Google News
 * @param {string} location - Nom de la localisation (ex: 'Paris')
 * @param {string} language - Code de langue (par d+�faut: 'fr')
 * @param {string} country - Code pays (par d+�faut: 'FR')
 * @returns {string} URL RSS
 */
export function getLocationRSS(location, language = 'fr', country = 'FR') {
  const encodedLocation = encodeURIComponent(location);
  return `https://news.google.com/rss/search?q=location:${encodedLocation}&hl=${language}&gl=${country}&ceid=${country}:${language}`;
}

/**
 * R+�cup+�re les articles d'un site sp+�cifique avec des mots-cl+�s
 * @param {string} domain - Domaine du site (ex: 'lemonde.fr')
 * @param {string} keywords - Mots-cl+�s de recherche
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
 * RAccupA"re les articles pour une requAn++te spAccifique
 * @param {string} query - RequAn++te de recherche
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
