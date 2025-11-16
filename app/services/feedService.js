// Classes simplifié​es pour le client
class Article {
  constructor(data) {
    this.id = data.id || data._id || Math.random().toString(36).substr(2, 9);
    this.title = data.title || '';
    this.url = data.url || data.link || '';
    this.sourceName = data.sourceName || '';
    this.contentSnippet = data.contentSnippet || '';
    this.content = data.content || '';
    this.imageUrl = data.imageUrl || data.image || '';
    this.publishedDate = data.publishedDate || data.pubDate || new Date();
    this.feed = data.feed || null;
    this.readBy = data.readBy || [];
    this.bookmarkedBy = data.bookmarkedBy || [];
    this.createdAt = data.createdAt || new Date().toISOString();
    this.guid = data.guid || data.link || '';
  }
}

class Feed {
  constructor(data) {
    this.id = data.id || data._id || Math.random().toString(36).substr(2, 9);
    this.title = data.title || '';
    const initialUrls = Array.isArray(data.urls) ? data.urls : [];
    let sanitizedUrls = initialUrls
      .map(url => (typeof url === 'string' ? url.trim() : ''))
      .filter(url => url.length > 0);
    if (sanitizedUrls.length === 0 && typeof data.url === 'string' && data.url.trim()) {
      sanitizedUrls = [data.url.trim()];
    }
    this.urls = sanitizedUrls;
    this.sourceType = data.sourceType || (this.urls.length > 0 ? 'rss' : 'google-news');
    this.url = this.urls[0] || (typeof data.url === 'string' ? data.url.trim() : '');
    this.language = data.language || 'fr';
    this.includeKeywords = data.includeKeywords || '';
    this.excludeKeywords = data.excludeKeywords || '';
    this.exactPhrase = data.exactPhrase || '';
    this.excludeWords = data.excludeWords || '';
    this.website = data.website || '';
    this.intitle = data.intitle || '';
    this.dateFilter = data.dateFilter || '';
    this.sourceMode = data.sourceMode || this.sourceType;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }
}

// ============================================================================
// Stockage en mémoire (peut être remplacé par un backend / DB)
// ============================================================================
const FEEDS_STORAGE_KEY = 'feeds-data';

function loadFeeds() {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(FEEDS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(f => new Feed(f)) : [];
  } catch (err) {
    console.error('[feedService.loadFeeds] JSON.parse error', err);
    return [];
  }
}

function saveFeeds(feeds) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FEEDS_STORAGE_KEY, JSON.stringify(feeds));
  } catch (err) {
    console.error('[feedService.saveFeeds] localStorage error', err);
  }
}

// ============================================================================
// API du service
// ============================================================================
export function getAllFeeds() {
  return loadFeeds();
}

// Simple in-memory article aggregation for public sharing and digests
export async function getAllArticles() {
  try {
    const feeds = loadFeeds();
    const all = [];
    for (const feed of feeds) {
      const articles = await getArticlesForFeed(feed);
      all.push(...articles);
    }
    return all;
  } catch (err) {
    console.error('[feedService.getAllArticles] Error', err);
    return [];
  }
}

export async function addFeed(data) {
  const feeds = loadFeeds();
  const newFeed = new Feed(data);
  feeds.push(newFeed);
  saveFeeds(feeds);
  return newFeed;
}

export function updateFeed(id, updates) {
  const feeds = loadFeeds();
  const idx = feeds.findIndex(f => f.id === id);
  if (idx === -1) return null;
  feeds[idx] = new Feed({ ...feeds[idx], ...updates, updatedAt: new Date().toISOString() });
  saveFeeds(feeds);
  return feeds[idx];
}

export function deleteFeed(id) {
  const feeds = loadFeeds();
  const next = feeds.filter(f => f.id !== id);
  saveFeeds(next);
  return true;
}

// ============================================================================
// Récupération d'articles (Google News ou RSS) – logiques simplifiées
// ============================================================================
import { fetchGoogleNewsArticles } from './googleNewsService.js';
import { fetchRSSFeed } from './rssService.js';

