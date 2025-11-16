// Service to automatically fetch excerpts for articles that don't have them
import { scrapeArticleContent } from './articleScrapingService';
import { extractRealArticleUrl } from './googleNewsUrlDecoder';

/**
 * Extracts just the excerpt (first few paragraphs) from scraped content
 * @param {string} content - Full article content
 * @returns {string} Excerpt (first 300-500 chars)
 */
function extractExcerptFromContent(content) {
  if (!content || typeof content !== 'string') return '';
  
  // Clean and extract first meaningful paragraphs
  const cleaned = content.trim();
  
  // Try to split by paragraphs (double newlines or HTML <p> tags)
  const paragraphs = cleaned.split(/\n\n+/).filter(p => p.trim().length > 50);
  
  if (paragraphs.length > 0) {
    // Take first 2-3 paragraphs, max 500 chars
    let excerpt = '';
    for (const para of paragraphs.slice(0, 3)) {
      const trimmed = para.trim().replace(/<[^>]*>/g, '').trim();
      if (trimmed.length > 30) {
        excerpt += trimmed + ' ';
        if (excerpt.length > 500) break;
      }
    }
    return excerpt.trim().substring(0, 500);
  }
  
  // Fallback: first 500 chars
  return cleaned.substring(0, 500).trim();
}

/**
 * Fetches excerpt for a single article URL
 * @param {string} articleUrl - URL of the article
 * @param {Object} fallback - Fallback data (title, etc.)
 * @returns {Promise<string>} Excerpt text
 */
export async function fetchExcerptForArticle(articleUrl, fallback = {}) {
  if (!articleUrl || typeof articleUrl !== 'string') {
    return '';
  }
  
  try {
    console.log(`[Excerpt Service] Fetching excerpt for: ${articleUrl.substring(0, 80)}...`);
    
    // Use the existing scraping service but only extract excerpt
    const scraped = await scrapeArticleContent(articleUrl, fallback);
    
    if (scraped && scraped.content) {
      const excerpt = extractExcerptFromContent(scraped.content);
      if (excerpt && excerpt.length > 50) {
        console.log(`[Excerpt Service] ✓ Extracted excerpt (${excerpt.length} chars) for: ${articleUrl.substring(0, 50)}...`);
        return excerpt;
      }
    }
    
    // If scraping failed but we have fallback excerpt, use it
    if (fallback.excerpt && typeof fallback.excerpt === 'string' && fallback.excerpt.length > 50) {
      console.log(`[Excerpt Service] Using fallback excerpt for: ${articleUrl.substring(0, 50)}...`);
      return fallback.excerpt.substring(0, 500);
    }
    
    return '';
  } catch (error) {
    console.warn(`[Excerpt Service] Failed to fetch excerpt for ${articleUrl}:`, error.message);
    // Return fallback if available
    if (fallback.excerpt && typeof fallback.excerpt === 'string' && fallback.excerpt.length > 50) {
      return fallback.excerpt.substring(0, 500);
    }
    return '';
  }
}

/**
 * Batch fetch excerpts for multiple articles (with concurrency limit)
 * @param {Array<Object>} articles - Array of article objects with url property
 * @param {number} concurrency - Max concurrent requests (default: 3)
 * @returns {Promise<Array<Object>>} Articles with excerpts added
 */
export async function fetchExcerptsForArticles(articles, concurrency = 3) {
  if (!Array.isArray(articles) || articles.length === 0) {
    return articles;
  }
  
  console.log(`[Excerpt Service] Fetching excerpts for ${articles.length} articles (concurrency: ${concurrency})`);
  
  const results = [];
  
  // Process in batches to avoid overwhelming the server
  for (let i = 0; i < articles.length; i += concurrency) {
    const batch = articles.slice(i, i + concurrency);
    
    const batchPromises = batch.map(async (article) => {
      // Skip if already has a valid excerpt
      const existingExcerpt = article.contentSnippet || article.snippet || article.description || '';
      if (existingExcerpt && existingExcerpt.length > 50) {
        return article;
      }
      
      // Utiliser le service spécialisé pour extraire la vraie URL de l'article
      const articleUrl = await extractRealArticleUrl(article);
      
      if (!articleUrl) {
        console.warn(`[Excerpt Service] ✗ Cannot extract real article URL, skipping excerpt fetch`);
        return article;
      }
      
      console.log(`[Excerpt Service] ✓ Using real article URL: ${articleUrl.substring(0, 80)}...`);
      
      try {
        const excerpt = await fetchExcerptForArticle(articleUrl, {
          title: article.title,
          excerpt: existingExcerpt,
          sourceUrl: article.sourceUrl,
          sourceName: article.sourceName
        });
        
        if (excerpt && excerpt.length > 50) {
          return {
            ...article,
            contentSnippet: excerpt,
            snippet: excerpt,
            description: excerpt
          };
        }
      } catch (error) {
        console.warn(`[Excerpt Service] Error fetching excerpt for article ${article.title?.substring(0, 30)}:`, error.message);
      }
      
      return article;
    });
    
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
    
    // Small delay between batches to be respectful
    if (i + concurrency < articles.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  
  const withExcerpts = results.filter(a => (a.contentSnippet || '').length > 50).length;
  console.log(`[Excerpt Service] ✓ Fetched excerpts for ${withExcerpts}/${articles.length} articles`);
  
  return results;
}

