/**
 * Helper pour améliorer la création d'articles Google News avec les vraies URLs
 */
import { decodeAndValidateGoogleNewsUrl } from './googleNewsUrlDecoder';

/**
 * Améliore un article Google News en décodant l'URL réelle depuis le token
 * @param {Object} item - Item brut depuis le RSS Google News
 * @param {string} actualArticleUrl - URL actuelle (peut être Google News ou homepage)
 * @returns {Promise<Object>} Article amélioré avec vraie URL
 */
export async function enhanceGoogleNewsArticle(item, actualArticleUrl) {
  // Extraire sourceName depuis l'objet source
  const sourceNode = item.source || {};
  const sourceName = (typeof sourceNode === 'object' ? (sourceNode['#text'] || sourceNode.$text || '') : sourceNode) || 'Google News';
  
  // CRITIQUE: Décoder le token Google News pour obtenir la VRAIE URL de l'article
  let realArticleUrl = actualArticleUrl;
  let sourceUrlFromToken = '';
  
  // Si item.link est une URL Google News, décoder pour obtenir la vraie URL
  if (item.link && item.link.includes('news.google.com')) {
    const decoded = await decodeAndValidateGoogleNewsUrl(item.link);
    if (decoded) {
      realArticleUrl = decoded;
      sourceUrlFromToken = decoded;
      console.log(`[enhanceGoogleNewsArticle] ✓ Decoded Google News URL to real article: ${decoded}`);
    }
  }
  
  // Utiliser sourceUrlFromToken si disponible, sinon fallback sur sourceNode.url
  // Mais seulement si ce n'est PAS une homepage
  let finalSourceUrl = sourceUrlFromToken;
  if (!finalSourceUrl) {
    const sourceUrlFromNode = (typeof sourceNode === 'object' ? (sourceNode['@_url'] || sourceNode.url || '') : '') || '';
    if (sourceUrlFromNode) {
      try {
        const urlObj = new URL(sourceUrlFromNode);
        const isHomepage = urlObj.pathname === '/' || urlObj.pathname === '';
        if (!isHomepage) {
          finalSourceUrl = sourceUrlFromNode;
        } else {
          console.warn(`[enhanceGoogleNewsArticle] ⚠️ sourceUrl from node is homepage, using decoded URL: ${sourceUrlFromNode}`);
          finalSourceUrl = realArticleUrl;
        }
      } catch (e) {
        finalSourceUrl = sourceUrlFromNode;
      }
    } else {
      finalSourceUrl = realArticleUrl;
    }
  }
  
  return {
    id: item.guid || realArticleUrl,
    title: item.title,
    link: realArticleUrl,
    url: realArticleUrl,
    googleNewsLink: item.link,
    pubDate: item.isoDate || item.pubDate,
    contentSnippet: item.contentSnippet || item.content || item.description || item.snippet || '',
    snippet: item.contentSnippet || item.content || item.description || item.snippet || '',
    description: item.contentSnippet || item.content || item.description || item.snippet || '',
    sourceName: sourceName,
    sourceUrl: finalSourceUrl,
  };
}

