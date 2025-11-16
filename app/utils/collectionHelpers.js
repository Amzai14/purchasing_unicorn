/**
 * Utilitaires pour la gestion des collections et des articles
 * Fonctions helper pour normaliser, valider et traiter les données
 */

/**
 * Valide qu'un ID est valide (non vide, non null, non undefined)
 * @param {any} id - ID à valider
 * @returns {boolean} - True si l'ID est valide
 */
export function isValidId(id) {
  if (!id) return false;
  if (typeof id === 'object' && Object.keys(id).length === 0) return false;
  const stringId = String(id).trim();
  if (stringId === '' || stringId === 'undefined' || stringId === 'null') return false;
  return true;
}

/**
 * Normalise l'ID d'un article en gérant tous les cas possibles
 * @param {Object|string} articleOrId - Article ou ID à normaliser
 * @returns {string} - ID normalisé
 */
export function normalizeArticleId(articleOrId) {
  if (!articleOrId) {
    return null;
  }
  
  // Strategy 1: Handle primitives
  if (typeof articleOrId === 'string' || typeof articleOrId === 'number') {
    const id = String(articleOrId);
    if (isValidId(id)) {
      return id;
    }
  }
  
  // Strategy 2: Handle new article structure (id, url, snippet, publishedAt)
  if (articleOrId.id && typeof articleOrId.id === 'string') {
    if (isValidId(articleOrId.id)) {
      return String(articleOrId.id);
    }
  }
  
  // Strategy 3: Handle RSS XML attributes (@_href, @_url, etc.)
  const rssId = articleOrId.link?.['@_href'] || articleOrId.guid?.['@_href'] || articleOrId.id?.['@_href'];
  if (isValidId(rssId)) {
    return String(rssId);
  }
  
  // Strategy 4: Handle Google News guid objects
  if (articleOrId.guid && typeof articleOrId.guid === 'object') {
    const guidId = articleOrId.guid._ || articleOrId.guid['#text'] || articleOrId.guid.$text || articleOrId.guid.value;
    if (isValidId(guidId)) {
      return String(guidId);
    }
  }
  
  // Strategy 5: Handle bare identifier objects
  if (typeof articleOrId === 'object' && !articleOrId.id && !articleOrId._id) {
    const bareId = articleOrId['#text'] || articleOrId._ || articleOrId.$text || articleOrId.value;
    if (isValidId(bareId)) {
      return String(bareId);
    }
  }
  
  // Strategy 6: Handle complex id objects
  if (articleOrId.id && typeof articleOrId.id === 'object') {
    const complexId = articleOrId.id['#text'] || articleOrId.id._ || articleOrId.id.$text || articleOrId.id.value || articleOrId.id.id;
    if (isValidId(complexId)) {
      return String(complexId);
    }
  }
  
  // Strategy 7: Standard properties (including new structure)
  const standardId = articleOrId.id || articleOrId._id || articleOrId.guid || articleOrId.hash || articleOrId.url || articleOrId.link;
  if (isValidId(standardId)) {
    return String(standardId);
  }
  
  // Strategy 8: Generate hash as last resort
  if (articleOrId.title || articleOrId.link || articleOrId.url) {
    const hash = generateArticleHash(articleOrId);
    return hash;
  }
  
  // Strategy 9: Generate hash as deterministic fallback
  if (articleOrId.title || articleOrId.link || articleOrId.url) {
    const hash = generateArticleHash(articleOrId);
    console.warn('[normalizeArticleId] No valid ID found, using hash:', hash);
    return hash;
  }
  
  // Strategy 10: Throw error if no valid data for hash generation
  console.error('[normalizeArticleId] No valid ID or hashable data found');
  throw new Error('Impossible d\'extraire un identifiant valide de l\'article');
}

/**
 * Génère un hash simple pour un article basé sur titre + lien
 * @param {Object} article - Article avec title et link
 * @returns {string} - Hash généré
 */
export function generateArticleHash(article) {
  const title = article.title || '';
  const link = article.link || article.url || '';
  return `${title}-${link}`.toLowerCase().replace(/[^a-z0-9]/g, '-');
}

