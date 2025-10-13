'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import ArticleList from '@/components/ArticleList';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function FeedDetailPage() {
  const [feed, setFeed] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const params = useParams();
  const { id } = params;

  useEffect(() => {
    if (!id) return;

    const fetchFeedDetails = async () => {
      setLoading(true);
      try {
        // Fetch feed details
        const feedResponse = await fetch(`/api/feeds/${id}`);
        if (!feedResponse.ok) {
          throw new Error('Failed to fetch feed details');
        }
        const feedData = await feedResponse.json();
        setFeed(feedData.feed);

        // Fetch feed articles
        console.log(`[FeedDetailPage] Appel API pour récupérer les articles du feed ${id}`);
        const articlesResponse = await fetch(`/api/feeds/${id}/articles`);
        console.log(`[FeedDetailPage] Réponse API:`, {
          status: articlesResponse.status,
          ok: articlesResponse.ok,
          statusText: articlesResponse.statusText
        });
        
        if (!articlesResponse.ok) {
          throw new Error('Failed to fetch articles');
        }
        const articlesData = await articlesResponse.json();
        console.log('[FeedDetailPage] Articles reçus de l\'API:', {
          success: articlesData.success,
          articlesCount: articlesData.articles?.length || 0,
          firstArticle: articlesData.articles?.[0] || null,
          rawResponse: articlesData
        });
        setArticles(articlesData.articles);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFeedDetails();
  }, [id]);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return <div className="text-red-500 text-center mt-10">{error}</div>;
  }

  if (!feed) {
    return <div className="text-center mt-10">Feed not found.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-2">{feed.title}</h1>
      <p className="text-gray-600 mb-6">{feed.description}</p>
      <ArticleList 
        articles={articles} 
        selectedFeedId={id}
        loading={loading}
        error={error}
        onSelectArticle={(article) => {
          console.log('[FeedDetailPage] Article sélectionné:', {
            title: article.title,
            url: article.url,
            link: article.link,
            hasUrl: !!(article.url || article.link)
          });
          setSelectedArticle(article);
          // Ouvrir l'article dans un nouvel onglet
          const articleUrl = article.url || article.link;
          if (articleUrl) {
            console.log('[FeedDetailPage] Ouverture de l\'URL:', articleUrl);
            window.open(articleUrl, '_blank');
          } else {
            console.warn('[FeedDetailPage] Aucune URL trouvée pour l\'article:', article);
          }
        }}
        selectedArticleId={selectedArticle?.id}
      />
    </div>
  );
}
