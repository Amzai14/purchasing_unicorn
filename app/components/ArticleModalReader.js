"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { ExternalLink, Loader2, Maximize2, Minimize2 } from "lucide-react";

export default function ArticleModalReader({
  id,
  title,
  sourceUrl,
  open,
  onOpenChange,
  excerpt,
  originalUrl = null, // Original URL (e.g., Google News link) to use for scraping if sourceUrl is generic
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fullContent, setFullContent] = useState(null);
  const [realSourceUrl, setRealSourceUrl] = useState(null); // Store the real article URL from scraping

  useEffect(() => {
    if (!open) {
      setIsExpanded(false);
      setLoading(false);
      setError(null);
      setRealSourceUrl(null); // Reset real source URL when modal closes
      return;
    }
    
    // Log pour déboguer quand le modal s'ouvre
    console.log('[ArticleModalReader] Modal opened with:', {
      id,
      title,
      sourceUrl,
      isGoogleNews: sourceUrl?.includes('news.google.com'),
      excerpt: excerpt?.substring(0, 100),
      excerptLength: excerpt?.length || 0
    });
    
    // Warn if we're using a Google News URL
    if (sourceUrl?.includes('news.google.com')) {
      console.warn('[ArticleModalReader] ⚠️ WARNING: Still using Google News URL instead of real source!', sourceUrl);
    }
  }, [open, id, title, sourceUrl, excerpt]);

  const articleTitle = (fullContent && fullContent.title) || title || "Article";

  // Fonction pour nettoyer le HTML
  const cleanHtmlText = useCallback((text) => {
    if (!text || typeof text !== 'string') return '';
    // Décoder les entités HTML
    const decoded = text
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'");
    // Supprimer les balises HTML
    return decoded.replace(/<[^>]*>/g, '').trim();
  }, []);

  // Fonction pour vérifier si un extrait est juste une répétition du titre
  const isExcerptJustTitle = useCallback((excerptText, titleText) => {
    if (!excerptText || !titleText) return false;
    const excerptLower = excerptText.toLowerCase().trim();
    const titleLower = titleText.toLowerCase().trim();
    
    // Si l'extrait est exactement le titre
    if (excerptLower === titleLower) return true;
    
    // Pattern: "Titre - Source" ou "Titre | Source"
    const titleWithSourcePattern = excerptLower.match(/^(.+?)\s*[-|—]\s*(.+)$/);
    if (titleWithSourcePattern) {
      const titlePart = excerptLower.replace(/\s*[-|—]\s*.+$/, '').trim();
      if (titlePart === titleLower) return true;
    }
    
    // Pattern: "Titre Source" (sans séparateur, juste le titre suivi du nom de domaine)
    // Ex: "Title en-contact.com" ou "Title example.com"
    const domainPattern = /\.(com|org|net|fr|de|es|it|uk|co|io|eu|gov|edu)$/i;
    if (domainPattern.test(excerptLower)) {
      const withoutDomain = excerptLower.replace(/\s+[a-z0-9.-]+\.[a-z]{2,}$/i, '').trim();
      if (withoutDomain === titleLower) return true;
    }
    
    // Si l'extrait commence par le titre complet et est seulement un peu plus long
    if (excerptLower.startsWith(titleLower) && excerptLower.length < titleLower.length + 50) {
      const remaining = excerptLower.substring(titleLower.length).trim();
      // Si le reste est juste un séparateur + source (très court)
      if (remaining.length < 40 && (remaining.startsWith('-') || remaining.startsWith('—') || remaining.startsWith('|') || domainPattern.test(remaining))) {
        return true;
      }
    }
    
    // Si l'extrait contient principalement le titre (plus de 80% des mots significatifs du titre)
    const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
    if (titleWords.length > 0) {
      const titleWordsInExcerpt = titleWords.filter(word => excerptLower.includes(word)).length;
      const ratio = titleWordsInExcerpt / titleWords.length;
      // Plus strict: 80% et description pas beaucoup plus longue que le titre
      if (ratio > 0.8 && excerptLower.length < titleLower.length + 40) return true;
    }
    
    return false;
  }, []);

  const excerptText = useMemo(() => {
    const base = excerpt || "";
    if (!base) return "";
    // Nettoyer le HTML si présent
    const cleaned = cleanHtmlText(base);
    if (!cleaned) return "";
    
    // Vérifier si l'extrait est juste une répétition du titre
    if (isExcerptJustTitle(cleaned, title)) {
      return ""; // Ne pas afficher si c'est juste le titre
    }
    
    // Limiter la longueur
    if (cleaned.length <= 700) return cleaned;
    const cut = cleaned.slice(0, 700);
    const lastSpace = cut.lastIndexOf(" ");
    return `${cut.slice(0, lastSpace > 500 ? lastSpace : cut.length)}…`;
  }, [excerpt, cleanHtmlText, title, isExcerptJustTitle]);

  const handleExpand = useCallback(async () => {
    if (!sourceUrl) {
      console.warn('[ArticleModalReader] No sourceUrl provided');
      setError("URL de l'article introuvable");
      return;
    }
    setIsExpanded(true);
    // Only skip if we have meaningful content (more than just an error message)
    if (fullContent && fullContent.content && fullContent.content.length > 100) {
      console.log('[ArticleModalReader] Full content already loaded, skipping fetch');
      return;
    }
    
    // Reset if previous content was too short (likely an error message)
    if (fullContent && fullContent.content && fullContent.content.length <= 100) {
      console.log('[ArticleModalReader] Previous content was too short, refetching');
      setFullContent(null);
    }

    try {
      setLoading(true);
      setError(null);
      
      // Determine the URL to use for scraping
      // IMPORTANT: We must use the original Google News URL to extract the real article URL
      // The scraping service will:
      // 1. Extract the real article URL from Google News
      // 2. Scrape the REAL article page (not Google News)
      // 3. Display the content in the app
      
      const isGenericHomepage = sourceUrl === 'https://www.bbc.com' || 
                                sourceUrl === 'https://www.bbc.com/' ||
                                (sourceUrl.match(/^https?:\/\/[^\/]+\/?$/) && !sourceUrl.includes('news.google.com'));
      const isGoogleNewsUrl = sourceUrl && sourceUrl.includes('news.google.com');
      
      // Strategy:
      // - If sourceUrl is homepage, use originalUrl (Google News) to extract real URL
      // - If sourceUrl is Google News, use it directly (will extract real URL)
      // - Otherwise, use sourceUrl (should be real article URL already)
      let urlForScraping = sourceUrl;
      
      if (isGenericHomepage && originalUrl) {
        urlForScraping = originalUrl;
        console.log('[ArticleModalReader] 📋 Strategy: sourceUrl is homepage, using originalUrl (Google News) to extract real article URL');
        console.log('[ArticleModalReader]   → sourceUrl (homepage):', sourceUrl);
        console.log('[ArticleModalReader]   → originalUrl (Google News):', originalUrl);
        console.log('[ArticleModalReader]   → Will extract real URL from Google News and scrape that page');
      } else if (isGoogleNewsUrl) {
        console.log('[ArticleModalReader] 📋 Strategy: sourceUrl is Google News, will extract real article URL from it');
        console.log('[ArticleModalReader]   → Will extract real URL from Google News and scrape that page');
      } else {
        console.log('[ArticleModalReader] 📋 Strategy: sourceUrl appears to be a real article URL');
        console.log('[ArticleModalReader]   → Will scrape directly from:', sourceUrl);
      }
      
      // Build API URL with fallback data as query parameters
      const apiUrl = new URL(`/api/articles/${encodeURIComponent(urlForScraping)}/full-content`, window.location.origin);
      
      // Add fallback data as query parameters for Google News articles
      if (title) apiUrl.searchParams.set('title', title);
      if (excerpt) apiUrl.searchParams.set('excerpt', excerpt);
      if (sourceUrl) apiUrl.searchParams.set('sourceUrl', sourceUrl);
      
      console.log('[ArticleModalReader] Fetching full content from:', apiUrl.toString());
      
      const resp = await fetch(apiUrl.toString());
      const data = await resp.json();
      
      console.log('[ArticleModalReader] API response:', {
        ok: resp.ok,
        status: resp.status,
        hasData: !!data?.data,
        dataKeys: data?.data ? Object.keys(data.data) : [],
        contentLength: data?.data?.content?.length || 0
      });
      
      if (!resp.ok) {
        const errorMsg = (data && data.message) || (data && data.error) || "Erreur lors du chargement de l'article";
        console.error('[ArticleModalReader] API error:', errorMsg, data);
        
        // Essayer quand même d'afficher ce qui a été récupéré
        if (data && data.data) {
          setFullContent(data.data);
          // Si on a du contenu même en cas d'erreur, ne pas afficher l'erreur
          if (data.data.content && data.data.content.trim().length > 0) {
            setError(null); // Clear error if we have content to show
            console.log('[ArticleModalReader] API errored but we have content to display');
          } else if (excerptText && excerptText.trim().length > 0) {
            // If no content but we have excerpt, don't show error
            setError(null);
            console.log('[ArticleModalReader] API errored but we have excerpt to display');
          } else {
            setError(errorMsg);
          }
        } else if (excerptText && excerptText.trim().length > 0) {
          // If API completely fails but we have excerpt, don't show error
          setError(null);
          console.log('[ArticleModalReader] API errored but we have excerpt to fallback on');
        } else {
          // Only show error if we truly have nothing
          setError(errorMsg);
        }
        return;
      }
      setFullContent((data && data.data) || null);
      
      // Store the real source URL if returned by the scraping service
      // IMPORTANT: Update realSourceUrl if:
      // 1. It's different from the original sourceUrl, OR
      // 2. It's a Google News URL (better than homepage), OR
      // 3. It's a real article URL (not homepage)
      if (data && data.data && data.data.sourceUrl) {
        const scrapedSourceUrl = data.data.sourceUrl;
        const isOriginalHomepage = sourceUrl === 'https://www.bbc.com' || sourceUrl === 'https://www.bbc.com/';
        const isScrapedHomepage = scrapedSourceUrl === 'https://www.bbc.com' || scrapedSourceUrl === 'https://www.bbc.com/';
        const isScrapedGoogleNews = scrapedSourceUrl.includes('news.google.com');
        const isRealArticleUrl = !isScrapedHomepage && !isScrapedGoogleNews && scrapedSourceUrl !== sourceUrl;
        
        // Update if:
        // - It's a real article URL (different from source and not homepage/Google News)
        // - OR sourceUrl was homepage and scraped is Google News (better than homepage)
        // - OR sourceUrl was homepage and scraped is also different (any improvement)
        if (isRealArticleUrl || 
            (isOriginalHomepage && isScrapedGoogleNews) ||
            (isOriginalHomepage && scrapedSourceUrl !== sourceUrl && !isScrapedHomepage)) {
          console.log('[ArticleModalReader] ✓ Received source URL from scraping:', scrapedSourceUrl);
          setRealSourceUrl(scrapedSourceUrl);
        } else {
          console.log('[ArticleModalReader] Scraped sourceUrl same as original or not better, keeping original');
        }
      }
      
      // Vérifier si le contenu est valide (même court, c'est acceptable - peut être l'excerpt fallback)
      const content = data?.data?.content;
      const hasValidContent = content && typeof content === 'string' && content.trim().length > 0;
      
      if (data && data.data) {
        if (hasValidContent) {
          console.log('[ArticleModalReader] ✓ Successfully loaded content, length:', content.trim().length);
          // Clear any previous error if we now have content (even if it's just the fallback excerpt)
          setError(null);
        } else {
          // If no content but we have an excerpt, don't show error - excerpt will be displayed
          if (excerptText && excerptText.trim().length > 0) {
            console.log('[ArticleModalReader] No extracted content but have excerpt, will show excerpt instead');
            setError(null); // Don't show error if we have excerpt to display
          } else {
            console.warn('[ArticleModalReader] Content is empty and no excerpt available');
            // Only show error if we truly have nothing to display
            setError("Le contenu n'a pas pu être extrait automatiquement, mais vous pouvez consulter l'article via le lien original.");
          }
        }
      }
    } catch (e) {
      const errorMsg = (e && e.message) || "Erreur inconnue lors du chargement";
      setError(errorMsg);
      console.error('[ArticleModalReader] Error loading full content:', e);
    } finally {
      setLoading(false);
    }
  }, [sourceUrl, originalUrl, title, excerpt, fullContent && fullContent.content]);

  const handleCollapse = useCallback(() => {
    setIsExpanded(false);
  }, []);

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={
          isExpanded
            ? "w-screen max-w-[100vw] h-[100vh] p-0 bg-white dark:bg-gray-900 overflow-hidden"
            : "max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900"
        }
        aria-describedby="article-modal-reader-body"
      >
        <DialogHeader
          className={
            isExpanded
              ? "sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur border-b"
              : undefined
          }
        >
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base md:text-lg font-semibold line-clamp-2">
                {articleTitle}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {excerptText ? `Extrait: ${excerptText.substring(0, 100)}...` : "Article sans extrait disponible"}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              {!isExpanded ? (
                <Button variant="outline" size="sm" onClick={handleExpand} disabled={loading || !sourceUrl}>
                  {loading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Maximize2 className="w-4 h-4 mr-2" />
                  )}
                  {sourceUrl ? "Afficher plus" : "Aucun lien disponible"}
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={handleCollapse}>
                  <Minimize2 className="w-4 h-4 mr-2" />
                  Afficher moins
                </Button>
              )}
              {sourceUrl && (() => {
                // Determine the best URL to use for the button
                // Priority: realSourceUrl > originalUrl (if sourceUrl is homepage) > sourceUrl
                let buttonUrl = realSourceUrl;
                
                // If no realSourceUrl yet, use best available
                if (!buttonUrl) {
                  const isGenericHomepage = sourceUrl === 'https://www.bbc.com' || 
                                           sourceUrl === 'https://www.bbc.com/' ||
                                           (sourceUrl.match(/^https?:\/\/[^\/]+\/?$/) && !sourceUrl.includes('news.google.com'));
                  
                  // If sourceUrl is homepage and we have originalUrl (Google News), use that instead
                  if (isGenericHomepage && originalUrl) {
                    buttonUrl = originalUrl;
                    console.log('[ArticleModalReader] Using originalUrl (Google News) instead of homepage for button');
                  } else {
                    buttonUrl = sourceUrl;
                  }
                }
                
                // Determine button title
                let buttonTitle = 'Ouvrir l\'article original';
                try {
                  if (realSourceUrl) {
                    const urlObj = new URL(realSourceUrl);
                    buttonTitle = `Ouvrir l'article sur ${urlObj.hostname}`;
                  } else if (buttonUrl && buttonUrl.includes('news.google.com')) {
                    buttonTitle = 'Ouvrir via Google News';
                  }
                } catch (e) {
                  // Keep default title if URL parsing fails
                }
                
                return (
                  <Button variant="outline" size="sm" asChild>
                    <a 
                      href={buttonUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      title={buttonTitle}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Lire l'article original
                    </a>
                  </Button>
                );
              })()}
            </div>
          </div>
        </DialogHeader>

        {error && (
          <div className="p-4 mx-4 mt-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">{error}</p>
          </div>
        )}

        {!isExpanded && (
          <div id="article-modal-reader-body" className="p-6">
            {excerptText ? (
              <div className="space-y-4">
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{excerptText}</p>
                {sourceUrl && (
                  <p className="text-xs text-muted-foreground italic">
                    Cliquez sur "Afficher plus" pour lire l'article complet, ou sur "Lire l'article original" pour le consulter sur le site source.
                  </p>
                )}
              </div>
            ) : sourceUrl ? (
              <div className="space-y-4">
                <p className="text-muted-foreground">Aucun extrait disponible pour cet article.</p>
                <p className="text-sm text-muted-foreground">
                  Cliquez sur "Afficher plus" pour charger le contenu complet depuis le site source, ou sur "Lire l'article original" pour le consulter directement.
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">Aucun extrait disponible pour cet article.</p>
            )}
          </div>
        )}

        {isExpanded && (
          <div className="h-[calc(100vh-64px)] overflow-y-auto p-4 md:p-6">
            {loading && (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                <span>Chargement de l'article…</span>
              </div>
            )}
            {!loading && (
              <div className="mx-auto w-full max-w-3xl">
                {fullContent && fullContent.image && (
                  <img
                    src={fullContent.image}
                    alt={articleTitle}
                    className="w-full h-auto rounded-lg shadow-sm mb-4"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                )}
                {/* Always show content if available, even if short (it's the fallback excerpt) */}
                {fullContent && fullContent.content && fullContent.content.trim().length > 0 ? (
                  <div className="text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line prose prose-sm max-w-none">
                    {fullContent.content}
                  </div>
                ) : excerptText && excerptText.trim().length > 0 ? (
                  // Fallback to original excerpt if content extraction completely failed
                  <div className="text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line prose prose-sm max-w-none">
                    <p className="text-muted-foreground italic mb-4">
                      Contenu extrait depuis la source :
                    </p>
                    {excerptText}
                  </div>
                ) : fullContent && fullContent.title ? (
                  <div className="space-y-4">
                    <p className="text-muted-foreground">
                      Le contenu de l'article n'a pas pu être extrait automatiquement depuis cette source.
                    </p>
                    {sourceUrl && (
                      <div className="space-y-2">
                        <p className="text-sm text-blue-600 dark:text-blue-400">
                          Veuillez cliquer sur "Lire l'article original" pour consulter l'article complet sur le site source.
                        </p>
                        {sourceUrl.includes('news.google.com') && (
                          <p className="text-xs text-muted-foreground italic">
                            Note: Les articles Google News nécessitent d'être consultés directement sur le site source.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-muted-foreground">Contenu non disponible</p>
                    {sourceUrl && (
                      <p className="text-sm text-blue-600 dark:text-blue-400">
                        Veuillez cliquer sur "Lire l'article original" pour consulter l'article sur le site source.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}


