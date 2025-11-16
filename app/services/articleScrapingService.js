// Cache pour éviter de re-scraper les mêmes articles
const articleCache = new Map();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

function isGoogleNewsUrl(url) {
  if (!url) return false;
  return url.includes('news.google.com/rss/articles/') || url.includes('news.google.com/articles/');
}

export function decodeGoogleNewsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    // Certains liens Google News incluent directement ?url=
    const directUrl = parsed.searchParams.get('url');
    if (directUrl) {
      console.log('[Article Scraping] Found direct URL parameter:', directUrl);
      return directUrl;
    }
  } catch (e) {
    // Ignorer les erreurs d'URL
  }

  // Extraire le token depuis l'URL
  const match = rawUrl.match(/\/articles\/([^?]+)/);
  if (!match) {
    console.warn('[Article Scraping] No article token found in URL');
    return null;
  }

  let articleToken = match[1];
  if (!articleToken) {
    return null;
  }

  console.log('[Article Scraping] Attempting to decode article token:', articleToken.substring(0, 50) + '...');

  // Google utilise du Base64 URL-safe, convertir en Base64 standard
  articleToken = articleToken.replace(/-/g, '+').replace(/_/g, '/');
  
  // Ajouter le padding nécessaire
  const padding = articleToken.length % 4;
  if (padding) {
    articleToken += '='.repeat(4 - padding);
  }

  try {
    const buffer = Buffer.from(articleToken, 'base64');
    const decoded = buffer.toString('utf8');
    console.log('[Article Scraping] Decoded token content (first 200 chars):', decoded.substring(0, 200));
    
    // Chercher toutes les URLs dans le contenu décodé
    const urlRegex = /(https?:\/\/[^\s"'<>\)\]]+)/g;
    const allUrls = [];
    let matchUrl;
    
    while ((matchUrl = urlRegex.exec(decoded)) !== null) {
      const possibleUrl = matchUrl[1];
      // Filtrer les URLs Google et garder les vraies sources
      if (possibleUrl && 
          !possibleUrl.includes('news.google.com') &&
          !possibleUrl.includes('google.com/url') &&
          !possibleUrl.includes('googleusercontent.com') &&
          !possibleUrl.includes('google-analytics.com')) {
        allUrls.push(possibleUrl);
      }
    }
    
    if (allUrls.length > 0) {
      // Prendre la première URL valide trouvée
      const selectedUrl = allUrls[0];
      console.log('[Article Scraping] ✓ Extracted source URL from token:', selectedUrl);
      return selectedUrl;
    } else {
      console.warn('[Article Scraping] ✗ No valid source URL found in decoded token');
      return null;
    }
  } catch (error) {
    console.warn('[Article Scraping] ✗ Failed to decode Google News token:', error.message);
    return null;
  }
}

/**
 * Nettoie le texte HTML et extrait le contenu principal
 * @param {string} html - Contenu HTML à nettoyer
 * @returns {string} Texte nettoyé
 */
function cleanHtmlContent(html) {
  if (!html) return '';
  
  // Supprimer d'abord les balises HTML
  let cleaned = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' '); // Supprimer toutes les balises HTML
  
  // Décoder les entités HTML
  cleaned = cleaned
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&hellip;/g, '...')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/\s+/g, ' ') // Normaliser les espaces multiples
    .trim();
  
  return cleaned;
}

/**
 * Extrait le contenu principal d'un article à partir du HTML en utilisant des regex
 * @param {string} html - Contenu HTML de la page
 * @param {string} url - URL de l'article
 * @returns {Object} Contenu extrait avec titre, contenu et image
 */
