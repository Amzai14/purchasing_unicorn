// app/services/simpleNewsService.js

// Service ultra-simplifié utilisant fetch natif et micro-scraping Google News
// Aucune dépendance externe (axios, cheerio, etc.)

/**
 * Service ultra-simplifié pour récupérer les actualités
 * - Pas de stockage
 * - Pas d'ingestion périodique
 * - Micro-scraping Google News natif et lecture RSS à la demande
 */

/**
 * Nettoie le texte HTML de façon simple sans dépendances
 * @param {string} htmlText - Texte contenant du HTML
 * @returns {string} Texte nettoyé
 */
function cleanText(htmlText) {
  if (!htmlText) return '';
  
  return htmlText
    .replace(/<[^>]*>/g, '') // Supprimer toutes les balises HTML
    .replace(/&nbsp;/g, ' ') // Remplacer les espaces insécables
    .replace(/&amp;/g, '&') // Décoder les entités HTML courantes
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&[a-zA-Z0-9#]+;/g, '') // Supprimer les autres entités HTML
    .replace(/\s+/g, ' ') // Normaliser les espaces
    .trim();
}

/**
 * Parse le HTML de Google News pour extraire les articles
 * @param {string} html - HTML de la page Google News
 * @param {string} keyword - Mot-clé recherché
 * @returns {Array} Articles extraits
 */
function parseGoogleNewsHTML(html, keyword) {
  const articles = [];
  
  try {
    // Recherche des patterns d'articles dans le HTML
    // Google News utilise des structures JSON-LD et des attributs data
    
    // Pattern 1: Recherche des titres d'articles
    const titleRegex = /<h3[^>]*>([^<]+)<\/h3>/gi;
    const linkRegex = /href="([^"]+)"/gi;
    const timeRegex = /<time[^>]*datetime="([^"]+)"/gi;
    
    let titleMatch;
    let linkMatches = [];
    let timeMatches = [];
    
    // Extraire tous les liens
    let linkMatch;
    while ((linkMatch = linkRegex.exec(html)) !== null) {
      linkMatches.push(linkMatch[1]);
    }
    
    // Extraire toutes les dates
    let timeMatch;
    while ((timeMatch = timeRegex.exec(html)) !== null) {
      timeMatches.push(timeMatch[1]);
    }
    
    let articleIndex = 0;
    
    // Extraire les titres et créer les articles
    while ((titleMatch = titleRegex.exec(html)) !== null) {
      const title = cleanText(titleMatch[1]);
      
      if (title && title.length > 10) {
        const link = linkMatches[articleIndex] || `https://news.google.com/search?q=${encodeURIComponent(keyword)}`;
        const pubDate = timeMatches[articleIndex] || new Date().toISOString();
        
        articles.push({
          id: `google-news-${keyword}-${Date.now()}-${articleIndex}`,
          title: title,
          link: link.startsWith('http') ? link : `https://news.google.com${link}`,
          url: link.startsWith('http') ? link : `https://news.google.com${link}`,
          content: `Article sur ${keyword}: ${title}`,
          contentSnippet: `Article sur ${keyword}: ${title}`,
          snippet: `Article sur ${keyword}: ${title}`,
          pubDate: pubDate,
          date: pubDate,
          source: 'Google News',
          sourceName: 'Google News',
          feedId: keyword
        });
        
        articleIndex++;
      }
    }
    
    // Si aucun article trouvé avec la méthode principale, essayer une approche alternative
    if (articles.length === 0) {
      // Recherche de patterns alternatifs dans le HTML
      const altTitleRegex = /"title":"([^"]+)"/gi;
      let altMatch;
      let altIndex = 0;
      
      while ((altMatch = altTitleRegex.exec(html)) !== null) {
        const title = cleanText(altMatch[1]);
        
        if (title && title.length > 10 && !title.includes('Google') && !title.includes('News')) {
          articles.push({
            id: `google-news-alt-${keyword}-${Date.now()}-${altIndex}`,
            title: title,
            link: `https://news.google.com/search?q=${encodeURIComponent(keyword)}`,
            url: `https://news.google.com/search?q=${encodeURIComponent(keyword)}`,
            content: `Article trouvé sur ${keyword}: ${title}`,
            contentSnippet: `Article trouvé sur ${keyword}: ${title}`,
            snippet: `Article trouvé sur ${keyword}: ${title}`,
            pubDate: new Date().toISOString(),
            date: new Date().toISOString(),
            source: 'Google News',
            sourceName: 'Google News',
            feedId: keyword
          });
          
          altIndex++;
        }
      }
    }
    
  } catch (error) {
    console.error('Erreur lors du parsing HTML Google News:', error.message);
  }
  
  return articles;
}



