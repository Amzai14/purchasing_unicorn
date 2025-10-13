'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { withAuth } from '../../../hooks/useAuth';
import { addFeed } from '../../../services/feedService';
import { ingestGoogleNews } from '../../../services/googleNewsService';
import { FileTextIcon, CheckIcon, PlusIcon } from '@radix-ui/react-icons';
import { LayoutGrid, List as ListIcon } from 'lucide-react';
import AddToCollectionButton from '../../../components/AddToCollectionButton';
import BookmarkButton from '../../../components/BookmarkButton';
import ArticleModal from '../../../components/ArticleModal';

const SUBCATEGORY_CONFIG = {
  'fournitures-bureau': {
    title: 'Office Supplies',
    description: 'Stationery, IT consumables, office furniture',
    keywords: 'JPG, Office Depot France, Calipage, Top Office',
  },
  'mobilier-amenagement': {
    title: 'Furniture & Space Planning',
    description: 'Professional furniture, space planning, workplace decoration',
    keywords: 'Herman Miller, Steelcase, Haworth, Kinnarps, Bene',
  },
  'nettoyage-hygiene': {
    title: 'Cleaning & Maintenance',
    description: 'Cleaning services, hygiene products, facility maintenance',
    keywords: 'Onet Propreté & Services, DeCA Propreté',
  },
  'securite-gardiennage': {
    title: 'Security Services',
    description: 'Security services, alarm systems, electronic surveillance',
    keywords: 'Securitas, Prosegur, ICTS, Brinks',
  },
  'gestion-dechets': {
    title: 'Waste Management',
    description: 'Waste collection, treatment and recycling',
    keywords: 'Veolia, Suez, Paprec, Derichebourg',
  },
  'services-postaux': {
    title: 'Postal & Express Services',
    description: 'Mail sending, packages, postal and express services',
    keywords: 'La Poste, Colissimo, Chronopost, DPD, Geopost',
  },
  'vetements-travail': {
    title: 'Work Clothing & PPE',
    description: 'Personal protective equipment, professional clothing',
    keywords: 'Manelli, Molinel, AVS Vetement, Protecthoms, EPI Store, DMD France, Bragard',
  },
  'plantes-decoration': {
    title: 'Plants & Decoration',
    description: 'Landscaping, indoor plants, space decoration',
    keywords: 'Braam, Deco Plante, Biowork, Ambius',
  },
};