function extractArticleContent(html, url) {
  // Supprimer les scripts et styles
  let cleanHtml = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
    .replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, '');
  
  let title = '';
  let content = '';
  let image = '';
  
  // Extraire le titre
  const titleRegex = /<h1[^>]*>([^<]+)<\/h1>/i;
  const titleMatch = cleanHtml.match(titleRegex);
  if (titleMatch) {
    title = cleanHtmlContent(titleMatch[1].trim());
  } else {
    // Fallback: chercher dans le title
    const titleTagRegex = /<title[^>]*>([^<]+)<\/title>/i;
    const titleTagMatch = cleanHtml.match(titleTagRegex);
    if (titleTagMatch) {
      title = cleanHtmlContent(titleTagMatch[1].trim());
    }
  }
  
  // Extraire l'image principale
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/i;
  const imgMatch = cleanHtml.match(imgRegex);
  if (imgMatch) {
    const src = imgMatch[1];
    image = src.startsWith('http') ? src : new URL(src, url).href;
  }
  
  // Extraire le contenu principal - chercher dans différents conteneurs
  const contentSelectors = [
    /<article[^>]*>([\s\S]*?)<\/article>/gi,
    /<div[^>]*class="[^"]*article-content[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
    /<div[^>]*class="[^"]*post-content[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
    /<div[^>]*class="[^"]*entry-content[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
    /<div[^>]*class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
    /<main[^>]*>([\s\S]*?)<\/main>/gi
  ];
  
  for (const selector of contentSelectors) {
    const match = cleanHtml.match(selector);
    if (match) {
      const contentHtml = match[1];
      // Extraire les paragraphes
      const paragraphRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
      const paragraphs = [];
      let paragraphMatch;
      
      while ((paragraphMatch = paragraphRegex.exec(contentHtml)) !== null) {
        const text = cleanHtmlContent(paragraphMatch[1]).trim();
        if (text.length > 50) { // Ignorer les paragraphes trop courts
          paragraphs.push(text);
        }
      }
      
      if (paragraphs.length > 0) {
        content = paragraphs.join('\n\n');
        break;
      }
    }
  }
  
  // Si aucun contenu trouvé, essayer de récupérer tous les paragraphes
  if (!content) {
    const paragraphRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    const paragraphs = [];
    let paragraphMatch;
    
    while ((paragraphMatch = paragraphRegex.exec(cleanHtml)) !== null) {
      const text = cleanHtmlContent(paragraphMatch[1]).trim();
      if (text.length > 50) {
        paragraphs.push(text);
      }
    }
    
    if (paragraphs.length > 0) {
      content = paragraphs.slice(0, 10).join('\n\n'); // Limiter à 10 paragraphes
    }
  }
  
  const extractedContent = cleanHtmlContent(content);
  
  return {
    title: title || 'Titre non disponible',
    content: extractedContent && extractedContent.trim().length > 50 ? extractedContent : '',
    image: image
  };
}

/**
 * Scrape le contenu complet d'un article
 * @param {string} url - URL de l'article
 * @returns {Promise<Object>} Contenu de l'article
 */
