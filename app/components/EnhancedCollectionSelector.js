'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { validateArticle } from '../utils/collectionHelpers';
import { isQuotaExceeded, getAllCollections, isArticleInCollection } from '../services/collectionService';
import { getAllCategories } from '../services/collectionCategoryService';
import { useNotification } from './Notification';
import { useSession } from 'next-auth/react';
import { Loader2, Folder, FolderOpen, ChevronRight, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;

export default function EnhancedCollectionSelector({ article, onClose, onAdded }) {
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [articleCollections, setArticleCollections] = useState([]);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionCategory, setNewCollectionCategory] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [portalTarget, setPortalTarget] = useState(null);

  const { showSuccess, showError, showWarning } = useNotification();
  const { data: session, status } = useSession();
  const isAuthenticated = !!session?.user;
  const authLoading = status === 'loading';

  // Set up portal target
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    setPortalTarget(document.body);
  }, []);

  // Load categories and collections
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        if (!isAuthenticated) {
          setError('Vous devez être connecté pour utiliser les collections.');
          return;
        }

        const validation = validateArticle(article);
        if (!validation.valid) {
          setError(validation.error);
          return;
        }

        // Load categories and collections in parallel
        const [categoriesData, collectionsData] = await Promise.all([
          getAllCategories(),
          getAllCollections()
        ]);

        console.log('[EnhancedCollectionSelector] Categories loaded:', categoriesData);
        console.log('[EnhancedCollectionSelector] Collections loaded:', collectionsData);

        setCategories(categoriesData || []);
        setCollections(collectionsData || []);

        // Check which collections the article belongs to
        const normalizedArticleId = article._id || article.id;
        const belongsTo = collectionsData.filter(collection => 
          collection.articles && collection.articles.some(art => 
            (art._id || art.id) === normalizedArticleId
          )
        );
        setArticleCollections(belongsTo);

        // Auto-expand categories that have collections
        const categoriesWithCollections = categoriesData.filter(cat => 
          collectionsData.some(col => col.category === cat.id)
        );
        setExpandedCategories(new Set(categoriesWithCollections.map(cat => cat.id)));

      } catch (err) {
        console.error('[EnhancedCollectionSelector] Error loading data:', err);
        setError('Impossible de charger les collections.');
        showError('Erreur de chargement des collections');
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading) {
      loadData();
    }
  }, [article, isAuthenticated, authLoading, showError]);

  const toggleCategory = (categoryId) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const toggleCollection = async (collection) => {
    try {
      const isInCollection = articleCollections.some(c => c.id === collection.id);
      
      if (isInCollection) {
        // Remove from collection
        const response = await fetch(`/api/collections/${collection.id}/articles`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleId: article._id || article.id })
        });

        if (!response.ok) throw new Error('Failed to remove article from collection');

        setArticleCollections(prev => prev.filter(c => c.id !== collection.id));
        showSuccess('Article retiré de la collection');
      } else {
        // Add to collection
        const response = await fetch(`/api/collections/${collection.id}/articles`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleId: article._id || article.id })
        });

        if (!response.ok) throw new Error('Failed to add article to collection');

        setArticleCollections(prev => [...prev, collection]);
        showSuccess('Article ajouté à la collection');
      }

      window.dispatchEvent(new Event('collections-changed'));
    } catch (err) {
      console.error('[EnhancedCollectionSelector] Error toggling collection:', err);
      showError('Erreur lors de la modification de la collection');
    }
  };

  const handleCreateCollection = async () => {
    const trimmedName = newCollectionName.trim();
    
    if (!trimmedName || trimmedName.length < 3) {
      showError('Le nom de la collection doit contenir au moins 3 caractères.');
      return;
    }

    if (collections.some(c => c.name.toLowerCase() === trimmedName.toLowerCase())) {
      showError('Une collection avec ce nom existe déjà.');
      return;
    }

    try {
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: trimmedName,
          category: newCollectionCategory || null
        })
      });

      if (!response.ok) throw new Error('Failed to create collection');

      const newCollection = await response.json();
      
      // Add the article to the new collection
      const addResponse = await fetch(`/api/collections/${newCollection.id}/articles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId: article._id || article.id })
      });

      if (!addResponse.ok) throw new Error('Failed to add article to new collection');

      setCollections(prev => [...prev, newCollection]);
      setArticleCollections(prev => [...prev, newCollection]);
      setNewCollectionName('');
      setNewCollectionCategory('');
      setIsCreating(false);
      showSuccess('Collection créée et article ajouté avec succès');
      
      window.dispatchEvent(new Event('collections-changed'));
    } catch (err) {
      console.error('[EnhancedCollectionSelector] Error creating collection:', err);
      showError('Erreur lors de la création de la collection');
    }
  };

  const getCollectionsByCategory = (categoryId) => {
    return collections.filter(collection => collection.category === categoryId);
  };

  const getUncategorizedCollections = () => {
    return collections.filter(collection => !collection.category);
  };

  const isArticleInCollection = (collection) => {
    return articleCollections.some(c => c.id === collection.id);
  };

  if (!portalTarget) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Ajouter aux collections</h3>
            <button 
              onClick={() => onClose(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              <span className="text-sm">{error}</span>
            </div>
          )}

          {isLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Categories with Collections */}
              {categories.map(category => {
                const categoryCollections = getCollectionsByCategory(category.id);
                const isExpanded = expandedCategories.has(category.id);
                
                if (categoryCollections.length === 0) return null;

                return (
                  <Card key={category.id} className="border-l-4" style={{ borderLeftColor: category.color }}>
                    <CardHeader className="pb-2">
                      <div 
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => toggleCategory(category.id)}
                      >
                        <div className="flex items-center gap-2">
                          {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: category.color }}
                          />
                          <CardTitle className="text-base">{category.name}</CardTitle>
                          <Badge variant="secondary">{categoryCollections.length}</Badge>
                        </div>
                      </div>
                    </CardHeader>
                    
                    {isExpanded && (
                      <CardContent className="pt-0">
                        <div className="space-y-2">
                          {categoryCollections.map(collection => (
                            <div 
                              key={collection.id}
                              className="flex items-center justify-between p-2 hover:bg-gray-50 rounded"
                            >
                              <div className="flex items-center gap-2">
                                <Folder className="h-4 w-4 text-gray-500" />
                                <span className="text-sm font-medium">{collection.name}</span>
                                <span className="text-xs text-gray-500">
                                  ({collection.articlesCount || 0} articles)
                                </span>
                              </div>
                              <Checkbox
                                checked={isArticleInCollection(collection)}
                                onCheckedChange={() => toggleCollection(collection)}
                              />
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    )}
                  </Card>
                );
              })}

              {/* Uncategorized Collections */}
              {getUncategorizedCollections().length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <div 
                      className="flex items-center justify-between cursor-pointer"
                      onClick={() => toggleCategory('uncategorized')}
                    >
                      <div className="flex items-center gap-2">
                        {expandedCategories.has('uncategorized') ? 
                          <ChevronDown className="h-4 w-4" /> : 
                          <ChevronRight className="h-4 w-4" />
                        }
                        <Folder className="h-4 w-4 text-gray-500" />
                        <CardTitle className="text-base">Sans catégorie</CardTitle>
                        <Badge variant="outline">{getUncategorizedCollections().length}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  
                  {expandedCategories.has('uncategorized') && (
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        {getUncategorizedCollections().map(collection => (
                          <div 
                            key={collection.id}
                            className="flex items-center justify-between p-2 hover:bg-gray-50 rounded"
                          >
                            <div className="flex items-center gap-2">
                              <Folder className="h-4 w-4 text-gray-500" />
                              <span className="text-sm font-medium">{collection.name}</span>
                              <span className="text-xs text-gray-500">
                                ({collection.articlesCount || 0} articles)
                              </span>
                            </div>
                            <Checkbox
                              checked={isArticleInCollection(collection)}
                              onCheckedChange={() => toggleCollection(collection)}
                            />
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  )}
                </Card>
              )}

              {/* Create New Collection */}
              {isCreating ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Créer une nouvelle collection</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">Nom de la collection</label>
                      <input 
                        type="text"
                        value={newCollectionName}
                        onChange={(e) => setNewCollectionName(e.target.value)}
                        placeholder="Ex: Achats IT"
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Catégorie (optionnel)</label>
                      <select 
                        value={newCollectionCategory}
                        onChange={(e) => setNewCollectionCategory(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Sans catégorie</option>
                        {categories.map(category => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        onClick={handleCreateCollection}
                        disabled={!newCollectionName.trim()}
                        size="sm"
                      >
                        Créer
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setIsCreating(false)}
                        size="sm"
                      >
                        Annuler
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Button 
                  onClick={() => setIsCreating(true)}
                  variant="outline"
                  className="w-full"
                >
                  + Nouvelle collection
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 flex justify-end space-x-3 flex-shrink-0">
          <Button
            onClick={() => onClose(false)}
            variant="outline"
          >
            Annuler
          </Button>
          <Button
            onClick={() => {
              if (onAdded) onAdded();
              onClose(true);
            }}
          >
            Enregistrer
          </Button>
        </div>
      </div>
    </div>,
    portalTarget
  );
}
