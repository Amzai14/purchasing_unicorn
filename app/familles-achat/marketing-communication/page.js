'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { withAuth } from '../../hooks/useAuth';
import { 
  Zap,
  CheckCircle,
  Plus,
  FileText,
  FileText as DocumentText
} from 'lucide-react';
import { addFeed, getAllFeeds, getFeedById } from '../../services/feedManagerService';
import { getArticlesForFeed } from '../../services/feedService';
import ArticleModal from '../../components/ArticleModal';
import AddToCollectionButton from '../../components/AddToCollectionButton';
import BookmarkButton from '../../components/BookmarkButton';
import { processArticleUrls } from '@/utils/googleNewsDecoder';

function MarketingCommunicationPage() {
  const router = useRouter();
  const [followedFeeds, setFollowedFeeds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [feedsData, setFeedsData] = useState({});
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Feeds permanents pour Marketing et Communication
  const permanentFeeds = [
    {
      id: 'marketing-communication',
      title: 'Marketing & communication',
      description: 'Agences de communication, marketing digital, publicité',
      keywords: 'WPP, Interpublic, Omnicom,Publicis, Havas, TBWA, BETC, Junto, ZeeMedia, 1789.fr',
      icon: Zap,
      color: 'from-blue-500 to-blue-600'
    },
    {
      id: 'objets-publicitaires',
      title: 'Objets publicitaires (goodies)',
      description: 'Objets promotionnels, cadeaux d\'entreprise, goodies personnalisés',
      keywords: 'ObjetRama, GoodiesPub, Vegea, SmartObjet, Creagift,goodies Francais',
      icon: FileText,
      color: 'from-green-500 to-green-600'
    }
  ];

  useEffect(() => {
    loadFeeds();
  }, []);

  const loadFeeds = async () => {
    try {
      const feeds = await getAllFeeds();
      const followedSet = new Set(feeds.map(feed => feed.id));
      setFollowedFeeds(followedSet);
      
      // Charger les données pour chaque feed permanent
      const feedsDataObj = {};
      for (const feed of permanentFeeds) {
        if (followedSet.has(feed.id)) {
          try {
            const articles = await getArticlesForFeed(feed.id);
            feedsDataObj[feed.id] = articles.length;
          } catch (error) {
            console.error(`Erreur lors du chargement des articles pour ${feed.id}:`, error);
            feedsDataObj[feed.id] = 0;
          }
        } else {
          feedsDataObj[feed.id] = 0;
        }
      }
      setFeedsData(feedsDataObj);
    } catch (error) {
      console.error('Erreur lors du chargement des feeds:', error);
    } finally {
      setLoadingArticles(false);
    }
  };

  const handleFollowFeed = async (feed) => {
    setIsLoading(true);
    try {
      await addFeed({
        title: feed.title,
        url: feed.url || `https://news.google.com/search?q=${encodeURIComponent(feed.keywords)}&hl=fr&gl=FR&ceid=FR:fr`,
        description: feed.description,
        category: 'marketing-communication',
        keywords: feed.keywords,
        sourceType: 'google-news'
      });
      
      setFollowedFeeds(prev => new Set([...prev, feed.id]));
      await loadFeeds(); // Recharger pour mettre à jour les compteurs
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <LightningBoltIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Marketing & Communication
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Intelligence spécialisée en marketing, publicité et communication
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {permanentFeeds.map((feed) => {
            const IconComponent = feed.icon;
            const isFollowed = followedFeeds.has(feed.id);
            const articleCount = feedsData[feed.id] || 0;
            
            return (
              <div
                key={feed.id}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
              >
                {/* Header */}
                <div className={`p-6 bg-gradient-to-r ${feed.color}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                        <IconComponent className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {feed.title}
                        </h3>
                        <p className="text-white/80 text-sm">
                          {articleCount} articles collectés
                        </p>
                      </div>
                    </div>
                    
                    {isFollowed ? (
                      <div className="flex items-center space-x-2 text-white/80">
                        <CheckCircle className="w-5 h-5" />
                        <span className="text-sm font-medium">Suivi</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleFollowFeed(feed)}
                        disabled={isLoading}
                        className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Plus className="w-4 h-4" />
                        <span className="text-sm font-medium">Suivre</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {feed.description}
                  </p>
                  
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                      Mots-clés surveillés :
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {feed.keywords.split(',').map((keyword, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-200"
                        >
                          {keyword.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Additional Info */}
        <div className="mt-12">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Intelligence Marketing & Communication
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                  Secteurs couverts :
                </h4>
                <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <li>• Agences de communication</li>
                  <li>• Marketing digital</li>
                  <li>• Publicité et médias</li>
                  <li>• Relations publiques</li>
                  <li>• Événementiel</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                  Types d'informations :
                </h4>
                <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <li>• Appels d'offres marketing</li>
                  <li>• Tendances du secteur</li>
                  <li>• Innovations technologiques</li>
                  <li>• Réglementations</li>
                  <li>• Opportunités business</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Article Modal */}
      {isModalOpen && selectedArticle && (
        <ArticleModal
          article={selectedArticle}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedArticle(null);
          }}
        />
      )}
    </div>
  );
}

export default withAuth(MarketingCommunicationPage);