/**
 * Récupère des articles réels de Google News sans limite (fonction indépendante)
 * @param {string} keyword - Mot-clé à rechercher
 * @returns {Promise<Array>} Articles réels trouvés
 */
export async function getRealGoogleNewsArticles(keyword) {
  const allArticles = [];
  
  try {
    console.log(`Récupération d'articles réels pour: ${keyword}`);
    
    // Méthode 1: Google News Search ou Google Search standard si 'site:' est présent
    let searchVariants = [];
    const encodedKeyword = encodeURIComponent(keyword);

    if (keyword.toLowerCase().includes('site:')) {
      console.log(`[getRealGoogleNewsArticles] Utilisation de Google Search standard pour la requête 'site:': ${keyword}`);
      searchVariants = [
        `https://www.google.com/search?q=${encodedKeyword}&hl=fr&gl=FR&tbm=nws`, // tbm=nws pour l'onglet actualités de Google Search
        `https://www.google.com/search?q=${encodedKeyword}&hl=fr&gl=FR` // Recherche web standard
      ];
    } else {
      console.log(`[getRealGoogleNewsArticles] Utilisation de Google News pour la requête: ${keyword}`);
      searchVariants = [
        `https://news.google.com/search?q=${encodedKeyword}&hl=fr&gl=FR&ceid=FR:fr`,
        `https://news.google.com/search?q=${encodedKeyword}+actualité&hl=fr&gl=FR&ceid=FR:fr`,
        `https://news.google.com/search?q=${encodedKeyword}+news&hl=fr&gl=FR&ceid=FR:fr`,
        // Le RSS ne fonctionne pas bien avec 'site:', donc on le garde pour les recherches générales
        `https://news.google.com/rss/search?q=${encodedKeyword}&hl=fr&gl=FR&ceid=FR:fr` 
      ];
    }
    
    for (const searchUrl of searchVariants) {
      try {
        const response = await fetch(searchUrl, {
          method: 'GET',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
            'Accept-Encoding': 'gzip, deflate, br',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'none'
          },
          signal: AbortSignal.timeout(25000)
        });

        if (response.ok) {
          const html = await response.text();
          // Utiliser parseAdvancedGoogleNewsHTML pour Google News et une version adaptée pour Google Search si besoin
          // Pour l'instant, on garde parseAdvancedGoogleNewsHTML car il est robuste pour extraire des titres/liens
          // même si la structure de Google Search est légèrement différente.
          // Une amélioration future pourrait être d'avoir un parseur dédié si parseAdvancedGoogleNewsHTML s'avère insuffisant pour Google Search.
          const articles = parseAdvancedGoogleNewsHTML(html, keyword);
          console.log(`[getRealGoogleNewsArticles] HTML brut reçu de ${searchUrl} (premiers 500 chars): ${html.substring(0,500)}`);
          
          // Ajouter les articles uniques
          articles.forEach(article => {
            if (!allArticles.some(existing => existing.title === article.title || existing.url === article.url)) {
              allArticles.push(article);
            }
          });
          
          console.log(`Trouvé ${articles.length} articles avec la variante: ${searchUrl}`);
        }
        
        // Délai entre les requêtes pour éviter le rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.warn(`Erreur avec la variante ${searchUrl}:`, error.message);
        continue;
      }
    }
    
    // Méthode 2: Essayer d'autres sources d'actualités
    await tryAlternativeNewsSources(keyword, allArticles);
    
    console.log(`Total d'articles réels récupérés: ${allArticles.length}`);
    return allArticles;
    
  } catch (error) {
    console.error('Erreur lors de la récupération d\'articles réels:', error.message);
    return allArticles; // Retourner ce qu'on a pu récupérer
  }
}

