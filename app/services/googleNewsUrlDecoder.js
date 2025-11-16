/**
 * Service spécialisé pour décoder les URLs Google News et extraire les vraies URLs d'articles
 * Évite d'utiliser les homepages comme URLs d'articles
 */
import { decodeGoogleNewsUrl } from './articleScrapingService';

/**
 * Décode une URL Google News et vérifie que ce n'est pas une homepage
 * @param {string} googleNewsUrl - URL Google News à décoder
 * @returns {Promise<string|null>} URL réelle de l'article ou null
 */
export async function decodeAndValidateGoogleNewsUrl(googleNewsUrl) {
  if (!googleNewsUrl || !googleNewsUrl.includes('news.google.com')) {
    return null;
  }
  
  try {
    const decoded = decodeGoogleNewsUrl(googleNewsUrl);
    if (!decoded || decoded.includes('news.google.com')) {
      return null;
    }
    
    // Vérifier que ce n'est PAS une homepage
    try {
      const urlObj = new URL(decoded);
      const isHomepage = urlObj.pathname === '/' || urlObj.pathname === '';
      
      if (isHomepage) {
        console.warn(`[GoogleNewsUrlDecoder] ⚠️ Decoded URL is homepage: ${decoded}`);
        return null;
      }
      
      console.log(`[GoogleNewsUrlDecoder] ✓ Decoded to real article URL: ${decoded}`);
      return decoded;
    } catch (urlError) {
      // If URL parsing fails, return decoded anyway
      return decoded;
    }
  } catch (error) {
    console.warn(`[GoogleNewsUrlDecoder] Error decoding:`, error.message);
    return null;
  }
}

/**
 * Extrait la vraie URL d'article depuis un objet article Google News
 * Priorité: URL décodée depuis googleNewsLink > sourceUrl (si pas homepage) > link
 * @param {Object} article - Objet article avec googleNewsLink, sourceUrl, link, etc.
 * @returns {Promise<string|null>} URL réelle de l'article ou null
 */
export async function extractRealArticleUrl(article) {
  if (!article) return null;
  
  // 1. Essayer de décoder googleNewsLink (URL Google News)
  if (article.googleNewsLink) {
    const decoded = await decodeAndValidateGoogleNewsUrl(article.googleNewsLink);
    if (decoded) return decoded;
  }
  
  // 2. Essayer de décoder link ou url si c'est une URL Google News
  const linkToTry = article.link || article.url;
  if (linkToTry && linkToTry.includes('news.google.com')) {
    const decoded = await decodeAndValidateGoogleNewsUrl(linkToTry);
    if (decoded) return decoded;
  }
  
  // 3. Vérifier sourceUrl - utiliser seulement si ce n'est PAS une homepage
  if (article.sourceUrl) {
    try {
      const urlObj = new URL(article.sourceUrl);
      const isHomepage = urlObj.pathname === '/' || urlObj.pathname === '';
      if (!isHomepage) {
        return article.sourceUrl;
      }
    } catch (e) {
      // If URL parsing fails, use it anyway
      return article.sourceUrl;
    }
  }
  
  // 4. Fallback sur link ou url
  if (linkToTry && !linkToTry.includes('news.google.com')) {
    return linkToTry;
  }
  
  return null;
}

