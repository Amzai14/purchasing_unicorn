"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Rss, Settings, Plus, RefreshCw } from "lucide-react";
import { LoadingState, ErrorState, EmptyState } from "../ui/loading-states";
import { useTenant } from "../../contexts/TenantContext";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "../ui/sidebar";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

function resolveFeedId(feed) {
  return feed?._id || feed?.id || "";
}

export function FeedsSidebar() {
  const [feeds, setFeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();
  const pathname = usePathname();
  const { tenantInfo, loading: tenantLoading } = useTenant();

  const activeFeedId = useMemo(() => {
    if (!pathname) return null;
    const segments = pathname.split("/").filter(Boolean);
    if (segments[0] !== "feeds" || segments.length < 2) {
      return null;
    }
    return segments[1];
  }, [pathname]);

  useEffect(() => {
    // Don't make API calls until tenant context is loaded
    if (tenantLoading) {
      return;
    }
    
    // If no tenant info, show error
    if (!tenantInfo) {
      setError("Aucun contexte d'organisation trouvé");
      setLoading(false);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    async function loadFeeds() {
      try {
        setLoading(true);
        const response = await fetch("/api/feeds", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || "Impossible de charger les flux");
        }

        const json = await response.json();
        if (!isMounted) return;
        setFeeds(Array.isArray(json.data) ? json.data : []);
        setError(null);
      } catch (err) {
        if (!isMounted && err.name === "AbortError") {
          return;
        }
        console.error("[FeedsSidebar] loadFeeds error:", err);
        if (isMounted) {
          setError("Impossible de charger les flux");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadFeeds();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [tenantLoading, tenantInfo]);

  return (
    <Sidebar collapsible="none" className="hidden flex-1 md:flex bg-gray-50" style={{ width: 'var(--sidebar-width)' }}>
      <SidebarHeader className="gap-3.5 border-b p-4 bg-white">
        <div className="flex w-full items-center justify-between">
          <div className="text-foreground text-base font-medium">
            Feeds
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              className="h-8 w-8 p-0"
            >
              <Settings className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              className="h-8 w-8 p-0"
              onClick={() => router.push("/feeds/add")}
            >
              <Plus className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              className="h-8 w-8 p-0"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-0">
          <SidebarGroupContent>
            {tenantLoading ? (
              <LoadingState message="Initialisation..." size="sm" className="px-4 py-6" />
            ) : loading ? (
              <LoadingState message="Chargement des flux..." size="sm" className="px-4 py-6" />
            ) : error ? (
              <ErrorState 
                title="Erreur de chargement"
                message={error}
                className="px-4 py-6"
              />
            ) : feeds.length === 0 ? (
              <EmptyState 
                title="Aucun flux"
                description="Aucun flux disponible pour le moment."
                className="px-4 py-6"
              />
            ) : (
              <div className="px-4 py-2">
                <div className="space-y-1">
                  {feeds.map((feed) => {
                    const feedId = resolveFeedId(feed);
                    const isActive = activeFeedId === feedId;
                    return (
                      <div
                        key={feedId || feed.title}
                        className={`flex items-center gap-3 p-3 rounded-md cursor-pointer transition-colors ${
                          isActive 
                            ? "bg-blue-100 text-blue-700 border-l-4 border-blue-500" 
                            : "hover:bg-gray-100 text-gray-700"
                        }`}
                        onClick={() => {
                          if (!feedId) return;
                          if (isActive) return;
                          router.push(`/feeds/${feedId}`);
                        }}
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gray-200 text-gray-600">
                          <Rss className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="truncate text-sm font-medium">
                            {feed.title || "Flux sans titre"}
                          </div>
                          {feed.description && (
                            <div className="truncate text-xs text-gray-500">
                              {feed.description}
                            </div>
                          )}
                        </div>
                        {feed.unreadCount > 0 && (
                          <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-600">
                            {feed.unreadCount}
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export default FeedsSidebar;
