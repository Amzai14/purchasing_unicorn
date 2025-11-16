"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { ArticleList } from "@/components/ArticleList";
import ArticleModalReader from "@/components/ArticleModalReader";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import { resolveArticleId } from "@/utils/articleHelpers";
import { processArticleUrls } from "@/utils/googleNewsDecoder";

export default function FeedArticlesClient({ feedId, articleId, showHeader = false }) {
  const router = useRouter();
  const [articles, setArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [selectedArticleId, setSelectedArticleId] = useState(articleId || null);
  const [isModalOpen, setIsModalOpen] = useState(Boolean(articleId));

  const handleArticleOpen = useCallback(
    (article, resolvedId) => {
      if (!article || !resolvedId) {
        console.warn('[FeedArticlesClient] Article or ID missing:', { article, resolvedId });
        return;
      }

      // Process article URLs using shared utility
      const updatedArticle = processArticleUrls(article);

      // Log pour déboguer
      console.log('[FeedArticlesClient] Opening article:', {
        title: article.title,
        originalUrl: article.url || article.link || article.guid,
        originalSourceUrl: article.sourceUrl,
        finalSourceUrl: updatedArticle.sourceUrl,
        contentSnippet: article.contentSnippet?.substring(0, 100)
      });

      setSelectedArticle(updatedArticle);
      setSelectedArticleId(resolvedId);
      setIsModalOpen(true);
    },
    []
  );

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedArticle(null);
    setSelectedArticleId(null);

    if (articleId) {
      router.replace(`/feeds/${feedId}`);
    }
  }, [articleId, feedId, router]);

  const handleArticlesLoaded = useCallback(
    (loadedArticles) => {
      setArticles(loadedArticles);

      const activeId = articleId || selectedArticleId;
      if (!activeId) {
        return;
      }

      const match = loadedArticles.find(
        (item) => resolveArticleId(item) === activeId
      );

      if (match) {
        setSelectedArticle(match);
        setIsModalOpen(true);
      }
    },
    [articleId, selectedArticleId]
  );

  useEffect(() => {
    if (articleId) {
      setSelectedArticleId(articleId);
      setIsModalOpen(true);
    }
  }, [articleId]);

  useEffect(() => {
    if (!articles.length) {
      return;
    }

    const activeId = articleId || selectedArticleId;
    if (!activeId) {
      return;
    }

    const match = articles.find((item) => resolveArticleId(item) === activeId);
    if (match) {
      setSelectedArticle(match);
      setIsModalOpen(true);
    }
  }, [articles, articleId, selectedArticleId]);

  return (
    <div className="flex-1 space-y-6 p-6">
      {showHeader && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Articles</h1>
            <p className="text-muted-foreground">
              Articles du flux sélectionné
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <span>Unread (17)</span>
              <ChevronDown className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <ArticleList
        feedId={feedId}
        selectedArticle={selectedArticle}
        selectedArticleId={selectedArticleId}
        onArticleOpen={handleArticleOpen}
        onArticlesLoaded={handleArticlesLoaded}
      />
      <ArticleModalReader
        id={articleId || selectedArticleId}
        title={selectedArticle?.title || null}
        sourceUrl={
          // Use the sourceUrl that was already processed and decoded in handleArticleOpen
          selectedArticle?.sourceUrl || null
        }
        originalUrl={
          // Pass the original URL (Google News link) for scraping if sourceUrl is generic
          selectedArticle?.url || selectedArticle?.link || null
        }
        excerpt={
          selectedArticle?.contentSnippet ||
          selectedArticle?.snippet ||
          selectedArticle?.summary ||
          selectedArticle?.description ||
          selectedArticle?.fullContent ||
          selectedArticle?.content ||
          (selectedArticle?.content && typeof selectedArticle.content === 'string'
            ? selectedArticle.content.substring(0, 500)
            : null) ||
          null
        }
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseModal();
        }}
      />
    </div>
  );
}
