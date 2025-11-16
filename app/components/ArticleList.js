"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Share2,
  MoreVertical,
  ExternalLink,
  Trash2,
  Plus,
  Clock,
  Eye,
} from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { LoadingState, ErrorState, EmptyState } from "./ui/loading-states";
import { Badge } from "./ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { resolveArticleId, resolveArticleKey } from "@/utils/articleHelpers";
import { validateArticle } from "../utils/collectionHelpers";
import {
  isQuotaExceeded,
  getAllCollections,
  isArticleInCollection,
} from "../services/collectionService";
import EnhancedAddToCollectionPopup from "./EnhancedAddToCollectionPopup";
import { useNotification } from "./Notification";

const deriveSelectedId = (selectedArticleId, selectedArticle) => {
  if (selectedArticleId) return selectedArticleId;
  if (selectedArticle) {
    return resolveArticleId(selectedArticle);
  }
  return null;
};

const normalizeReadSet = (readArticles) => {
  if (!readArticles) return new Set();
  if (readArticles instanceof Set) return readArticles;
  if (Array.isArray(readArticles)) return new Set(readArticles);
  return new Set();
};

export function ArticleList({
  feedId,
  articles: providedArticles,
  loading: providedLoading = false,
  error: providedError = null,
  onArticleOpen,
  onArticlesLoaded,
  onSelectArticle,
  selectedArticle,
  selectedArticleId,
  collectionId,
  isPreview = false,
  readArticles,
}) {
  const router = useRouter();
  const { showWarning } = useNotification();

  const hasExternalArticles = Array.isArray(providedArticles);
  const [articles, setArticles] = useState(
    hasExternalArticles ? providedArticles : [],
  );
  const [loading, setLoading] = useState(
    hasExternalArticles ? !!providedLoading : true,
  );
  const [error, setError] = useState(providedError || null);

  const [showSelector, setShowSelector] = useState(false);
  const [selectorArticle, setSelectorArticle] = useState(null);
  const [portalTarget, setPortalTarget] = useState(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState(null);

  const derivedSelectedId = deriveSelectedId(
    selectedArticleId,
    selectedArticle,
  );
  const readSet = useMemo(
    () => normalizeReadSet(readArticles),
    [readArticles],
  );

  useEffect(() => {
    if (!hasExternalArticles) return;

    setArticles(Array.isArray(providedArticles) ? providedArticles : []);
  }, [hasExternalArticles, providedArticles]);

  useEffect(() => {
    if (!hasExternalArticles) return;
    setLoading(!!providedLoading);
  }, [hasExternalArticles, providedLoading]);

  useEffect(() => {
    if (!hasExternalArticles) return;
    setError(providedError || null);
  }, [hasExternalArticles, providedError]);

  useEffect(() => {
    if (
      !hasExternalArticles ||
      typeof onArticlesLoaded !== "function" ||
      !Array.isArray(providedArticles)
    ) {
      return;
    }
    onArticlesLoaded(providedArticles);
  }, [hasExternalArticles, providedArticles, onArticlesLoaded]);

  useEffect(() => {
    if (!feedId || hasExternalArticles) return;

    let isMounted = true;
    const controller = new AbortController();

    async function loadArticles() {
      try {
        setLoading(true);
        const response = await fetch(`/api/feeds/${feedId}/articles`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || "Impossible de charger les articles",
          );
        }

        const json = await response.json();
        if (!isMounted) return;
        const nextArticlesRaw = Array.isArray(json.data) ? json.data : [];
        const nextArticles = nextArticlesRaw.map((article) => {
          const resolvedId = resolveArticleId(article);
          if (resolvedId && article._modalArticleId !== resolvedId) {
            return { ...article, _modalArticleId: resolvedId };
          }
          return article;
        });
        setArticles(nextArticles);
        if (typeof onArticlesLoaded === "function") {
          onArticlesLoaded(nextArticles);
        }
        setError(null);
      } catch (err) {
        if (!isMounted && err.name === "AbortError") {
          return;
        }
        console.error("[ArticleList] loadArticles error:", err);
        if (isMounted) {
          setError("Impossible de charger les articles");
          if (typeof onArticlesLoaded === "function") {
            onArticlesLoaded([]);
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadArticles();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [feedId, hasExternalArticles, onArticlesLoaded]);

  useEffect(() => {
    if (typeof document === "undefined" || isPreview) return;
    setPortalTarget(document.body);
  }, [isPreview]);

  useEffect(() => {
    if (!portalTarget || !showSelector) {
      return;
    }

    const previousOverflow = portalTarget.style.overflow;
    portalTarget.style.overflow = "hidden";

    return () => {
      portalTarget.style.overflow = previousOverflow;
    };
  }, [portalTarget, showSelector]);

  useEffect(() => {
    if (!recentlyAddedId) return;

    const timer = setTimeout(() => setRecentlyAddedId(null), 2000);
    return () => clearTimeout(timer);
  }, [recentlyAddedId]);

  const handleArticleClick = (article) => {
    const resolvedId = resolveArticleId(article);
    if (!resolvedId) {
      return;
    }

    if (typeof onSelectArticle === "function") {
      onSelectArticle(article, resolvedId);
      return;
    }

    const articleForModal =
      article._modalArticleId === resolvedId
        ? article
        : { ...article, _modalArticleId: resolvedId };

    if (onArticleOpen) {
      onArticleOpen(articleForModal, resolvedId);
      return;
    }

    if (feedId) {
      router.push(`/feeds/${feedId}/articles/${encodeURIComponent(resolvedId)}`);
      return;
    }

    const fallbackLink = article.link || article.url;
    if (fallbackLink && typeof window !== "undefined") {
      window.open(fallbackLink, "_blank", "noopener,noreferrer");
    }
  };

  const handleAddToCollection = (article) => {
    if (isPreview) {
      return;
    }

    const validation = validateArticle(article);
    if (!validation.valid) {
      console.error(
        "[ArticleList] Article invalide pour l'ajout:",
        validation.error,
      );
      showWarning("Impossible d'ajouter cet article", validation.error);
      return;
    }

    if (isQuotaExceeded()) {
      showWarning(
        "Votre stockage local est plein.",
        "Les collections sont synchronisées avec le serveur mais le cache local est désactivé.",
      );
    }

    setSelectorArticle(article);
    setShowSelector(true);
  };

  const handleDeleteFromFeed = async (article) => {
    if (!feedId) return;

    try {
      const articleId = resolveArticleId(article);
      if (!articleId) return;

      if (
        !window.confirm(
          "êtes-vous sûr de vouloir supprimer cet article du flux ?",
        )
      ) {
        return;
      }

      const response = await fetch(
        `/api/feeds/${feedId}/articles/${articleId}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error("Failed to delete article from feed");
      }

      setArticles((prev) =>
        prev.filter((a) => resolveArticleId(a) !== articleId),
      );

      window.alert("Article supprimé du flux avec succès !");
    } catch (err) {
      console.error("Error deleting from feed:", err);
      window.alert("Impossible de supprimer l'article du flux");
    }
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) return "now";
    if (diffInHours < 24) return `${diffInHours}h`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d`;
    return `${Math.floor(diffInHours / 168)}w`;
  };

  const selectorPortal = useMemo(() => {
    if (isPreview || !showSelector || !portalTarget || !selectorArticle) {
      return null;
    }

    const currentArticle = selectorArticle;

    const closeSelector = () => {
      setShowSelector(false);
      setSelectorArticle(null);
    };

    const markRecentlyAdded = () => {
      if (!currentArticle) {
        return;
      }
      const id = resolveArticleId(currentArticle);
      if (id) {
        setRecentlyAddedId(id);
      }
    };

    const refreshCollections = async () => {
      if (!currentArticle) {
        return;
      }

      try {
        const collections = await getAllCollections();
        const found = collections.some((collection) =>
          isArticleInCollection(collection.id, currentArticle),
        );
        if (found) {
          markRecentlyAdded();
        }
      } catch (err) {
        console.warn(
          '[ArticleList] Impossible de rafraichir les collections:',
          err,
        );
      }
    };

    return createPortal(
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          closeSelector();
        }}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="relative w-full max-w-md max-h-[calc(100vh-2rem)] bg-white dark:bg-gray-800 rounded-lg shadow-lg"
          onClick={(e) => e.stopPropagation()}
          style={{ maxHeight: "90vh", overflow: "auto" }}
        >
          <EnhancedAddToCollectionPopup
            article={currentArticle}
            onAddToCollection={() => {
              markRecentlyAdded();
              refreshCollections();
            }}
            onClose={closeSelector}
          />
        </div>
      </div>,
      portalTarget,
    );
  }, [isPreview, showSelector, portalTarget, selectorArticle]);



  const renderContent = () => {
    if (loading) {
      return <LoadingState message="Chargement des articles..." />;
    }

    if (error) {
      return (
        <ErrorState 
          title="Erreur de chargement"
          message={error}
          onRetry={() => window.location.reload()}
        />
      );
    }

    if (!Array.isArray(articles) || articles.length === 0) {
      const emptyStateMessage = feedId
        ? "Aucun article disponible pour ce flux."
        : "Aucun article disponible.";

      return (
        <EmptyState 
          title="Aucun article"
          description={emptyStateMessage}
        />
      );
    }

    const showAddButton = !isPreview;
    const allowFeedActions = Boolean(feedId) && !isPreview;

    return (
      <div className="space-y-4">
        {articles.map((article, index) => {
          const articleId = resolveArticleId(article);
          const isRecentlyAdded = articleId && articleId === recentlyAddedId;
          const isSelected =
            derivedSelectedId && articleId === derivedSelectedId;
          const isRead = articleId ? readSet.has(articleId) : false;

          const dotClass = isSelected
            ? "bg-blue-600"
            : isRead
              ? "bg-gray-300"
              : "bg-blue-500";

          return (
            <Card
              key={resolveArticleKey(article, index)}
              className={`cursor-pointer transition-shadow hover:shadow-md border ${isSelected ? "border-blue-500 shadow-lg ring-1 ring-blue-300" : "border-transparent"}`}
              onClick={() => handleArticleClick(article)}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-2 h-2 w-2 flex-shrink-0 rounded-full ${dotClass}`}
                  ></div>

                    <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`text-sm font-medium line-clamp-2 ${isSelected ? "text-blue-600" : "text-gray-900 hover:text-blue-600"}`}>
                        {article.title || "Titre non disponible"}
                      </h3>
                      <div className="flex flex-shrink-0 items-center gap-1">
                        {showAddButton && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-6 w-6 p-0 ${isRecentlyAdded ? "text-emerald-500" : ""}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToCollection(article);
                            }}
                            title="Ajouter à un dossier"
                            aria-label="Ajouter à un dossier"
                          >
                            <Bookmark className="h-3 w-3" />
                          </Button>
                        )}

                        {allowFeedActions ? (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                // TODO: Implement share functionality
                              }}
                            >
                              <Share2 className="h-3 w-3" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MoreVertical className="h-3 w-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {showAddButton && (
                                  <DropdownMenuItem
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      handleAddToCollection(article);
                                    }}
                                  >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Ajouter à un dossier
                                  </DropdownMenuItem>
                                )}
                                {article.link && (
                                  <DropdownMenuItem
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      window.open(
                                        article.link,
                                        "_blank",
                                        "noopener,noreferrer",
                                      );
                                    }}
                                  >
                                    <ExternalLink className="mr-2 h-4 w-4" />
                                    Ouvrir dans un nouvel onglet
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    handleDeleteFromFeed(article);
                                  }}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Supprimer du flux
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </>
                        ) : (
                          article.link && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(
                                  article.link,
                                  "_blank",
                                  "noopener,noreferrer",
                                );
                              }}
                              title="Ouvrir dans un nouvel onglet"
                              aria-label="Ouvrir dans un nouvel onglet"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </Button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTimeAgo(article.pubDate || article.createdAt)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {article.viewCount || Math.floor(Math.random() * 100)}
                      </div>
                      {article.sourceName && (
                        <Badge variant="outline" className="text-xs">
                          {article.sourceName}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {renderContent()}
      {selectorPortal}
    </>
  );
}

export default ArticleList;
