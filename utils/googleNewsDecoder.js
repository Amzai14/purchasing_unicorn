/**
 * Utility functions for decoding Google News URLs
 * Works in both browser (client-side) and Node.js (server-side)
 */

/**
 * Check if a URL is a Google News URL
 * @param {string} url - URL to check
 * @returns {boolean} - True if it's a Google News URL
 */
export function isGoogleNewsUrl(url) {
  if (!url) return false;
  return url.includes('news.google.com/rss/articles/') || url.includes('news.google.com/articles/');
}

/**
 * Check if a URL is just a homepage (no specific article path)
 * @param {string} url - URL to check
 * @returns {boolean} - True if it's a homepage URL
 */
export function isHomepageUrl(url) {
  if (!url) return true;
  try {
    const urlObj = new URL(url);
    const path = urlObj.pathname;
    // Consider it a homepage if path is just / or empty or very short
    return !path || path === '/' || path.length <= 3;
  } catch {
    return true;
  }
}

/**
 * Decode Google News URL to extract the real article URL
 * Works in both browser and Node.js environments
 * @param {string} url - Google News URL to decode
 * @returns {string|null} - Real article URL or null if decoding fails
 */
export function decodeGoogleNewsUrl(url) {
  try {
    if (!url || !isGoogleNewsUrl(url)) {
      return null;
    }

    // Check for direct URL parameter first
    try {
      const parsed = new URL(url);
      const directUrl = parsed.searchParams.get('url');
      if (directUrl) {
        console.log('[GoogleNewsDecoder] Found direct URL parameter:', directUrl);
        return directUrl;
      }
    } catch (e) {
      // Ignore URL parsing errors
    }

    // Extract token from URL
    const match = url.match(/\/articles\/([^?]+)/);
    if (!match || !match[1]) {
      console.warn('[GoogleNewsDecoder] No token found in URL');
      return null;
    }

    let articleToken = match[1];
    
    // Convert URL-safe base64 to standard base64
    articleToken = articleToken.replace(/-/g, '+').replace(/_/g, '/');
    const padding = articleToken.length % 4;
    if (padding) {
      articleToken += '='.repeat(4 - padding);
    }

    // Decode token - use appropriate method based on environment
    let decoded;
    if (typeof window !== 'undefined' && typeof atob !== 'undefined') {
      // Browser environment
      decoded = atob(articleToken);
    } else if (typeof Buffer !== 'undefined') {
      // Node.js environment
      const buffer = Buffer.from(articleToken, 'base64');
      decoded = buffer.toString('utf8');
    } else {
      console.warn('[GoogleNewsDecoder] No base64 decoder available');
      return null;
    }

    // Extract URLs from decoded content
    const urlRegex = /(https?:\/\/[^\s"'<>\)\]]+)/g;
    const urls = [];
    let urlMatch;

    while ((urlMatch = urlRegex.exec(decoded)) !== null) {
      const candidateUrl = urlMatch[1];
      // Filter out Google URLs and keep real sources
      if (candidateUrl &&
          !candidateUrl.includes('news.google.com') &&
          !candidateUrl.includes('google.com/url') &&
          !candidateUrl.includes('googleusercontent.com') &&
          !candidateUrl.includes('google-analytics.com')) {
        urls.push(candidateUrl);
      }
    }

    if (urls.length > 0) {
      const realUrl = urls[0];
      console.log('[GoogleNewsDecoder] ✓ Extracted real URL:', realUrl);
      return realUrl;
    } else {
      console.warn('[GoogleNewsDecoder] ✗ No valid URLs found in decoded token');
      return null;
    }
  } catch (error) {
    console.error('[GoogleNewsDecoder] Error decoding Google News URL:', error);
    return null;
  }
}

/**
 * Process an article object and decode its Google News URLs
 * @param {object} article - Article object
 * @returns {object} - Article with decoded sourceUrl
 */
export function processArticleUrls(article) {
  if (!article) return article;

  // Extract sourceUrl with priority order
  let sourceUrl = article.sourceUrl || article.source?.url || article.url || article.link;

  // Try to decode Google News URL if present
  const isGoogleNews = sourceUrl && isGoogleNewsUrl(sourceUrl);
  if (isGoogleNews) {
    const decodedUrl = decodeGoogleNewsUrl(sourceUrl);
    if (decodedUrl) {
      sourceUrl = decodedUrl;
    }
  }

  // Also check the main link if sourceUrl is still Google News or just a homepage
  const mainLink = article.url || article.link;
  if (mainLink && isGoogleNewsUrl(mainLink) && isHomepageUrl(sourceUrl)) {
    const decodedMainLink = decodeGoogleNewsUrl(mainLink);
    if (decodedMainLink) {
      sourceUrl = decodedMainLink;
    }
  }

  return {
    ...article,
    sourceUrl: sourceUrl
  };
}