export async function scrapeArticleContent(url, fallback = {}) {
  if (!url) {
    throw new Error('URL is required');
  }
  
  // Vérifier le cache
  const cacheKey = url;
  const cached = articleCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log(`[Article Scraping] Returning cached content for: ${url}`);
    return cached.data;
  }
  
  try {
    console.log(`[Article Scraping] ========== Starting scrape for: ${url}`);
    
    // Gérer les redirections (notamment pour Google News)
    let finalUrl = url;
    let html = null;
    const googleNewsLink = isGoogleNewsUrl(url);

    // AMÉLIORATION: Mieux gérer les URLs Google News
    if (googleNewsLink) {
      console.log(`[Article Scraping] ⚠️ Google News URL detected, attempting to extract real source URL`);
      
      // Méthode 1: Décoder le token Google News (base64)
      const decodedUrl = decodeGoogleNewsUrl(url);
      if (decodedUrl) {
        finalUrl = decodedUrl;
        console.log(`[Article Scraping] ✓ Decoded Google News token to: ${finalUrl}`);
      } else {
        console.log(`[Article Scraping] ✗ Failed to decode Google News token`);
    }
    
      // Méthode 2: Suivre la redirection HTTP si la méthode 1 a échoué
      if (finalUrl === url || finalUrl.includes('news.google.com')) {
      try {
          console.log(`[Article Scraping] Attempting to follow Google News redirect via HTTP...`);
        
        // Essayer d'abord avec redirect: 'follow' pour laisser fetch gérer les redirections automatiquement
        let redirectResponse;
        try {
          redirectResponse = await fetch(url, {
            method: 'GET',
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
              'Referer': 'https://news.google.com',
            },
            signal: AbortSignal.timeout(15000)
          });
        } catch (fetchError) {
          console.warn(`[Article Scraping] Fetch with redirect:follow failed, trying redirect:manual:`, fetchError.message);
          // Si ça échoue, essayer avec redirect: 'manual' pour suivre manuellement
          redirectResponse = await fetch(url, {
            method: 'GET',
            redirect: 'manual',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
              'Referer': 'https://news.google.com',
            },
            signal: AbortSignal.timeout(15000)
          });
          
          // Si on a une redirection (status 301, 302, 303, 307, 308)
          if (redirectResponse.status >= 300 && redirectResponse.status < 400) {
            const location = redirectResponse.headers.get('location');
            if (location && !location.includes('news.google.com')) {
              // Suivre la redirection
              redirectResponse = await fetch(location, {
                method: 'GET',
                redirect: 'follow',
                headers: {
                  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                  'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
                },
                signal: AbortSignal.timeout(15000)
              });
            }
          }
        }
        
          // Vérifier si on a été redirigé automatiquement vers une autre URL
        if (redirectResponse.url && redirectResponse.url !== url && !redirectResponse.url.includes('news.google.com')) {
          finalUrl = redirectResponse.url;
            console.log(`[Article Scraping] ✓ HTTP redirect successfully resolved to: ${finalUrl}`);
        } else {
          // Si on est toujours sur Google News, essayer d'extraire l'URL depuis le HTML
            const htmlContent = await redirectResponse.text();
            console.log(`[Article Scraping] Still on Google News page, extracting URL from HTML (${htmlContent.length} bytes)...`);
            
            // Patterns pour trouver l'URL réelle dans le HTML (ordre de priorité)
            // IMPORTANT: Toutes les regex doivent avoir le flag 'g' pour matchAll()
            const patterns = [
              // 1. Meta refresh redirect (prioritaire) - AJOUT DU FLAG 'g'
              /<meta[^>]*http-equiv=["']refresh["'][^>]*content=["'][^"']*url=([^"'\s>]+)/gi,
              // 2. Data attributes sur les liens (souvent utilisés par Google News)
              /<a[^>]*data-[^=]*url=["']([^"']+)["'][^>]*>/gi,
              /<a[^>]*href=["']([^"']+)["'][^>]*data-[^>]*>/gi,
              // 3. JavaScript redirect avec URL complète
              /window\.location(?:\.href)?\s*=\s*["'](https?:\/\/[^"']+)["']/gi,
              // 4. Pattern spécifique Google News: URLs dans les attributs data-*
              /data-[^=]*=["'](https?:\/\/[^"']+)["']/gi,
              // 5. Links avec classes/articles spécifiques
              /<a[^>]*class=["'][^"']*article["'][^>]*href=["']([^"']+)["'][^>]*>/gi,
              /<a[^>]*href=["']([^"']+)["'][^>]*class=["'][^"']*article["'][^>]*>/gi,
              // 6. Pattern pour les liens de type article dans Google News
              /<article[^>]*>\s*<a[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>/gi,
              // 7. Tous les liens href (moins spécifique)
              /<a[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>/gi,
              // 8. Pattern générique pour les URLs dans le HTML (dernier recours)
              /(https?:\/\/[a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=%]+)/g
            ];
            
            // Liste des domaines à exclure
            const excludedDomains = [
              'news.google.com',
              'google.com/url',
              'googleusercontent.com',
              'google-analytics.com',
              'google.com/search',
              'google.com/webhp',
              'accounts.google.com'
            ];
            
            for (const pattern of patterns) {
              try {
                const matches = htmlContent.matchAll(pattern);
                for (const match of matches) {
                  let candidateUrl = match[1];
                  
                  // Nettoyer l'URL (retirer les fragments, encodage)
                  try {
                    // Décoder l'URL encodée
                    candidateUrl = decodeURIComponent(candidateUrl);
                  } catch (e) {
                    // Si le décodage échoue, essayer de nettoyer l'URL manuellement
                    candidateUrl = candidateUrl.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
                  }
                  
                  // Retirer seulement les fragments (hash), garder les query params car ils peuvent être nécessaires
                  candidateUrl = candidateUrl.split('#')[0];
                  
                  // Si l'URL est relative, essayer de la convertir en absolue
                  if (candidateUrl && !candidateUrl.startsWith('http')) {
                    try {
                      const baseUrl = new URL(url);
                      candidateUrl = new URL(candidateUrl, baseUrl.origin).href;
                    } catch (e) {
                      continue; // Si on ne peut pas construire l'URL, passer à la suivante
                    }
                  }
                  
                  // Vérifier si l'URL est valide et n'est pas un domaine exclu
                  if (candidateUrl && 
                      candidateUrl.startsWith('http') && 
                      !excludedDomains.some(domain => candidateUrl.includes(domain)) &&
                      candidateUrl.length < 500 &&
                      candidateUrl.length > 10) { // Minimum de caractères pour être une URL valide
                    
                    // Vérifier que ce n'est pas une homepage générique
                    try {
                      const urlObj = new URL(candidateUrl);
                      const path = urlObj.pathname;
                      // Ne pas accepter les URLs qui sont juste des homepages (path = '/' ou très court)
                      // Mais accepter si le path contient des segments valides
                      if (path && path !== '/' && path.length > 3) {
                        // Vérifier aussi que le hostname n'est pas Google
                        if (!urlObj.hostname.includes('google')) {
                          finalUrl = candidateUrl;
                          console.log(`[Article Scraping] ✓ Extracted real article URL from HTML: ${finalUrl}`);
                          break;
                        }
                      }
                    } catch (urlError) {
                      // Si ce n'est pas une URL valide, continuer
                      continue;
                    }
                  }
                }
              } catch (patternError) {
                // Si une regex échoue, continuer avec la suivante
                console.warn(`[Article Scraping] Pattern error:`, patternError.message);
                continue;
              }
              
              // Si on a trouvé une URL valide, arrêter de chercher
              if (finalUrl !== url && !finalUrl.includes('news.google.com')) break;
            }
            
            if (finalUrl === url || finalUrl.includes('news.google.com')) {
              console.warn(`[Article Scraping] ✗ Could not extract real URL from Google News page`);
            }
          }
        } catch (redirectError) {
          console.warn(`[Article Scraping] ✗ Redirect follow failed:`, redirectError.message);
        }
      }
      
      // Si on n'a pas pu extraire l'URL réelle, utiliser le fallback
      if (finalUrl === url || finalUrl.includes('news.google.com')) {
        console.error(`[Article Scraping] ❌ Unable to extract real URL from Google News link`);
        console.log(`[Article Scraping] Will attempt to use fallback excerpt if available`);
        
        // Ne pas throw, mais continuer avec le fallback excerpt
        const fallbackExcerpt = typeof fallback?.excerpt === 'string' ? fallback.excerpt.trim() : '';
        
        // Accept fallback even if shorter (minimum 20 chars)
        if (fallbackExcerpt && fallbackExcerpt.length >= 20) {
          console.log(`[Article Scraping] Using fallback excerpt (${fallbackExcerpt.length} chars) since URL extraction failed`);
          
          // For fallback, prefer the original Google News URL over generic homepage
          // This way the user can at least click through Google News to get to the article
          const fallbackSourceUrl = (fallback.sourceUrl && 
                                     fallback.sourceUrl !== 'https://www.bbc.com' && 
                                     fallback.sourceUrl !== 'https://www.bbc.com/') 
                                     ? fallback.sourceUrl 
                                     : url; // Use original Google News URL instead of homepage
          
          const fallbackContent = {
            title: fallback.title || 'Article Google News',
            content: fallbackExcerpt,
            image: fallback.image || '',
            sourceName: fallback.sourceName || 'Google News',
            sourceUrl: fallbackSourceUrl // Use Google News URL instead of homepage
          };
          
          // Cache the fallback result
          articleCache.set(cacheKey, {
            data: fallbackContent,
            timestamp: Date.now()
          });
          
          return fallbackContent;
        }
        
        // Si même pas de fallback, throw mais avec un message plus informatif
        throw new Error('Cannot scrape Google News links directly. Unable to extract source URL and no fallback content available.');
      }
    }
    
    // VÉRIFICATION STRICTE: Ne JAMAIS scraper Google News directement
    // On doit toujours avoir extrait l'URL réelle avant de faire le scraping
    if (finalUrl.includes('news.google.com')) {
      console.error(`[Article Scraping] ❌ CRITICAL: finalUrl is still Google News! Cannot scrape Google News directly.`);
      console.error(`[Article Scraping] Original URL: ${url}`);
      console.error(`[Article Scraping] Final URL (should be real article): ${finalUrl}`);
      
      // Si on a un fallback, l'utiliser (accept même les excerpts courts)
      const fallbackExcerpt = typeof fallback?.excerpt === 'string' ? fallback.excerpt.trim() : '';
      if (fallbackExcerpt && fallbackExcerpt.length >= 20) {
        console.log(`[Article Scraping] Using fallback excerpt (${fallbackExcerpt.length} chars) since we cannot scrape Google News`);
        const fallbackSourceUrl = (fallback.sourceUrl && 
                                   fallback.sourceUrl !== 'https://www.bbc.com' && 
                                   fallback.sourceUrl !== 'https://www.bbc.com/') 
                                   ? fallback.sourceUrl 
                                   : url;
        
        const fallbackContent = {
          title: fallback.title || 'Article Google News',
          content: fallbackExcerpt,
          image: fallback.image || '',
          sourceName: fallback.sourceName || 'Google News',
          sourceUrl: fallbackSourceUrl
        };
        
        articleCache.set(cacheKey, {
          data: fallbackContent,
          timestamp: Date.now()
        });
        
        return fallbackContent;
      }
      
      throw new Error('Cannot scrape Google News links directly. Real article URL extraction failed and no fallback content available.');
    }
    
    // VÉRIFICATION: Ne pas scraper les homepages génériques non plus
    if (finalUrl === 'https://www.bbc.com' || 
        finalUrl === 'https://www.bbc.com/' ||
        (finalUrl.match(/^https?:\/\/[^\/]+\/?$/) && !finalUrl.includes('news.google.com'))) {
      console.warn(`[Article Scraping] ⚠️ finalUrl is a generic homepage, not a specific article URL`);
      console.warn(`[Article Scraping] Attempting to continue, but results may be poor`);
    }
    
    // Récupérer le HTML depuis l'URL finale (source réelle de l'article, PAS Google News)
    console.log(`[Article Scraping] ✅ Fetching HTML from REAL article URL (not Google News): ${finalUrl}`);
      const response = await fetch(finalUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Referer': 'https://www.google.com/'
        },
        signal: AbortSignal.timeout(30000), // 30 secondes timeout
        redirect: 'follow' // Suivre les redirections automatiquement
      });
      
      if (!response.ok) {
      console.error(`[Article Scraping] HTTP error ${response.status} for URL: ${finalUrl}`);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      html = await response.text();
    
    if (!html || html.length < 100) {
      console.error(`[Article Scraping] HTML content too short or empty: ${html?.length || 0} bytes`);
      throw new Error('Failed to fetch HTML content');
    }
    
    console.log(`[Article Scraping] ✓ Successfully fetched HTML: ${html.length} bytes from ${finalUrl}`);

    // NEW IMPROVED SCRAPING PIPELINE - Multiple techniques in sequence
    
    // 1) Try Mozilla Readability with improved configuration (server-side only)
    let content = null;
    if (typeof window === 'undefined') {
      try {
        console.log(`[Article Scraping] 🔍 Step 1: Attempting Readability extraction (improved config)...`);
        const helperModule = await import('./articleScrapingHelper');
        content = await helperModule.extractWithReadability(html, finalUrl);
        if (content && content.content && content.content.length >= 200) {
          console.log(`[Article Scraping] ✓ Readability extraction successful! Content: ${content.content.length} chars`);
        } else {
          console.log(`[Article Scraping] ✗ Readability returned empty/short content (${content?.content?.length || 0} chars)`);
          content = null;
        }
      } catch (e) {
        console.log(`[Article Scraping] ✗ Readability helper failed:`, e.message);
        content = null;
      }
    }

    // 2) Try Advanced Cheerio extraction with multiple strategies
    if (!content || !content.content || content.content.length < 300) {
      try {
        console.log(`[Article Scraping] 🔍 Step 2: Attempting Advanced Cheerio extraction (multi-strategy)...`);
        const helperModule = await import('./articleScrapingHelper');
        const advancedContent = await helperModule.extractWithCheerioAdvanced(html, finalUrl);
        if (advancedContent && advancedContent.content && advancedContent.content.length >= 300) {
          console.log(`[Article Scraping] ✓ Advanced Cheerio extraction successful! Content: ${advancedContent.content.length} chars`);
          content = advancedContent;
        } else {
          console.log(`[Article Scraping] ✗ Advanced Cheerio returned insufficient content (${advancedContent?.content?.length || 0} chars)`);
        }
      } catch (e) {
        console.warn('[Article Scraping] ✗ Advanced Cheerio extraction failed:', e.message);
      }
    }

    // 3) Fallback to regex-based extraction
    if (!content || !content.content || content.content.length < 100) {
      console.log(`[Article Scraping] Attempting regex-based extraction...`);
      content = extractArticleContent(html, finalUrl);
      if (content && content.content && content.content.length > 100) {
        console.log(`[Article Scraping] ✓ Regex extraction successful! Content: ${content.content.length} chars`);
      } else {
        console.log(`[Article Scraping] ✗ Regex extraction failed or returned short content`);
      }
    }
    
    let finalContent = content;

    // More aggressive fallback: extract directly from HTML
    if (!finalContent || !finalContent.content || finalContent.content.trim().length < 100) {
      console.warn(`[Article Scraping] All extractions returned poor content, trying aggressive paragraph extraction...`);

      const paragraphRegex = /<p[^>]*>([^<]*(?:<[^>]+>[^<]*<\/[^>]+>[^<]*)*)<\/p>/gi;
      const allParagraphs = [];
      let paraMatch;
      while ((paraMatch = paragraphRegex.exec(html)) !== null) {
        const text = cleanHtmlContent(paraMatch[1]).trim();
        if (text.length > 80) {
          allParagraphs.push(text);
        }
      }

      if (allParagraphs.length > 0) {
        const fallbackContent = allParagraphs.slice(0, 20).join('\n\n');
        finalContent = {
          title: finalContent?.title || 'Titre non disponible',
          content: fallbackContent,
          image: finalContent?.image || ''
        };
        console.log(`[Article Scraping] ✓ Aggressive extraction found ${allParagraphs.length} paragraphs`);
      } else {
        console.warn(`[Article Scraping] ✗ No paragraphs found even with aggressive extraction`);
      }
    }

    // Use fallback excerpt if provided and we still have no content
    const fallbackExcerpt =
      typeof fallback?.excerpt === 'string' ? fallback.excerpt.trim() : '';

    // Check if we have valid content (minimum 200 chars for extracted, 50 for fallback)
    const hasValidContent = finalContent?.content && 
                           finalContent.content.trim().length >= 200;

    // If no valid content but we have a fallback excerpt, use it
    if (!hasValidContent && fallbackExcerpt && fallbackExcerpt.length > 0) {
      console.warn(`[Article Scraping] Using provided fallback excerpt as last resort (${fallbackExcerpt.length} chars)`);
      finalContent = {
        title: finalContent?.title || fallback.title || 'Titre non disponible',
        content: fallbackExcerpt,
        image: finalContent?.image || fallback.image || '',
        sourceName: fallback.sourceName,
        sourceUrl: fallback.sourceUrl || finalUrl
      };
    }

    // Ensure we always have an object with at least fallback data
    if (!finalContent) {
      finalContent = {
        title: fallback.title || 'Titre non disponible',
        content: fallbackExcerpt || '',
        image: fallback.image || ''
      };
    }

    // Normalize the final content object
    // Determine the best sourceUrl to return:
    // 1. If finalUrl is the real article URL (not Google News, not homepage), use it
    // 2. If finalUrl is still Google News or homepage, prefer original Google News URL over homepage
    let bestSourceUrl = finalUrl;
    const isGenericHomepage = finalUrl === 'https://www.bbc.com' || 
                               finalUrl === 'https://www.bbc.com/' ||
                               (finalUrl.match(/^https?:\/\/[^\/]+\/?$/) && !finalUrl.includes('news.google.com'));
    const isStillGoogleNews = finalUrl.includes('news.google.com');
    
    if (isGenericHomepage || isStillGoogleNews) {
      // If we couldn't extract a real URL, use the original Google News URL
      // This is better than homepage because at least user can click through Google News
      if (url && url.includes('news.google.com')) {
        bestSourceUrl = url;
        console.log(`[Article Scraping] Using original Google News URL instead of homepage/generic: ${url}`);
      } else if (fallback?.sourceUrl && fallback.sourceUrl.includes('news.google.com')) {
        bestSourceUrl = fallback.sourceUrl;
        console.log(`[Article Scraping] Using fallback Google News URL: ${fallback.sourceUrl}`);
      }
    }

    // Final content assembly - prioritize extracted content (200+ chars), but use fallback if too short
    // Accept fallback excerpt even if shorter (minimum 20 chars)
    const extractedContentValid = finalContent?.content && finalContent.content.trim().length >= 200;
    const fallbackContentValid = fallbackExcerpt && fallbackExcerpt.length >= 20;
    
    let finalContentText = '';
    if (extractedContentValid) {
      finalContentText = finalContent.content;
    } else if (fallbackContentValid) {
      // Use fallback if extracted content is too short
      finalContentText = fallbackExcerpt;
      console.log(`[Article Scraping] Using fallback excerpt (${fallbackExcerpt.length} chars) instead of short extracted content (${finalContent?.content?.trim().length || 0} chars)`);
    } else if (finalContent?.content && finalContent.content.trim().length > 0) {
      // If we have some content even if short, use it
      finalContentText = finalContent.content;
      console.log(`[Article Scraping] Using short extracted content (${finalContent.content.trim().length} chars) as last resort`);
    }
    
    finalContent = {
      title: finalContent?.title || fallback.title || 'Titre non disponible',
      content: finalContentText, // Use fallback if extracted content is too short
      image: finalContent?.image || fallback.image || '',
      sourceName: finalContent?.sourceName || fallback?.sourceName,
      sourceUrl: bestSourceUrl // Use the best available URL
    };
    
    // Log what we're returning
    if (finalContentText && finalContentText.length > 0) {
      console.log(`[Article Scraping] ✓ Returning content (${finalContentText.length} chars) - extracted: ${hasValidContent ? 'Yes' : 'No, using fallback'}`);
    } else {
      console.warn(`[Article Scraping] ⚠️ WARNING: No content available, even with fallback`);
    }

    // Cache the result
    articleCache.set(cacheKey, {
      data: finalContent,
      timestamp: Date.now()
    });

    // Final logging
    if (finalContent.content && finalContent.content.length > 100) {
      console.log(`[Article Scraping] ========== ✅ SUCCESS! Scraped article from ${finalUrl}`);
      console.log(`[Article Scraping] Title: "${finalContent.title.substring(0, 60)}..."`);
      console.log(`[Article Scraping] Content: ${finalContent.content.length} characters`);
      console.log(`[Article Scraping] Image: ${finalContent.image ? 'Yes' : 'No'}`);
    } else {
      console.warn(`[Article Scraping] ========== ⚠️ WARNING: Content extraction failed or returned short content`);
      console.warn(`[Article Scraping] Final content length: ${finalContent.content?.length || 0} characters`);
    }

    return finalContent;
    
  } catch (error) {
    console.error(`[Article Scraping] Error scraping ${url}:`, error.message);
    throw new Error(`Impossible de récupérer le contenu de l'article: ${error.message}`);
  }
}

/**
 * Vérifie si un article a déjà été scrapé récemment
 * @param {string} url - URL de l'article
 * @returns {boolean} True si l'article est en cache
 */
export function isArticleCached(url) {
  const cacheKey = url;
  const cached = articleCache.get(cacheKey);
  return cached && Date.now() - cached.timestamp < CACHE_DURATION;
}

/**
 * Nettoie le cache des articles expirés
 */
export function cleanExpiredCache() {
  const now = Date.now();
  for (const [key, value] of articleCache.entries()) {
    if (now - value.timestamp >= CACHE_DURATION) {
      articleCache.delete(key);
    }
  }
}

/**
 * Vide complètement le cache
 */
export function clearCache() {
  articleCache.clear();
}
