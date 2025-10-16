'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatRelativeTime, normalizeDate, resolveArticleSourceName, resolveArticleDateValue } from '../services/feedService';
import AddToCollectionButton from './AddToCollectionButton';
import BookmarkButton from './BookmarkButton';
import { useReadArticles } from '../contexts/ReadArticlesContext';
import { useCuration } from '../hooks/useCuration';
import { 
  TrashIcon, 
  GridIcon, 
  ListBulletIcon, 
  MagnifyingGlassIcon, 
  ClockIcon, 
  ExternalLinkIcon, 
  ImageIcon,
  ChevronDownIcon,
  MixIcon,
  EyeOpenIcon,
  EyeNoneIcon,
  LightningBoltIcon,
  Eye,
  EyeOff,
  Search
} from '@radix-ui/react-icons';
import { Mail } from 'lucide-react';
import emailService from '../services/emailService';

// 1ï¸âƒ£ Helper uniqueId
const buildUid = (a, idx = 0) => {
  // Prefer guid, id, link, hash, title, else fallback to index
  let base = a.guid || a.id || a.link || a.hash || a.title;
  if (!base || typeof base !== 'string' && typeof base !== 'number') {
    base = `article-${idx}`;
  }
  return String(base);
};

export default function ArticleList({ 
  articles: allArticlesProp, 
  selectedFeedId, 
  loading: initialLoading, 
  error, 
  onSelectArticle, 
  selectedArticleId: parentSelectedArticleId,
  collectionId
}) {
  const { isArticleRead, getUnreadArticles } = useReadArticles();
  const { hiddenIds, hide } = useCuration();
  
  // 2ï¸âƒ£ State local
  const [selected, setSelected] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);

  const [displayedArticles, setDisplayedArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(initialLoading);
  const [hasResolvedOnce, setHasResolvedOnce] = useState(false);
  const [hadNonEmptyOnce, setHadNonEmptyOnce] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  const [visibleCount, setVisibleCount] = useState(50);
  const [filteredArticles, setFilteredArticles] = useState([]);

  // Sanitize Date fields on articles so no raw Date objects are rendered
  const toReadableDate = (value) => {
    if (!value) return value;
    if (value instanceof Date) return value.toISOString();
    return value;
  };

  const sanitizeArticleDates = (article) => {
    if (!article || typeof article !== 'object') return article;
    return {
      ...article,
      pubDate: toReadableDate(article.pubDate),
      publishedDate: toReadableDate(article.publishedDate),
      date: toReadableDate(article.date),
      createdAt: toReadableDate(article.createdAt),
      updatedAt: toReadableDate(article.updatedAt),
      publishedAt: toReadableDate(article.publishedAt)
    };
  };

  useEffect(() => {
    setIsLoading(!!initialLoading);
  }, [initialLoading]);

  useEffect(() => {
    console.log('[ArticleList] useEffect - Articles reÃ§us:', {
      allArticlesProp: allArticlesProp?.length || 0,
      selectedFeedId,
      firstArticle: allArticlesProp?.[0] || null
    });

    if (!allArticlesProp) {
      console.log('[ArticleList] Aucun article fourni');
      setFilteredArticles([]);
      return;
    }

    let articlesToShow = [];
    if (selectedFeedId === 'newsfeed') {
      articlesToShow = allArticlesProp;
      console.log('[ArticleList] Mode newsfeed - tous les articles');
    } else if (selectedFeedId) {
      articlesToShow = allArticlesProp.filter(article => {
        // tolerate multiple conventions + normalize ObjectIds
        const raw = article.feedId || (article.feed && (article.feed.id || article.feed._id));
        const fid = raw && typeof raw === 'object' && raw.toString ? raw.toString() : raw;
        const matches = String(fid) === String(selectedFeedId);
        
        // Debug logging for first few articles
        if (allArticlesProp.indexOf(article) < 3) {
          console.log('[ArticleList] Debug filtering:', {
            articleIndex: allArticlesProp.indexOf(article),
            articleFeedId: article.feedId,
            articleFeed: article.feed,
            raw,
            fid,
            selectedFeedId,
            matches
          });
        }
        
        return matches;
      });
      console.log(`[ArticleList] Filtrage par feedId ${selectedFeedId}: ${articlesToShow.length} articles`);
    } else {
      articlesToShow = allArticlesProp;
      console.log('[ArticleList] Pas de feedId spÃ©cifique - tous les articles');
    }

    console.log(`[ArticleList] Articles Ã  afficher: ${articlesToShow.length}`);
    setFilteredArticles(articlesToShow);
    setVisibleCount(Math.min(articlesToShow.length, 1000)); // Augmenter la limite Ã  1000

  }, [allArticlesProp, selectedFeedId]);

  // Memo articles + uid - SANS DÃ‰DUPLICATION
  const uniqueFilteredArticles = useMemo(() => {
    // CrÃ©er une copie pour Ã©viter la mutation en place
    const articlesCopy = [...filteredArticles];
    // PAS DE DÃ‰DUPLICATION - Retourner tous les articles
    return articlesCopy.map((a, idx) => ({...a, uid: buildUid(a, idx)}));
  }, [filteredArticles]);

  useEffect(() => {
    setDisplayedArticles(uniqueFilteredArticles.slice(0, visibleCount));
  }, [uniqueFilteredArticles, visibleCount]);

  const renderingArticles = useMemo(() => {
    return displayedArticles.map(sanitizeArticleDates);
  }, [displayedArticles]);

  const handleSelectArticle = (article) => {
    if (onSelectArticle) {
      onSelectArticle(article);
    }
  };

  // 4ï¸âƒ£ SÃ©lection ligne
  const toggleSingle = (uid) => {
    const next = new Set(selected);
    if (next.has(uid)) next.delete(uid); else next.add(uid);
    setSelected(next);
    setSelectAll(next.size === uniqueFilteredArticles.length && uniqueFilteredArticles.length > 0);
  };

  // 3ï¸âƒ£ Case Â« Tout sÃ©lectionner Â»
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelected(new Set());
    } else {
      setSelected(new Set(uniqueFilteredArticles.map(a => a.uid)));
    }
    setSelectAll(!selectAll);
  };

  // 5ï¸âƒ£ Suppression
  const handleHideSingle = (uid) => {
    hide([uid]); // useCuration s'attend Ã  un tableau d'IDs/UIDs
    // Retirer de la sÃ©lection si l'article Ã©tait sÃ©lectionnÃ©
    setSelected(prevSelected => {
      const newSelected = new Set(prevSelected);
      newSelected.delete(uid);
      // Mettre Ã  jour selectAll si nÃ©cessaire
      if (newSelected.size !== uniqueFilteredArticles.length) {
        setSelectAll(false);
      }
      return newSelected;
    });
  };

  const handleHideSelected = () => {
    if (selected.size > 0) {
      hide([...selected]);
    }
    setSelected(new Set());
    setSelectAll(false);
  };
  
  const unreadCountInView = uniqueFilteredArticles.filter(article => !isArticleRead(article.id || article.hash)).length;
  const hasMoreArticles = uniqueFilteredArticles.length > visibleCount;

  const toggleViewMode = () => {
    setViewMode(viewMode === 'list' ? 'grid' : 'list');
  };

  const loadMoreArticles = () => {
    setVisibleCount(prev => prev + 200);
  };

  // Mettre Ã  jour l'Ã©tat de selectAll si la liste des articles filtrÃ©s change
  useEffect(() => {
    if (uniqueFilteredArticles.length > 0 && selected.size === uniqueFilteredArticles.length) {
        setSelectAll(true);
    } else {
        setSelectAll(false);
    }
  }, [selected, uniqueFilteredArticles]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) { // 7 jours
      return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
    } else {
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }
  };

  const isArticleSent = (articleId) => {
    if (!collectionId || !articleId) return false;
    return emailService.isArticleSent(articleId, collectionId);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Premium Executive Header */}
      <div className="px-8 py-6 border-b border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between">
          {/* Left section - Selection and title */}
          <div className="flex items-center space-x-4">
            {uniqueFilteredArticles.length > 0 && (
              <div className="flex items-center space-x-2">
                <input 
                  type="checkbox" 
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 transition-colors"
                  checked={selectAll}
                  onChange={toggleSelectAll} 
                  title={selectAll ? "DÃ©sÃ©lectionner tout" : "SÃ©lectionner tout"}
                />
                <span className="text-sm text-gray-600 font-light">
                  {selected.size > 0 ? `${selected.size} sÃ©lectionnÃ©${selected.size > 1 ? 's' : ''}` : 'Tout sÃ©lectionner'}
                </span>
              </div>
            )}
            <div className="h-6 w-px bg-gray-300"></div>
            <h2 className="text-xl font-light text-gray-900">
              Intelligence Feed
              <span className="ml-3 text-lg font-light text-gray-600">
                {uniqueFilteredArticles.length} insights
              </span>
            </h2>
          </div>

          {/* Right section - Actions and filters */}
          <div className="flex items-center space-x-3">
            {/* Delete selected button */}
            {selected.size > 0 && (
              <button
                onClick={handleHideSelected}
                className="inline-flex items-center px-4 py-2 text-sm font-light text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-colors"
                title="Remove selected articles"
                aria-label={`Supprimer ${selected.size} articles sÃ©lectionnÃ©s`}
              >
                <TrashIcon className="w-4 h-4 mr-2" />
                Remove ({selected.size})
              </button>
            )}

            {/* View mode toggle */}
            <button
              className={`inline-flex items-center px-4 py-2 text-sm font-light rounded-lg border transition-colors ${
                viewMode === 'grid' 
                  ? 'bg-gray-900 text-white border-gray-900' 
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
              onClick={toggleViewMode}
              aria-label={viewMode === 'list' ? 'Passer en vue grille' : 'Passer en vue liste'}
            >
              {viewMode === 'list' ? (
                <ListBulletIcon className="w-4 h-4" />
              ) : (
                <GridIcon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
      
      {/* Content area */}
      <div className="flex-1 overflow-hidden">
        {isLoading && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-600">Chargement des articles...</p>
            </div>
          </div>
        )}
        
        {!isLoading && error && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ExternalLinkIcon className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Erreur de chargement</h3>
              <p className="text-red-600">{error}</p>
            </div>
          </div>
        )}
        
        {!isLoading && !error && displayedArticles.length === 0 && hasResolvedOnce && !hadNonEmptyOnce && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center p-6 max-w-sm">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <LightningBoltIcon className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {(selectedFeedId && selectedFeedId !== 'newsfeed') ? "Aucun article dans ce feed" :
                 "Aucun article Ã  afficher"}
              </h3>
              <p className="text-gray-500 text-sm">
                "VÃ©rifiez vos sources ou attendez de nouveaux articles."
              </p>
            </div>
          </div>
        )}
        
        {!isLoading && !error && displayedArticles.length > 0 && (
          <div className="h-full overflow-y-auto">
            {viewMode === 'list' ? (
              // Enhanced List View
              <div className="divide-y divide-gray-100">
                {renderingArticles.map((article) => {
                  const uid = article.uid;
                  const isRead = isArticleRead(article.id || article.hash || uid);
                  const isSelectedForDetail = parentSelectedArticleId === (article.id || uid);
                  const checked = selected.has(uid);
                  const isSent = isArticleSent(article.id || article.hash || uid);
                  const sourceLabel = resolveArticleSourceName(article);
                  const articleDateValue = resolveArticleDateValue(article);
                  const normalizedDate = articleDateValue ? normalizeDate(articleDateValue) : null;
                  const relativeDate = formatRelativeTime(articleDateValue);
                  const absoluteDate = normalizedDate
                    ? normalizedDate.toLocaleString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                    : null;
                  
                  return (
                    <div 
                      key={uid}
                      className={`px-6 py-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                        isSelectedForDetail ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                      } ${isRead ? 'opacity-75' : ''} ${isSent ? 'bg-blue-50 border-blue-200' : ''}`}
                    >
                      <div className="flex items-start space-x-4">
                        {/* Checkbox */}
                        <div className="flex-shrink-0 pt-1" onClick={(e) => e.stopPropagation()}> 
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 transition-colors"
                            checked={checked}
                            onChange={() => toggleSingle(uid)}
                          />
                        </div>

                        {/* Article image */}
                        {article.image && (
                          <div className="flex-shrink-0">
                            <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden">
                              <img 
                                src={article.image}
                                alt={article.title || 'Image de l\'article'}
                                className="w-full h-full object-cover"
                                onError={(e) => { 
                                  e.target.style.display = 'none'; 
                                }} 
                              />
                            </div>
                          </div>
                        )}

                        {/* Article content */}
                        <div className="flex-1 min-w-0" onClick={() => handleSelectArticle(article)}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-3">
                              <p className="text-xs text-gray-500 font-light">
                                {sourceLabel}
                              </p>
                              {!isRead && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              )}
                              {isSent && (
                                <Mail className="w-3 h-3 text-blue-600" title="Article dÃ©jÃ  envoyÃ© par email" />
                              )}
                            </div>
                            <div className="flex items-center text-xs text-gray-400 font-light" title={String(absoluteDate || '') || undefined}>
                              <ClockIcon className="w-3 h-3 mr-1" />
                              {String(relativeDate)}
                            </div>
                          </div>
                          
                          <h3 className={`text-base font-medium mb-2 ${
                            isSelectedForDetail ? 'text-blue-600' : 'text-gray-900'
                          } hover:text-blue-600 transition-colors line-clamp-2`}>
                            {article.title || 'Titre non disponible'}
                          </h3>
                          
                          {article.snippet && (
                            <p className="text-sm text-gray-600 line-clamp-2 mb-2 font-light">
                              {article.snippet}
                            </p>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                          <BookmarkButton article={article} />
                          <AddToCollectionButton article={article} />
                          <button 
                            onClick={() => handleHideSingle(uid)} 
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Retirer cet article"
                            aria-label="Retirer cet article"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : ( 
              // Enhanced Grid View
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-8">
                {renderingArticles.map((article) => {
                  const uid = article.uid;
                  const isRead = isArticleRead(article.id || article.hash || uid);
                  const isSelectedForDetail = parentSelectedArticleId === (article.id || uid);
                  const checked = selected.has(uid);
                  const isSent = isArticleSent(article.id || article.hash || uid);
                  const sourceLabel = resolveArticleSourceName(article);
                  const articleDateValue = resolveArticleDateValue(article);
                  const normalizedDate = articleDateValue ? normalizeDate(articleDateValue) : null;
                  const relativeDate = formatRelativeTime(articleDateValue);
                  const absoluteDate = normalizedDate
                    ? normalizedDate.toLocaleString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                    : null;
                  
                  return (
                    <div 
                      key={uid}
                      className={`relative bg-white rounded-lg border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden ${
                        isSelectedForDetail ? 'ring-2 ring-blue-500 shadow-lg' : 'border-gray-200'
                      } ${isRead ? 'opacity-75' : ''} ${isSent ? 'bg-blue-50 border-blue-200' : ''}`}
                    >
                      {/* Card header with controls */}
                      <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
                        <div onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
                            checked={checked}
                            onChange={() => toggleSingle(uid)}
                          />
                        </div>
                        <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                          {!isRead && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                          {isSent && (
                            <Mail className="w-3 h-3 text-blue-600" title="Article dÃ©jÃ  envoyÃ© par email" />
                          )}
                          <button 
                            onClick={() => handleHideSingle(uid)} 
                            className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg text-gray-500 hover:text-red-500 hover:bg-red-50 transition-colors shadow-sm"
                            title="Retirer cet article"
                            aria-label="Retirer cet article"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="cursor-pointer" onClick={() => handleSelectArticle(article)}>
                        {/* Image */}
                        <div className="h-48 bg-gray-100 relative">
                          {article.image ? (
                            <img 
                              src={article.image} 
                              alt={article.title || 'Image de l\'article'} 
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.style.display = 'none';
                                e.target.parentNode.innerHTML = `
                                  <div class="flex items-center justify-center h-full">
                                    <div class="text-gray-400 text-center">
                                      <div class="w-12 h-12 mx-auto mb-2 flex items-center justify-center">
                                        <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                                        </svg>
                                      </div>
                                      <p class="text-xs">Pas d'image</p>
                                    </div>
                                  </div>
                                `;
                              }}
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <div className="text-gray-400 text-center">
                                <ImageIcon className="w-12 h-12 mx-auto mb-2" />
                                <p className="text-xs">Pas d'image</p>
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {/* Content */}
                        <div className="p-4">
                          <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                            <span className="font-medium truncate">
                              {sourceLabel}
                            </span>
                            <div className="flex items-center" title={String(absoluteDate || '') || undefined}>
                              <ClockIcon className="w-3 h-3 mr-1" />
                              <span>
                                {String(relativeDate)}
                              </span>
                            </div>
                          </div>
                          
                          <h3 className={`text-sm font-medium mb-3 line-clamp-3 ${
                            isRead ? 'text-gray-600' : 'text-gray-900'
                          }`}>
                            {article.title || 'Titre non disponible'}
                          </h3>
                          
                          {/* Action buttons */}
                          <div className="flex justify-between items-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex space-x-2">
                              <BookmarkButton article={article} size="h-4 w-4" />
                              <AddToCollectionButton article={article} />
                            </div>
                            {article.link && (
                              <a 
                                href={article.link} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Ouvrir l'article"
                              >
                                <ExternalLinkIcon className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {/* Load more button */}
            {hasMoreArticles && (
              <div className="p-8 text-center border-t border-gray-100">
                <button
                  onClick={loadMoreArticles}
                  className="inline-flex items-center px-6 py-3 bg-gray-900 text-white text-sm font-light rounded-lg hover:bg-gray-800 focus:outline-none focus:ring-1 focus:ring-gray-900 transition-colors"
                >
                  <ChevronDownIcon className="w-4 h-4 mr-2" />
                  Load more ({filteredArticles.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Helper pour l'animation de la barre de curation
const styles = `
  @keyframes slide-up {
    from {
      transform: translateY(100%);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
  .animate-slide-up {
    animation: slide-up 0.3s ease-out forwards;
  }
`;

if (typeof window !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.type = "text/css";
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}
