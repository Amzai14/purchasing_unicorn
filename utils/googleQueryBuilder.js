/**
 * Utilitaires pour construire des requêtes Google avec syntaxe site: et mots-clés
 * Permet de générer automatiquement des URLs de recherche Google et Google News RSS
 */

/**
 * Construit une requête Google avec syntaxe site: et mots-clés d'inclusion/exclusion
 * 
 * @param {Object} params - Paramètres de recherche
 * @param {string} params.keywords - Mots-clés de base (supporte les opérateurs manuels AND, OR, guillemets, minus)
 * @param {string} params.exactPhrase - Phrase exacte à rechercher (sera entourée de guillemets)
 * @param {string} params.excludeWords - Mots à exclure (séparés par virgules, préfixés par -)
 * @param {string} params.website - Site web à limiter (sera préfixé par site:)
 * @param {string} params.intitle - Mots à rechercher dans le titre (sera préfixé par intitle:)
 * @param {string} params.startsWith - Mots commençant par (utilise intitle: en fallback)
 * @returns {string} - Requête formatée pour Google
 * 
 * @example
 * buildGoogleQuery({
 *   keywords: 'achats responsables',
 *   exactPhrase: 'marchés publics',
 *   excludeWords: 'finance, banque',
 *   website: 'lesechos.fr',
 *   intitle: 'appel d\'offres'
 * })
 * // Retourne: 'achats responsables "marchés publics" -finance -banque site:lesechos.fr intitle:"appel d\'offres"'
 * 
 * @example
 * buildGoogleQuery({
 *   keywords: '("supply chain" OR "chaîne d\'approvisionnement") AND durabilité',
 *   website: 'lemonde.fr'
 * })
 * // Retourne: '("supply chain" OR "chaîne d\'approvisionnement") AND durabilité site:lemonde.fr'
 */
export function buildGoogleQuery({
  keywords = '',
  exactPhrase = '',
  excludeWords = '',
  website = '',
  intitle = '',
  startsWith = '',
}) {
  const queryParts = [];

  // Validation: vérifier qu'au moins un paramètre est fourni
  const hasAnyParameter = keywords || exactPhrase || excludeWords || website || intitle || startsWith;
  if (!hasAnyParameter) {
    console.warn('[buildGoogleQuery] No search criteria provided');
  }

  if (keywords) {
    queryParts.push(keywords);
  }

  if (exactPhrase) {
    queryParts.push(`"${exactPhrase.trim()}"`);
  }

  if (website) {
    queryParts.push(`site:${website.trim()}`);
  }

  if (intitle) {
    queryParts.push(`intitle:"${intitle.trim()}"`);
  }

  if (startsWith) {
    // Note: Google doesn't have a reliable "startsWith" operator for titles.
    // This will search for the phrase in the content.
    queryParts.push(`intitle:"${startsWith.trim()}"`);
  }

  if (excludeWords) {
    const exclusions = excludeWords
      .split(',')
      .map(word => word.trim())
      .filter(Boolean)
      .map(word => `-${word.includes(' ') ? `"${word}"` : word}`);
    if (exclusions.length > 0) {
      queryParts.push(exclusions.join(' '));
    }
  }

  const finalQuery = queryParts.join(' ');
  console.log('[buildGoogleQuery] Constructed query:', finalQuery);
  return finalQuery;
}

/**
 * Génère une URL de recherche Google classique
 * 
 * @param {string} query - Requête de recherche
 * @returns {string} - URL de recherche Google
 * 
 * @example
 * getGoogleSearchUrl('site:example.com aramco -pétrole')
 * // Retourne: 'https://www.google.com/search?q=site%3Aexample.com%20aramco%20-p%C3%A9trole'
 */
export function getGoogleSearchUrl(query) {
  if (!query) {
    throw new Error('La requête est requise');
  }
  
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/**
 * Génère une URL de flux Google News RSS
 * 
 * @param {string} query - Requête de recherche
 * @returns {string} - URL du flux RSS Google News
 * 
 * @example
 * getGoogleNewsRssUrl('site:example.com aramco -pétrole')
 * // Retourne: 'https://news.google.com/rss/search?q=...&hl=fr&gl=FR&ceid=FR:fr'
 */
export function getGoogleNewsRssUrl(query) {
  if (!query) {
    throw new Error('La requête est requise');
  }
  
  return `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=fr&gl=FR&ceid=FR:fr`;
}

/**
 * Extrait le domaine depuis une URL complète
 * 
 * @param {string} url - URL complète
 * @returns {string} - Domaine extrait
 * 
 * @example
 * extractDomain('https://www.example.com/page')
 * // Retourne: 'example.com'
 */
export function extractDomain(url) {
  if (!url) {
    return '';
  }
  
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
    return urlObj.hostname.replace(/^www\./, '');
  } catch (error) {
    // Si l'URL n'est pas valide, essayer d'extraire manuellement
    return url
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .split('?')[0]
      .split('#')[0];
  }
}