function SubcategoryPage() {
  const router = useRouter();
  const params = useParams();
  const subcategory = Array.isArray(params?.subcategory) ? params.subcategory[0] : params?.subcategory;
  const config = SUBCATEGORY_CONFIG[subcategory];

  const [isLoading, setIsLoading] = useState(true);
  const [articles, setArticles] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState('');
  const [viewMode, setViewMode] = useState('grouped');
  const [displayLimit, setDisplayLimit] = useState(18);
  const [sentinel, setSentinel] = useState(null);

  const groupByPublisher = useMemo(() => {
    const groups = new Map();
    const list = articles.slice(0, displayLimit);
    for (const a of list) {
      const name = (a.sourceName || 'Source inconnue').trim();
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(a);
    }
    // Sort groups by recent article recency
    const sorted = Array.from(groups.entries()).sort(([, A], [, B]) => {
      const dA = new Date(A[0]?.pubDate || A[0]?.publishedDate || A[0]?.isoDate || 0).getTime();
      const dB = new Date(B[0]?.pubDate || B[0]?.publishedDate || B[0]?.isoDate || 0).getTime();
      return dB - dA;
    });
    return sorted;
  }, [articles, displayLimit]);

  const getDomainFromArticle = (article) => {
    const url = article?.sourceUrl || article?.url || article?.link;
    try {
      if (!url) return '';
      const u = new URL(url);
      return u.hostname.replace(/^www\./i, '');
    } catch {
      return '';
    }
  };

  const queryString = useMemo(() => {
    if (!config) return '';
    const kws = config.keywords.split(',').map(k => k.trim()).filter(Boolean);
    const quoted = kws.map(k => (k.includes(' ') ? `"${k}"` : k));
    return quoted.join(' OR ');
  }, [config]);

  useEffect(() => {
    const load = async () => {
      if (!queryString) return;
      setIsLoading(true);
      try {
        const data = await ingestGoogleNews(queryString, { language: 'fr', country: 'FR', dateFilter });
        const sorted = Array.isArray(data)
          ? data.sort((a, b) => new Date(b.pubDate || b.publishedDate || b.isoDate || 0) - new Date(a.pubDate || a.publishedDate || a.isoDate || 0))
          : [];
        setArticles(sorted);
        setDisplayLimit(18);
      } catch (e) {
        console.error('Erreur de chargement du flux:', e);
        setArticles([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [queryString, dateFilter]);

  useEffect(() => {
    if (!sentinel) return;
    const observer = new IntersectionObserver((entries) => {
      const first = entries[0];
      if (first.isIntersecting) {
        setDisplayLimit(prev => prev + 18);
      }
    }, { rootMargin: '600px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel]);

  const followThisFeed = async () => {
    if (!config || isFollowing) return;
    setIsFollowing(true);
    try {
      await addFeed({
        title: config.title,
        description: config.description,
        sourceType: 'google-news',
        includeKeywords: config.keywords.split(',').map(k => k.trim()).filter(Boolean),
        excludeKeywords: [],
        language: 'fr',
        country: 'FR',
        url: `https://news.google.com/rss/search?q=${encodeURIComponent(config.keywords)}&hl=fr&gl=FR&ceid=FR:fr`,
        isActive: true,
      });
    } catch (e) {
      console.error('Erreur lors du follow du feed:', e);
    } finally {
      setIsFollowing(false);
    }
  };

  if (!config) {
    return (
      <div className="p-8">
        <p className="text-sm text-gray-500">Sous-catégorie inconnue.</p>
      </div>
    );
  }

  return (
    <div className="h-full bg-white">
      <div className="bg-white border-b border-gray-100">
        <div className="px-8 py-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-light text-gray-900 tracking-tight">{config.title}</h1>
            <p className="text-gray-600 mt-2 font-light">{config.description}</p>
            <p className="text-gray-500 mt-1 text-sm font-light"><strong>Mots-clés:</strong> {config.keywords}</p>
          </div>
          <div className="flex gap-2 items-center">
            <div className="hidden sm:flex items-center rounded-lg overflow-hidden border border-gray-300">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700'}`}
                aria-label="Vue grille"
                title="Vue grille"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700'}`}
                aria-label="Vue liste"
                title="Vue liste"
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => router.back()}
              className="border border-gray-300 text-gray-800 px-4 py-2 rounded-lg font-light hover:bg-gray-50"
              type="button"
            >
              Retour
            </button>
            <button
              onClick={followThisFeed}
              disabled={isFollowing}
              className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded-lg font-light flex items-center gap-2"
              type="button"
            >
              {isFollowing ? <CheckIcon className="w-4 h-4" /> : <PlusIcon className="w-4 h-4" />}
              {isFollowing ? 'Suivi' : 'Suivre le flux'}
            </button>
          </div>
        </div>
      </div>

      <div className="p-8">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-gray-300 overflow-hidden">
            {[{id:'',label:'Tous'},{id:'1d',label:'24h'},{id:'1w',label:'7j'},{id:'1m',label:'30j'}].map(opt => (
              <button key={opt.id} type="button" onClick={() => setDateFilter(opt.id)} className={`px-3 py-1.5 text-sm ${dateFilter===opt.id?'bg-gray-900 text-white':'bg-white text-gray-700'}`}>{opt.label}</button>
            ))}
          </div>
          <div className="inline-flex rounded-lg border border-gray-300 overflow-hidden ml-2">
            {[{id:'grouped',label:'Par éditeur'},{id:'list',label:'Liste'}].map(opt => (
              <button key={opt.id} type="button" onClick={() => setViewMode(opt.id)} className={`px-3 py-1.5 text-sm ${viewMode===opt.id?'bg-gray-900 text-white':'bg-white text-gray-700'}`}>{opt.label}</button>
            ))}
          </div>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            <span className="ml-3 text-gray-500 font-light">Chargement…</span>
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p className="font-light">Aucun article pour le moment.</p>
          </div>
        ) : viewMode === 'grouped' ? (
          <div className="space-y-10">
            {groupByPublisher.map(([publisher, items]) => {
              const topThree = items.slice(0, 3);
              const domain = getDomainFromArticle(items[0]);
              const followPublisher = async () => {
                try {
                  await addFeed({
                    title: `${publisher} · ${config.title}`,
                    description: `Actualités ${publisher} filtrées par: ${config.keywords}`,
                    sourceType: 'website',
                    includeKeywords: config.keywords.split(', ').filter(Boolean),
                    excludeKeywords: [],
                    language: 'fr',
                    country: 'FR',
                    url: '',
                    domain,
                    isActive: true,
                  });
                } catch (e) {
                  console.error('Erreur follow éditeur:', e);
                }
              };

              return (
                <section key={publisher} className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 flex items-center justify-between bg-white">
                    <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-600 overflow-hidden">
                      {domain ? (
                        <img
                          src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <span>{publisher.slice(0, 1)}</span>
                      )}
                    </div>
                      <div>
                        <h2 className="text-sm font-medium text-gray-900">{publisher}</h2>
                        <p className="text-xs text-gray-500">{items.length} articles</p>
                      </div>
                    </div>
                    <button
                      onClick={followPublisher}
                      className="text-xs border border-gray-300 rounded-lg px-3 py-1.5 hover:bg-gray-50"
                      type="button"
                    >
                      Follow
                    </button>
                  </div>
                  <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {topThree.map((article, index) => {
                      const key = String(article.id || article.link || index);
                      return (
                        <div key={key} className="group border border-gray-200 rounded-lg overflow-hidden bg-white hover:shadow-sm transition cursor-pointer" onClick={() => { setSelectedArticle(article); setIsModalOpen(true); }}>
                          {article.image ? (
                            <img src={article.image} alt="" className="aspect-[16/9] w-full object-cover" />
                          ) : (
                            <div className="aspect-[16/9] bg-gray-100" />
                          )}
                          <div className="p-4">
                            <h3 className="text-gray-900 text-sm font-medium leading-snug line-clamp-2 group-hover:underline">
                              {article.title}
                            </h3>
                            <p className="mt-2 text-xs text-gray-600 line-clamp-2">{article.contentSnippet || article.content || ''}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.slice(0, displayLimit).map((article, index) => {
              const key = String(article.id || article.link || index);
              const publisher = article.sourceName || 'Source inconnue';
              const domain = getDomainFromArticle(article);
              return (
                <div key={key} className="group border border-gray-200 rounded-lg overflow-hidden bg-white hover:shadow-sm transition cursor-pointer" onClick={() => { setSelectedArticle(article); setIsModalOpen(true); }}>
                  {article.image ? (
                    <img src={article.image} alt="" className="aspect-[16/9] w-full object-cover" />
                  ) : (
                    <div className="aspect-[16/9] bg-gray-100" />
                  )}
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-5 h-5 rounded-full bg-gray-100 overflow-hidden">
                        {domain && (<img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`} alt="" className="w-full h-full object-cover" />)}
                      </div>
                      <span className="text-[11px] text-gray-500">{publisher}</span>
                    </div>
                    <h3 className="text-gray-900 text-sm font-medium leading-snug line-clamp-2 group-hover:underline">{article.title}</h3>
                    <p className="mt-2 text-xs text-gray-600 line-clamp-2">{article.contentSnippet || article.content || ''}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {articles.slice(0, displayLimit).map((article, index) => {
              const key = String(article.id || article.link || index);
              const publisher = article.sourceName || 'Source inconnue';
              const domain = getDomainFromArticle(article);
              return (
                <div key={key} className="flex items-start gap-4 border border-gray-200 rounded-lg p-4 bg-white hover:shadow-sm transition cursor-pointer" onClick={() => { setSelectedArticle(article); setIsModalOpen(true); }}>
                  <div className="w-32 h-20 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                    {article.image ? (
                      <img src={article.image} alt="" className="w-full h-full object-cover" />
                    ) : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-4 h-4 rounded-full bg-gray-100 overflow-hidden">
                        {domain && (<img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`} alt="" className="w-full h-full object-cover" />)}
                      </div>
                      <span className="text-[11px] text-gray-500 truncate">{publisher}</span>
                    </div>
                    <h3 className="text-gray-900 text-sm font-medium leading-snug line-clamp-2">{article.title}</h3>
                    <p className="mt-1 text-xs text-gray-600 line-clamp-2">{article.contentSnippet || article.content || ''}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div ref={setSentinel} className="h-10" />
      </div>

      {isModalOpen && selectedArticle && (
        <ArticleModal
          article={selectedArticle}
          isOpen={isModalOpen}
          onClose={() => { setIsModalOpen(false); setSelectedArticle(null); }}
        />
      )}
    </div>
  );
}

export default withAuth(SubcategoryPage);