/**
 * Valide le nom d'une collection
 * @param {string} name - Nom à valider
 * @returns {Object} - { valid: boolean, error: string | null }
 */
export function validateCollectionName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: 'Le nom de la collection est requis' };
  }
  
  const trimmedName = name.trim();
  
  if (trimmedName.length === 0) {
    return { valid: false, error: 'Veuillez saisir un nom pour votre collection' };
  }
  
  if (trimmedName.length < 3) {
    return { valid: false, error: `Le nom doit contenir au moins 3 caractères (actuellement: ${trimmedName.length} caractères)` };
  }
  
  if (trimmedName.length > 100) {
    return { valid: false, error: `Le nom est trop long (${trimmedName.length}/100 caractères). Veuillez le raccourcir.` };
  }
  
  return { valid: true, error: null };
}

/**
 * Vérifie si un nom de collection est unique
 * @param {string} name - Nom à vérifier
 * @param {Array} collections - Liste des collections existantes
 * @returns {boolean} - True si unique
 */
export function isCollectionNameUnique(name, collections) {
  if (!name || !Array.isArray(collections)) {
    return false;
  }
  
  const trimmedName = name.trim().toLowerCase();
  return !collections.some(c => c.name.toLowerCase() === trimmedName);
}

/**
 * Extrait le nom de la source d'un article
 * @param {Object} article - Article
 * @returns {string} - Nom de la source
 */
function extractSourceName(article) {
  // Try direct sourceName
  if (article.sourceName && typeof article.sourceName === 'string') {
    return article.sourceName.trim();
  }
  
  // Try source object (Google News format)
  if (article.source) {
    if (typeof article.source === 'string') {
      return article.source.trim();
    }
    if (typeof article.source === 'object') {
      const sourceName = article.source['#text'] || 
                        article.source.$text || 
                        article.source.name || 
                        article.source.title;
      if (sourceName) return String(sourceName).trim();
    }
  }
  
  // Try extracting from URL
  const url = article.link || article.url || article.sourceUrl;
  if (url) {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.replace(/^www\./, '');
      return hostname.charAt(0).toUpperCase() + hostname.slice(1);
    } catch (e) {
      // Invalid URL, continue
    }
  }
  
  return 'Source inconnue';
}

/**
 * Extrait l'URL de l'image d'un article
 * @param {Object} article - Article
 * @returns {string} - URL de l'image
 */
function extractImageUrl(article) {
  // Try standard image fields
  const standardImage = article.image || article.imageUrl || article.thumbnail;
  if (standardImage && typeof standardImage === 'string') {
    return standardImage.trim();
  }
  
  // Try RSS enclosure
  if (article.enclosure?.url) {
    return article.enclosure.url.trim();
  }
  
  // Try Media RSS
  if (article['media:content']?.['@_url']) {
    return article['media:content']['@_url'].trim();
  }
  
  // Try media:thumbnail
  if (article['media:thumbnail']?.['@_url']) {
    return article['media:thumbnail']['@_url'].trim();
  }
  
  return '';
}

/**
 * Extrait le lien d'un article
 * @param {Object} article - Article
 * @returns {string} - Lien de l'article
 */
function extractLink(article) {
  // Try new article structure (url property)
  if (article.url && typeof article.url === 'string') {
    return article.url.trim();
  }
  
  // Try RSS XML attribute
  if (article.link?.['@_href']) {
    return article.link['@_href'].trim();
  }
  
  // Try standard link
  if (article.link && typeof article.link === 'string') {
    return article.link.trim();
  }
  
  // Try guid if it's a URL
  const guid = article.guid?.['#text'] || article.guid;
  if (guid && typeof guid === 'string' && guid.startsWith('http')) {
    return guid.trim();
  }
  
  return '';
}

/**
 * Extrait l'URL de la source d'un article
 * @param {Object} article - Article
 * @returns {string} - URL de la source
 */
function extractSourceUrl(article) {
  const source = article.source;
  if (source && source['@_url']) {
    return source['@_url'].trim();
  }
  return '';
}

/**
 * Extrait la date de publication d'un article
 * @param {Object} article - Article
 * @returns {string} - Date ISO
 */