export async function getArticlesForFeed(feed) {
  console.log('[getArticlesForFeed] ===== DÉBUT getArticlesForFeed =====');
  console.log('[getArticlesForFeed] Début de la récupération des articles pour le feed:', {
    id: feed.id,
    title: feed.title,
    sourceType: feed.sourceType || feed.sourceMode,
    includeKeywords: feed.includeKeywords,
    excludeKeywords: feed.excludeKeywords,
    urls: feed.urls,
    url: feed.url,
    query: feed.query
  });

  if (!feed) {
    console.log('[getArticlesForFeed] Aucun feed fourni');
    return [];
  }
  
  try {
    // Normaliser les mots-clés
    const includeKeywords = Array.isArray(feed.includeKeywords) 
      ? feed.includeKeywords 
      : (feed.includeKeywords ? feed.includeKeywords.split(',').map(k => k.trim()).filter(Boolean) : []);
    const excludeKeywords = Array.isArray(feed.excludeKeywords) 
      ? feed.excludeKeywords 
      : (feed.excludeKeywords ? feed.excludeKeywords.split(',').map(k => k.trim()).filter(Boolean) : []);
    
    console.log('[getArticlesForFeed] Mots-clés résolus:', {
      includeKeywords,
      excludeKeywords
    });

    let articles = [];

    // Déterminer le sourceType (sourceMode dans la DB) - normaliser les underscores en tirets
    const sourceType = (feed.sourceType || feed.sourceMode || '').replace(/_/g, '-');
    console.log('[getArticlesForFeed] SourceType déterminé:', sourceType);
    
    // Traitement selon le type de feed
    if (sourceType === 'google-news' || sourceType === 'hybrid') {
      console.log('[getArticlesForFeed] Récupération des articles Google News...');
      
      const intitleValue = feed.intitle || '';
      if (includeKeywords.length > 0 || feed.exactPhrase || intitleValue || feed.website) {
        const query = includeKeywords.join(' OR ');
        console.log(`[getArticlesForFeed] Requête Google News: "${query}"`);
        
        try {
          const feedForGoogleNews = {
            ...feed,
            includeKeywords,
            excludeKeywords,
            title: feed.title || 'Feed sans titre',
            exactPhrase: feed.exactPhrase || '',
            excludeWords: feed.excludeWords || '',
            website: feed.website || '',
            intitle: intitleValue,
            dateFilter: feed.dateFilter || ''
          };
          console.log('[getArticlesForFeed] Feed pour Google News:', feedForGoogleNews);
          console.log('[getArticlesForFeed] Filters:', { 
            exactPhrase: feedForGoogleNews.exactPhrase, 
            excludeWords: feedForGoogleNews.excludeWords, 
            website: feedForGoogleNews.website, 
            intitle: feedForGoogleNews.intitle, 
            dateFilter: feedForGoogleNews.dateFilter 
          });
          
          const googleArticles = await fetchGoogleNewsArticles(feedForGoogleNews);
          console.log(`[getArticlesForFeed] ${googleArticles.length} articles Google News récupérés`);
          if (googleArticles.length > 0) {
            console.log('[getArticlesForFeed] Premier article Google News:', googleArticles[0]);
          }
          articles = articles.concat(googleArticles);
        } catch (error) {
          console.error('[getArticlesForFeed] Erreur Google News:', error);
        }
      } else {
        console.warn('[getArticlesForFeed] Aucun critère de recherche Google News (mots-clés, phrase exacte, intitle, ou site web)');
      }
    }

    if (sourceType === 'rss' || sourceType === 'hybrid') {
      console.log('[getArticlesForFeed] Récupération des articles RSS...');
      
      const rssUrls = Array.isArray(feed.urls) && feed.urls.length > 0
        ? feed.urls
        : (feed.url ? [feed.url] : []);

      if (rssUrls.length > 0) {
        try {
          const rssResults = await Promise.allSettled(
            rssUrls.map(url => fetchRSSFeed(url, feed.id, feed.title))
          );
          
          rssResults
            .filter(p => p.status === 'fulfilled')
            .forEach(p => {
              console.log(`[getArticlesForFeed] ${p.value.length} articles RSS récupérés`);
              articles = articles.concat(p.value);
            });
        } catch (error) {
          console.error('[getArticlesForFeed] Erreur RSS:', error);
        }
      } else {
        console.warn('[getArticlesForFeed] Aucune URL RSS fournie');
      }
    }

    console.log(`[getArticlesForFeed] Total articles avant déduplication: ${articles.length}`);

    // Déduplication par URL
    const seen = new Set();
    const deduped = articles.filter(a => {
      if (!a.url && !a.link) return false;
      const url = a.url || a.link;
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    });

    console.log(`[getArticlesForFeed] Articles après déduplication: ${deduped.length}`);
    
    // Normaliser les champs d'excerpt et ajouter le feedId à tous les articles
    const articlesWithFeedId = deduped.map(article => {
      // Normaliser les champs d'excerpt: s'assurer que contentSnippet existe
      // en utilisant snippet, description, summary, ou content comme fallback
      const excerpt = article.contentSnippet || 
                      article.snippet || 
                      article.description || 
                      article.summary || 
                      (typeof article.content === 'string' ? article.content.substring(0, 300) : '') ||
                      '';
      
      return {
        ...article,
        feedId: article.feedId || feed.id,
        feed: article.feed || { id: feed.id, title: feed.title },
        // Normaliser contentSnippet pour garantir qu'il existe
        contentSnippet: excerpt,
        // Garder aussi les autres champs pour compatibilité
        snippet: article.snippet || excerpt,
        description: article.description || excerpt,
      };
    });
    
    console.log(`[getArticlesForFeed] Articles finaux retournés: ${articlesWithFeedId.length}`);
    console.log('[getArticlesForFeed] ===== FIN getArticlesForFeed =====');
    
    return articlesWithFeedId;
  } catch (error) {
    console.error('Erreur getArticlesForFeed:', error);
    return [];
  }
}

