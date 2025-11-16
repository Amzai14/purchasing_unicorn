'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useNotification } from './Notification';
import { addArticleToCollection } from '../services/collectionService';
import { validateArticle } from '../utils/collectionHelpers';
import { Modal } from './ui/modal';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  Loader2, 
  Folder, 
  FolderOpen, 
  ChevronRight, 
  ChevronDown, 
  Plus,
  X
} from 'lucide-react';

export default function FolderTreeModal({ article, isOpen = true, onClose, onAdded }) {
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [selectedSubfolder, setSelectedSubfolder] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#3b82f6');
  const [showCreateSubfolder, setShowCreateSubfolder] = useState(false);
  const [selectedParentFolder, setSelectedParentFolder] = useState(null);
  const [newSubfolderName, setNewSubfolderName] = useState('');
  const [newSubfolderDescription, setNewSubfolderDescription] = useState('');
  const [newSubfolderColor, setNewSubfolderColor] = useState('#3b82f6');

  const { showSuccess, showError } = useNotification();
  const { data: session, status } = useSession();
  const isAuthenticated = !!session?.user;
  const authLoading = status === 'loading';
  const articleKey =
    article?.id ||
    article?._id ||
    article?.guid ||
    article?.link ||
    article?.title ||
    null;  
  
  // Load categories and collections
  useEffect(() => {
    if (authLoading) {
      return;
    }
  
    let isSubscribed = true;
  
    const loadData = async () => {
      try {
        setIsLoading(true);
        setError(null);
  
        if (!isAuthenticated) {
          if (!isSubscribed) return;
          setError('Vous devez être connecté pour utiliser les dossiers.');
          return;
        }
  
        const validation = validateArticle(article);
        if (!validation.valid) {
          if (!isSubscribed) return;
          setError(validation.error);
          return;
        }
  
        const [categoriesResponse, collectionsResponse] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/collections'),
        ]);

        if (!categoriesResponse.ok || !collectionsResponse.ok) {
          throw new Error('Failed to fetch data');
        }

        const categoriesData = await categoriesResponse.json();
        const collectionsData = await collectionsResponse.json();

        const categories = categoriesData.data || [];
        const collections = collectionsData.data || [];

        const categoriesWithCollections = categories.map((category) => ({
          ...category,
          collections: collections.filter(
            (collection) =>
              collection.category && collection.category._id === category._id,
          ),
        }));

        const uncategorizedCollections = collections.filter(
          (collection) => !collection.category || collection.category === null,
        );
  
        if (uncategorizedCollections.length > 0) {
          categoriesWithCollections.push({
            _id: 'uncategorized',
            name: 'Non classAc',
            description: 'Collections sans catAcgorie',
            color: '#6B7280',
            icon: 'folder',
            collections: uncategorizedCollections,
          });
        }
  
        if (!isSubscribed) return;
  
        setCategories(categoriesWithCollections);
        setCollections(collectionsData);
  
        if (categoriesWithCollections.length > 0) {
          setExpandedFolders(new Set([categoriesWithCollections[0]._id]));
        }
      } catch (err) {
        if (!isSubscribed) return;
        console.error('[FolderTreeModal] Error loading data:', err);
        setError('Impossible de charger les dossiers.');
        showError(err.message, 'Erreur de chargement');
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };
  
    loadData();
  
      return () => {
        isSubscribed = false;
      };
    }, [isAuthenticated, authLoading, articleKey]);
  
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
      console.error('[FolderTreeModal] Error adding article to subfolder:', err);
      showError(err.message, 'Erreur lors de l\'ajout');
    } finally {
      setIsAdding(false);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;

    try {
      setIsLoading(true);
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newCategoryName,
          description: newCategoryDescription,
          color: newCategoryColor,
          icon: '📁'
        }),
      });

      if (response.ok) {
        const newCategory = await response.json();
        setCategories(prev => [...prev, newCategory.data]);
        setShowCreateCategory(false);
        setNewCategoryName('');
        setNewCategoryDescription('');
        setNewCategoryColor('#3b82f6');
        showSuccess('Catégorie créée avec succès', `La catégorie "${newCategoryName}" a été créée`);
      }
    } catch (error) {
      console.error('Error creating category:', error);
      showError('Erreur lors de la création de la catégorie', 'Erreur');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSubfolder = async () => {
    if (!newSubfolderName.trim() || !selectedParentFolder) return;

    try {
      setIsLoading(true);
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newSubfolderName,
          description: newSubfolderDescription,
          color: newSubfolderColor,
          category: selectedParentFolder._id,
          parentCollection: selectedParentFolder._id,
          isPublic: false
        }),
      });

      if (response.ok) {
        const newSubfolder = await response.json();
        // Update the categories state to include the new subfolder
        setCategories(prev => prev.map(category => 
          category._id === selectedParentFolder._id 
            ? { ...category, collections: [...(category.collections || []), newSubfolder.data] }
            : category
        ));
        setShowCreateSubfolder(false);
        setSelectedParentFolder(null);
        setNewSubfolderName('');
        setNewSubfolderDescription('');
        setNewSubfolderColor('#3b82f6');
        showSuccess('Sous-dossier créé avec succès', `Le sous-dossier "${newSubfolderName}" a été créé`);
      }
    } catch (error) {
      console.error('Error creating subfolder:', error);
      showError('Erreur lors de la création du sous-dossier', 'Erreur');
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <Modal open={isOpen} onOpenChange={onClose} title="Chargement des dossiers">
        <div className="flex items-center justify-center space-x-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Chargement des dossiers...</span>
        </div>
      </Modal>
    );
  }

  if (error) {
    return (
      <Modal open={isOpen} onOpenChange={onClose} title="Erreur">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error}</div>
          <Button onClick={onClose} variant="outline">
            Fermer
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal 
      open={isOpen} 
      onOpenChange={onClose} 
      title="Ajouter à un dossier"
      size="lg"
    >

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-2">
            {/* Create Category Button */}
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setShowCreateCategory(!showCreateCategory)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>Créer une catégorie</span>
              </button>
            </div>

            {/* Create Category Form */}
            {showCreateCategory && (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 mb-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium">Créer une nouvelle catégorie</h4>
                    <button
                      onClick={() => setShowCreateCategory(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la catégorie</label>
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="Nom de la catégorie"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        value={newCategoryDescription}
                        onChange={(e) => setNewCategoryDescription(e.target.value)}
                        placeholder="Description de la catégorie"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        rows={2}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Couleur</label>
                      <input
                        type="color"
                        value={newCategoryColor}
                        onChange={(e) => setNewCategoryColor(e.target.value)}
                        className="h-10 w-20 border border-gray-300 rounded-md"
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => setShowCreateCategory(false)}
                        className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                      >
                        Annuler
                      </button>
                      <button
                        onClick={handleCreateCategory}
                        disabled={!newCategoryName.trim() || isLoading}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isLoading ? 'Création...' : 'Créer'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {categories.length === 0 ? (
              <div className="text-center py-8">
                <Folder className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-2">Aucun dossier créé</p>
                <p className="text-sm text-gray-400">Créez votre premier dossier pour organiser vos articles</p>
              </div>
            ) : (
              categories.map((category) => (
                <div key={category._id} className="border rounded-lg overflow-hidden">
                  {/* Folder Header */}
                  <div
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => toggleFolder(category._id)}
                  >
                    <div className="flex items-center space-x-3">
                      {expandedFolders.has(category._id) ? (
                        <ChevronDown className="h-4 w-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-gray-500" />
                      )}
                      <div 
                        className="h-5 w-5 rounded"
                        style={{ backgroundColor: category.color }}
                      />
                      <FolderOpen className="h-5 w-5 text-gray-600" />
                      <div>
                        <span className="font-medium text-gray-900">{category.name}</span>
                        <span className="text-sm text-gray-500 ml-2">
                          ({category.collections?.length || 0} sous-dossiers)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Subfolders */}
                  {expandedFolders.has(category._id) && (
                    <div className="border-t bg-gray-50">
                      {/* Create Subfolder Button */}
                      <div className="p-2 border-b">
                        <button
                          onClick={() => {
                            setSelectedParentFolder(category);
                            setShowCreateSubfolder(true);
                          }}
                          className="w-full px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors flex items-center justify-center space-x-2"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Créer un sous-dossier</span>
                        </button>
                      </div>

                      {/* Create Subfolder Form */}
                      {showCreateSubfolder && selectedParentFolder?._id === category._id && (
                        <div className="p-4 border-b bg-blue-50">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-medium">Créer un sous-dossier dans "{category.name}"</h4>
                              <button
                                onClick={() => {
                                  setShowCreateSubfolder(false);
                                  setSelectedParentFolder(null);
                                }}
                                className="text-gray-400 hover:text-gray-600"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="grid gap-3">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nom du sous-dossier</label>
                                <input
                                  type="text"
                                  value={newSubfolderName}
                                  onChange={(e) => setNewSubfolderName(e.target.value)}
                                  placeholder="Nom du sous-dossier"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea
                                  value={newSubfolderDescription}
                                  onChange={(e) => setNewSubfolderDescription(e.target.value)}
                                  placeholder="Description du sous-dossier"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  rows={2}
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Couleur</label>
                                <input
                                  type="color"
                                  value={newSubfolderColor}
                                  onChange={(e) => setNewSubfolderColor(e.target.value)}
                                  className="h-10 w-20 border border-gray-300 rounded-md"
                                />
                              </div>
                              <div className="flex justify-end space-x-2">
                                <button
                                  onClick={() => {
                                    setShowCreateSubfolder(false);
                                    setSelectedParentFolder(null);
                                  }}
                                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                                >
                                  Annuler
                                </button>
                                <button
                                  onClick={handleCreateSubfolder}
                                  disabled={!newSubfolderName.trim() || isLoading}
                                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                  {isLoading ? 'Création...' : 'Créer'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {category.collections && category.collections.length > 0 ? (
                        category.collections.map((collection) => (
                          <div
                            key={collection.id}
                            className={`flex items-center justify-between p-4 cursor-pointer hover:bg-gray-100 transition-colors ${
                              selectedSubfolder?.id === collection.id 
                                ? 'bg-blue-50 border-l-4 border-blue-500' 
                                : ''
                            }`}
                            onClick={() => handleSubfolderSelect(collection)}
                          >
                            <div className="flex items-center space-x-3">
                              <Folder className="h-4 w-4 text-gray-500" />
                              <div>
                                <span className="text-sm font-medium text-gray-900">
                                  {collection.name}
                                </span>
                                <span className="text-xs text-gray-500 ml-2">
                                  ({collection.articlesCount || 0} articles)
                                </span>
                              </div>
                            </div>
                            {selectedSubfolder?.id === collection.id && (
                              <div className="text-blue-600">
                                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-sm text-gray-500 text-center">
                          Aucun sous-dossier dans ce dossier
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            {selectedSubfolder ? (
              <>
                <span className="font-medium">Sélectionné:</span> {selectedSubfolder.name}
              </>
            ) : (
              'Sélectionnez un sous-dossier'
            )}
          </div>
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleAddToSubfolder}
              disabled={!selectedSubfolder || isAdding}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              {isAdding ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Ajout en cours...</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Ajouter</span>
                </>
              )}
            </button>
          </div>
        </div>
    </Modal>
  );
}
