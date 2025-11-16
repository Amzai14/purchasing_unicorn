// app/services/rssService.js

// We'll use a server-side API route for fetching and parsing RSS feeds to avoid CORS issues.

/**
 * Fetches and parses an RSS feed from a given URL via an API route.
 * @param {string} feedUrl - The URL of the RSS feed.
 * @returns {Promise<Array<Object>>} A promise that resolves to an array of articles.
 * Each article object should have: { title, url, snippet, date, source, id (optional) }
 */
export async function fetchRSSFeed(feedUrl, feedId = null, feedName = null) {
  if (!feedUrl) {
    console.error('RSS feed URL is required.');
    return [];
  }

  console.log(`Fetching RSS feed from: ${feedUrl}`);

  // Côté client : utiliser l'API
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try {
      const feedIdParam = feedId ? `&feedId=${encodeURIComponent(feedId)}` : '';
      
      // Créer un AbortController avec timeout de 50 secondes (marge de sécurité par rapport au serveur)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort('Request timeout after 50 seconds');
      }, 50000);
      
      let response;
      try {
        response = await fetch(`/api/rss?url=${encodeURIComponent(feedUrl)}${feedIdParam}`, {
          signal: controller.signal
        });
      } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
          throw new Error(`Timeout: La requête pour ${feedUrl} a pris plus de 50 secondes`);
        }
        throw error;
      }
      
      clearTimeout(timeoutId);
      if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          try {
            errorData = await response.json();
          } catch (e) {
            // Si response.json() échoue même avec le bon content-type, lire en texte
            const errorText = await response.text();
            console.error(`Error reading error response for ${feedUrl}:`, e, 'Response text:', errorText);
            throw new Error(`HTTP ${response.status}: Unable to parse error response`);
          }
        } else {
          const errorText = await response.text();
          console.error(`Non-JSON error response for ${feedUrl}:`, errorText);
          throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
        }
        
        console.error(`Error fetching RSS feed from ${feedUrl}:`, errorData);
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }
      
      const data = await response.json();
      console.log(`Successfully fetched ${data.articles?.length || 0} articles from ${feedUrl}`);
      return data.articles || [];
      
    } catch (error) {
      console.error(`Error fetching or parsing RSS feed from ${feedUrl} via API:`, error);
      return [];
    }
  }
  
  // Côté serveur : appeler directement fetchRSSFeedDirect
  console.log(`Server-side: calling fetchRSSFeedDirect for ${feedUrl}`);
  try {
    return await fetchRSSFeedDirect(feedUrl, feedId, feedName);
  } catch (error) {
    console.error(`Error fetching RSS feed from ${feedUrl} on server:`, error);
    return [];
  }
}

/**
 * Fetches and parses an RSS feed directly (server-side)
 * @param {string} feedUrl - The URL of the RSS feed
 * @param {string} feedId - Optional feed ID
 * @param {string} feedName - Optional feed name
 * @returns {Promise<Array<Object>>} Array of articles
 */
export async function fetchRSSFeedDirect(feedUrl, feedId = null, feedName = null) {
  if (!feedUrl) {
    console.error('RSS feed URL is required.');
    return [];
  }

  console.log(`Fetching RSS feed directly from: ${feedUrl}`);

  try {
    // Import XMLParser for server-side use
    const { XMLParser } = await import('fast-xml-parser');
    
    const response = await fetch(feedUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'AchatNews RSS Reader 1.0',
        'Accept': 'application/rss+xml, application/xml, text/xml'
      },
      signal: AbortSignal.timeout(30000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const xmlData = await response.text();
    
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      textNodeName: '#text',
      parseAttributeValue: true,
      trimValues: true
    });
    
    const parsed = parser.parse(xmlData);
    let items = [];
    
    // Extract items from different RSS formats
    if (parsed.rss?.channel?.item) {
      items = Array.isArray(parsed.rss.channel.item) ? parsed.rss.channel.item : [parsed.rss.channel.item];
    } else if (parsed.feed?.entry) {
      items = Array.isArray(parsed.feed.entry) ? parsed.feed.entry : [parsed.feed.entry];
    }
    
    // Convert to standard format
    const articles = items.map((item, index) => {
      const title = item.title?.['#text'] || item.title || '';
      const link = item.link?.['@_href'] || item.link || item.guid?.['#text'] || item.guid || '';
      const description = item.description?.['#text'] || item.description || item.summary?.['#text'] || item.summary || '';
      const pubDate = item.pubDate || item.published || item['dc:date'] || new Date().toISOString();
      
      // Clean description and extract excerpt
      const cleanDescription = description.replace(/<[^>]*>/g, '').trim();
      const excerpt = cleanDescription.substring(0, 300);
      
      return {
        id: `${feedId || 'rss'}-${index}-${Date.now()}`,
        title: title.trim(),
        url: link.trim(),
        snippet: excerpt,
        contentSnippet: excerpt, // Ensure contentSnippet is set for consistency
        description: cleanDescription, // Keep full description
        publishedAt: new Date(pubDate).toISOString(),
        source: feedName || 'RSS Feed',
        feedId: feedId || 'rss'
      };
    }).filter(article => article.title && article.url);
    
    console.log(`Successfully fetched ${articles.length} articles from ${feedUrl}`);
    return articles;
    
  } catch (error) {
    console.error(`Error fetching RSS feed directly from ${feedUrl}:`, error.message);
    return [];
  }
}

/**
 * Alternative implementation using direct RSS parsing (commented out)
 * This would be used if we want to parse RSS feeds directly in the browser
 * using a library like 'rss-parser'. However, this approach might face CORS issues
 * when fetching from external RSS feeds.
 */
/*
export async function fetchRSSFeedDirect(feedUrl) {
  // This would require installing 'rss-parser': npm install rss-parser
  // const Parser = require('rss-parser');
  // const parser = new Parser();
  
  try {
    // const feed = await parser.parseURL(feedUrl);
    // return feed.items.map(item => ({
    //   title: item.title,
    //   url: item.link,
    //   snippet: item.contentSnippet || item.content,
    //   date: item.isoDate || item.pubDate,
    //   source: feed.title || 'RSS Feed'
    // }));
    return [];
  } catch (error) {
    console.error(`Error fetching RSS feed from ${feedUrl}:`, error);
    // Handle CORS or Network errors
    if (error.message && (error.message.includes('CORS') || error.message.includes('NetworkError'))) {
      console.warn("CORS or Network Error detected. Consider using a proxy or server-side fetching.");
    }
    return [];
  }
}
*/