/**
 * Parse avancé du HTML de Google News pour extraire plus d'articles
 * @param {string} html - HTML de la page Google News
 * @param {string} keyword - Mot-clé recherché
 * @returns {Array} Articles extraits
 */
function parseAdvancedGoogleNewsHTML(html, keyword) {
  const articles = [];
  console.log(`[parseAdvancedGoogleNewsHTML] Parsing HTML pour keyword: ${keyword}`);
  // console.log(`[parseAdvancedGoogleNewsHTML] HTML reçu (premiers 2000 caractères): ${html.substring(0, 2000)}`);
  
  try {
    // Patterns multiples pour capturer différents formats d'articles
    const patterns = [
      // Pattern pour les titres dans les balises h3
      /<h3[^>]*>([^<]+)<\/h3>/gi,
      // Pattern pour les titres dans les attributs aria-label
      /aria-label="([^"]+)"/gi,
      // Pattern pour les titres dans les données JSON
      /"title":"([^"]+)"/gi,
      // Pattern pour les titres dans les balises a
      /<a[^>]*>([^<]+)<\/a>/gi
    ];
    
    const linkPatterns = [
      /href="([^"]+)"/gi,
      /"url":"([^"]+)"/gi
    ];
    
    const timePatterns = [
      /<time[^>]*datetime="([^"]+)"/gi,
      /"publishedAt":"([^"]+)"/gi,
      /"pubDate":"([^"]+)"/gi
    ];
    
    let allTitles = [];
    let allLinks = [];
    let allTimes = [];
    
    // Extraire tous les titres avec tous les patterns
    patterns.forEach((pattern, index) => {
      console.log(`[parseAdvancedGoogleNewsHTML] Essai du pattern de titre #${index + 1}`);
      let match;
      let foundCount = 0;
      while ((match = pattern.exec(html)) !== null) {
        const title = cleanText(match[1]);
        if (title && title.length > 10 && !title.includes('Google') && !title.includes('Menu')) {
          allTitles.push(title);
          foundCount++;
        }
      }
      console.log(`[parseAdvancedGoogleNewsHTML] Titres trouvés avec pattern #${index + 1}: ${foundCount}`);
    });

    if (allTitles.length === 0) {
      console.warn(`[parseAdvancedGoogleNewsHTML] Aucun titre trouvé pour '${keyword}'. HTML brut (premiers 5000 caractères):\n${html.substring(0,5000)}`);
    }
    
    // Extraire tous les liens
    linkPatterns.forEach((pattern, index) => {
      console.log(`[parseAdvancedGoogleNewsHTML] Essai du pattern de lien #${index + 1}`);
      let match;
      let foundCount = 0;
      while ((match = pattern.exec(html)) !== null) {
        let link = match[1];
        foundCount++;
        if (link && (link.startsWith('http') || link.startsWith('./') || link.startsWith('/'))) {
          if (link.startsWith('./')) {
            link = `https://news.google.com${link.substring(1)}`;
          } else if (link.startsWith('/')) {
            link = `https://news.google.com${link}`;
          }
          allLinks.push(link);
        }
      }
      console.log(`[parseAdvancedGoogleNewsHTML] Liens trouvés avec pattern #${index + 1}: ${foundCount}`);
    });
    
    // Extraire toutes les dates
    timePatterns.forEach((pattern, index) => {
      console.log(`[parseAdvancedGoogleNewsHTML] Essai du pattern de date #${index + 1}`);
      let match;
      let foundCount = 0;
      while ((match = pattern.exec(html)) !== null) {
        allTimes.push(match[1]);
        foundCount++;
      }
      console.log(`[parseAdvancedGoogleNewsHTML] Dates trouvées avec pattern #${index + 1}: ${foundCount}`);
    });
    
    // Créer les articles en combinant les données
    const maxArticles = allTitles.length; // Pas de limitation d'articles
    
    for (let i = 0; i < maxArticles; i++) {
      const title = allTitles[i];
      const link = allLinks[i] || `https://news.google.com/search?q=${encodeURIComponent(keyword)}`;
      const pubDate = allTimes[i] || new Date().toISOString();
      
      if (title) {
        articles.push({
          id: `real-google-news-${keyword}-${Date.now()}-${i}`,
          title: title,
          link: link,
          url: link,
          content: `Article réel sur ${keyword}: ${title}`,
          contentSnippet: `Article réel sur ${keyword}: ${title}`,
          snippet: `Article réel sur ${keyword}: ${title}`,
          pubDate: pubDate,
          date: pubDate,
          source: 'Google News (Réel)',
          sourceName: 'Google News',
          feedId: keyword,
          isReal: true
        });
      }
    }
    
  } catch (error) {
    console.error('Erreur lors du parsing HTML avancé:', error.message);
  }
  
  return articles;
}