// ============================================================================
// Fonctions utilitaires pour ArticleList
// ============================================================================

export function resolveArticleSourceName(article, feed = null) {
  if (!article) return 'Source inconnue';
  
  // Priorité 1: sourceName direct
  if (article.sourceName && article.sourceName.trim()) {
    return article.sourceName.trim();
  }
  
  // Priorité 2: source object
  if (article.source) {
    if (typeof article.source === 'string') {
      const trimmedSource = article.source.trim();
      if (trimmedSource) {
        return trimmedSource;
      }
    } else if (typeof article.source === 'object') {
      const sourceCandidates = [
        article.source.name,
        article.source.title,
        article.source.label,
        article.source.text,
        article.source.value,
        article.source['#text'],
        article.source.$text
      ];
      
      for (const candidate of sourceCandidates) {
        if (typeof candidate === 'string' && candidate.trim()) {
          return candidate.trim();
        }
      }
    }
  }
  
  // Priorité 3: feed name
  if (feed && feed.title) {
    return feed.title;
  }
  
  // Priorité 4: extraire depuis l'URL
  if (article.url || article.link) {
    try {
      const url = new URL(article.url || article.link);
      return url.hostname.replace(/^www\./, '').charAt(0).toUpperCase() + url.hostname.slice(1);
    } catch (e) {
      // Ignore URL parsing errors
    }
  }
  
  return 'Source inconnue';
}

export function resolveArticleDateValue(article) {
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

export function normalizeDate(dateInput) {
  if (!dateInput) return null;
  
  // Si c'est déjà un objet Date
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  
  // Si c'est une string
  if (typeof dateInput === 'string') {
    const date = new Date(dateInput);
    if (!isNaN(date.getTime())) {
      return date;
    }
  }
  
  return null;
}

export function formatRelativeTime(dateInput) {
  const date = normalizeDate(dateInput);
  if (!date) {
    return 'Date inconnue';
  }
  
  const now = new Date();
  const seconds = Math.round((now - date) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);
  const weeks = Math.round(days / 7);
  const months = Math.round(days / 30.44);
  const years = Math.round(days / 365.25);

  if (seconds < 5) {
    return "à l'instant";
  }
  if (seconds < 60) {
    return `il y a ${seconds} secondes`;
  }
  if (minutes < 60) {
    return `il y a ${minutes} minute${minutes > 1 ? 's' : ''}`;
  }
  if (hours < 24) {
    return `il y a ${hours} heure${hours > 1 ? 's' : ''}`;
  }
  if (days < 7) {
    if (days === 1) return "hier";
    return `il y a ${days} jours`;
  }
  if (weeks < 5) {
    return `il y a ${weeks} semaine${weeks > 1 ? 's' : ''}`;
  }
  if (months < 12) {
    return `il y a ${months} mois`;
  }
  return `il y a ${years} an${years > 1 ? 's' : ''}`;
}
