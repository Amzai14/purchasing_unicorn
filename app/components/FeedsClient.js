"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  PlusCircleIcon,
  Squares2X2Icon,
  ListBulletIcon,
  EllipsisHorizontalIcon,
  ArrowPathIcon,
  FunnelIcon,
  FolderOpenIcon,
} from "@heroicons/react/24/outline";

import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import Modal from "@/components/Modal";
import PremiumFeedForm from "@/components/PremiumFeedForm";

export default function FeedsClient({ initialFeeds = [] }) {
  const { data: session, status } = useSession();
  const [feeds, setFeeds] = useState(initialFeeds);
  const [view, setView] = useState("grid");
  const [openDialog, setOpenDialog] = useState(false);
  const [editingFeed, setEditingFeed] = useState(null);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [articleCounts, setArticleCounts] = useState({});
  const [loadingCounts, setLoadingCounts] = useState(new Set());
  const [loadingProgress, setLoadingProgress] = useState({ loaded: 0, total: 0 });
  const [showCompletion, setShowCompletion] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    if (!session?.user?.tenantId) return;
    
    if (initialFeeds.length === 0) {
      fetchFeeds();
    }
  }, [status, session?.user?.tenantId, initialFeeds]);

  // Load article counts in the background for all feeds
  useEffect(() => {
    if (status !== "authenticated") return;
    if (!session?.user?.tenantId) return;
    
    if (feeds.length > 0) {
      setLoadingProgress({ loaded: 0, total: feeds.length });
      feeds.forEach(feed => {
        fetchArticleCount(feed._id);
      });
    }
  }, [feeds, status, session?.user?.tenantId]);

  const fetchFeeds = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/feeds');
      if (!response.ok) {
        throw new Error('Failed to fetch feeds');
      }
      const data = await response.json();
      setFeeds(data.data || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/feeds');
      if (!response.ok) {
        throw new Error('Failed to fetch feeds');
      }
      const data = await response.json();
      setFeeds(data.data || []);
      // Clear article counts when refreshing
      setArticleCounts({});
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchArticleCount = async (feedId) => {
    if (loadingCounts.has(feedId) || articleCounts[feedId] !== undefined) {
      return; // Already loading or loaded
    }

    setLoadingCounts(prev => new Set(prev).add(feedId));
    
    try {
      const response = await fetch(`/api/feeds/${feedId}/articles/count`);
      if (response.ok) {
        const data = await response.json();
        setArticleCounts(prev => ({
          ...prev,
          [feedId]: data.data.articleCount
        }));
      }
    } catch (error) {
      console.error('Error fetching article count:', error);
    } finally {
      setLoadingCounts(prev => {
        const newSet = new Set(prev);
        newSet.delete(feedId);
        return newSet;
      });
      
      // Update progress
      setLoadingProgress(prev => {
        const newProgress = {
          ...prev,
          loaded: prev.loaded + 1
        };
        
        // Show completion message when all feeds are loaded
        if (newProgress.loaded >= newProgress.total) {
          setShowCompletion(true);
          // Hide completion message after 3 seconds
          setTimeout(() => setShowCompletion(false), 3000);
        }
        
        return newProgress;
      });
    }
  };

  const handleEdit = (feed, e) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingFeed(feed);
    setOpenEditDialog(true);
  };

  const handleDelete = async (feed, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le feed "${feed.title}" ?`)) {
      try {
        const response = await fetch(`/api/feeds/${feed._id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error('Failed to delete feed');
        }

        // Remove the feed from the local state
        setFeeds(prevFeeds => prevFeeds.filter(f => f._id !== feed._id));
      } catch (error) {
        console.error('Error deleting feed:', error);
        alert('Erreur lors de la suppression du feed');
      }
    }
  };

  if (status === "loading") return null;
  if (status !== "authenticated" || !session?.user?.tenantId) {
    return <div className="text-gray-500 text-sm p-4">Sign in to view feeds.</div>;
  }

  return (
    <div className="flex flex-col h-full px-6 py-8 space-y-8">
      {/* ---------- Progress Bar ---------- */}
      {loadingProgress.total > 0 && loadingProgress.loaded < loadingProgress.total && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center justify-between text-sm text-blue-700 mb-2">
            <span>Calcul des articles en cours...</span>
            <span>{loadingProgress.loaded}/{loadingProgress.total}</span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${(loadingProgress.loaded / loadingProgress.total) * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* ---------- Completion Message ---------- */}
      {showCompletion && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 animate-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2 text-sm text-green-700">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Tous les articles ont été calculés !</span>
          </div>
        </div>
      )}

      {/* ---------- Toolbar ---------- */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Mes Feeds</h1>
          <p className="text-sm text-muted-foreground">
            Gérez vos flux de veille personnalisés
          </p>
        </div>

        <div className="flex items-center gap-3">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleRefresh}
                  disabled={loading}
                >
                  <ArrowPathIcon
                    className={`h-5 w-5 ${loading ? "animate-spin" : ""}`}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Rafraîchir</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon">
                  <FunnelIcon className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Filtres</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <div className="hidden sm:flex items-center gap-2">
            <Button
              variant={view === "grid" ? "default" : "outline"}
              size="icon"
              onClick={() => setView("grid")}
            >
              <Squares2X2Icon className="h-5 w-5" />
            </Button>
            <Button
              variant={view === "list" ? "default" : "outline"}
              size="icon"
              onClick={() => setView("list")}
            >
              <ListBulletIcon className="h-5 w-5" />
            </Button>
          </div>

          <Button onClick={() => setOpenDialog(true)} variant="primary" size="lg" className="gap-2">
            <PlusCircleIcon className="h-5 w-5" />
            Nouveau feed
          </Button>
        </div>
      </header>

      {/* ---------- Error State ---------- */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* ---------- Loading State ---------- */}
      {loading && feeds.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
              <div className="px-6 pb-6">
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ---------- Empty State ---------- */}
      {!loading && feeds.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-12">
          <FolderOpenIcon className="h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Aucun feed configuré
          </h3>
          <p className="text-gray-500 text-center mb-6 max-w-md">
            Commencez par créer votre premier feed pour recevoir des actualités
            personnalisées selon vos besoins.
          </p>
          <Button onClick={() => setOpenDialog(true)} className="gap-2">
            <PlusCircleIcon className="h-5 w-5" />
            Créer mon premier feed
          </Button>
        </div>
      )}

      {/* ---------- Feeds Grid/List ---------- */}
      {!loading && feeds.length > 0 && (
        <div
          className={
            view === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              : "space-y-4"
          }
        >
          {feeds.map((feed) => (
            <Link
              key={feed._id}
              href={`/feeds/${feed._id}`}
              className="block group"
            >
              {view === "grid" ? (
                <Card className={`h-full hover:shadow-lg transition-shadow ${loadingCounts.has(feed._id) ? 'animate-pulse' : ''}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg leading-tight group-hover:text-blue-600 transition-colors">
                          {feed.title}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {feed.description}
                        </CardDescription>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-60 hover:opacity-100 transition-opacity"
                            onClick={(e) => e.preventDefault()}
                          >
                            <EllipsisHorizontalIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => handleEdit(feed, e)}>
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-red-600"
                            onClick={(e) => handleDelete(feed, e)}
                          >
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-4">
                      {/* Article Count */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                          <span className="text-sm font-medium text-gray-900">
                            {loadingCounts.has(feed._id) ? (
                              <div className="flex items-center gap-2">
                                <div className="animate-pulse bg-gray-200 h-3 w-16 rounded"></div>
                                <span className="text-gray-400 text-xs">Calcul...</span>
                              </div>
                            ) : (
                              `${articleCounts[feed._id] || 0} articles`
                            )}
                          </span>
                        </div>
                        <Badge
                          variant={feed.isActive ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {feed.isActive ? "Actif" : "Inactif"}
                        </Badge>
                      </div>

                      {/* Dates */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>Créé le</span>
                          <span>{new Date(feed.createdAt).toLocaleDateString("fr-FR", {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}</span>
                        </div>
                      {feed.updatedAt && feed.updatedAt !== feed.createdAt && new Date(feed.updatedAt).getTime() !== new Date(feed.createdAt).getTime() && (
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>Modifié le</span>
                          <span>{new Date(feed.updatedAt).toLocaleDateString("fr-FR", {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}</span>
                        </div>
                      )}
                      </div>

                      {/* Keywords */}
                      {feed.includeKeywords && (
                        <div className="flex flex-wrap gap-1">
                          {feed.includeKeywords.split(',').slice(0, 3).map((keyword, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {keyword.trim()}
                            </Badge>
                          ))}
                          {feed.includeKeywords.split(',').length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{feed.includeKeywords.split(',').length - 3}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className={`hover:shadow-lg transition-shadow ${loadingCounts.has(feed._id) ? 'animate-pulse' : ''}`}>
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg group-hover:text-blue-600 transition-colors text-[--color-ink]">
                            {feed.title}
                          </h3>
                          <Badge
                            variant={feed.isActive ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {feed.isActive ? "Actif" : "Inactif"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-[--color-muted]">
                          {feed.description}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <div className="h-1.5 w-1.5 bg-blue-500 rounded-full"></div>
                            <span>
                              {loadingCounts.has(feed._id) ? (
                                <div className="flex items-center gap-2">
                                  <div className="animate-pulse bg-gray-200 h-3 w-16 rounded"></div>
                                  <span className="text-gray-400 text-xs">Calcul...</span>
                                </div>
                              ) : (
                                `${articleCounts[feed._id] || 0} articles`
                              )}
                            </span>
                          </div>
                          <span>Créé le {new Date(feed.createdAt).toLocaleDateString("fr-FR", {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}</span>
                          {feed.updatedAt && feed.updatedAt !== feed.createdAt && new Date(feed.updatedAt).getTime() !== new Date(feed.createdAt).getTime() && (
                            <span>Modifié le {new Date(feed.updatedAt).toLocaleDateString("fr-FR", {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            })}</span>
                          )}
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-60 hover:opacity-100 transition-opacity"
                            onClick={(e) => e.preventDefault()}
                          >
                            <EllipsisHorizontalIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => handleEdit(feed, e)}>
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-red-600"
                            onClick={(e) => handleDelete(feed, e)}
                          >
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </Card>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* ---------- Modals ---------- */}
      <Modal
        isOpen={openDialog}
        onClose={() => setOpenDialog(false)}
        title="Nouveau Feed"
        size="lg"
      >
        <PremiumFeedForm
          onFeedAdded={() => {
            setOpenDialog(false);
            handleRefresh();
          }}
          onClose={() => setOpenDialog(false)}
        />
      </Modal>

      <Modal
        isOpen={openEditDialog}
        onClose={() => {
          setOpenEditDialog(false);
          setEditingFeed(null);
        }}
        title="Modifier le Feed"
        size="lg"
      >
        {editingFeed && (
          <PremiumFeedForm
            feed={editingFeed}
            mode="edit"
            onFeedUpdated={() => {
              setOpenEditDialog(false);
              setEditingFeed(null);
              handleRefresh();
            }}
            onClose={() => {
              setOpenEditDialog(false);
              setEditingFeed(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
}