/**
 * Essaie des sources d'actualités alternatives
 * @param {string} keyword - Mot-clé recherché
 * @param {Array} allArticles - Tableau d'articles à compléter
 */
async function tryAlternativeNewsSources(keyword, allArticles) {
  const alternativeSources = [
    `https://www.bing.com/news/search?q=${encodeURIComponent(keyword)}&format=rss`,
    `https://news.yahoo.com/rss/search?p=${encodeURIComponent(keyword)}`,
    `https://feeds.feedburner.com/google/news/${encodeURIComponent(keyword)}`
  ];
  
  for (const sourceUrl of alternativeSources) {
    try {
      const response = await fetch(sourceUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NewsBot/1.0)',
          'Accept': 'application/rss+xml, application/xml, text/xml'
        },
        signal: AbortSignal.timeout(15000)
      });
      
      if (response.ok) {
        const xmlText = await response.text();
        const rssArticles = parseRSSContent(xmlText, keyword);
        
        rssArticles.forEach(article => {
          if (!allArticles.some(existing => existing.title === article.title)) {
            allArticles.push(article);
          }
        });
        
        console.log(`Trouvé ${rssArticles.length} articles depuis source alternative`);
      }
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
    } catch (error) {
      console.warn(`Erreur avec source alternative ${sourceUrl}:`, error.message);
    }
  }
}

/**
 * Parse le contenu RSS pour extraire les articles
 * @param {string} xmlText - Contenu XML/RSS
 * @param {string} keyword - Mot-clé recherché
 * @returns {Array} Articles extraits
 */
function parseRSSContent(xmlText, keyword) {
  const articles = [];
  
  try {
    // Patterns pour extraire les éléments RSS
    const itemRegex = /<item[^>]*>([\s\S]*?)<\/item>/gi;
    const titleRegex = /<title[^>]*>([\s\S]*?)<\/title>/i;
    const linkRegex = /<link[^>]*>([\s\S]*?)<\/link>/i;
    const descRegex = /<description[^>]*>([\s\S]*?)<\/description>/i;
    const pubDateRegex = /<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i;
    
    let itemMatch;
    let itemIndex = 0;
    
    while ((itemMatch = itemRegex.exec(xmlText)) !== null) {
      const itemContent = itemMatch[1];
      
      const titleMatch = titleRegex.exec(itemContent);
      const linkMatch = linkRegex.exec(itemContent);
      const descMatch = descRegex.exec(itemContent);
      const pubDateMatch = pubDateRegex.exec(itemContent);
      
      if (titleMatch) {
        const title = cleanText(titleMatch[1]);
        const link = linkMatch ? cleanText(linkMatch[1]) : `https://example.com/news/${keyword}`;
        const description = descMatch ? cleanText(descMatch[1]) : `Article sur ${keyword}`;
        const pubDate = pubDateMatch ? cleanText(pubDateMatch[1]) : new Date().toISOString();
        
        if (title && title.length > 5) {
          articles.push({
            id: `rss-real-${keyword}-${Date.now()}-${itemIndex}`,
            title: title,
            link: link,
            url: link,
            content: description,
            contentSnippet: description,
            snippet: description,
            pubDate: pubDate,
            date: pubDate,
            source: 'RSS Feed (Réel)',
            sourceName: 'RSS Feed',
            feedId: keyword,
            isReal: true
          });
        }
      }
      
      itemIndex++;
    }
    
  } catch (error) {
    console.error('Erreur lors du parsing RSS:', error.message);
  }
  
  return articles;
}