function extractPubDate(article) {
  const candidates = [
    article.publishedAt,  // New article structure
    article.pubDate,
    article.publishedDate,
    article.isoDate,
    article.published,
    article.date,
    article['dc:date'],
    article.updated
  ];
  
  for (const candidate of candidates) {
    if (candidate) {
      try {
        const date = new Date(candidate);
        if (!isNaN(date.getTime())) {
          return date.toISOString();
        }
      } catch (e) {
        // Invalid date, continue
      }
    }
  }
  
  return new Date().toISOString();
}

/**
 * Vérifie si une description est juste une répétition du titre
 * @param {string} description - Description à vérifier
 * @param {string} title - Titre de l'article
 * @returns {boolean} - True si la description est juste le titre
 */
function isDescriptionJustTitle(description, title) {
  if (!description || !title) return false;
  const descLower = description.toLowerCase().trim();
  const titleLower = title.toLowerCase().trim();
  
  // Si la description est exactement le titre
  if (descLower === titleLower) return true;
  
  // Si la description contient principalement le titre (plus de 70% des mots significatifs)
  const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
  if (titleWords.length === 0) return false;
  const titleWordsInDesc = titleWords.filter(word => descLower.includes(word)).length;
  if (titleWords.length > 0 && (titleWordsInDesc / titleWords.length) > 0.7) return true;
  
  // Si la description est juste le titre avec la source (pattern: "Titre - Source")
  if (descLower.includes(titleLower) && descLower.length < titleLower.length + 50) {
    const remaining = descLower.replace(titleLower, '').trim();
    if (remaining.length < 30 && (remaining.startsWith('-') || remaining.startsWith('—'))) return true;
  }
  
  return false;
}

/**
 * Extrait la description d'un article
 * @param {Object} article - Article
 * @returns {string} - Description nettoyée
 */
function extractDescription(article) {
  // Extraire le titre pour la comparaison
  const articleTitle = article.title?.['#text'] || article.title || '';
  
  // Try XML text node
  let desc = '';
  if (article.description?.['#text']) {
    desc = cleanHtml(article.description['#text']);
  } else {
    // Try standard fields
    const rawDesc = article.description || 
                   article.content || 
                   article.contentSnippet || 
                   article.summary;
    
    if (rawDesc && typeof rawDesc === 'string') {
      desc = cleanHtml(rawDesc);
    }
  }
  
  // Si la description est juste une répétition du titre, retourner une chaîne vide
  if (desc && articleTitle && isDescriptionJustTitle(desc, articleTitle)) {
    return '';
  }
  
  return desc || '';
}

/**
 * Nettoie le HTML d'un texte
 * @param {string} text - Texte à nettoyer
 * @returns {string} - Texte nettoyé
 */
function cleanHtml(text) {
  if (!text) return '';
  return text.replace(/<[^>]*>/g, '').trim();
}

/**
 * Normalise un article pour le stockage
 * @param {Object} article - Article brut
 * @returns {Object} - Article normalisé
 */
export function normalizeArticleForStorage(article) {
  if (!article || typeof article !== 'object') {
    throw new Error('Article invalide');
  }
  
  const normalizedId = normalizeArticleId(article);
  if (!normalizedId) {
    throw new Error('Impossible d\'extraire un ID valide de l\'article');
  }
  
  return {
    id: normalizedId,
    title: article.title?.['#text'] || article.title || 'Titre non disponible',
    link: extractLink(article),
    sourceName: extractSourceName(article),
    sourceUrl: extractSourceUrl(article),
    imageUrl: extractImageUrl(article),
    pubDate: extractPubDate(article),
    description: extractDescription(article),
    content: article.content || article.snippet || extractDescription(article)
  };
}

/**
 * Valide un article
 * @param {Object} article - Article à valider
 * @returns {Object} - { valid: boolean, error: string | null }
 */
