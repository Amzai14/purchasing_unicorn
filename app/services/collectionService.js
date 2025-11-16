'use client';



import { normalizeArticleId } from '../utils/collectionHelpers';



// Service de collections cote client - utilise API-first avec localStorage comme cache

const COLLECTIONS_STORAGE_KEY = 'achatnews_collections';

const ARTICLES_STORAGE_KEY = 'achatnews_articles';



// Cache management constants

const CACHE_VERSION = '1.0';

const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes



// Messages d'erreur standardisees

const ERROR_MESSAGES = {

  COLLECTION_NOT_FOUND: 'Collection non trouvee',

  INVALID_COLLECTION_NAME: 'Le nom de la collection doit contenir entre 3 et 100 caracteres',

  COLLECTION_NAME_EXISTS: 'Une collection avec ce nom existe deja',

  ARTICLE_ALREADY_EXISTS: 'Cet article est deja dans la collection',

  INVALID_ARTICLE: 'Article invalide - impossible d\'extraire un identifiant',

  STORAGE_ERROR: 'Erreur lors de l\'acces au stockage local',

  QUOTA_EXCEEDED_MESSAGE: "Votre stockage local est plein. Certaines donnees peuvent ne pas etre sauvegardees localement, mais vos collections sont synchronisees avec le serveur."

};



// Custom Error for retryable operations

export class RetryableError extends Error {

  constructor(message, originalError) {

    super(message);

    this.name = 'RetryableError';

    this.retryable = true;

    this.originalError = originalError;

  }

}





// Quota error handling

let quotaExceeded = false;

export function isQuotaExceeded() {

  return quotaExceeded;

}

export function clearQuotaFlag() {

  quotaExceeded = false;

}



/**

 * Normalise une collection recuperee depuis l'API

 * @param {Object} rawCollection

 * @returns {Object|null}

 */

function normalizeCollection(rawCollection) {

  if (!rawCollection || typeof rawCollection !== 'object') {

    return null;

  }



  const collection = { ...rawCollection };



  const resolvedId = collection.id

    || (collection._id && typeof collection._id === 'object' && typeof collection._id.toString === 'function' && collection._id.toString())

    || (collection._id && collection._id.$oid)

    || (typeof collection._id === 'string' ? collection._id : undefined);



  if (resolvedId) {

    collection.id = resolvedId;

    if (!collection._id) {

      collection._id = resolvedId;

    }

  }



  if (!Array.isArray(collection.articles)) {

    collection.articles = Array.isArray(rawCollection.articles) ? rawCollection.articles : [];

  }



  return collection;

}



function normalizeCollections(collections) {

  if (!Array.isArray(collections)) {

    return [];

  }

  return collections

    .map(normalizeCollection)

    .filter(Boolean);

}



/**

 * Cache management utilities

 */

function getCacheKey(key) {

  return `${COLLECTIONS_STORAGE_KEY}_${CACHE_VERSION}_${key}`;

}



function getCachedData(key) {

  try {

    if (typeof window === 'undefined') return null;

    

    const cacheKey = getCacheKey(key);

    const cached = localStorage.getItem(cacheKey);

    if (!cached) return null;

    

    const data = JSON.parse(cached);

    const now = Date.now();

    

    // Check if cache is expired

    if (data.timestamp && (now - data.timestamp) > CACHE_EXPIRY_MS) {

      localStorage.removeItem(cacheKey);

      return null;

    }

    

    return data.value;

  } catch (error) {

    console.warn('Error reading from cache:', error);

    return null;

  }

}



function setCachedData(key, data) {

  try {

    if (typeof window === 'undefined') return;

    

    const cacheKey = getCacheKey(key);

    const cacheData = {

      value: data,

      timestamp: Date.now()

    };

    

    localStorage.setItem(cacheKey, JSON.stringify(cacheData));

    

    // Maintain legacy achatnews_collections key for backward compatibility

    if (key === 'all_collections') {

      localStorage.setItem(COLLECTIONS_STORAGE_KEY, JSON.stringify(data));

    }

  } catch (error) {

    if (error.name === 'QuotaExceededError') {

      console.warn('localStorage quota exceeded, continuing without cache');

      quotaExceeded = true;

      window.dispatchEvent(new CustomEvent('storage-quota-exceeded', { detail: { key } }));

    } else {

      console.warn('Error writing to cache:', error);

    }

  }

}

