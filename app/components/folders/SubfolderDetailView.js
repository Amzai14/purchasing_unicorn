'use client';

import { useEffect, useMemo, useState } from 'react';
import { 
  ArrowLeft, 
  Mail, 
  Edit, 
  Trash2, 
  History,
  Search
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import ArticleList from '../ArticleList';
import ArticleDetail from '../ArticleDetail';
import EmailHistory from '../EmailHistory';
import CollectionCollaborationPanel from '../CollectionCollaborationPanel';
import { getArticlesInCollection } from '../../services/collectionService';
import { useNotification } from '../Notification';

export default function SubfolderDetailView({
  subfolder,
  parentFolder,
  onUpdateSubfolder,
  onDeleteSubfolder,
  onOpenSubfolderEmail,
  onBack
}) {
  const { showError, showSuccess } = useNotification();
  
  // Initialize articles from localStorage for instant display
  const [articles, setArticles] = useState(() => {
    try {
      const local = JSON.parse(localStorage.getItem('achatnews_collections') || '[]');
      const found = local.find((c) => c.id === (subfolder._id || subfolder.id) || c._id === (subfolder._id || subfolder.id));
      const list = Array.isArray(found?.articles) ? found.articles : [];
      return list.map((article) => {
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
    } catch {
      return [];
    }
  });

  const [isLoading, setIsLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [readArticles, setReadArticles] = useState(new Set());
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showEmailHistory, setShowEmailHistory] = useState(false);

  // Load articles
  useEffect(() => {
    async function loadArticles() {
      try {
        setIsLoading(true);
        
        const subfolderId = subfolder._id || subfolder.id;
        const loaded = await getArticlesInCollection(subfolderId);
        
        // Normalize articles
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

        // Sort by date
        normalized.sort((a, b) => 
          new Date(b.pubDate || b.publishedDate || b.isoDate) - 
          new Date(a.pubDate || a.publishedDate || a.isoDate)
        );
        
        setArticles(normalized);

        // Load read flags
        const savedRead = JSON.parse(localStorage.getItem('readArticles') || '[]');
        setReadArticles(new Set(savedRead));
      } catch (error) {
        console.error('[SubfolderDetailView] Error loading articles:', error);
        showError("Erreur lors du chargement des articles");
      } finally {
        setIsLoading(false);
      }
    }

    loadArticles();
  }, [subfolder, showError]);

  // Handle article selection
  const handleArticleSelect = (article) => {
    setSelectedArticle(article);
    const newRead = new Set(readArticles);
    if (article?.id) newRead.add(article.id);
    localStorage.setItem('readArticles', JSON.stringify([...newRead]));
    setReadArticles(newRead);
  };

  // Filter articles
  const filteredArticles = useMemo(() => {
    const term = (searchTerm || '').toLowerCase().trim();
    return articles.filter((a) => {
      const matchesSearch = !term || 
        a.title.toLowerCase().includes(term) || 
        (a.description || '').toLowerCase().includes(term);
      const matchesUnread = !showUnreadOnly || !readArticles.has(a.id);
      return matchesSearch && matchesUnread;
    });
  }, [articles, searchTerm, showUnreadOnly, readArticles]);

  const handleDeleteSubfolder = () => {
    onDeleteSubfolder(subfolder._id || subfolder.id);
  };

  return (
    <div className="h-full bg-white">
      <div className="p-8">
        {selectedArticle ? (
          <ArticleDetail 
            article={selectedArticle} 
            onBack={() => setSelectedArticle(null)} 
          />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onBack}
                    className="hover:bg-gray-100"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-xl shadow-sm"
                      style={{ backgroundColor: subfolder.color || '#3B82F6' }}
                    >
                      {subfolder.icon || '📄'}
                    </div>
                    <div>
                      <h1 className="text-2xl font-semibold text-gray-900">
                        {subfolder.name}
                      </h1>
                      {subfolder.description && (
                        <p className="text-sm text-gray-600 mt-1">
                          {subfolder.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowEmailHistory(true)}
                  >
                    <History className="h-4 w-4 mr-2" />
                    Historique
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeleteSubfolder}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Supprimer
                  </Button>

                  <Button
                    onClick={() => onOpenSubfolderEmail(subfolder)}
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Envoyer le sous-dossier
                  </Button>
                </div>
              </div>

              {/* Search and Filter */}
              <div className="mb-4 flex items-center gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Rechercher dans le sous-dossier"
                    className="pl-10"
                  />
                </div>
                <Button
                  variant={showUnreadOnly ? 'default' : 'outline'}
                  onClick={() => setShowUnreadOnly((v) => !v)}
                >
                  {showUnreadOnly ? 'Afficher tous' : 'Non lus'}
                </Button>
              </div>

              {/* Articles List */}
              <div className="bg-white border border-gray-200 rounded-lg">
                <ArticleList 
                  articles={filteredArticles}
                  loading={isLoading}
                  onSelectArticle={handleArticleSelect}
                  selectedArticleId={selectedArticle?.id || selectedArticle?._id}
                  collectionId={subfolder._id || subfolder.id}
                />
              </div>
            </div>

            {/* Collaboration Panel */}
            <CollectionCollaborationPanel
              collectionId={subfolder._id || subfolder.id}
              showSuccess={showSuccess}
              showError={showError}
              className="h-full"
            />
          </div>
        )}

        {/* Email History Modal */}
        {showEmailHistory && (
          <div 
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" 
            onClick={() => setShowEmailHistory(false)}
          >
            <div 
              className="bg-white rounded-xl shadow-2xl max-w-4xl max-h-[90vh] overflow-hidden" 
              onClick={(e) => e.stopPropagation()}
            >
              <EmailHistory 
                collectionId={subfolder._id || subfolder.id} 
                onClose={() => setShowEmailHistory(false)} 
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

