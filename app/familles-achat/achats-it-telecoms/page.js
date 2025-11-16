'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { withAuth } from '../../hooks/useAuth';
import { 
  Settings,
  Plus,
  Check,
  Monitor,
  Smartphone,
  Cloud,
  Shield,
  Wifi,
  Desktop
} from 'lucide-react';
import { addFeed, getAllFeeds, getFeedById } from '../../services/feedManagerService';
import { getArticlesForFeed } from '../../services/feedService';
import ArticleModal from '../../components/ArticleModal';
import AddToCollectionButton from '../../components/AddToCollectionButton';
import BookmarkButton from '../../components/BookmarkButton';
import { processArticleUrls } from '@/utils/googleNewsDecoder';

function AchatsITTelecomsPage() {
  const router = useRouter();
  const [followedFeeds, setFollowedFeeds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [feedsData, setFeedsData] = useState({});
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Feeds permanents pour Achats IT & Télécoms
  const permanentFeeds = [
    {
      id: 'materiel-informatique',
      title: 'Matériel informatique',
      description: 'Ordinateurs, serveurs, équipements informatiques',
      keywords: 'LDLC.PRO, Picata, 1toTrade, Exertis Connect, Acadia Informatique, Dell HP, Lenovo',
      icon: Monitor,
      color: 'from-blue-500 to-blue-600'
    },
    {
      id: 'licences-logicielles',
      title: 'Licences logicielles non métier',
      description: 'Logiciels bureautiques, systèmes d\'exploitation, outils génériques',
      keywords: 'ALSO France, Prianto, Arrow ECS France,Altam, Primelicense',
      icon: Settings,
      color: 'from-green-500 to-green-600'
    },
    {
      id: 'saas-cloud',
      title: 'SaaS & solutions cloud non métier',
      description: 'Services cloud, solutions SaaS génériques',
      keywords: 'AWS, OVH Cloud, Claranet, CHEOPS Technology, Numergy, Levita',
      icon: Cloud,
      color: 'from-purple-500 to-purple-600'
    },
    {
      id: 'telephonie-mobile',
      title: 'Téléphonie fixe et mobile',
      description: 'Services de télécommunications, téléphonie d\'entreprise',
      keywords: 'OBS, SFR Business, Bouygues Télécom Businesses, Free Pro, OVH Telecom',
      icon: Smartphone,
      color: 'from-red-500 to-red-600'
    },
    {
      id: 'cybersecurite',
      title: 'Cybersécurité',
      description: 'Solutions de sécurité informatique, protection des données',
      keywords: 'Thales, Orange Cyber Defense, Airbus Cybersecurity, Capgemini, Atos, Safran, Systancia, Pradeo, Red Alert Labs, Cybervadis, Hackuity',
      icon: Shield,
      color: 'from-emerald-500 to-emerald-600'
    }
  ];

  // Charger les feeds suivis et les articles au montage du composant
  useEffect(() => {
    const loadFeedsAndArticles = async () => {
      try {
        setLoadingArticles(true);
        
        // Charger les feeds existants pour vérifier lesquels sont déjà suivis
        const existingFeeds = await getAllFeeds();
        const followedFeedIds = new Set();
        const feedsDataMap = {};
        
        // Pour chaque feed permanent, vérifier s'il existe déjà et charger ses articles
        for (const permanentFeed of permanentFeeds) {
          // Chercher si ce feed existe déjà dans les feeds utilisateur
          const existingFeed = existingFeeds.find(f => 
            f.title === permanentFeed.title || 
            (f.includeKeywords && f.includeKeywords.join(', ') === permanentFeed.keywords)
          );
          
          if (existingFeed) {
            followedFeedIds.add(permanentFeed.id);
            // Charger les articles pour ce feed
            try {
              const articles = await getArticlesForFeed(existingFeed);
              feedsDataMap[permanentFeed.id] = {
                feed: existingFeed,
                articles: articles.slice(0, 3) // Limiter à 3 articles pour l'aperçu
              };
            } catch (error) {
              console.error(`Erreur lors du chargement des articles pour ${permanentFeed.title}:`, error);
              feedsDataMap[permanentFeed.id] = {
                feed: existingFeed,
                articles: []
              };
            }
          } else {
            // Créer un feed temporaire pour récupérer des articles d'aperçu
            const tempFeed = {
              id: permanentFeed.id,
              title: permanentFeed.title,
              sourceType: 'google-news',
              includeKeywords: permanentFeed.keywords.split(', '),
              excludeKeywords: [],
              description: permanentFeed.description,
              isActive: true
            };
            
            try {
              const articles = await getArticlesForFeed(tempFeed);
              feedsDataMap[permanentFeed.id] = {
                feed: tempFeed,
                articles: articles.slice(0, 3)
              };
            } catch (error) {
              console.error(`Erreur lors du chargement des articles temporaires pour ${permanentFeed.title}:`, error);
              feedsDataMap[permanentFeed.id] = {
                feed: tempFeed,
                articles: []
              };
            }
          }
        }
        
        setFollowedFeeds(followedFeedIds);
        setFeedsData(feedsDataMap);
      } catch (error) {
        console.error('Erreur lors du chargement des feeds et articles:', error);
      } finally {
        setLoadingArticles(false);
      }
    };

    loadFeedsAndArticles();
  }, []);

  const handleFollow = async (feedData) => {
    setIsLoading(true);
    try {
      const newFeed = {
        title: feedData.title,
        sourceType: 'google-news',
        includeKeywords: feedData.keywords.split(', '),
        excludeKeywords: [],
        description: feedData.description,
        isActive: true
      };

      await addFeed(newFeed);
      setFollowedFeeds(prev => new Set([...prev, feedData.id]));
    } catch (error) {
      console.error('Erreur lors de l\'ajout du feed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleArticleClick = (article) => {
    // Process article URLs to decode Google News URLs
    const processedArticle = processArticleUrls(article);
    setSelectedArticle(processedArticle);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedArticle(null);
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Date inconnue';
      }
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      return 'Date inconnue';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
              <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* En-tête avec bouton retour */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="mb-4 inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
          >
            ← Retour
          </button>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Achats IT & Télécoms
          </h1>
          <p className="text-lg text-gray-600">
            Découvrez les dernières actualités et tendances pour vos achats informatiques et télécommunications
          </p>
        </div>

        {/* Section des feeds */}
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Feeds disponibles</h2>
            <div className="space-y-6">
              {permanentFeeds.map((feed) => {
                const Icon = feed.icon;
                const isFollowed = followedFeeds.has(feed.id);
                const feedData = feedsData[feed.id];
                const articles = feedData?.articles || [];

                return (
                  <div key={feed.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
                    {/* Feed Header */}
                    <div className={`bg-gradient-to-r ${feed.color} p-6`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                                                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                        <feed.icon className="w-6 h-6 text-white" />
                      </div>
                          <div>
                            <h2 className="text-xl font-bold text-white mb-1">{feed.title}</h2>
                            <p className="text-white/90 text-sm">{feed.description}</p>
                            <p className="text-white/80 text-xs mt-1">
                              <strong>Mots-clés :</strong> {feed.keywords}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleFollow(feed)}
                          disabled={isFollowed || isLoading}
                          className={`
                            px-6 py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2
                            ${isFollowed 
                              ? 'bg-white/20 text-white cursor-not-allowed' 
                              : 'bg-white text-gray-900 hover:bg-gray-100 hover:shadow-md'
                            }
                          `}
                        >
                          {isFollowed ? (
                            <>
                              <Check className="h-4 w-4" />
                              <span>Suivi</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-4 w-4" />
                              <span>Suivre</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                {/* Articles Preview */}
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Aperçu des derniers articles</h3>
                  {loadingArticles ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      <span className="ml-2 text-gray-600">Chargement des articles...</span>
                    </div>
                  ) : feedsData[feed.id]?.articles?.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {feedsData[feed.id].articles.map((article, index) => (
                        <div 
                          key={article.id || index} 
                          className="border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-blue-300 transition-all duration-200 cursor-pointer"
                          onClick={() => handleArticleClick(article)}
                        >
                          <h4 className="font-medium text-gray-900 mb-2 line-clamp-2 hover:text-blue-600 transition-colors">{article.title}</h4>
                          <p className="text-sm text-gray-600 mb-3 line-clamp-3">
                            {article.contentSnippet || article.content || 'Aperçu non disponible'}
                          </p>
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span className="font-medium">{article.sourceName || 'Source inconnue'}</span>
                            <span>{formatDate(article.pubDate || article.isoDate || new Date())}</span>
                          </div>
                          <div className="flex items-center justify-end mt-4 space-x-2">
                            <AddToCollectionButton article={article} />
                            <BookmarkButton article={article} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p>Aucun article disponible pour le moment.</p>
                      <p className="text-sm mt-1">Les articles apparaîtront une fois le feed suivi.</p>
                    </div>
                  )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Information sur les feeds permanents */}
        <div className="mt-12 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">À propos des feeds permanents</h3>
          <p className="text-blue-800 text-sm">
            Ces feeds sont spécialement conçus pour la famille d'achat "Achats IT & Télécoms". 
            Ils agrègent automatiquement les actualités pertinentes selon les mots-clés définis. 
            Cliquez sur "Suivre" pour les ajouter à votre dashboard personnel.
          </p>
        </div>
      </div>

      {/* Modal pour afficher l'article */}
      {isModalOpen && selectedArticle && (
        <ArticleModal
          article={selectedArticle}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}

export default withAuth(AchatsITTelecomsPage);