function removeCachedData(key) {
  try {
    if (typeof window === 'undefined') return;

    const cacheKey = getCacheKey(key);
    localStorage.removeItem(cacheKey);
  } catch (error) {
    console.warn('Error clearing cache key', key, error);
  }
}

function getCollaborationCacheKey(collectionId) {
  return `collection_${collectionId}_collaboration`;
}

function readCollaborationCache(collectionId) {
  return getCachedData(getCollaborationCacheKey(collectionId));
}

function writeCollaborationCache(collectionId, value) {
  setCachedData(getCollaborationCacheKey(collectionId), value);
}

function invalidateCollaborationCache(collectionId) {
  removeCachedData(getCollaborationCacheKey(collectionId));
}



function invalidateCache(key) {

  try {

    if (typeof window === 'undefined') return;

    

    if (key) {

      const cacheKey = getCacheKey(key);

      localStorage.removeItem(cacheKey);

      

      // Also remove legacy key if invalidating all_collections

      if (key === 'all_collections') {

        localStorage.removeItem(COLLECTIONS_STORAGE_KEY);

      }

    } else {

      // Remove all collection caches

      const keys = Object.keys(localStorage);

      keys.forEach(k => {

        if (k.startsWith(`${COLLECTIONS_STORAGE_KEY}_${CACHE_VERSION}_`)) {

          localStorage.removeItem(k);

        }

      });

      // Also remove legacy key

      localStorage.removeItem(COLLECTIONS_STORAGE_KEY);

    }

  } catch (error) {

    console.warn('Error invalidating cache:', error);

  }

}



function dispatchStorageEvent() {

  try {

    if (typeof window !== 'undefined') {

      window.dispatchEvent(new Event('collections-changed'));

    }

  } catch (error) {

    console.warn('Error dispatching storage event:', error);

  }

}



/**

 * Retry logic with exponential backoff

 */

async function fetchWithRetry(url, options = {}, maxRetries = 3) {

  const defaultOptions = {

    credentials: 'include',

    headers: {

      'Content-Type': 'application/json',

      ...options?.headers

    }

  };

  

  const fetchOptions = { ...defaultOptions, ...options };

  

  for (let attempt = 1; attempt <= maxRetries; attempt++) {

    try {

      const response = await fetch(url, fetchOptions);

      

      // Don't retry on client errors (4xx)

      if (response.status >= 400 && response.status < 500) {

        return response;

      }

      

      // Retry on server errors (5xx) or network errors

      if (response.status >= 500 || !response.ok) {

        if (attempt === maxRetries) {

          const errorBody = await response.text();

          throw new RetryableError(`API call failed after ${maxRetries} attempts with status ${response.status}`, { status: response.status, body: errorBody });

        }

        

        const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s

        console.warn(`API call failed (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`);

        await new Promise(resolve => setTimeout(resolve, delay));

        continue;

      }

      

      return response;

    } catch (error) {

      if (attempt === maxRetries) {

        throw new RetryableError(`Network error after ${maxRetries} attempts`, error);

      }

      

      const delay = Math.pow(2, attempt - 1) * 1000;

      console.warn(`Network error (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`, error);

      await new Promise(resolve => setTimeout(resolve, delay));

    }

  }

}



