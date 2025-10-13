'use client';

import { useState, useEffect } from 'react';
import { getArticlesForPublicLink } from '../../services/sharingService';
import ArticleList from '../../components/ArticleList';
import ArticleDetail from '../../components/ArticleDetail';

export default function SharedLinkPage({ params }) {
  const { token } = params;

  const [articles, setArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [readArticles, setReadArticles] = useState(new Set());

  useEffect(() => {
    async function loadSharedData() {
      try {
        setLoading(true);
        setError(null);



        // Récupérer les articles pour ce lien de partage
        const fetchedArticles = await getArticlesForPublicLink(token);
        if (!fetchedArticles || fetchedArticles.length === 0) {
          setError('Aucun article trouvé pour ce lien de partage ou lien invalide.');
          // setLoading(false); // setLoading sera géré dans le finally
          // return; // Ne pas retourner ici pour que le setLoading soit bien mis à false
        }
        setArticles(fetchedArticles);
      } catch (err) {
        console.error('Erreur lors du chargement des données partagées:', err);
        setError('Impossible de charger les articles. Veuillez réessayer.');
      } finally {
        setLoading(false);
      }
    }

    loadSharedData();

    // Rafraîchir les articles toutes les 5 minutes
    const intervalId = setInterval(async () => {
      try {
        const refreshedArticles = await getArticlesForPublicLink(token);
        setArticles(refreshedArticles);
      } catch (err) {
        console.error('Erreur lors du rafraîchissement des articles:', err);
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, [token]);

  // Gérer la sélection d'un article
  const handleSelectArticle = (article) => {
    setSelectedArticle(article);

    // Marquer l'article comme lu
    if (article && !readArticles.has(article.hash)) {
      const newReadArticles = new Set(readArticles);
      newReadArticles.add(article.hash);
      setReadArticles(newReadArticles);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-white dark:bg-gray-900 overflow-hidden">
      {/* Header */}
      <div className="w-full lg:w-64 border-b lg:border-r lg:border-b-0 border-gray-200 dark:border-gray-800 flex flex-col h-auto lg:h-full bg-white dark:bg-gray-900">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold">AchatNews</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Veille achats partagée</p>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="animate-pulse">
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
            </div>
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : articles && articles.length > 0 ? (
            <div>
              <h3 className="text-xl font-bold mb-2">Articles Partagés</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">Liste d'articles partagés via ce lien.</p>
              {/* Les détails spécifiques de la catégorie (nom, description, sources, mots-clés, stats) ont été supprimés car la notion de catégorie est enlevée. 
                  On pourrait afficher des informations générales sur le partage si nécessaire, ou des métadonnées des articles eux-mêmes. */}
            </div>
          ) : !loading && !error ? (
            <div className="text-gray-500">Aucun article trouvé pour ce lien ou lien invalide.</div>
          ) : null}{/* Ne rien afficher si loading ou si error est déjà affiché */}
        </div>
      </div>

      {/* Articles List */}
      <div className="w-full lg:w-1/3 border-b lg:border-r lg:border-b-0 border-gray-200 dark:border-gray-800 flex flex-col h-auto lg:h-full">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold">
            Articles Partagés
          </h2>
          {articles.length > 0 && (
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {articles.length} article{articles.length > 1 ? 's' : ''}
            </div>
          )}
        </div>

        <div className="overflow-y-auto flex-grow">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : error ? (
            <div className="text-center text-red-500 p-4">{error}</div>
          ) : articles.length === 0 && !loading && !error ? ( // Ajout de !loading && !error pour éviter l'affichage prématuré
            <div className="text-center text-gray-500 p-4">
              <p>Aucun article trouvé pour ce lien de partage.</p>
            </div>
          ) : !loading && !error ? ( // Ajout de !loading && !error
            <ArticleList
              articles={articles}
              selectedArticle={selectedArticle}
              readArticles={readArticles}
              onSelectArticle={handleSelectArticle}
            />
          ) : null}
        </div>
      </div>

      {/* Article View */}
      <div className="flex-grow flex flex-col h-auto lg:h-full">
        {selectedArticle ? (
          <ArticleDetail
            article={selectedArticle}
            onClose={() => setSelectedArticle(null)}
            isSharedView={true}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <div className="text-center p-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1M19 20a2 2 0 002-2V8a2 2 0 00-2-2h-1M8 7h6M8 11h6M8 15h6" />
              </svg>
              <h3 className="text-xl font-medium mb-2">Sélectionnez un article</h3>
              <p>Choisissez un article dans la liste pour afficher son contenu ici.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}