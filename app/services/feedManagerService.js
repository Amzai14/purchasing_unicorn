'use client';

// app/services/feedManagerService.js
import { fetchRSSFeed } from './rssService.js';
import { fetchGoogleNewsArticles } from './googleNewsService.js';

// ClÃ© de stockage local pour les feeds
const FEEDS_STORAGE_KEY = 'achatnews_feeds';

// Store global pour les feeds cÃ´tÃ© serveur
let serverFeedsStore = null;

const coerceToKeywordArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item.length > 0);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }
  if (value instanceof Set) {
    return Array.from(value)
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item.length > 0);
  }
  return [];
};


const coerceToUrlArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item.length > 0);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }
  if (value instanceof Set) {
    return Array.from(value)
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item.length > 0);
  }
  return [];
};

const keywordSignature = (value) =>
  coerceToKeywordArray(value)
    .map((item) => item.toLowerCase())
    .sort()
    .join(',');

// Classe Feed simplifiÃ©e pour le client
class Feed {
  constructor(data) {
    this.id = data.id || data._id || Math.random().toString(36).substr(2, 9);
    this.title = data.title || '';
    const resolvedUrls = coerceToUrlArray(data.urls);
    const urls = resolvedUrls.length > 0 ? resolvedUrls : coerceToUrlArray(data.url);
    this.urls = urls;
    this.sourceType = data.sourceType || (this.urls.length > 0 ? 'rss' : 'google-news');
    this.url = this.urls[0] || (typeof data.url === 'string' ? data.url : '');
    this.domain = data.domain || '';
    const includeSource = data.includeKeywords ?? data.keywords ?? (data.query && data.query.include);
    const excludeSource = data.excludeKeywords ?? data.excludeWords ?? (data.query && data.query.exclude);
    this.includeKeywords = coerceToKeywordArray(includeSource);
    this.excludeKeywords = coerceToKeywordArray(excludeSource);
    this.excludeWords = typeof data.excludeWords === 'string'
      ? data.excludeWords
      : Array.isArray(data.excludeWords)
        ? data.excludeWords.join(', ')
        : (this.excludeKeywords.length > 0 ? this.excludeKeywords.join(', ') : '');
    this.category = data.category || '';
    this.user = data.user || null;
    this.isActive = data.isActive !== undefined ? data.isActive : true;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.language = data.language || 'fr';
    this.country = data.country || 'FR';
    this.familleAchat = data.familleAchat || '';
    this.intitle = data.intitle || '';
    this.exactPhrase = data.exactPhrase || '';
    this.website = data.website || '';
    this.dateFilter = data.dateFilter || '';
    this.sourceMode = data.sourceMode || this.sourceType;
    if (typeof data.query === 'string') {
      this.query = data.query;
    } else {
      this.query = {
        ...(data.query && typeof data.query === 'object' ? data.query : {}),
        include: [...this.includeKeywords],
        exclude: [...this.excludeKeywords]
      };
    }
  }

  static fromJSON(data) {
    return new Feed(data);
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      sourceType: this.sourceType,
      urls: [...this.urls],
      url: this.urls.length > 0 ? this.urls[0] : (this.url || ''),
      domain: this.domain,
      includeKeywords: [...this.includeKeywords],
      excludeKeywords: [...this.excludeKeywords],
      excludeWords: this.excludeWords || '',
      category: this.category,
      user: this.user,
      isActive: this.isActive,
      createdAt: this.createdAt,
      language: this.language,
      country: this.country,
      familleAchat: this.familleAchat,
      intitle: this.intitle,
      exactPhrase: this.exactPhrase || '',
      website: this.website || '',
      dateFilter: this.dateFilter || '',
      sourceMode: this.sourceMode || this.sourceType,
      query: typeof this.query === 'string'
        ? this.query
        : {
            ...(this.query && typeof this.query === 'object' ? this.query : {}),
            include: [...(this.query?.include ?? this.includeKeywords)],
            exclude: [...(this.query?.exclude ?? this.excludeKeywords)]
          }
    };
  }
}

/**
 * RÃ©cupÃ¨re tous les feeds enregistrÃ©s
 * @returns {Promise<Feed[]>} Liste des feeds
 */
