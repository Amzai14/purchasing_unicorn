"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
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
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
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

export default function FeedsPage() {
  const [feeds, setFeeds] = useState([]); // Liste des feeds
  const [view, setView] = useState("grid"); // "grid" | "list"
  const [openDialog, setOpenDialog] = useState(false);
  const [editingFeed, setEditingFeed] = useState(null);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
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

    fetchFeeds();
  }, []);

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
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (feed, e) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingFeed(feed);
    setOpenEditDialog(true);
  };

  return (
    <div className="flex flex-col h-full px-6 py-8 space-y-8">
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

          <Button onClick={() => setOpenDialog(true)} className="gap-2">
            <PlusCircleIcon className="h-5 w-5" />
            Nouveau feed
          </Button>
        </div>
      </header>

      {/* ---------- Content ---------- */}
      <main className="flex-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
            <ArrowPathIcon className="h-8 w-8 animate-spin text-blue-600" />
            <p className="text-sm text-gray-600">Chargement des feeds...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
            <div className="text-red-500">
              <svg className="h-12 w-12 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-lg font-medium text-red-600">Erreur de chargement</h2>
            <p className="text-sm text-gray-600 max-w-md">{error}</p>
            <Button onClick={handleRefresh} className="mt-4 gap-2">
              <ArrowPathIcon className="h-4 w-4" />
              Réessayer
            </Button>
          </div>
        ) : !feeds || !Array.isArray(feeds) || feeds.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
            <FolderOpenIcon className="h-16 w-16 text-slate-400" />
            <h2 className="text-lg font-medium">Aucun feed pour l’instant</h2>
            <p className="text-sm text-muted-foreground max-w-md">
              Créez votre premier feed pour commencer à suivre les actualités qui comptent pour vous.
            </p>
            <Button onClick={() => setOpenDialog(true)} className="mt-4 gap-2">
              <PlusCircleIcon className="h-5 w-5" />
              Créer un feed
            </Button>
          </div>
        ) : (
          <>
            {view === "grid" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {feeds.map((feed) => (
                  <Link key={feed.id} href={`/feeds/${feed.id}`}>
                    <Card className="group relative">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle>{feed.title}</CardTitle>
                            <CardDescription>{feed.description}</CardDescription>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <EllipsisHorizontalIcon className="h-5 w-5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={(e) => handleEdit(feed, e)}>Éditer</DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600">
                                Supprimer
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <Badge>{feed.familleAchat || "Sans catégorie"}</Badge>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}

            {view === "list" && (
              <div className="divide-y rounded-lg border bg-white shadow-sm">
                {feeds.map((feed) => (
                  <Link key={feed.id} href={`/feeds/${feed.id}`}>
                    <div
                      className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition"
                    >
                      <div>
                        <p className="font-medium">{feed.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {feed.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge>{feed.familleAchat || "Sans catégorie"}</Badge>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <EllipsisHorizontalIcon className="h-5 w-5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => handleEdit(feed, e)}>Éditer</DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600">
                              Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* ---------- Modal PremiumFeedForm (Create) ---------- */}
      <Modal
        isOpen={openDialog}
        onClose={() => setOpenDialog(false)}
        size="xl"
        align="center"
        variant="form"
        header={(
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Créer un nouveau feed</h2>
            <p className="mt-1 text-sm text-slate-600">
              Définissez un titre, une description et configurez vos sources.
            </p>
          </div>
        )}
      >
        <PremiumFeedForm
          mode="create"
          onClose={() => setOpenDialog(false)}
          onFeedAdded={(created) => {
            setFeeds((prev) => [...prev, created]);
            setOpenDialog(false);
          }}
        />
      </Modal>

      {/* ---------- Modal Edit Feed ---------- */}
      <Modal
        isOpen={openEditDialog}
        onClose={() => {
          setOpenEditDialog(false);
          setEditingFeed(null);
        }}
        size="xl"
        align="center"
        variant="form"
        header={(
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Modifier le feed</h2>
            <p className="mt-1 text-sm text-slate-600">
              Modifiez les paramètres de votre feed de veille.
            </p>
          </div>
        )}
      >
        <PremiumFeedForm
          mode="edit"
          feed={editingFeed}
          onClose={() => {
            setOpenEditDialog(false);
            setEditingFeed(null);
          }}
          onFeedUpdated={(updatedFeed) => {
            setFeeds((prev) =>
              prev.map((f) => (f.id === updatedFeed.id ? updatedFeed : f))
            );
            setOpenEditDialog(false);
            setEditingFeed(null);
          }}
        />
      </Modal>
    </div>
  );
}
