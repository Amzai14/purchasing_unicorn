// app/api/rss/route.js
// Utilisation de fetch natif au lieu d'axios
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { NextResponse } from 'next/server';

// Simple in-memory cache for RSS feeds
const rssCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Clean up expired cache entries
function cleanCache() {
  const now = Date.now();
  for (const [key, value] of rssCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      rssCache.delete(key);
    }
  }
}

// Note: Cache cleanup is handled by the cleanCache function when needed
// setInterval is not recommended in API routes

// Utilisation de fast-xml-parser pour le parsing RSS.

/**
 * Nettoie le XML avant parsing pour corriger les problèmes courants
 * @param {string} xmlData - Données XML brutes
 * @returns {string} - XML nettoyé
 */
function cleanXML(xmlData) {
  if (!xmlData) return '';
  
  try {
    // Remplacer les & non échappés par &amp; (sauf s'ils font déjà partie d'une entité valide)
    let cleanedXml = xmlData.replace(/&(?![a-zA-Z0-9#]{1,7};)/g, '&amp;');
    
    // Corriger les guillemets non échappés dans les attributs
    cleanedXml = cleanedXml.replace(/="([^"]*?)"([^>]*?)>/g, (match, content, rest) => {
      // Échapper les guillemets à l'intérieur du contenu d'attribut
      const escapedContent = content.replace(/"/g, '&quot;');
      return `="${escapedContent}"${rest}>`;
    });
    
    // Corriger les attributs sans valeur (comme <tag attr>)
    cleanedXml = cleanedXml.replace(/(<[^>]+)(\s+)([a-zA-Z0-9_-]+)(\s+|>)/g, (match, prefix, space1, attrName, suffix) => {
      // Si l'attribut n'a pas de valeur et est suivi d'un espace ou >
      if (suffix === '>' || suffix.startsWith(' ')) {
        return `${prefix}${space1}${attrName}="${attrName}"${suffix === '>' ? '>' : ' '}`;
      }
      return match;
    });
    
    // Supprimer les caractères de contrôle invalides
    cleanedXml = cleanedXml.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    
    // Corriger les balises auto-fermantes malformées
    cleanedXml = cleanedXml.replace(/<([^>]+?)\s*\/\s*>/g, '<$1/>');
    
    // Corriger les entités HTML courantes qui ne sont pas valides en XML
    cleanedXml = cleanedXml
      .replace(/&nbsp;/g, '&#160;')
      .replace(/&copy;/g, '&#169;')
      .replace(/&reg;/g, '&#174;')
      .replace(/&trade;/g, '&#8482;')
      .replace(/&mdash;/g, '&#8212;')
      .replace(/&ndash;/g, '&#8211;')
      .replace(/&hellip;/g, '&#8230;')
      .replace(/&lsquo;/g, '&#8216;')
      .replace(/&rsquo;/g, '&#8217;')
      .replace(/&ldquo;/g, '&#8220;')
      .replace(/&rdquo;/g, '&#8221;')
      .replace(/&apos;/g, '&#39;');
    
    // Supprimer les commentaires XML qui pourraient causer des problèmes
    cleanedXml = cleanedXml.replace(/<!--[\s\S]*?-->/g, '');
    
    // Supprimer les balises CDATA vides qui peuvent causer des problèmes
    cleanedXml = cleanedXml.replace(/<\!\[CDATA\[\]\]>/g, '');
    
    // Corriger les dates invalides (remplacer par la date actuelle)
    cleanedXml = cleanedXml.replace(/<pubDate>[^<]*?Invalid Date[^<]*?<\/pubDate>/g, 
      `<pubDate>${new Date().toUTCString()}</pubDate>`);
    
    return cleanedXml;
  } catch (error) {
    console.error('Erreur lors du nettoyage XML:', error);
    return xmlData; // Retourner le XML original en cas d'erreur
  }
}

async function parseRSS(xmlData, feedId = null) {
  const cleanedXml = cleanXML(xmlData);
  console.log('cleanedXml:', cleanedXml); // Log added for debugging

  const parserOptions = {
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    textNodeName: "#text",
    parseTagValue: true,
    parseAttributeValue: true,
    trimValues: true,
    removeNSPrefix: false, // Garder les préfixes pour media:content, media:thumbnail
    allowBooleanAttributes: true,
    // Préserver les namespaces media pour l'extraction d'images
    preserveOrder: false,
    // fast-xml-parser ne transforme pas les noms de tag/attribut en minuscules par défaut
    // mais on peut le faire manuellement si nécessaire après le parsing
  };

  try {
    const validationResult = XMLValidator.validate(cleanedXml);
    if (validationResult !== true) {
      console.warn('XML invalide:', validationResult.err);
      // On tente quand même le parsing, fast-xml-parser est parfois permissif
    }

    const parser = new XMLParser(parserOptions);
    const result = parser.parse(cleanedXml);
    console.log('parser result:', JSON.stringify(result, null, 2)); // Log added for debugging

    let channel = result.rss ? result.rss.channel : result.feed;
    console.log('channel before check:', JSON.stringify(channel, null, 2)); // Log added for debugging
    if (!channel) {
        // Tentative de trouver le channel à la racine si pas de rss/feed wrapper
        if (result.channel) channel = result.channel;
        else if (Array.isArray(result.item)) { // Cas où il n'y a que des items à la racine (rare)
            channel = { item: result.item, title: 'Flux RSS (items seuls)' };
        } else {
            console.error('Structure de flux RSS non reconnue ou vide après parsing fast-xml-parser:', result);
            throw new Error('Structure de flux RSS non reconnue ou vide.');
        }
    }

    const items = channel.item || channel.entry || [];
    const feedItems = Array.isArray(items) ? items : (items ? [items] : []); // S'assurer que c'est un tableau, même s'il n'y a qu'un item ou aucun
    console.log('feedItems:', JSON.stringify(feedItems, null, 2)); // Log added for debugging

    const feedTitle = (typeof channel.title === 'object' ? channel.title['#text'] : channel.title) || 'Flux RSS';

    const articles = feedItems.map(item => {
      try {
        return parseRSSItem(item, feedId, feedTitle);
      } catch (articleError) {
        console.error('Erreur lors du traitement d\'un article:', articleError, item);
        return null;
      }
    }).filter(article => article !== null);

    return { feedTitle, articles };

  } catch (error) {
    console.error('Erreur lors du parsing RSS avec fast-xml-parser:', error);
    // Renvoyer une promesse rejetée pour être cohérent avec l'ancienne implémentation
    throw error; // Lancer l'erreur pour être attrapée par le bloc catch de GET
  }
}

/**
 * Parse un item RSS individuel avec gestion spéciale pour Google News
 * @param {Object} item - L'item RSS parsé
 * @param {string} feedId - L'ID du feed
 * @param {string} feedTitle - Le titre du feed
 * @returns {Object} Article parsé
 */
function parseRSSItem(item, feedId, feedTitle) {
  const he = require('he');
  const { v4: uuid } = require('uuid');
  
  // Extraction du titre avec décodage HTML et suppression des balises
  const htmlTitle = item.title || '';
  let plainTitle = he.decode(htmlTitle.toString())
                      .replace(/<\/?[^>]+(>|$)/g, '') // supprime les balises HTML
                      .trim();
  
  // Nettoyage supplémentaire du titre
  plainTitle = plainTitle
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ') // Remplace les espaces multiples par un seul espace
    .replace(/\u2013/g, '-') // Remplace le tiret moyen par un tiret simple
    .replace(/\u2014/g, '-') // Remplace le tiret cadratin par un tiret simple
    .replace(/\u2018|\u2019/g, "'") // Remplace les guillemets simples typographiques
    .replace(/\u201C|\u201D/g, '"') // Remplace les guillemets doubles typographiques
    .replace(/\u2026/g, '...') // Remplace les points de suspension typographiques
    .trim();

  // Google News place l'URL de l'article dans <link>
  const link = (item.link || item.guid || '').toString().trim();
  
  // Gestion spéciale pour les liens Atom (tableau d'objets)
  let finalLink = link;
  if (Array.isArray(item.link)) {
    const alternateLink = item.link.find(l => l['@_rel'] === 'alternate' && l['@_href']);
    if (alternateLink) finalLink = alternateLink['@_href'];
    else if (item.link[0] && item.link[0]['@_href']) finalLink = item.link[0]['@_href'];
    else if (item.link[0] && typeof item.link[0] === 'string') finalLink = item.link[0];
  } else if (item.link && item.link['@_href']) {
    finalLink = item.link['@_href'];
  }

  // Si link est vide, prendre guid à la place pour éviter les problèmes de déduplication
  if (!finalLink && item.guid) {
    finalLink = item.guid.toString().trim();
  }

  // Extraction de la source
  let sourceName = '';
  if (item.source && item.source['#text']) {
    sourceName = item.source['#text'];
  } else if (item.source && typeof item.source === 'string') {
    sourceName = item.source;
  } else if (plainTitle.includes(' - ')) {
    // Pour Google News, la source est souvent à la fin du titre après " - "
    sourceName = plainTitle.split(' - ').pop();
  } else {
    sourceName = feedTitle || 'Source inconnue';
  }

  // Extraction de la date
  let pubDate;
  const dateStr = item.pubDate || item.published || item.updated || item.date;
  try {
    pubDate = dateStr ? new Date(dateStr) : new Date();
    if (isNaN(pubDate.getTime())) {
      pubDate = new Date();
    }
  } catch (e) {
    console.warn('Erreur de parsing de date:', e.message, dateStr);
    pubDate = new Date();
  }

  // Extraction du contenu (éviter description qui contient souvent du HTML tronqué)
  let description = '';
  if (item.summary) {
    description = item.summary.toString();
  } else if (item.content) {
    description = item.content.toString();
  } else if (item.description) {
    description = item.description.toString();
  } else if (item['content:encoded']) {
    // Certains feeds RSS utilisent content:encoded
    description = item['content:encoded'].toString();
  }
  
  // Log pour debug (seulement si description est vide pour ne pas polluer les logs)
  if (!description && (feedId || feedTitle)) {
    console.log(`[RSS Parser] No description found for article "${plainTitle.substring(0, 50)}" in feed ${feedId || feedTitle}`);
  }
  
  // Nettoyage du contenu
  if (description) {
    description = he.decode(description)
                   .replace(/<\/?[^>]+(>|$)/g, '')
                   .trim();
    
    const cleanedLength = description.length;
    const titleLength = plainTitle.length;
    
    // Détecter si la description est juste une répétition du titre
    const descriptionLower = description.toLowerCase().trim();
    const titleLower = plainTitle.toLowerCase().trim();
    
    // Détection améliorée des cas où description = titre
    const isExactTitle = descriptionLower === titleLower;
    
    // Pattern: "Titre - Source" ou "Titre | Source"
    const titleWithSourcePattern = descriptionLower.match(/^(.+?)\s*[-|—]\s*(.+)$/);
    const isTitleWithSource = titleWithSourcePattern && 
                               descriptionLower.replace(/\s*[-|—]\s*.+$/, '').trim() === titleLower;
    
    // Pattern: "Titre Source" (sans séparateur, juste le titre suivi du nom de domaine)
    // Ex: "Title en-contact.com" ou "Title example.com"
    const domainPattern = /\.(com|org|net|fr|de|es|it|uk|co|io|eu|gov|edu)$/i;
    const endsWithDomain = domainPattern.test(descriptionLower);
    const withoutDomain = endsWithDomain 
      ? descriptionLower.replace(/\s+[a-z0-9.-]+\.[a-z]{2,}$/i, '').trim()
      : descriptionLower;
    const isTitleWithDomain = endsWithDomain && withoutDomain === titleLower;
    
    // Pattern: Description commence par le titre complet
    const startsWithTitle = descriptionLower.startsWith(titleLower) && 
                            cleanedLength <= titleLength + 50; // Seulement si pas beaucoup plus long
    
    // Si description contient principalement le titre (plus de 80% des mots significatifs)
    const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
    let isMostlyTitle = false;
    if (titleWords.length > 0) {
      const titleWordsInDescription = titleWords.filter(word => descriptionLower.includes(word)).length;
      isMostlyTitle = (titleWordsInDescription / titleWords.length) > 0.8 && cleanedLength < titleLength + 40;
    }
    
    // Filtrer si c'est clairement juste le titre sans contenu utile
    if (isExactTitle || 
        isTitleWithSource || 
        isTitleWithDomain || 
        (startsWithTitle && cleanedLength < titleLength + 30) ||
        isMostlyTitle) {
      // Si c'est juste le titre, laisser vide pour que le frontend puisse scraper le vrai contenu
      console.log(`[RSS Parser] Filtered out title-only description for "${plainTitle.substring(0, 50)}"`);
      description = '';
    }
  }

  // Extraction de l'image
  let imageUrl = null;
  
  // 1. Vérifier media:content
  if (item['media:content'] && item['media:content']['@_url']) {
    imageUrl = item['media:content']['@_url'];
  }
  // 2. Vérifier enclosure
  else if (item.enclosure) {
    if (item.enclosure['@_url']) {
      imageUrl = item.enclosure['@_url'];
    } else if (item.enclosure['@_href']) {
      imageUrl = item.enclosure['@_href'];
    }
  }
  // 3. Vérifier media:thumbnail
  else if (item['media:thumbnail'] && item['media:thumbnail']['@_url']) {
    imageUrl = item['media:thumbnail']['@_url'];
  }
  // 4. Fallback: chercher dans le contenu HTML
  else if (item.description || item.content || item.summary) {
    const htmlContent = item.description || item.content || item.summary;
    const imgMatch = htmlContent.toString().match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
    if (imgMatch && imgMatch[1]) {
      imageUrl = imgMatch[1];
    }
  }

  // Extraction de l'URL de la source RÉELLE (pas Google News)
  let sourceUrl = '';
  
  // 1. Vérifier si le lien est un Google News redirect
  const isGoogleNews = finalLink && (finalLink.includes('news.google.com/rss/articles/') || finalLink.includes('news.google.com/articles/'));
  
  if (isGoogleNews) {
    console.log('[RSS Parser] Detected Google News URL, attempting to extract real source...');
    // Essayer de décoder l'URL Google News pour obtenir la source réelle
    try {
      // Extraire le token base64 depuis l'URL Google News
      const match = finalLink.match(/\/articles\/([^?]+)/);
      if (match && match[1]) {
        let articleToken = match[1];
        // Convertir URL-safe base64 en base64 standard
        articleToken = articleToken.replace(/-/g, '+').replace(/_/g, '/');
        const padding = articleToken.length % 4;
        if (padding) {
          articleToken += '='.repeat(4 - padding);
        }
        
        // Décoder le token
        const decoded = Buffer.from(articleToken, 'base64').toString('utf8');
        
        // Chercher les URLs dans le contenu décodé
        const urlRegex = /(https?:\/\/[^\s"'<>\)\]]+)/g;
        const urls = [];
        let urlMatch;
        while ((urlMatch = urlRegex.exec(decoded)) !== null) {
          const url = urlMatch[1];
          // Filtrer les URLs Google
          if (url && 
              !url.includes('news.google.com') &&
              !url.includes('google.com/url') &&
              !url.includes('googleusercontent.com')) {
            urls.push(url);
          }
        }
        
        if (urls.length > 0) {
          // Prendre la première URL valide qui n'est PAS une homepage
          for (const url of urls) {
            try {
              const urlObj = new URL(url);
              const isHomepage = urlObj.pathname === '/' || urlObj.pathname === '';
              if (!isHomepage) {
                sourceUrl = url;
                console.log('[RSS Parser] ✓ Extracted real article URL from Google News (not homepage):', sourceUrl);
                break;
              }
            } catch (e) {
              // If URL parsing fails, use it anyway
              sourceUrl = url;
              break;
            }
          }
          
          // If all URLs were homepages, use the first one as fallback
          if (!sourceUrl && urls.length > 0) {
            sourceUrl = urls[0];
            console.warn('[RSS Parser] ⚠️ All decoded URLs were homepages, using first as fallback:', sourceUrl);
          }
        }
      }
    } catch (error) {
      console.warn('[RSS Parser] ✗ Failed to decode Google News URL:', error.message);
    }
  }
  
  // 2. Si pas d'URL extraite de Google News, vérifier le tag source RSS standard
  // MAIS vérifier que ce n'est pas une homepage
  if (!sourceUrl && item.source) {
    let candidateUrl = '';
    if (item.source['@_url']) {
      candidateUrl = item.source['@_url'];
    } else if (typeof item.source === 'object' && item.source.url) {
      candidateUrl = item.source.url;
    }
    
    if (candidateUrl) {
      try {
        const urlObj = new URL(candidateUrl);
        const isHomepage = urlObj.pathname === '/' || urlObj.pathname === '';
        if (!isHomepage) {
          sourceUrl = candidateUrl;
        } else {
          console.warn('[RSS Parser] ⚠️ source.url is homepage, skipping:', candidateUrl);
        }
      } catch (e) {
        sourceUrl = candidateUrl;
      }
    }
  }
  
  // 3. Fallback: utiliser le lien de l'article (Google News si aucune autre option)
  if (!sourceUrl) {
    sourceUrl = finalLink || '';
  }

  // Normaliser l'extrait - seulement si on a une vraie description (pas juste le titre)
  // Ne pas créer d'extrait à partir du titre - laisser vide pour que le frontend puisse scraper
  const excerpt = description ? description.substring(0, 300) : '';
  const fullExcerpt = description || '';
  
  // Pour garantir la cohérence, s'assurer que tous les champs d'excerpt sont remplis
  return {
    id: finalLink || uuid(), // clé unique fiable
    title: plainTitle || 'Sans titre',
    link: finalLink || '#',
    url: finalLink || '#', // Alias pour compatibilité
    pubDate: pubDate.toISOString(),
    isoDate: pubDate.toISOString(),
    contentSnippet: excerpt, // Champ principal pour l'extrait
    snippet: excerpt, // Alias pour compatibilité
    description: fullExcerpt, // Description complète
    summary: fullExcerpt, // Alias
    fullContent: fullExcerpt,
    guid: item.guid || finalLink,
    source: {
      name: sourceName,
      url: sourceUrl
    },
    sourceName: sourceName, // Alias direct pour faciliter l'accès
    sourceUrl: sourceUrl, // Ajout de la propriété sourceUrl
    category: '',
    author: item.author || '',
    enclosure: null,
    comments: '',
    image: imageUrl, // Ajout du champ image
    feedId: feedId // très important pour le compteur
  };
}



export async function GET(request) {
  const { searchParams } = new URL(request.url);
  let feedUrl = searchParams.get('url');
  const feedId = searchParams.get('feedId'); // Récupérer le feedId depuis les paramètres

  console.log(`[RSS API] Request received:`, {
    feedUrl,
    feedId,
    requestUrl: request.url,
    userAgent: request.headers.get('user-agent'),
    origin: request.headers.get('origin'),
    host: request.headers.get('host')
  });

  if (!feedUrl) {
    return NextResponse.json({ error: 'URL de flux manquante' }, { status: 400 });
  }

  // Clean expired cache entries before checking
  cleanCache();
  
  // Check cache first
  const cacheKey = `${feedUrl}:${feedId}`;
  const cached = rssCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log(`[RSS API] Cache hit for: ${feedUrl}`);
    return NextResponse.json(cached.data);
  }

  // Validation de l'URL
  if (!feedUrl.startsWith('http://') && !feedUrl.startsWith('https://')) {
    console.warn('[RSS API] Relative URL detected, attempting to construct absolute URL');
    const origin = request.headers.get('origin') || 'http://localhost:3000';
    const absoluteUrl = `${origin}${feedUrl}`;
    console.log('[RSS API] Constructed absolute URL:', absoluteUrl);
    feedUrl = absoluteUrl;
  }

  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(`[RSS] fetch tentative ${attempt} : ${feedUrl}`);
      console.log('[RSS API] Fetching URL:', feedUrl);
      console.log('[RSS API] Feed ID:', feedId);
      const response = await fetch(feedUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'application/rss+xml, application/xml, text/xml, */*',
          'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
          'Cache-Control': 'no-cache',
        },
        signal: AbortSignal.timeout(15000), // 15 secondes timeout (réduit pour améliorer les performances)
        redirect: 'follow'
      });

      if (!response.ok) {
        throw new Error(`RSS ${response.status} ${response.statusText}`);
      }

      const xml = await response.text();
      console.debug('[API RSS] URL →', feedUrl);
      console.debug('[API RSS] début XML →', xml.slice(0,100));
      
      if (typeof xml !== 'string' || xml.trim().toLowerCase().startsWith('<html') || xml.includes('<html')) {
        console.warn(`[RSS] url status 502 Not RSS – retry in 3 s…`);
        if (attempt === 1) {
          await new Promise(res => setTimeout(res, 3000));
          continue;
        } else {
          throw new Error('Not RSS – HTML received');
        }
      }

      // Utilisation de la fonction parseRSS refactorée avec fast-xml-parser
      const { articles } = await parseRSS(xml, feedId);
      console.debug('[API RSS] items trouvés →', articles.length);
      console.log('[RSS API] Parsed', articles.length, 'articles. First article:', articles[0]?.title);

      if (!articles || articles.length === 0) {
        console.warn(`[RSS] Aucun article trouvé dans ${feedUrl} après parsing avec fast-xml-parser.`);
      }

      // Cache the result
      rssCache.set(cacheKey, {
        data: articles,
        timestamp: Date.now()
      });

      return NextResponse.json(articles);
    } catch (err) {
      lastError = err;
      if (attempt === 1 && (err.message.includes('Not RSS') || err.message.includes('502'))) {
        console.warn(`[RSS] url status 502 Not RSS – retry in 3 s…`);
        await new Promise(res => setTimeout(res, 3000));
        continue;
      }
      // Gestion d'erreur JSON explicite
      const errorMessage = `Erreur lors de la récupération ou du parsing du flux RSS (${feedUrl}): ${err.message}`;
      console.error(`[API RSS GET Error] Attempt ${attempt} for ${feedUrl}:`, err);
      console.error('[RSS API] Attempt', attempt, 'failed with error:', err.name, err.message);
      // Si c'est la dernière tentative, on renvoie l'erreur
      if (attempt === 2) {
        return NextResponse.json({ error: errorMessage, details: err.stack }, { status: 502 });
      }
      // Sinon, on continue pour la prochaine tentative (si applicable après le continue précédent)
    }
  }
  // Si toutes les tentatives échouent (ce code ne devrait plus être atteint si le catch gère la dernière tentative)
  const finalErrorMessage = `Échec de toutes les tentatives de récupération du flux RSS (${feedUrl}): ${lastError?.message || 'Erreur inconnue'}`;
  console.error(`[API RSS GET Error] All attempts failed for ${feedUrl}:`, lastError);
  return NextResponse.json({ error: finalErrorMessage, details: lastError?.stack }, { status: 502 });
}