export async function getAllFeeds() {
  // Fonction utilitaire pour valider un feed
  const validateFeed = (feed) => {
    if (!feed || typeof feed !== 'object') return false;
    if (!feed.title || typeof feed.title !== 'string') return false;
    if (!feed.id || typeof feed.id !== 'string') return false;
    if (!feed.sourceType || typeof feed.sourceType !== 'string') return false;
    return true;
  };

  // CÃ´tÃ© client : utiliser localStorage
  if (typeof window !== 'undefined') {
    const storedFeeds = localStorage.getItem(FEEDS_STORAGE_KEY);
    if (storedFeeds) {
      try {
        const feedsData = JSON.parse(storedFeeds);
        const validFeeds = feedsData
          .map(feed => Feed.fromJSON(feed))
          .filter(feed => {
            const isValid = validateFeed(feed);
            if (!isValid) {
              console.warn('Feed invalide ignorÃ©:', feed);
            }
            return isValid;
          });
        return validFeeds;
      } catch (error) {
        console.error('Erreur lors de la rÃ©cupÃ©ration des feeds:', error);
      }
    }
    return [];
  }
  
  // CÃ´tÃ© serveur : utiliser le store global ou crÃ©er des feeds par dÃ©faut
  if (serverFeedsStore === null) {
    console.log('[getAllFeeds] Initialisation des feeds par dÃ©faut cÃ´tÃ© serveur');
    serverFeedsStore = [
      {
        id: 'ar-feed',
        title: 'ar',
        sourceType: 'google-news',
        url: '',
        includeKeywords: ['ar'],
        excludeKeywords: [],
        isActive: true,
        language: 'fr',
        country: 'FR'
      },
      {
        id: 'concentrix-feed',
        title: 'concentrix',
        sourceType: 'google-news',
        url: '',
        includeKeywords: ['concentrix'],
        excludeKeywords: [],
        isActive: true,
        language: 'fr',
        country: 'FR'
      },
      {
        id: 'rss-feed',
        title: 'feed rss',
        sourceType: 'rss',
        url: 'https://www.decision-achats.fr/rss/actualites.xml',
        includeKeywords: [],
        excludeKeywords: [],
        isActive: true
      }
    ];
    console.log('[getAllFeeds] Feeds par dÃ©faut crÃ©Ã©s:', serverFeedsStore.length);
  }
  
  const validServerFeeds = serverFeedsStore
    .map(feed => Feed.fromJSON(feed))
    .filter(feed => {
      const isValid = validateFeed(feed);
      if (!isValid) {
        console.warn('Feed serveur invalide ignorÃ©:', feed);
      }
      return isValid;
    });
  
  console.log('[getAllFeeds] Feeds serveur validÃ©s:', validServerFeeds.length);
  return validServerFeeds;
}

/**
 * RÃ©cupÃ¨re un feed par son ID
 * @param {string} feedId - ID du feed Ã  rÃ©cupÃ©rer
 * @returns {Promise<Feed|null>} Le feed trouvÃ© ou null
 */
export async function getFeedById(feedId) {
  const feeds = await getAllFeeds();
  return feeds.find(feed => feed.id === feedId) || null;
}

/**
 * RÃ©cupÃ¨re les feeds d'une famille d'achat spÃ©cifique
 * @param {string} familleAchatId - ID de la famille d'achat
 * @returns {Promise<Feed[]>} Liste des feeds de la famille
 */
export async function getFeedsByFamilleAchat(familleAchatId) {
  const feeds = await getAllFeeds();
  return feeds.filter(feed => feed.familleAchat === familleAchatId);
}

/**
 * Ajoute un nouveau feed
 * @param {Feed|Object} feed - Le feed Ã  ajouter (objet simple ou instance Feed)
 * @returns {Promise<Feed>} Le feed ajoutÃ©
 */
export async function addFeed(feed) {
  const response = await fetch('/api/feeds', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(feed),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to create feed');
  }

  const data = await response.json();
  // Persist created feed id to avoid duplicate creations if user resubmits
  try {
    const created = data.feed || {};
    if (created.id || created._id) {
      const createdId = String(created.id || created._id);
      sessionStorage.setItem('lastCreatedFeedId', createdId);
    }
  } catch {}
  return data.feed;
}

/**
 * Supprime un feed
 * @param {string} feedId - ID du feed Ã  supprimer
 * @returns {Promise<boolean>} SuccÃ¨s de la suppression
 */
export async function deleteFeed(feedId) {
  console.log('[deleteFeed] DÃ©but de la suppression du feed:', feedId);
  const feeds = await getAllFeeds();
  console.log('[deleteFeed] Feeds existants avant suppression:', feeds.length);
  
  const filteredFeeds = feeds.filter(feed => feed.id !== feedId);
  console.log('[deleteFeed] Feeds aprÃ¨s filtrage:', filteredFeeds.length);
  
  if (filteredFeeds.length === feeds.length) {
    console.error('[deleteFeed] Aucun feed trouvÃ© avec l\'ID:', feedId);
    return false; // Aucun feed n'a Ã©tÃ© supprimÃ©
  }
  
  // Sauvegarder dans le localStorage
  if (typeof window !== 'undefined') {
    console.log('[deleteFeed] Sauvegarde dans localStorage');
    localStorage.setItem(FEEDS_STORAGE_KEY, JSON.stringify(filteredFeeds.map(f => f.toJSON())));
    console.log('[deleteFeed] Sauvegarde terminÃ©e');
  } else {
    console.log('[deleteFeed] CÃ´tÃ© serveur, pas de localStorage');
  }
  
  console.log('[deleteFeed] Feed supprimÃ© avec succÃ¨s:', feedId);
  return true;
}

/**
 * Met à jour un feed existant
 * @param {string} feedId - ID du feed à mettre à jour
 * @param {Object} updatedData - Données mises à jour
 * @returns {Promise<Feed>} Le feed mis à jour
 */
export async function updateFeed(feedId, updatedData = {}) {
  try {
    const response = await fetch(`/api/feeds/${feedId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updatedData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update feed');
    }

    const data = await response.json();
    return data.feed;
  } catch (error) {
    console.error('[updateFeed] Error:', error);
    throw error;
  }
}