export async function createCollection(collectionData) {

  try {

    // Validation du nom

    if (!collectionData.name || typeof collectionData.name !== 'string') {

      throw new Error(ERROR_MESSAGES.INVALID_COLLECTION_NAME);

    }

    

    const trimmedName = collectionData.name.trim();

    if (trimmedName.length < 3 || trimmedName.length > 100) {

      throw new Error(ERROR_MESSAGES.INVALID_COLLECTION_NAME);

    }

    

    // Call API to create collection

    const response = await fetchWithRetry('/api/collections', {

      method: 'POST',

      body: JSON.stringify({

      name: trimmedName,

      description: collectionData.description || '',

      color: collectionData.color || '#' + Math.floor(Math.random() * 16777215).toString(16),

        icon: collectionData.icon || 'folder',

        category: collectionData.category || null

      })

    });

    

    const data = await response.json();

    

    if (!response.ok || !data.success) {

      throw new Error(data.error || 'Erreur lors de la creation de la collection');

    }



    const collection = normalizeCollection(data.collection);

    if (!collection || !collection.id) {

      throw new Error('La collection renvoyee par le serveur est invalide');

    }

    

    // Cache the new collection

    setCachedData(`collection_${collection.id}`, collection);

    // Invalidate all_collections cache to force refresh on collections page
    invalidateCache('all_collections');

    

    dispatchStorageEvent();

    

    return collection;

  } catch (error) {

    console.error('Erreur lors de la creation de la collection:', error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw error;

  }

}



export async function getCollectionById(id) {

  try {

    // Check cache first

    const cached = getCachedData(`collection_${id}`);

    if (cached) {

      return cached;

    }

    

    // Call API to fetch collection

    const response = await fetchWithRetry(`/api/collections/${id}`);

    const data = await response.json();

    

    if (!response.ok || !data.success) {

      if (response.status === 404) {

      throw new Error('Collection non trouvee');

      }

      throw new Error(data.error || 'Erreur lors de la recuperation de la collection');

    }

    

    const collection = normalizeCollection(data.collection);

    if (!collection || !collection.id) {

      throw new Error('Collection invalide renvoyee par le serveur');

    }

    

    // Cache the collection

    setCachedData(`collection_${collection.id}`, collection);

    

    return collection;

  } catch (error) {

    console.error('Error fetching collection by ID:', error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw error;

  }

}



export async function getCollectionsByUserId(userId) {

  try {

    // Appel API pour recuperer les collections de l'utilisateur

    const response = await fetch(`/api/collections/user/${userId}`);

    if (!response.ok) {

      throw new Error('Erreur lors de la recuperation des collections');

    }

    const data = await response.json();

    const rawCollections = Array.isArray(data) ? data : (data.collections || []);

    return normalizeCollections(rawCollections);

  } catch (error) {

    let newError = new Error(`Error fetching collections by user ID: ${error.message}`);

    if (isQuotaExceeded()) {

      newError.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw newError;

  }

}



export async function getAllCollections() {

  try {

    console.log('[CollectionService] getAllCollections called');

    

    // Check cache first

    const cached = getCachedData('all_collections');

    if (cached) {

      console.log('[CollectionService] Using cached collections:', cached);

      return cached;

    }

    

    console.log('[CollectionService] No cache, calling API...');

    // Call API to fetch collections

    const response = await fetchWithRetry('/api/collections');

    console.log('[CollectionService] API response status:', response.status);

    

    const data = await response.json();

    console.log('[CollectionService] API response data:', data);

    

    if (!response.ok || !data.success) {

      console.warn('[CollectionService] API failed, trying localStorage fallback...');

      // Fall back to localStorage if available

    if (typeof window !== 'undefined') {

      const storedCollections = localStorage.getItem(COLLECTIONS_STORAGE_KEY);

      if (storedCollections) {

          console.warn('API failed, falling back to localStorage');

        const parsed = JSON.parse(storedCollections);

        return normalizeCollections(parsed);

        }

      }

      throw new Error(data.error || 'Erreur lors de la recuperation des collections');

    }

    

    const collections = normalizeCollections(data.data || []);

    console.log('[CollectionService] Collections from API:', collections);

    

    // Cache the collections

    setCachedData('all_collections', collections);

    

    return collections;

    

  } catch (error) {

    console.error('[CollectionService] Error fetching all collections:', error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    // Last resort: return empty array

    return [];

  }

}



export async function updateCollection(id, updateData) {

  try {

    // Validation des donnees

    if (!updateData || typeof updateData !== 'object') {

      throw new Error('Donnees de mise a jour invalides');

    }

    

    // Validation du nom si fourni

    if (updateData.name) {

      const trimmedName = updateData.name.trim();

      if (trimmedName.length < 3 || trimmedName.length > 100) {

        throw new Error(ERROR_MESSAGES.INVALID_COLLECTION_NAME);

      }

    }

    

    // Call API to update collection

    const response = await fetchWithRetry(`/api/collections/${id}`, {

      method: 'PUT',

      body: JSON.stringify(updateData)

    });

    

    const data = await response.json();

    

    if (!response.ok || !data.success) {

      throw new Error(data.error || 'Erreur lors de la mise a jour de la collection');

    }

    

    const collection = normalizeCollection(data.collection);

    if (!collection || !collection.id) {

      throw new Error('Collection invalide renvoyee par le serveur');

    }

    

    // Update cache

    setCachedData(`collection_${collection.id}`, collection);

    

    dispatchStorageEvent();

    

    return collection;

  } catch (error) {

    console.error('Erreur lors de la mise a jour de la collection:', error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw error;

  }

}



export async function deleteCollection(id) {

  try {

    // Call API to delete collection

    const response = await fetchWithRetry(`/api/collections/${id}`, {

      method: 'DELETE'

    });

    

    const data = await response.json();

    

    if (!response.ok || !data.success) {

      throw new Error(data.error || 'Erreur lors de la suppression de la collection');

    }

    

    // Invalidate cache

    invalidateCache(`collection_${id}`);

    

    dispatchStorageEvent();

    

    return true;

  } catch (error) {

    console.error('Erreur lors de la suppression de la collection:', error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw error;

  }

}





export async function addArticleToCollection(collectionId, articleOrId) {

  try {

    console.log('[CollectionService] === DEBUT addArticleToCollection ===');

    console.log('[CollectionService] collectionId:', collectionId);

    console.log('[CollectionService] articleOrId:', articleOrId);

    

    const isObject = typeof articleOrId === 'object' && articleOrId !== null;

    console.log('[CollectionService] isObject:', isObject);

    

    const articleId = isObject ? normalizeArticleId(articleOrId) : articleOrId;

    console.log('[CollectionService] articleId extrait:', articleId);

    

    if (!articleId) {

      throw new Error(ERROR_MESSAGES.INVALID_ARTICLE);

    }



    // Prepare article data using helper

    let articleData;

    if (isObject) {

      try {

        // Import the helper function dynamically to avoid circular dependencies

        const { normalizeArticleForStorage } = await import('../utils/collectionHelpers');

        articleData = normalizeArticleForStorage(articleOrId);

        articleData.articleId = articleId; // Ensure articleId is set

      } catch (error) {

        console.error('[CollectionService] Erreur de normalisation:', error);

        throw new Error(`Impossible de normaliser l'article: ${error.message}`);

      }

    } else {

      articleData = { articleId };

    }



    console.log('[CollectionService] Article normalise:', articleData);



    // Call API to add article to collection

    const response = await fetchWithRetry(`/api/collections/${collectionId}/articles`, {

      method: 'POST',

      body: JSON.stringify({ article: articleData })

    });



    const data = await response.json();



    if (!response.ok || !data.success) {

      if (response.status === 409) {

        throw new Error('Cet article est deja dans la collection');

      }

      throw new Error(data.error || "Erreur lors de l'ajout de l'article a la collection");

    }



    const updatedCollection = normalizeCollection(data.collection);

    const cacheId = updatedCollection?.id || collectionId;



    // Update cache

    if (cacheId) {

      setCachedData(`collection_${cacheId}`, updatedCollection || data.collection);

    }

    // Invalidate all_collections cache to force refresh on collections page
    invalidateCache('all_collections');

    dispatchStorageEvent();



    console.log('[CollectionService] Article ajoute avec succes a la collection');

    return updatedCollection || true;

  } catch (error) {

    console.error("[CollectionService] Erreur lors de l'ajout a la collection:", error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw error;

  }

}



export async function removeArticleFromCollection(collectionId, articleOrId) {

  try {

    const isObject = typeof articleOrId === 'object' && articleOrId !== null;

    const articleId = isObject ? normalizeArticleId(articleOrId) : articleOrId;

    

    if (!articleId) {

      throw new Error(ERROR_MESSAGES.INVALID_ARTICLE);

    }

    

    // Call API to remove article from collection
    // URL-encode the articleId to handle cases where it's a URL (e.g., Google News articles)
    const encodedArticleId = encodeURIComponent(articleId);
    const response = await fetchWithRetry(`/api/collections/${collectionId}/articles/${encodedArticleId}`, {

      method: 'DELETE'

    });

    

    const data = await response.json();

    

    if (!response.ok || !data.success) {

      throw new Error(data.error || "Erreur lors de la suppression de l'article de la collection");

    }

    

    const updatedCollection = normalizeCollection(data.collection);

    const cacheId = updatedCollection?.id || collectionId;

    

    // Update cache

    if (cacheId) {

      setCachedData(`collection_${cacheId}`, updatedCollection || data.collection);

    }

    // Invalidate all_collections cache to force refresh on collections page
    invalidateCache('all_collections');

    dispatchStorageEvent();

    

    return updatedCollection || true;

  } catch (error) {

    console.error("Erreur lors de la suppression de l'article de la collection:", error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw error;

  }

}



export async function getArticlesInCollection(collectionId) {

  try {

    // Check cache first for the specific collection

    const cached = getCachedData(`collection_${collectionId}`);

    if (cached && Array.isArray(cached.articles)) {

      return cached.articles;

    }

    

    // Call API to fetch articles

    const response = await fetchWithRetry(`/api/collections/${collectionId}/articles`);

    const data = await response.json();

    

    if (!response.ok || !data.success) {

      // Fall back to localStorage if available

      if (typeof window !== 'undefined') {

        const collections = JSON.parse(localStorage.getItem(COLLECTIONS_STORAGE_KEY) || '[]');

        const collection = collections.find(c => c.id === collectionId || c._id === collectionId);

        if (collection && Array.isArray(collection.articles)) {

          console.warn('API failed, falling back to localStorage');

          return collection.articles;

        }

      }

      throw new Error(data.error || 'Erreur lors de la recuperation des articles');

    }

    

    const articles = data.articles || [];

    

    // Update cache for the collection

    const cachePayload = cached ? { ...cached, articles } : { articles };

    setCachedData(`collection_${collectionId}`, cachePayload);

    

    return articles;

  } catch (error) {

    console.error('Error fetching articles in collection:', error);

    if (isQuotaExceeded()) {

      error.message += ` ${ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE}`;

    }

    throw error;

  }

}



export function isArticleInCollection(collectionId, articleId) {

  try {

    if (typeof window === 'undefined') {

      return false;

    }

    

    // Check cache first

    const cached = getCachedData(`collection_${collectionId}`);

    if (cached && Array.isArray(cached.articles)) {

      const normalizedArticleId = normalizeArticleId(articleId);

      if (!normalizedArticleId) return false;

      

      return cached.articles.some(article => {

        const aId = normalizeArticleId(article);

        return String(aId) === String(normalizedArticleId);

      });

    }

    

    // Fall back to localStorage check

    const collections = JSON.parse(localStorage.getItem(COLLECTIONS_STORAGE_KEY) || '[]');

    const collection = collections.find(c => c.id === collectionId || c._id === collectionId);

    

    if (!collection || !collection.articles) {

      return false;

    }

    

    // Normaliser l'ID de l'article a verifier en utilisant extractArticleId

    // pour gerer les cas ou1 articleId est un objet complexe

    const normalizedArticleId = normalizeArticleId(articleId);

    

    if (!normalizedArticleId) {

      return false;

    }

    

    return collection.articles.some(article => {

      const aId = normalizeArticleId(article);

      return String(aId) === String(normalizedArticleId);

    });

  } catch (error) {

    console.error('Error checking if article is in collection:', error);

    if (isQuotaExceeded()) {

      console.warn(ERROR_MESSAGES.QUOTA_EXCEEDED_MESSAGE);

    }

    return false;

  }

}


// Track ongoing collaboration requests to prevent duplicate calls
const ongoingCollaborationRequests = new Map();

export async function fetchCollectionCollaboration(collectionId, options = {}) {
  if (!collectionId) {
    throw new Error('ID de collection requis');
  }

  const { forceRefresh = false } = options;

  // Check if there's already an ongoing request for this collection
  if (ongoingCollaborationRequests.has(collectionId)) {
    console.log(`[CollectionService] Request already in progress for collection ${collectionId}, waiting...`);
    return ongoingCollaborationRequests.get(collectionId);
  }

  if (forceRefresh) {
    invalidateCollaborationCache(collectionId);
  } else {
    const cached = readCollaborationCache(collectionId);
    if (cached) {
      return cached;
    }
  }

  // Create a promise for this request
  const requestPromise = (async () => {
    try {
      const response = await fetchWithRetry(`/api/collections/${collectionId}/collaboration`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        const detail = data?.details ? `: ${data.details}` : '';
        const errorMessage = (data.error || 'Erreur lors de la recuperation des informations de collaboration') + detail;
        
        // Don't cache 403 errors to prevent infinite retries
        if (response.status === 403) {
          console.warn(`[CollectionService] Access denied for collection ${collectionId}:`, {
            error: errorMessage,
            details: data.details
          });
          throw new Error('Accès non autorisé à cette collection');
        }
        
        throw new Error(errorMessage);
      }

      writeCollaborationCache(collectionId, data.data);
      return data.data;
    } catch (error) {
      throw new Error(error.message || 'Erreur lors de la recuperation des informations de collaboration');
    } finally {
      // Remove from ongoing requests when done
      ongoingCollaborationRequests.delete(collectionId);
    }
  })();

  // Store the promise to prevent duplicate requests
  ongoingCollaborationRequests.set(collectionId, requestPromise);

  return requestPromise;
}

export async function addCollectionComment(collectionId, message, metadata = {}) {
  if (!collectionId) {
    throw new Error('ID de collection requis');
  }

  const trimmed = typeof message === 'string' ? message.trim() : '';
  if (!trimmed) {
    throw new Error('Le commentaire ne peut pas etre vide');
  }

  try {
    const response = await fetchWithRetry(`/api/collections/${collectionId}/collaboration/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message: trimmed, metadata })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      const detail = data?.details ? `: ${data.details}` : '';
      throw new Error((data.error || "Erreur lors de l'ajout du commentaire") + detail);
    }

    const comment = {
      id: data.data.id,
      message: data.data.message,
      metadata: data.data.metadata || {},
      createdAt: data.data.createdAt,
      updatedAt: data.data.updatedAt,
      author: data.data.author,
    };
    const collaborationMeta = data.data.collaboration || {};

    const cached = readCollaborationCache(collectionId);
    if (cached) {
      const updated = {
        ...cached,
        comments: [...(cached.comments || []), comment],
        collaboration: {
          ...(cached.collaboration || {}),
          ...collaborationMeta,
        },
      };
      writeCollaborationCache(collectionId, updated);
    }

    return { comment, collaboration: collaborationMeta };
  } catch (error) {
    throw new Error(error.message || "Erreur lors de l'ajout du commentaire");
  }
}

export async function removeCollectionComment(collectionId, commentId) {
  if (!collectionId || !commentId) {
    throw new Error('Identifiants requis pour supprimer un commentaire');
  }

  const encodedId = encodeURIComponent(commentId);

  try {
    const response = await fetchWithRetry(`/api/collections/${collectionId}/collaboration/comments/${encodedId}`, {
      method: 'DELETE'
    });
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Erreur lors de la suppression du commentaire");
    }

    const cached = readCollaborationCache(collectionId);
    if (cached) {
      const updated = {
        ...cached,
        comments: (cached.comments || []).filter(comment => comment.id !== commentId),
        collaboration: {
          ...(cached.collaboration || {}),
          ...(data.data?.collaboration || {}),
        },
      };
      writeCollaborationCache(collectionId, updated);
    }

    return true;
  } catch (error) {
    throw new Error(error.message || "Erreur lors de la suppression du commentaire");
  }
}

export async function inviteCollectionCollaborator(collectionId, collaborator) {
  if (!collectionId) {
    throw new Error('ID de collection requis');
  }

  const email = collaborator?.email ? collaborator.email.trim().toLowerCase() : '';
  const permission = collaborator?.permission || 'view';

  if (!email) {
    throw new Error('Adresse email requise');
  }

  try {
    const response = await fetchWithRetry(`/api/collections/${collectionId}/collaboration/collaborators`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, permission })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      const detail = data?.details ? `: ${data.details}` : '';
      throw new Error((data.error || 'Erreur lors du partage de la collection') + detail);
    }

    const cached = readCollaborationCache(collectionId);
    if (cached) {
      const updated = {
        ...cached,
        sharing: {
          ...(cached.sharing || {}),
          ...(data.data.sharing || {}),
          collaborators: data.data.collaborators || [],
        },
      };
      writeCollaborationCache(collectionId, updated);
    }

    return data.data.collaborators;
  } catch (error) {
    throw new Error(error.message || 'Erreur lors du partage de la collection');
  }
}

export async function updateCollectionCollaboratorPermission(collectionId, collaboratorId, permission) {
  if (!collectionId || !collaboratorId) {
    throw new Error('Identifiants requis pour mettre a jour la permission');
  }

  try {
    const response = await fetchWithRetry(`/api/collections/${collectionId}/collaboration/collaborators/${collaboratorId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ permission })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      const detail = data?.details ? `: ${data.details}` : '';
      throw new Error((data.error || 'Erreur lors de la mise a jour des permissions') + detail);
    }

    const cached = readCollaborationCache(collectionId);
    if (cached) {
      const updated = {
        ...cached,
        sharing: {
          ...(cached.sharing || {}),
          collaborators: data.data.collaborators || [],
        },
      };
      writeCollaborationCache(collectionId, updated);
    }

    return data.data.collaborators;
  } catch (error) {
    throw new Error(error.message || 'Erreur lors de la mise a jour des permissions');
  }
}

export async function removeCollectionCollaborator(collectionId, collaboratorId) {
  if (!collectionId || !collaboratorId) {
    throw new Error('Identifiants requis pour retirer un collaborateur');
  }

  try {
    const response = await fetchWithRetry(`/api/collections/${collectionId}/collaboration/collaborators/${collaboratorId}`, {
      method: 'DELETE'
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      const detail = data?.details ? `: ${data.details}` : '';
      throw new Error((data.error || 'Erreur lors du retrait du collaborateur') + detail);
    }

    const cached = readCollaborationCache(collectionId);
    if (cached) {
      const updated = {
        ...cached,
        sharing: {
          ...(cached.sharing || {}),
          collaborators: data.data.collaborators || [],
        },
      };
      writeCollaborationCache(collectionId, updated);
    }

    return data.data.collaborators;
  } catch (error) {
    throw new Error(error.message || 'Erreur lors du retrait du collaborateur');
  }
}

export function clearCollectionCollaborationCache(collectionId) {
  if (!collectionId) {
    return;
  }
  invalidateCollaborationCache(collectionId);
}

/**
 * Update collection category
 * @param {string} collectionId - Collection ID
 * @param {string} categoryId - Category ID (null to remove from category)
 * @returns {Promise<Object>} Updated collection
 */
export async function updateCollectionCategory(collectionId, categoryId) {
  try {
    const response = await fetchWithRetry(`/api/collections/${collectionId}`, {
      method: 'PUT',
      body: JSON.stringify({
        category: categoryId
      })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Erreur lors de la mise à jour de la catégorie');
    }

    // Update cache
    const cached = readCollectionCache(collectionId);
    if (cached) {
      cached.category = data.collection.category;
      writeCollectionCache(collectionId, cached);
    }

    return data.collection;
  } catch (error) {
    throw new Error(error.message || 'Erreur lors de la mise à jour de la catégorie');
  }
}

// Export cache management function
export { invalidateCache };