/**
 * Micro-scraping Google News natif sans dépendances
 * @param {string} keyword - Mot-clé à rechercher
 * @param {boolean} preview - Mode prévisualisation (5 articles) ou complet
 * @returns {Promise<Array>} Articles trouvés
 */
export async function getGoogleNewsArticles(keyword, preview = false) {
  try {
    // Toujours essayer de récupérer de vrais articles, même en prévisualisation
    console.log(`Récupération d'articles réels pour: ${keyword} (preview: ${preview})`);
    const realArticles = await getRealGoogleNewsArticles(keyword);
    
    // En mode prévisualisation, limiter à 10 articles pour des raisons de performance
    if (preview && realArticles.length > 10) {
      console.log(`Limitation à 10 articles pour la prévisualisation`);
      return realArticles.slice(0, 10);
    }
    
    // Si aucun article réel trouvé, retourner un tableau vide
    if (realArticles.length === 0) {
      console.log(`Aucun article réel trouvé pour: ${keyword}`);
      return [];
    }

    // Sauvegarder les articles dans le localStorage (seulement pour les feeds complets)
    if (!preview && typeof window !== 'undefined') {
      try {
        const existingArticles = JSON.parse(localStorage.getItem('achatnews_articles') || '[]');
        const newArticles = [...existingArticles, ...realArticles];
        // Dédupliquer les articles par URL
        const uniqueArticles = Array.from(new Map(newArticles.map(article => [article.url, article])).values());
        localStorage.setItem('achatnews_articles', JSON.stringify(uniqueArticles));
      } catch (error) {
        console.error('Erreur lors de la sauvegarde des articles:', error);
      }
    }

    return realArticles;
  } catch (error) {
    console.error(`Erreur lors de la récupération des articles pour ${keyword}:`, error);
    // En cas d'erreur, retourner un tableau vide
    return [];
  }
}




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

/**
 * Lit un flux RSS via l'API interne (version simplifiée)
 * @param {string} url - URL du flux RSS
 * @returns {Promise<Array>} Articles du flux
 */
export async function readRSSFeed(url) {
  try {
    console.log(`Lecture du flux RSS: ${url}`);
    
    // Utiliser l'API RSS interne qui fonctionne bien
    const apiUrl = `http://localhost:3000/api/rss?url=${encodeURIComponent(url)}`;
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(20000) // Timeout de 20 secondes
    });

    if (response.ok) {
      const data = await response.json();
      
      if (Array.isArray(data) && data.length > 0) {
        console.log(`Récupération de ${data.length} articles du flux RSS`);
        return data.map(item => {
          const articleUrl = item.link || item.url || '';
          const extractedSource = extractSourceFromUrl(articleUrl);
          const finalSource = (item.source && item.source.name) || item.source || extractedSource;
          
          return {
            id: item.id || item.link || `rss-${Date.now()}-${Math.random()}`,
            title: cleanText(item.title || ''),
            url: articleUrl,
            snippet: cleanText(item.description || item.snippet || item.contentSnippet || ''),
            date: item.pubDate || item.isoDate || new Date().toISOString(),
            pubDate: item.pubDate || item.isoDate || new Date().toISOString(),
            source: finalSource
          };
        });
      }
    }
    
    console.log('Aucun article trouvé dans le flux RSS');
    return [];
    
  } catch (error) {
    console.error(`Erreur lors de la lecture du flux RSS ${url}:`, error.message);
    return [];
  }
}

/**
 * Filtre les articles selon les critères d'inclusion/exclusion
 */
export function filterArticles(articles, includeKeywords = [], excludeKeywords = []) {
  if (!articles?.length) return [];
  if (!includeKeywords?.length && !excludeKeywords?.length) return articles;

  return articles.filter(article => {
    const text = `${article.title} ${article.snippet}`.toLowerCase();
    
    // Vérifier les mots-clés d'exclusion
    if (excludeKeywords?.length) {
      if (excludeKeywords.some(kw => text.includes(kw.toLowerCase()))) {
        return false;
      }
    }

    // Vérifier les mots-clés d'inclusion
    if (includeKeywords?.length) {
      return includeKeywords.some(kw => text.includes(kw.toLowerCase()));
    }

    return true;
  });
}