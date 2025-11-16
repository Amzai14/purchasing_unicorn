'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useNotification } from './Notification';
import { getAllCollectionCategories } from '../services/collectionCategoryService';
import { getAllCollections } from '../services/collectionService';
import { addArticleToCollection } from '../services/collectionService';
import { validateArticle } from '../utils/collectionHelpers';
import { Loader2, Folder, FolderOpen, ChevronRight, ChevronDown } from 'lucide-react';

const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;

export default function FolderTreeSelector({ article, onClose, onAdded }) {
  // Memoize the article object to prevent unnecessary re-renders
  const memoizedArticle = useMemo(() => article, [article?.id, article?.title, article?.link]);

  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [selectedSubfolder, setSelectedSubfolder] = useState(null);
  const [isAdding, setIsAdding] = useState(false);

  const { showSuccess, showError, showWarning } = useNotification();
  const { data: session, status } = useSession();
  const isAuthenticated = !!session?.user;
  const authLoading = status === 'loading';

  // Load categories and collections
  useEffect(() => {
    if (authLoading) {
      return;
    }

    const loadData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (!isAuthenticated) {
          setError('Vous devez être connecté pour utiliser les dossiers. Veuillez vous connecter pour continuer.');
          return;
        }

        const validation = validateArticle(article);
        if (!validation.valid) {
          setError(validation.error);
          return;
        }

        // Load categories and collections in parallel
        const [categoriesData, collectionsData] = await Promise.all([
          getAllCollectionCategories(),
          getAllCollections()
        ]);

        // Group collections by category
        const categoriesWithCollections = categoriesData.map(category => ({
          ...category,
          collections: collectionsData.filter(collection => 
            collection.category && collection.category._id === category._id
          )
        }));

        // Add uncategorized collections
        const uncategorizedCollections = collectionsData.filter(collection => 
          !collection.category || collection.category === null
        );

        if (uncategorizedCollections.length > 0) {
          categoriesWithCollections.push({
            _id: 'uncategorized',
            name: 'Non classé',
            description: 'Collections sans catégorie',
            color: '#6B7280',
            icon: 'folder',
            collections: uncategorizedCollections
          });
        }

        setCategories(categoriesWithCollections);
        setCollections(collectionsData);

        // Expand first folder by default
        if (categoriesWithCollections.length > 0) {
          setExpandedFolders(new Set([categoriesWithCollections[0]._id]));
        }

      } catch (err) {
        console.error('[FolderTreeSelector] Error loading data:', err);
        setError('Impossible de charger les dossiers.');
        showError(err.message, 'Erreur de chargement');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [isAuthenticated, authLoading, article, showError]);

  const toggleFolder = (folderId) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  };

  const handleSubfolderSelect = (subfolder) => {
    setSelectedSubfolder(subfolder);
  };

  const handleAddToSubfolder = async () => {
    if (!selectedSubfolder || !article) {
      return;
    }

    try {
      setIsAdding(true);
      
      await addArticleToCollection(selectedSubfolder.id, article);
      
      showSuccess(
        'Article ajouté avec succès',
        `L'article a été ajouté au sous-dossier "${selectedSubfolder.name}"`
      );
      
      if (onAdded) {
        onAdded(selectedSubfolder);
      }
      
      onClose();
    } catch (err) {
      console.error('[FolderTreeSelector] Error adding article to subfolder:', err);
      showError(err.message, 'Erreur lors de l\'ajout');
    } finally {
      setIsAdding(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="flex items-center justify-center space-x-2">
            <LoadingSpinner />
            <span>Chargement des dossiers...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-red-600 mb-4">{error}</div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Ajouter à un dossier</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto mb-4">
          <div className="space-y-2">
            {categories.map((category) => (
              <div key={category._id} className="border rounded-lg">
                <div
                  className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleFolder(category._id)}
                >
                  <div className="flex items-center space-x-2">
                    {expandedFolders.has(category._id) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    <FolderOpen className="h-5 w-5" style={{ color: category.color }} />
                    <span className="font-medium">{category.name}</span>
                    <span className="text-sm text-gray-500">
                      ({category.collections?.length || 0} sous-dossiers)
                    </span>
                  </div>
                </div>

                {expandedFolders.has(category._id) && (
                  <div className="border-t bg-gray-50">
                    {category.collections && category.collections.length > 0 ? (
                      category.collections.map((collection) => (
                        <div
                          key={collection.id}
                          className={`flex items-center justify-between p-3 cursor-pointer hover:bg-gray-100 ${
                            selectedSubfolder?.id === collection.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                          }`}
                          onClick={() => handleSubfolderSelect(collection)}
                        >
                          <div className="flex items-center space-x-2">
                            <Folder className="h-4 w-4 text-gray-500" />
                            <span className="text-sm">{collection.name}</span>
                            <span className="text-xs text-gray-400">
                              ({collection.articlesCount || 0} articles)
                            </span>
                          </div>
                          {selectedSubfolder?.id === collection.id && (
                            <div className="text-blue-600 text-sm">✓</div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        Aucun sous-dossier dans ce dossier
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-gray-600">
            {selectedSubfolder ? (
              <>Sélectionné: <span className="font-medium">{selectedSubfolder.name}</span></>
            ) : (
              'Sélectionnez un sous-dossier'
            )}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              Annuler
            </button>
            <button
              onClick={handleAddToSubfolder}
              disabled={!selectedSubfolder || isAdding}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAdding ? (
                <>
                  <LoadingSpinner className="inline mr-2" />
                  Ajout en cours...
                </>
              ) : (
                'Ajouter'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
