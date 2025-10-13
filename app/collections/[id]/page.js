'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import ArticleList from '../../components/ArticleList';
import ArticleDetail from '../../components/ArticleDetail';
import EmailShareModal from '../../components/EmailShareModal';
import EmailHistory from '../../components/EmailHistory';
import CollectionCollaborationPanel from '../../components/CollectionCollaborationPanel';
import emailService from '../../services/emailService';
import { getArticlesInCollection } from '../../services/collectionService';
import { withAuth } from '../../hooks/useAuth';
import { useNotification, NotificationContainer } from '../../components/Notification';
import { Loader2 } from 'lucide-react';

const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;

function CollectionDetail() {
  const { id } = useParams();
  const { showError, showSuccess, notifications, removeNotification } = useNotification();
  // Initialize articles synchronously from localStorage to avoid initial empty flash
  const [articles, setArticles] = useState(() => {
    try {
      const local = JSON.parse(localStorage.getItem('achatnews_collections') || '[]');
      const found = local.find((c) => c.id === id || c._id === id);
      const list = Array.isArray(found?.articles) ? found.articles : [];
      const norm = list.map((article) => {
        if (typeof article === 'string') {
          return {
            id: article,
            title: 'Article',
            description: '',
            sourceName: '',
            imageUrl: '',
            pubDate: new Date().toISOString(),
            link: ''
          };
        }
        return {
          id: article.id || article._id || article.articleId || Math.random().toString(36).slice(2),
          title: article.title || 'Titre non disponible',
          description: article.description || article.contentSnippet || '',
          sourceName: article.sourceName || article.source || 'Source inconnue',
          imageUrl: article.imageUrl || article.image || '',
          pubDate: article.pubDate || article.publishedDate || article.isoDate || new Date().toISOString(),
          link: article.link || article.url || '',
          ...article,
        };
      });
      return norm;
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [readArticles, setReadArticles] = useState(new Set());
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showEmailHistory, setShowEmailHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendStatus, setSendStatus] = useState(null);

  const [collectionMeta, setCollectionMeta] = useState({ name: 'Collection', color: '#3B82F6' });

  useEffect(() => {
    async function load() {
      try {
        setIsLoading(true);
        // Get meta from localStorage cache if available
        const local = JSON.parse(localStorage.getItem('achatnews_collections') || '[]');
        const found = local.find((c) => c.id === id || c._id === id);
        if (found) {
          setCollectionMeta({ name: found.name, color: found.color || '#3B82F6' });
        }

        // Optimistic: show locally cached articles immediately (if any)
        const localArticles = Array.isArray(found?.articles) ? found.articles : [];
        if (localArticles.length > 0) {
          const localNormalized = localArticles.map((article) => {
            if (typeof article === 'string') {
              // Minimal placeholder until API returns full data
              return {
                id: article,
                title: 'Article',
                description: '',
                sourceName: '',
                imageUrl: '',
                pubDate: new Date().toISOString(),
                link: ''
              };
            }
            return {
              id: article.id || article._id || article.articleId || Math.random().toString(36).slice(2),
              title: article.title || 'Titre non disponible',
              description: article.description || article.contentSnippet || '',
              sourceName: article.sourceName || article.source || 'Source inconnue',
              imageUrl: article.imageUrl || article.image || '',
              pubDate: article.pubDate || article.publishedDate || article.isoDate || new Date().toISOString(),
              link: article.link || article.url || '',
              ...article,
            };
          });
          setArticles(localNormalized);
        }

        // Prefer API to fetch articles
        let loaded = [];
        try {
          loaded = await getArticlesInCollection(id);
        } catch (e) {
          console.warn('[CollectionDetail] API fallback to local data', e);
          loaded = found?.articles || [];
        }

        // Normalize minimal fields used by ArticleList
        const normalized = loaded.map((article) => ({
          id: article.id || article._id || article.articleId || Math.random().toString(36).slice(2),
          title: article.title || 'Titre non disponible',
          description: article.description || article.contentSnippet || '',
          sourceName: article.sourceName || article.source || 'Source inconnue',
          imageUrl: article.imageUrl || article.image || '',
          pubDate: article.pubDate || article.publishedDate || article.isoDate || new Date().toISOString(),
          link: article.link || article.url || '',
          ...article,
        }));

        normalized.sort((a, b) => new Date(b.pubDate || b.publishedDate || b.isoDate) - new Date(a.pubDate || a.publishedDate || a.isoDate));
        setArticles(normalized);

        // Load read flags
        const savedRead = JSON.parse(localStorage.getItem('readArticles') || '[]');
        setReadArticles(new Set(savedRead));
      } catch (e) {
        console.error('Error loading collection detail:', e);
        setError("Erreur lors du chargement des articles de la collection");
        showError("Erreur lors du chargement des articles de la collection");
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [id]);

  const handleArticleSelect = (article) => {
    setSelectedArticle(article);
    const newRead = new Set(readArticles);
    if (article?.id) newRead.add(article.id);
    localStorage.setItem('readArticles', JSON.stringify([...newRead]));
    setReadArticles(newRead);
  };

  const filteredArticles = useMemo(() => {
    const term = (searchTerm || '').toLowerCase().trim();
    return articles.filter((a) => {
      const matchesSearch = !term || a.title.toLowerCase().includes(term) || (a.description || '').toLowerCase().includes(term);
      const matchesUnread = !showUnreadOnly || !readArticles.has(a.id);
      return matchesSearch && matchesUnread;
    });
  }, [articles, searchTerm, showUnreadOnly, readArticles]);

  const handleSendTest = async (data) => {
    try {
      setIsSending(true);
      setSendStatus(null);
      const testRecipients = [data.recipients[0]];
      await emailService.sendTestEmail({ ...data, recipients: testRecipients, collectionId: id });
      setSendStatus({ type: 'success', message: 'Email de test envoyÃ© avec succÃ¨s' });
    } catch (error) {
      console.error('[CollectionDetail] Error sending test email:', error);
      setSendStatus({ type: 'error', message: "Erreur lors de l'envoi du test : " + error.message });
      throw error;
    } finally {
      setIsSending(false);
    }
  };

  const handleSendNewsletter = async (data) => {
    try {
      setIsSending(true);
      setSendStatus(null);
      await emailService.sendNewsletter({ ...data, collectionId: id });
      setSendStatus({ type: 'success', message: 'Newsletter envoyÃ©e avec succÃ¨s' });
      setTimeout(() => { setShowEmailModal(false); setSendStatus(null); }, 3000);
    } catch (error) {
      console.error('[CollectionDetail] Error sending newsletter:', error);
      setSendStatus({ type: 'error', message: "Erreur lors de l'envoi de la newsletter : " + error.message });
      throw error;
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="h-full bg-white">
      <div className="p-8">
        {selectedArticle ? (
          <ArticleDetail article={selectedArticle} onBack={() => setSelectedArticle(null)} />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <Link href="/collections" className="mr-6 p-2 text-gray-600 hover:text-gray-900 transition-colors" aria-label="Retour aux collections">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                    </svg>
                  </Link>
                  <h1 className="text-3xl font-light text-gray-900 tracking-tight">
                    <span className="inline-block w-3 h-3 rounded-full mr-3" style={{ backgroundColor: collectionMeta.color }}></span>
                    {collectionMeta.name}
                  </h1>
                </div>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setShowEmailHistory(true)}
                    className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-900 transition-colors font-medium"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    Historique
                  </button>
                  <button
                    onClick={() => setShowEmailModal(true)}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Partager
                  </button>
                </div>
              </div>

              <div className="mb-4 flex items-center gap-3">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher dans la collection"
                  className="flex-1 p-3 border border-gray-200 rounded-lg focus:ring-1 focus:ring-gray-900 focus:border-gray-900 font-light"
                />
                <button
                  onClick={() => setShowUnreadOnly((v) => !v)}
                  className={`px-4 py-2 rounded-lg border ${showUnreadOnly ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                >
                  {showUnreadOnly ? 'Afficher tous' : 'Non lus'}
                </button>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg">
                <ArticleList articles={filteredArticles}
                  loading={isLoading}
                  error={error}
                  onSelectArticle={handleArticleSelect}
                  selectedArticleId={selectedArticle?.id || selectedArticle?._id}
                  collectionId={id}
                />
              </div>
            </div>
            <CollectionCollaborationPanel
              collectionId={id}
              showSuccess={showSuccess}
              showError={showError}
              className="h-full"
            />
          </div>
        )}

        {/* Email share modal */}
        <EmailShareModal
          isOpen={showEmailModal}
          onClose={() => { setShowEmailModal(false); setSendStatus(null); }}
          collection={{ id, name: collectionMeta.name }}
          articles={articles}
          onSendTest={handleSendTest}
          onSendNewsletter={handleSendNewsletter}
          isSending={isSending}
          sendStatus={sendStatus}
        />

        {/* Email history modal */}
        {showEmailHistory && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowEmailHistory(false)}>
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <EmailHistory collectionId={id} onClose={() => setShowEmailHistory(false)} />
            </div>
          </div>
        )}

        <NotificationContainer notifications={notifications} onRemove={removeNotification} />
      </div>
    </div>
  );
}

export default withAuth(CollectionDetail); 