export function validateArticle(article) {
  if (!article || typeof article !== 'object') {
    return { valid: false, error: "Cet article ne peut pas être ajouté (données manquantes)" };
  }
  
  // Vérifier qu'au moins un identifiant valide existe
  const normalizedId = normalizeArticleId(article);
  if (!normalizedId || !isValidId(normalizedId)) {
    return { valid: false, error: "Impossible d'identifier cet article. Il pourrait provenir d'une source incompatible." };
  }
  
  // Vérifier qu'un titre existe et n'est pas vide
  // Handle both old RSS format and new article structure
  const title = article.title?.['#text'] || article.title;
  if (!title || String(title).trim().length === 0) {
    return { valid: false, error: "Cet article n'a pas de titre et ne peut pas être ajouté" };
  }
  
  // Vérifier optionnellement le lien si présent
  const link = extractLink(article);
  if (link && !(link.startsWith('http://') || link.startsWith('https://'))) {
    return { valid: false, error: "Le lien de cet article est invalide (doit commencer par http:// ou https://)" };
  }
  
  return { valid: true, error: null };
}

/**
 * Maps technical errors to user-friendly messages.
 * @param {Error} error - The error object
 * @returns {string} - A user-friendly error message
 */
export function getUserFriendlyErrorMessage(error) {
  const errorMap = {
    'Network request failed': 'Impossible de se connecter au serveur. Vérifiez votre connexion internet.',
    'Failed to fetch': 'Erreur de connexion. Veuillez réessayer.',
    'QuotaExceededError': 'Votre stockage local est plein. Les collections sont sauvegardées sur le serveur mais le cache local est désactivé.',
    '401': 'Votre session a expiré. Veuillez vous reconnecter.',
    '403': 'Vous n\'avez pas les permissions nécessaires pour cette action.',
    '404': 'Collection introuvable. Elle a peut-être été supprimée.',
    '409': 'Cet article est déjà dans la collection.',
    '500': 'Erreur serveur. Veuillez réessayer dans quelques instants.',
  };
  
  // Check if error message or status code matches
  for (const [key, message] of Object.entries(errorMap)) {
    if (error.message?.includes(key) || error.status?.toString() === key) {
      return message;
    }
  }
  
  // Default fallback
  return error.message || 'Une erreur inattendue s\'est produite';
}

/**
 * Compare deux articles pour vérifier s'ils sont identiques
 * @param {Object} article1 - Premier article
 * @param {Object} article2 - Deuxième article
 * @returns {boolean} - True si identiques
 */
export function areArticlesEqual(article1, article2) {
  if (!article1 || !article2) {
    return false;
  }
  
  const id1 = normalizeArticleId(article1);
  const id2 = normalizeArticleId(article2);
  
  return id1 === id2;
}

/**
 * Filtre les articles en doublons d'une liste
 * @param {Array} articles - Liste d'articles
 * @returns {Array} - Liste sans doublons
 */
export function removeDuplicateArticles(articles) {
  if (!Array.isArray(articles)) {
    return [];
  }
  
  const seen = new Set();
  return articles.filter(article => {
    const id = normalizeArticleId(article);
    if (!id || seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
}

/**
 * Trie les articles par date de publication (plus récent en premier)
 * @param {Array} articles - Liste d'articles
 * @returns {Array} - Liste triée
 */
export function sortArticlesByDate(articles) {
  if (!Array.isArray(articles)) {
    return [];
  }
  
  return articles.sort((a, b) => {
    const dateA = new Date(a.pubDate || a.publishedDate || a.isoDate || 0);
    const dateB = new Date(b.pubDate || b.publishedDate || b.isoDate || 0);
    return dateB - dateA;
  });
}

/**
 * Recherche des articles par terme
 * @param {Array} articles - Liste d'articles
 * @param {string} searchTerm - Terme de recherche
 * @returns {Array} - Articles correspondants
 */
export function searchArticles(articles, searchTerm) {
  if (!Array.isArray(articles) || !searchTerm || searchTerm.trim().length === 0) {
    return articles;
  }
  
  const term = searchTerm.toLowerCase().trim();
  
  return articles.filter(article => {
    const title = (article.title || '').toLowerCase();
    const description = (article.description || '').toLowerCase();
    const sourceName = (article.sourceName || '').toLowerCase();
    
    return title.includes(term) || 
           description.includes(term) || 
           sourceName.includes(term);
  });
}
