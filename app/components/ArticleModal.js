"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Bookmark, ExternalLink, Calendar, User, Tag, X, Share2, FileText, Loader2 } from "lucide-react";
import { resolveArticleId } from "@/utils/articleHelpers";
import AddToCollectionDropdown from "./AddToCollectionDropdown";
import { shortLinkService } from "@/services/shortLinkService";

function ArticleModal({ article, articleId, isOpen, onClose }) {
  const [articleData, setArticleData] = useState(article || null);
  const [loading, setLoading] = useState(Boolean(articleId) && !article);
  const [error, setError] = useState(null);
  const [shareStatus, setShareStatus] = useState(null);
  const [fullContent, setFullContent] = useState(null);
  const [loadingFullContent, setLoadingFullContent] = useState(false);
  const [showFullContent, setShowFullContent] = useState(true);

  useEffect(() => {
    if (article) {
      const resolvedId = resolveArticleId(article);
      if (resolvedId && article._modalArticleId !== resolvedId) {
        setArticleData({ ...article, _modalArticleId: resolvedId });
      } else {
        setArticleData(article);
      }
      setLoading(false);
      setError(null);
    }
  }, [article]);

  useEffect(() => {
    if (!isOpen) {
      setLoading(false);
      setError(null);
      setShareStatus(null);
      setFullContent(null);
      setShowFullContent(true);
      if (!article) {
        setArticleData(null);
      }
      return;
    }

    if (article || !articleId) {
      return;
    }

    // Only allow server fetch for Mongo-like IDs (24-hex).
    if (!/^([a-fA-F0-9]{24})$/.test(String(articleId))) {
      // Wait for list hydration to provide article via props.
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`/api/articles/${encodeURIComponent(articleId)}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (!cancelled) {
          const incoming = data.data || null;
          if (incoming) {
            const normalizedId = resolveArticleId(incoming) || articleId;
            setArticleData(
              normalizedId && incoming._modalArticleId !== normalizedId
                ? { ...incoming, _modalArticleId: normalizedId }
                : incoming
            );
          } else {
            setArticleData(null);
          }
        }
      } catch (loadError) {
        if (cancelled || loadError.name === "AbortError") {
          return;
        }
        console.error("Error loading article:", loadError);
        setError("Erreur lors du chargement de l'article");
        setArticleData(null);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [article, articleId, isOpen]);

  // Don't show the modal if there's no article data and we're not loading
  const shouldShowModal = isOpen && (articleData || loading);
  
  const articleTitle = articleData?.title || "Chargement...";
  const publishedAt =
    articleData?.publishedAt ||
    articleData?.pubDate ||
    articleData?.isoDate ||
    articleData?.date;
  const authorName = articleData?.author || articleData?.creator || "";
  const sourceName =
    articleData?.sourceName ||
    (typeof articleData?.source === "string" ? articleData.source : articleData?.source?.name) ||
    "";
  // Prioritize sourceUrl (the actual article URL) over url/link (which might be Google News)
  const articleUrl = 
    articleData?.sourceUrl || 
    (typeof articleData?.source === "object" ? articleData?.source?.url : null) ||
    articleData?.url || 
    articleData?.link || 
    "";
  // Fonction pour vérifier si un extrait est juste une répétition du titre
  const isExcerptJustTitle = (excerpt, title) => {
    if (!excerpt || !title) return false;
    const excerptLower = excerpt.toLowerCase().trim();
    const titleLower = title.toLowerCase().trim();
    
    // Si l'extrait est exactement le titre
    if (excerptLower === titleLower) return true;
    
    // Si l'extrait contient principalement le titre (plus de 70% des mots significatifs du titre)
    const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
    if (titleWords.length === 0) return false;
    const titleWordsInExcerpt = titleWords.filter(word => excerptLower.includes(word)).length;
    if (titleWords.length > 0 && (titleWordsInExcerpt / titleWords.length) > 0.7) return true;
    
    // Si l'extrait est juste le titre avec la source (pattern: "Titre - Source")
    if (excerptLower.includes(titleLower) && excerptLower.length < titleLower.length + 50) {
      const remaining = excerptLower.replace(titleLower, '').trim();
      if (remaining.length < 30 && (remaining.startsWith('-') || remaining.startsWith('—'))) return true;
    }
    
    return false;
  };

  const rawExcerpt =
    articleData?.contentSnippet ||
    articleData?.summary ||
    articleData?.description ||
    "";
  
  // Filtrer l'extrait s'il est juste une répétition du titre
  const articleExcerpt = isExcerptJustTitle(rawExcerpt, articleTitle) ? '' : rawExcerpt;
  const articleTags = Array.isArray(articleData?.tags) ? articleData.tags : [];
  const articleIdentifier = resolveArticleId(articleData) || articleId;

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setShareStatus(null);
    // Auto-load full content on open
    if (articleUrl) {
      // Fire and forget; internal state shows loader
      handleLoadFullContent();
    }
  }, [isOpen, articleIdentifier]);

  if (!isOpen) {
    return null;
  }

  const handleAddToCollection = (collection) => {
    // This function will be called when the dropdown successfully adds the article
    console.log('Article added to collection:', collection);
  };

  const handleShare = async () => {
    if (!articleUrl) {
      setShareStatus("Lien d'article introuvable");
      return;
    }

    try {
      setShareStatus("Création du lien court...");
      
      const result = await shortLinkService.createAndCopyShortLink(articleUrl);
      
      if (result.success) {
        setShareStatus("Lien court copié dans le presse-papiers");
      } else {
        setShareStatus(`Erreur: ${result.error}`);
      }
    } catch (error) {
      console.error("Erreur lors du partage:", error);
      setShareStatus("Erreur lors de la création du lien court");
    }
  };

  const handleLoadFullContent = async () => {
    if (!articleUrl) {
      setError("URL de l'article introuvable");
      return;
    }

    try {
      setLoadingFullContent(true);
      setError(null);
      
      const params = new URLSearchParams();

      if (articleTitle) params.set("title", articleTitle);
      if (articleExcerpt) params.set("excerpt", articleExcerpt);
      if (sourceName) params.set("sourceName", sourceName);

      const sourceLink =
        articleData?.sourceUrl ||
        (typeof articleData?.source === "object" ? articleData?.source?.url : null);
      if (sourceLink) params.set("sourceUrl", sourceLink);

      const imageUrlCandidate =
        articleData?.image ||
        articleData?.imageUrl ||
        articleData?.enclosure?.url ||
        articleData?.mediaContent?.url;
      if (imageUrlCandidate) params.set("image", imageUrlCandidate);

      const queryString = params.toString();
      const fetchUrl = queryString
        ? `/api/articles/${encodeURIComponent(articleUrl)}/full-content?${queryString}`
        : `/api/articles/${encodeURIComponent(articleUrl)}/full-content`;

      const response = await fetch(fetchUrl);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Erreur lors du chargement du contenu');
      }
      
      setFullContent(data.data);
      setShowFullContent(true);
    } catch (error) {
      console.error("Erreur lors du chargement du contenu complet:", error);
      setError(`Impossible de charger l'article complet: ${error.message}`);
    } finally {
      setLoadingFullContent(false);
    }
  };

  return (
    <Dialog open={shouldShowModal} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl" aria-describedby="article-modal-body">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {articleTitle}
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="ml-2">Chargement de l'article...</span>
          </div>
        )}

        {error && !loading && (
          <div className="flex items-center justify-center h-32 text-red-500">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && articleData && (
          <div className="space-y-4" id="article-modal-body">
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              {publishedAt && (
                <span className="flex items-center">
                  <Calendar className="w-3 h-3 mr-1" />
                  {new Date(publishedAt).toLocaleDateString("fr-FR")}
                </span>
              )}
              {authorName && (
                <span className="flex items-center">
                  <User className="w-3 h-3 mr-1" />
                  {authorName}
                </span>
              )}
              {sourceName && <span>Source: {sourceName}</span>}
            </div>

            <div className="prose max-w-none">
              {showFullContent && fullContent ? (
                <div className="space-y-4">
                  {fullContent.image && (
                    <img 
                      src={fullContent.image} 
                      alt={fullContent.title || articleTitle}
                      className="w-full h-auto rounded-lg shadow-md"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <div className="text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line">
                    {fullContent.content}
                  </div>
                </div>
              ) : articleExcerpt ? (
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                  {articleExcerpt}
                </p>
              ) : (
                <p className="text-muted-foreground">Aucun extrait disponible pour cet article.</p>
              )}
            </div>

            {articleTags.length > 0 && (
              <div className="flex items-start gap-2">
                <Tag className="w-4 h-4 text-muted-foreground mt-1" />
                <div className="flex flex-wrap gap-2">
                  {articleTags.map((tag, index) => (
                    <Badge key={`${tag}-${index}`} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-4 border-t">
              <div className="flex flex-wrap items-center gap-2">
                <AddToCollectionDropdown 
                  article={articleData}
                  onAddToCollection={handleAddToCollection}
                />
                {loadingFullContent && (
                  <Button variant="outline" size="sm" disabled>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Chargement...
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={handleShare}>
                  <Share2 className="w-4 h-4 mr-2" />
                  Copier le lien
                </Button>
                {articleUrl && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={articleUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Lire l'article original
                    </a>
                  </Button>
                )}
              </div>
              {shareStatus && <p className="text-xs text-muted-foreground">{shareStatus}</p>}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default ArticleModal;

