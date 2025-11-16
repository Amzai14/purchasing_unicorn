/**
 * Utility to process article URLs and extract the real source URL
 * Handles Google News redirects by using the link URL for scraping
 * @param {Object} article - Article object
 * @returns {Object} - Article with processed sourceUrl
 */
export function processArticleUrls(article) {
  if (!article) return article;

  // Extract the main link (might be Google News URL)
  const mainLink = article.url || article.link || article.guid;
  
  // Extract the sourceUrl (might be just homepage)
  let sourceUrl = article.sourceUrl || article.source?.url;

  console.log('[GoogleNewsDecoder] Processing article URLs:', {
    mainLink,
    sourceUrl,
    sourceUrlType: typeof sourceUrl,
    hasSourceUrl: !!sourceUrl
  });

  // If sourceUrl is missing, generic, or is a Google News URL, use the main link
  const isGenericUrl = sourceUrl && (
    sourceUrl === 'https://www.bbc.com' ||
    sourceUrl === 'https://www.bbc.com/' ||
    sourceUrl.match(/^https?:\/\/[^\/]+\/?$/) || // Just domain, no path
    sourceUrl.includes('news.google.com')
  );

  console.log('[GoogleNewsDecoder] isGenericUrl:', isGenericUrl, 'Checks:', {
    exactMatch: sourceUrl === 'https://www.bbc.com',
    exactMatchSlash: sourceUrl === 'https://www.bbc.com/',
    regexMatch: sourceUrl ? !!sourceUrl.match(/^https?:\/\/[^\/]+\/?$/) : false,
    hasGoogleNews: sourceUrl ? sourceUrl.includes('news.google.com') : false
  });

  if (!sourceUrl || isGenericUrl) {
    console.log('[GoogleNewsDecoder] ✓ Using main link instead of generic sourceUrl:', {
      originalSourceUrl: sourceUrl,
      mainLink: mainLink
    });
    sourceUrl = mainLink;
  } else {
    console.log('[GoogleNewsDecoder] ✗ Keeping original sourceUrl (not generic)');
  }

  return {
    ...article,
    sourceUrl: sourceUrl,
    originalSourceUrl: article.sourceUrl // Keep original for reference
  };
}

