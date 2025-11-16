// Helper file for server-side only scraping with jsdom and Readability
// Uses dynamic imports to avoid Next.js static analysis

/**
 * Extract article content using Mozilla Readability with improved configuration
 */
export async function extractWithReadability(html, url) {
  if (typeof window !== 'undefined') {
    return null; // Client-side, skip
  }
  
  try {
    // Use dynamic import with computed string to prevent static analysis
    const jsdomModuleName = 'jsdom';
    const readabilityModuleName = '@mozilla/readability';
    
    const jsdomModule = await import(jsdomModuleName);
    const readabilityModule = await import(readabilityModuleName);
    
    const { JSDOM } = jsdomModule;
    const { Readability } = readabilityModule;

    // Create JSDOM with better configuration
    const dom = new JSDOM(html, { 
      url,
      pretendToBeVisual: true,
      resources: 'usable'
    });

    // Improved Readability options for better extraction
    const reader = new Readability(dom.window.document, {
      debug: false,
      maxElemsToDivideToGetMainContent: 200,
      nbTopCandidates: 5,
      wordThreshold: 200,
      charThreshold: 500
    });
    
    const article = reader.parse();
    
    if (article) {
      // Check multiple content sources
      let content = article.textContent || article.content || '';
      
      // Clean and validate content
      content = content.trim();
      
      // Minimum threshold for valid article content
      if (content.length >= 200) {
        // Try to extract image from article or meta tags
        let image = '';
        try {
          // Try to get image from article object
          if (article.excerpt) {
            const imgMatch = article.excerpt.match(/<img[^>]+src=["']([^"']+)["']/i);
            if (imgMatch) image = imgMatch[1];
          }
          
          // Fallback: try meta tags
          if (!image) {
            const ogImage = dom.window.document.querySelector('meta[property="og:image"]');
            if (ogImage) image = ogImage.getAttribute('content') || '';
          }
        } catch (e) {
          // Ignore image extraction errors
        }

        return {
          title: article.title || dom.window.document.title || 'Titre non disponible',
          content: content,
          image: image || ''
        };
      } else {
        console.log(`[Scraping Helper] Readability content too short: ${content.length} chars`);
      }
    }
  } catch (e) {
    console.log(`[Scraping Helper] Readability extraction failed:`, e.message);
    return null;
  }
  
  return null;
}

/**
 * Advanced multi-technique content extraction using Cheerio
 */
export async function extractWithCheerioAdvanced(html, url) {
  if (typeof window !== 'undefined') {
    return null; // Client-side, skip
  }

  try {
    const cheerioModule = await import('cheerio');
    const { load } = cheerioModule;
    const $ = load(html);

    // Remove unwanted elements
    $('script, style, nav, header, footer, aside, iframe, noscript').remove();

    // Extract title with multiple strategies
    let title = $('meta[property="og:title"]').attr('content')?.trim()
      || $('meta[name="twitter:title"]').attr('content')?.trim()
      || $('h1').first().text().trim()
      || $('title').text().trim()
      || '';

    // Clean title
    title = title.replace(/\s+/g, ' ').trim();

    // Multiple extraction strategies in order of preference
    const extractionStrategies = [
      // Strategy 1: Semantic HTML5 article tag
      () => {
        const article = $('article').first();
        if (article.length) {
          return extractTextFromElement($, article, 3);
        }
        return null;
      },
      
      // Strategy 2: Main content areas
      () => {
        const main = $('main, [role="main"]').first();
        if (main.length) {
          return extractTextFromElement($, main, 3);
        }
        return null;
      },
      
      // Strategy 3: Common content class patterns
      () => {
        const selectors = [
          '[class*="article-content"]',
          '[class*="post-content"]',
          '[class*="entry-content"]',
          '[class*="article-body"]',
          '[class*="content-body"]',
          '[id*="article"]',
          '[id*="content"]',
          '[class*="story"]',
          '[class*="story-body"]'
        ];
        
        for (const selector of selectors) {
          const elem = $(selector).first();
          if (elem.length) {
            const content = extractTextFromElement($, elem, 3);
            if (content) return content;
          }
        }
        return null;
      },
      
      // Strategy 4: Largest div with paragraphs
      () => {
        let bestDiv = null;
        let maxParagraphs = 0;
        
        $('div').each((_, el) => {
          const $div = $(el);
          const pCount = $div.find('p').length;
          
          if (pCount > maxParagraphs && pCount >= 3) {
            // Check if it's not a navigation or footer element
            const classes = $div.attr('class') || '';
            const id = $div.attr('id') || '';
            
            if (!classes.match(/nav|footer|header|sidebar|menu/i) && 
                !id.match(/nav|footer|header|sidebar|menu/i)) {
              maxParagraphs = pCount;
              bestDiv = $div;
            }
          }
        });
        
        if (bestDiv) {
          return extractTextFromElement($, bestDiv, 3);
        }
        return null;
      }
    ];

    // Try each strategy
    for (const strategy of extractionStrategies) {
      try {
        const content = strategy();
        if (content && content.trim().length >= 300) {
          // Extract image
          let image = '';
          try {
            image = $('meta[property="og:image"]').attr('content') 
              || $('meta[name="twitter:image"]').attr('content')
              || $('article img, main img').first().attr('src')
              || '';
            
            if (image && !image.startsWith('http')) {
              try {
                const baseUrl = new URL(url);
                image = new URL(image, baseUrl.origin).href;
              } catch (e) {
                image = '';
              }
            }
          } catch (e) {
            // Ignore image extraction errors
          }

          return {
            title: title || 'Titre non disponible',
            content: content.trim(),
            image: image
          };
        }
      } catch (e) {
        console.log(`[Scraping Helper] Strategy failed:`, e.message);
        continue;
      }
    }

    return null;
  } catch (e) {
    console.log(`[Scraping Helper] Cheerio advanced extraction failed:`, e.message);
    return null;
  }
}

/**
 * Helper to extract text content from a Cheerio element
 */
function extractTextFromElement($, element, minParagraphs = 2) {
  const paragraphs = [];
  
  element.find('p').each((_, p) => {
    const text = $(p).text().trim();
    // Filter out very short paragraphs and navigation elements
    if (text.length >= 50 && 
        !text.match(/^(lire aussi|voir aussi|partager|commenter|suivre|abonner)/i)) {
      paragraphs.push(text);
    }
  });

  // Need at least minParagraphs to consider it valid content
  if (paragraphs.length >= minParagraphs) {
    return paragraphs.join('\n\n');
  }
  
  return null;
}

