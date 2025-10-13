'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { withAuth } from '../../hooks/useAuth';
import { 
  FileTextIcon,
  PlusIcon,
  CheckIcon
} from '@radix-ui/react-icons';
import { 
  ShoppingBag,
  Building,
  GraduationCap,
  Briefcase
} from 'lucide-react';
import { addFeed, getAllFeeds, getFeedById } from '../../services/feedManagerService';
import { getArticlesForFeed } from '../../services/feedService';
import ArticleModal from '../../components/ArticleModal';
import AddToCollectionButton from '../../components/AddToCollectionButton';
import BookmarkButton from '../../components/BookmarkButton';

function AchatsGenerauxPage() {
  const router = useRouter();
  const [followedFeeds, setFollowedFeeds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [feedsData, setFeedsData] = useState({});
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Feeds permanents pour Achats Généraux & Services aux Sites
  const permanentFeeds = [
    {
      id: 'fournitures-bureau',
      title: 'Office Supplies',
      description: 'Stationery, IT consumables, office furniture',
      keywords: 'JPG, Office Depot France, Calipage, Top Office',
      icon: Building,
      color: 'from-blue-500 to-blue-600'
    },
    {
      id: 'mobilier-amenagement',
      title: 'Furniture & Space Planning',
      description: 'Professional furniture, space planning, workplace decoration',
      keywords: 'Herman Miller, Steelcase, Haworth, Kinnarps, Bene',
      icon: ShoppingBag,
      color: 'from-green-500 to-green-600'
    },
    {
      id: 'nettoyage-hygiene',
      title: 'Cleaning & Maintenance',
      description: 'Cleaning services, hygiene products, facility maintenance',
      keywords: 'Onet Propreté & Services, DeCA Propreté',
      icon: FileTextIcon,
      color: 'from-purple-500 to-purple-600'
    },
    {
      id: 'securite-gardiennage',
      title: 'Security Services',
      description: 'Security services, alarm systems, electronic surveillance',
      keywords: 'Securitas, Prosegur, ICTS, Brinks',
      icon: Briefcase,
      color: 'from-red-500 to-red-600'
    },
    {
      id: 'gestion-dechets',
      title: 'Waste Management',
      description: 'Waste collection, treatment and recycling',
      keywords: 'Veolia, Suez, Paprec, Derichebourg',
      icon: FileTextIcon,
      color: 'from-emerald-500 to-emerald-600'
    },
    {
      id: 'services-postaux',
      title: 'Postal & Express Services',
      description: 'Mail sending, packages, postal and express services',
      keywords: 'La Poste, Colissimo, Chronopost, DPD, Geopost',
      icon: ShoppingBag,
      color: 'from-yellow-500 to-yellow-600'
    },
    {
      id: 'vetements-travail',
      title: 'Work Clothing & PPE',
      description: 'Personal protective equipment, professional clothing',
      keywords: 'Manelli, Molinel, AVS Vetement, Protecthoms, EPI Store, DMD France, Bragard',
      icon: GraduationCap,
      color: 'from-indigo-500 to-indigo-600'
    },
    {
      id: 'plantes-decoration',
      title: 'Plants & Decoration',
      description: 'Landscaping, indoor plants, space decoration',
      keywords: 'Braam, Deco Plante, Biowork, Ambius',
      icon: GraduationCap,
      color: 'from-pink-500 to-pink-600'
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
          // S'assurer que l'ID du feed est une chaîne
          const feedId = String(permanentFeed.id);
          
          // Chercher si ce feed existe déjà dans les feeds utilisateur
          const existingFeed = existingFeeds.find(f => 
            f.title === permanentFeed.title || 
            (f.includeKeywords && f.includeKeywords.join(', ') === permanentFeed.keywords)
          );
          
          if (existingFeed) {
            followedFeedIds.add(feedId);
            // Charger les articles pour ce feed
            try {
              const articles = await getArticlesForFeed(existingFeed);
              // S'assurer que tous les articles ont des IDs valides
              const validArticles = articles.slice(0, 3).map((article, index) => ({
                ...article,
                id: String(article.id || article.url || `article-${String(existingFeed.id || existingFeed._id || `feed-${index}`)}-${index}`)
              }));
              feedsDataMap[feedId] = {
                feed: existingFeed,
                articles: validArticles
              };
            } catch (error) {
              console.error(`Error loading articles for ${permanentFeed.title}:`, error);
              feedsDataMap[feedId] = {
                feed: existingFeed,
                articles: []
              };
            }
          } else {
            // Créer un feed temporaire pour récupérer des articles d'aperçu
            const tempFeed = {
              id: feedId,
              title: permanentFeed.title,
              sourceType: 'google-news',
              includeKeywords: permanentFeed.keywords.split(', '),
              excludeKeywords: [],
              description: permanentFeed.description,
              isActive: true,
              url: `https://news.google.com/rss/search?q=${encodeURIComponent(permanentFeed.keywords)}&hl=en&gl=US&ceid=US:en`
            };
            
            try {
              const articles = await getArticlesForFeed(tempFeed);
              // S'assurer que tous les articles ont des IDs valides
              const validArticles = articles.slice(0, 3).map((article, index) => ({
                ...article,
                id: String(article.id || article.url || `article-${String(tempFeed.id || tempFeed._id || `temp-${index}`)}-${index}`)
              }));
              feedsDataMap[feedId] = {
                feed: tempFeed,
                articles: validArticles
              };
            } catch (error) {
              console.error(`Error loading preview articles for ${permanentFeed.title}:`, error);
              feedsDataMap[feedId] = {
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

  const handleFollowFeed = async (feed) => {
    setIsLoading(true);
    try {
      // Créer un objet feed simple pour l'ajout
      const feedData = {
        title: feed.title,
        url: `https://news.google.com/rss/search?q=${encodeURIComponent(feed.keywords)}&hl=en&gl=US&ceid=US:en`,
        sourceType: 'google-news',
        category: 'General Procurement & Site Services',
        includeKeywords: feed.keywords.split(', '),
        excludeKeywords: [],
        description: feed.description,
        isActive: true,
        language: 'en',
        country: 'US'
      };
      
      await addFeed(feedData);
      setFollowedFeeds(prev => new Set([...prev, String(feed.id || feed._id || `feed-${Date.now()}`)]));
      
      // Notification de succès (optionnel)
      console.log(`Feed "${feed.title}" added successfully`);
    } catch (error) {
      console.error('Error adding feed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid date';
      return date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  const handleArticleClick = (article) => {
    setSelectedArticle(article);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedArticle(null);
  };

  return (
    <div className="h-full bg-white">
      {/* Header - Clean and Minimal */}
      <div className="bg-white border-b border-gray-100">
        <div className="px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-light text-gray-900 tracking-tight">
                General Procurement
              </h1>
              <p className="text-gray-600 mt-2 font-light">
                Office supplies, services and site management
              </p>
            </div>
            <button
              onClick={() => router.push('/search')}
              className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-2 rounded-lg font-light transition-colors"
            >
              Back to Categories
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-8">
        <div className="space-y-8">
          {permanentFeeds.map((feed, feedIndex) => {
            const IconComponent = feed.icon || FileTextIcon; // Fallback icon
            
            // S'assurer que l'ID est unique et est une chaîne
            const feedKey = String(feed.id || `feed-${feedIndex}`);
            const isFollowed = followedFeeds.has(feedKey);
            
            return (
              <div key={feedKey} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                {/* Feed Header */}
                <div className={`bg-gradient-to-r ${feed.color} p-6`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                        <IconComponent className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-light text-white mb-1">{feed.title}</h2>
                        <p className="text-white/90 text-sm font-light">{feed.description}</p>
                        <p className="text-white/80 text-xs mt-1 font-light">
                          <strong>Keywords:</strong> {feed.keywords}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleFollowFeed(feed)}
                      disabled={isFollowed || isLoading}
                      className={`
                        px-6 py-2 rounded-lg font-light transition-all duration-200 flex items-center space-x-2
                        ${isFollowed 
                          ? 'bg-white/20 text-white cursor-not-allowed' 
                          : 'bg-white text-gray-900 hover:bg-gray-100'
                        }
                      `}
                    >
                      {isFollowed ? (
                        <>
                          <CheckIcon className="w-4 h-4" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <PlusIcon className="w-4 h-4" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Articles Preview */}
                <div className="p-6">
                  <h3 className="text-lg font-light text-gray-900 mb-4">Latest Articles Preview</h3>
                  {loadingArticles ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                      <span className="ml-3 text-gray-500 font-light">Loading articles...</span>
                    </div>
                  ) : feedsData[feedKey]?.articles?.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {feedsData[feedKey]?.articles?.map((article, index) => {
                        // Créer une clé unique pour chaque article et s'assurer que c'est une chaîne
                        const articleKey = String(article.id || article.url || `article-${feedKey}-${index}`);
                        return (
                          <div 
                            key={articleKey} 
                            className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors cursor-pointer"
                            onClick={() => handleArticleClick(article)}
                          >
                            <h4 className="font-light text-gray-900 mb-2 line-clamp-2">{article.title}</h4>
                            <p className="text-sm text-gray-600 mb-3 line-clamp-3 font-light">
                              {article.contentSnippet || article.content || 'Preview not available'}
                            </p>
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <span className="font-light">{article.sourceName || 'Unknown source'}</span>
                              <span className="font-light">{formatDate(article.pubDate || article.isoDate || new Date())}</span>
                            </div>
                            <div className="flex items-center justify-end mt-4 space-x-2">
                              <AddToCollectionButton article={article} />
                              <BookmarkButton article={article} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p className="font-light">No articles available at the moment.</p>
                      <p className="text-sm mt-1 font-light">Articles will appear once the feed is followed.</p>
                    </div>
                  )}
                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => router.push(`/familles-achat/achats-generaux/${feedKey}`)}
                      className="text-sm px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      type="button"
                    >
                      Voir plus
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Info */}
        <div className="mt-12 bg-gray-50 border border-gray-200 rounded-lg p-6">
          <div className="text-center">
            <h3 className="text-lg font-light text-gray-900 mb-2">
              Permanent Feeds - General Procurement & Site Services
            </h3>
            <p className="text-gray-600 text-sm max-w-3xl mx-auto font-light">
              These feeds are pre-configured with the most relevant keywords for each procurement sub-category. 
              Click "Follow" to automatically add them to your personal feeds and start receiving targeted news.
            </p>
          </div>
        </div>
      </div>

      {/* Article Modal */}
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

export default withAuth(AchatsGenerauxPage);