"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  getAllCollections, 
  createCollection, 
  updateCollection, 
  deleteCollection, 
  getArticlesInCollection,
  updateCollectionCategory,
  invalidateCache
} from "../services/collectionService";
import { 
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from "../services/collectionCategoryService";
import EmailShareModal from "./EmailShareModal";
import MultiCollectionEmailModal from "./MultiCollectionEmailModal";
import CollectionCategoryManager from "./CollectionCategoryManager";
import CategorySelector from "./CategorySelector";
import EmailHistory from "./EmailHistory";
import emailService from "../services/emailService";
import { useNotification, NotificationContainer } from "./Notification";
import { Loader2, Mail, Folder } from "lucide-react";
import { Button } from "./ui/button";

const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;

export default function CollectionsClient({ initialCollections = [] }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [collections, setCollections] = useState(initialCollections);
  const [categories, setCategories] = useState([]);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [newCollectionCategory, setNewCollectionCategory] = useState(null);
  const [isNameTaken, setIsNameTaken] = useState(false);
  const [showExistingCollections, setShowExistingCollections] = useState(false);
  const [selectedExistingCollection, setSelectedExistingCollection] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const { showError, showSuccess, notifications, removeNotification } = useNotification();

  // Edit/Delete state
  const [editingCollection, setEditingCollection] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [isUpdatingCollection, setIsUpdatingCollection] = useState(null); // id
  const [isDeletingCollection, setIsDeletingCollection] = useState(null); // id

  // Email modals state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showMultiEmailModal, setShowMultiEmailModal] = useState(false);
  const [showEmailHistory, setShowEmailHistory] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [collectionArticles, setCollectionArticles] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [sendStatus, setSendStatus] = useState(null);

  // Category management state
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  const normalizedCollections = useMemo(() => {
    return collections.map((collection) => {
      const resolvedId = collection?.id || collection?._id;
      const computedArticlesCount =
        typeof collection?.computedArticlesCount === 'number'
          ? collection.computedArticlesCount
          : undefined;
      const articlesCount =
        typeof collection?.articlesCount === 'number'
          ? collection.articlesCount
          : undefined;
      const articleCount =
        typeof collection?.articleCount === 'number'
          ? collection.articleCount
          : undefined;

      return {
        ...collection,
        id: resolvedId,
        _id: resolvedId,
        computedArticlesCount:
          computedArticlesCount ?? articlesCount ?? articleCount ?? null
      };
    });
  }, [collections]);

  const resolveCollectionId = useCallback(
    (collection) => collection?.id || collection?._id,
    []
  );

  const getCollectionArticleCount = useCallback((collection) => {
    if (typeof collection?.computedArticlesCount === 'number') {
      return collection.computedArticlesCount;
    }
    if (typeof collection?.articlesCount === 'number') {
      return collection.articlesCount;
    }
    if (typeof collection?.articleCount === 'number') {
      return collection.articleCount;
    }
    if (Array.isArray(collection?.articles)) {
      return collection.articles.length;
    }
    if (typeof collection?.stats?.totalArticles === 'number') {
      return collection.stats.totalArticles;
    }
    return 0;
  }, []);

  const showErrorRef = useRef(showError);

  useEffect(() => {
    showErrorRef.current = showError;
  }, [showError]);

  const fetchCollections = useCallback(async () => {
    try {
      setIsLoading(true);
      console.log('[CollectionsPage] Fetching collections...');
      const data = await getAllCollections();
      console.log('[CollectionsPage] Collections fetched:', data);
      setCollections(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('[CollectionsPage] Error fetching collections:', e);
      showErrorRef.current?.('Erreur lors du chargement des collections');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      console.log('[CollectionsPage] Fetching categories...');
      const data = await getAllCategories();
      console.log('[CollectionsPage] Categories fetched:', data);
      setCategories(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('[CollectionsPage] Error fetching categories:', e);
      showErrorRef.current?.('Erreur lors du chargement des catégories');
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    fetchCollections();
    fetchCategories();
  }, [status, session?.user?.tenantId, fetchCollections, fetchCategories]);

  useEffect(() => {
    const handleCollectionsChanged = () => {
      fetchCollections();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("collections-changed", handleCollectionsChanged);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("collections-changed", handleCollectionsChanged);
      }
    };
  }, [fetchCollections]);

  // Check if collection name is already taken
  const checkNameAvailability = (name) => {
    const trimmedName = name.trim();
    if (trimmedName.length < 3) {
      setIsNameTaken(false);
      return;
    }
    
    const isTaken = collections.some(collection => 
      collection.name.toLowerCase() === trimmedName.toLowerCase()
    );
    setIsNameTaken(isTaken);
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    
    // If using existing collection, just show success
    if (showExistingCollections && selectedExistingCollection) {
      showSuccess(`Collection "${selectedExistingCollection.name}" sélectionnée`);
      setShowExistingCollections(false);
      setSelectedExistingCollection(null);
      return;
    }
    
    // If creating new collection
    if (!newCollectionName.trim() || isNameTaken) return;

    setIsCreating(true);
    try {
      const newCollection = await createCollection({
        name: newCollectionName.trim(),
        description: '',
        category: newCollectionCategory
      });
      setCollections(prev => [...prev, newCollection]);
      setNewCollectionName("");
      setNewCollectionCategory(null);
      setIsNameTaken(false);
      showSuccess('Collection créée avec succès');
      fetchCollections();
    } catch (e) {
      console.error('[CollectionsPage] Error creating collection:', e);
      
      // Handle specific error cases
      if (e.message.includes('existe deja')) {
        showError('Une collection avec ce nom existe déjà. Veuillez choisir un autre nom.');
        setIsNameTaken(true);
      } else {
        showError('Erreur lors de la création de la collection');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateCollection = async (collectionId) => {
    if (!editingName.trim()) return;

    setIsUpdatingCollection(collectionId);
    try {
      const updatedCollection = await updateCollection(collectionId, {
        name: editingName.trim()
      });
      setCollections(prev => 
        prev.map(c => (resolveCollectionId(c) === collectionId ? updatedCollection : c))
      );
      setEditingCollection(null);
      setEditingName("");
      showSuccess('Collection mise à jour avec succès');
    } catch (e) {
      console.error('[CollectionsPage] Error updating collection:', e);
      showError('Erreur lors de la mise à jour de la collection');
    } finally {
      setIsUpdatingCollection(null);
    }
  };

  const handleDeleteCollection = async (collectionId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette collection ?')) return;

    setIsDeletingCollection(collectionId);
    try {
      await deleteCollection(collectionId);
      setCollections(prev => prev.filter(c => resolveCollectionId(c) !== collectionId));
      showSuccess('Collection supprimée avec succès');
    } catch (e) {
      console.error('[CollectionsPage] Error deleting collection:', e);
      showError('Erreur lors de la suppression de la collection');
    } finally {
      setIsDeletingCollection(null);
    }
  };

  const handleEmailShare = async (collection) => {
    try {
      setSelectedCollection(collection);
      const articles = await getArticlesInCollection(collection._id);
      setCollectionArticles(articles);
      setShowEmailModal(true);
    } catch (e) {
      console.error('[CollectionsPage] Error fetching articles:', e);
      showError('Erreur lors du chargement des articles');
    }
  };

  const handleSendEmail = async (emailData) => {
    setIsSending(true);
    setSendStatus(null);
    
    try {
      const result = await emailService.sendCollectionEmail({
        ...emailData,
        collectionId: selectedCollection._id,
        articles: collectionArticles
      });
      
      setSendStatus(result);
      showSuccess('Email envoyé avec succès');
      setShowEmailModal(false);
    } catch (e) {
      console.error('[CollectionsPage] Error sending email:', e);
      showError('Erreur lors de l\'envoi de l\'email');
    } finally {
      setIsSending(false);
    }
  };

  // Category management functions
  const handleCategoryCreate = async (categoryData) => {
    try {
      const newCategory = await createCategory(categoryData);
      setCategories(prev => [...prev, newCategory]);
      showSuccess('Catégorie créée avec succès');
      // Clear cache to ensure fresh data
      invalidateCache('all_collections');
    } catch (e) {
      console.error('[CollectionsPage] Error creating category:', e);
      showError('Erreur lors de la création de la catégorie');
    }
  };

  const handleCategoryUpdate = async (categoryId, updateData) => {
    try {
      const updatedCategory = await updateCategory(categoryId, updateData);
      setCategories(prev => prev.map(cat => 
        cat._id === categoryId ? updatedCategory : cat
      ));
      showSuccess('Catégorie modifiée avec succès');
      // Clear cache to ensure fresh data
      invalidateCache('all_collections');
    } catch (e) {
      console.error('[CollectionsPage] Error updating category:', e);
      showError('Erreur lors de la modification de la catégorie');
    }
  };

  const handleCategoryDelete = async (categoryId) => {
    try {
      await deleteCategory(categoryId);
      setCategories(prev => prev.filter(cat => cat._id !== categoryId));
      showSuccess('Catégorie supprimée avec succès');
      // Clear cache to ensure fresh data
      invalidateCache('all_collections');
    } catch (e) {
      console.error('[CollectionsPage] Error deleting category:', e);
      showError('Erreur lors de la suppression de la catégorie');
    }
  };

  const handleMultiCollectionEmail = () => {
    setShowMultiEmailModal(true);
  };

  if (status === "loading") return null;
  if (status !== "authenticated" || !session?.user?.id) {
    return <div className="text-gray-500 text-sm p-4">Sign in to view collections.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Mes Collections</h1>
            <p className="text-gray-600">Organisez et partagez vos articles favoris</p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={() => setShowCategoryManager(!showCategoryManager)}
              variant="secondary"
              className="flex items-center gap-2"
            >
              <Folder className="h-4 w-4" />
              Gérer les catégories
            </Button>
            <Button
              onClick={handleMultiCollectionEmail}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Mail className="h-4 w-4" />
              Newsletter multi-collections
            </Button>
          </div>
        </div>
      </div>

      {/* Category Manager */}
      {showCategoryManager && (
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <CollectionCategoryManager
            categories={categories}
            onCategoryCreate={handleCategoryCreate}
            onCategoryUpdate={handleCategoryUpdate}
            onCategoryDelete={handleCategoryDelete}
          />
        </div>
      )}

      {/* Create Collection Form */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Créer une nouvelle collection</h2>
        <form onSubmit={handleCreateCollection} className="space-y-6">
          {/* Collection Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de la collection *
            </label>
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => {
                setNewCollectionName(e.target.value);
                checkNameAvailability(e.target.value);
              }}
              placeholder="Nom de la collection"
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                isNameTaken 
                  ? 'border-red-300 focus:ring-red-500 bg-red-50' 
                  : 'border-gray-300 focus:ring-blue-500'
              }`}
              disabled={isCreating}
              required
            />
            {isNameTaken && (
              <p className="mt-1 text-sm text-red-600">
                Ce nom est déjà utilisé par une autre collection
              </p>
            )}
          </div>

          {/* Existing Collections Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Collections existantes
            </label>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  id="create-new"
                  name="collection-type"
                  checked={!showExistingCollections}
                  onChange={() => {
                    setShowExistingCollections(false);
                    setSelectedExistingCollection(null);
                  }}
                  className="text-blue-600"
                />
                <label htmlFor="create-new" className="text-sm font-medium text-gray-700">
                  Créer une nouvelle collection
                </label>
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  id="use-existing"
                  name="collection-type"
                  checked={showExistingCollections}
                  onChange={() => setShowExistingCollections(true)}
                  className="text-blue-600"
                />
                <label htmlFor="use-existing" className="text-sm font-medium text-gray-700">
                  Utiliser une collection existante
                </label>
              </div>

              {showExistingCollections && (
                <div className="ml-6 mt-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {collections.map((collection) => (
                      <label
                        key={collection.id}
                        className={`flex items-center p-2 border rounded-lg cursor-pointer transition-colors ${
                          selectedExistingCollection?.id === collection.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="existing-collection"
                          value={collection.id}
                          checked={selectedExistingCollection?.id === collection.id}
                          onChange={() => setSelectedExistingCollection(collection)}
                          className="sr-only"
                        />
                        <div className="flex items-center gap-2 w-full">
                          <div 
                            className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                            style={{ backgroundColor: collection.color }}
                          >
                            {collection.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-gray-900 truncate">
                              {collection.name}
                            </div>
                            {collection.category && (
                              <div className="text-xs text-gray-500">
                                {collection.category.name}
                              </div>
                            )}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                  {collections.length === 0 && (
                    <p className="text-sm text-gray-500 italic">
                      Aucune collection existante
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Category Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Catégorie
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Uncategorized Option */}
              <label className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                newCollectionCategory === null 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}>
                <input
                  type="radio"
                  name="category"
                  value=""
                  checked={newCollectionCategory === null}
                  onChange={() => setNewCollectionCategory(null)}
                  className="sr-only"
                />
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Folder className="h-4 w-4 text-gray-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Non catégorisé</div>
                    <div className="text-sm text-gray-500">Aucune catégorie</div>
                  </div>
                </div>
              </label>

              {/* Category Options */}
              {categories.map((category) => (
                <label key={category._id} className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                  newCollectionCategory === category._id 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}>
                  <input
                    type="radio"
                    name="category"
                    value={category._id}
                    checked={newCollectionCategory === category._id}
                    onChange={() => setNewCollectionCategory(category._id)}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                      style={{ backgroundColor: category.color }}
                    >
                      <span className="text-lg">{category.icon}</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{category.name}</div>
                      {category.description && (
                        <div className="text-sm text-gray-500">{category.description}</div>
                      )}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Create Button */}
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={
                isCreating || 
                (showExistingCollections ? !selectedExistingCollection : (!newCollectionName.trim() || isNameTaken))
              }
              className="px-8"
            >
              {isCreating ? <LoadingSpinner /> : null}
              {isCreating 
                ? 'Création...' 
                : showExistingCollections 
                  ? 'Sélectionner la collection'
                  : 'Créer la collection'
              }
            </Button>
          </div>
        </form>
      </div>

      {/* Collections Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm border p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-4"></div>
              <div className="h-8 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      ) : collections.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune collection</h3>
          <p className="text-gray-500 mb-6">Créez votre première collection pour organiser vos articles</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Group collections by category */}
          {(() => {
            const grouped = {
              uncategorized: [],
              categories: {}
            };

            normalizedCollections.forEach(collection => {
              const collectionId = resolveCollectionId(collection);
              const articleCount = getCollectionArticleCount(collection);
              const collectionWithCount = { ...collection, articlesCount: articleCount };
              
              if (collection.category) {
                const categoryId = collection.category._id || collection.category;
                if (!grouped.categories[categoryId]) {
                  grouped.categories[categoryId] = [];
                }
                grouped.categories[categoryId].push(collectionWithCount);
              } else {
                grouped.uncategorized.push(collectionWithCount);
              }
            });

            return (
              <>
                {/* Categories with Collections */}
                {categories.map((category) => {
                  const categoryCollections = grouped.categories[category._id] || [];
                  
                  if (categoryCollections.length === 0) return null;
                  
                  return (
                    <div key={category._id} className="bg-white rounded-lg shadow-sm border">
                      {/* Category Header */}
                      <div className="p-4 border-b bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                            style={{ backgroundColor: category.color }}
                          >
                            <span className="text-lg">{category.icon}</span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{category.name}</h3>
                            {category.description && (
                              <p className="text-sm text-gray-500">{category.description}</p>
                            )}
                          </div>
                          <div className="ml-auto">
                            <span className="text-sm text-gray-500">
                              {categoryCollections.length} collection{categoryCollections.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Collections in Category */}
                      <div className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {categoryCollections.map((collection) => {
                            const collectionId = resolveCollectionId(collection);
                            const articleCount = getCollectionArticleCount(collection);
                            
                            return (
                              <div
                                key={collectionId}
                                className="bg-gray-50 rounded-lg border p-4 hover:shadow-md transition-shadow"
                              >
                                {editingCollection === collectionId ? (
                                  <div className="space-y-4">
                                    <input
                                      type="text"
                                      value={editingName}
                                      onChange={(e) => setEditingName(e.target.value)}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                      autoFocus
                                    />
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => handleUpdateCollection(collectionId)}
                                        disabled={isUpdatingCollection === collectionId}
                                        className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
                                      >
                                        {isUpdatingCollection === collectionId ? <LoadingSpinner /> : null}
                                        Sauvegarder
                                      </button>
                                      <button
                                        onClick={() => {
                                          setEditingCollection(null);
                                          setEditingName("");
                                        }}
                                        className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                                      >
                                        Annuler
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="mb-4">
                                      <h4 className="font-medium text-gray-900 truncate">
                                        {collection.name}
                                      </h4>
                                      <p className="text-sm text-gray-500">
                                        {articleCount} article{articleCount > 1 ? 's' : ''}
                                      </p>
                                    </div>
                                    
                                    <div className="space-y-2">
                                      <button
                                        onClick={() => router.push(`/collections/${collectionId}`)}
                                        className="w-full px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                                      >
                                        Voir les articles
                                      </button>
                                      
                                      <div className="flex gap-2">
                                        <button
                                          onClick={() => {
                                            setEditingCollection(collectionId);
                                            setEditingName(collection.name);
                                          }}
                                          className="px-3 py-2 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
                                        >
                                          Modifier
                                        </button>
                                        <button
                                          onClick={() => handleDeleteCollection(collectionId)}
                                          disabled={isDeletingCollection === collectionId}
                                          className="px-3 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                                        >
                                          {isDeletingCollection === collectionId ? <LoadingSpinner /> : 'Supprimer'}
                                        </button>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Uncategorized Collections */}
                {grouped.uncategorized.length > 0 && (
                  <div className="bg-white rounded-lg shadow-sm border">
                    {/* Uncategorized Header */}
                    <div className="p-4 border-b bg-gray-50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                          <Folder className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">Non catégorisé</h3>
                          <p className="text-sm text-gray-500">Collections sans catégorie</p>
                        </div>
                        <div className="ml-auto">
                          <span className="text-sm text-gray-500">
                            {grouped.uncategorized.length} collection{grouped.uncategorized.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Uncategorized Collections */}
                    <div className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {grouped.uncategorized.map((collection) => {
                          const collectionId = resolveCollectionId(collection);
                          const articleCount = getCollectionArticleCount(collection);
                          
                          return (
                            <div
                              key={collectionId}
                              className="bg-gray-50 rounded-lg border p-4 hover:shadow-md transition-shadow"
                            >
                              {editingCollection === collectionId ? (
                                <div className="space-y-4">
                                  <input
                                    type="text"
                                    value={editingName}
                                    onChange={(e) => setEditingName(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    autoFocus
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleUpdateCollection(collectionId)}
                                      disabled={isUpdatingCollection === collectionId}
                                      className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
                                    >
                                      {isUpdatingCollection === collectionId ? <LoadingSpinner /> : null}
                                      Sauvegarder
                                    </button>
                                    <button
                                      onClick={() => {
                                        setEditingCollection(null);
                                        setEditingName("");
                                      }}
                                      className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                                    >
                                      Annuler
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="mb-4">
                                    <h4 className="font-medium text-gray-900 truncate">
                                      {collection.name}
                                    </h4>
                                    <p className="text-sm text-gray-500">
                                      {articleCount} article{articleCount > 1 ? 's' : ''}
                                    </p>
                                  </div>
                                  
                                  <div className="space-y-2">
                                    <button
                                      onClick={() => router.push(`/collections/${collectionId}`)}
                                      className="w-full px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                                    >
                                      Voir les articles
                                    </button>
                                    
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => {
                                          setEditingCollection(collectionId);
                                          setEditingName(collection.name);
                                        }}
                                        className="px-3 py-2 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
                                      >
                                        Modifier
                                      </button>
                                      <button
                                        onClick={() => handleDeleteCollection(collectionId)}
                                        disabled={isDeletingCollection === collectionId}
                                        className="px-3 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                                      >
                                        {isDeletingCollection === collectionId ? <LoadingSpinner /> : 'Supprimer'}
                                      </button>
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* Email Share Modal */}
      {showEmailModal && (
        <EmailShareModal
          collection={selectedCollection}
          articles={collectionArticles}
          onSend={handleSendEmail}
          onClose={() => {
            setShowEmailModal(false);
            setSelectedCollection(null);
            setCollectionArticles([]);
          }}
          isSending={isSending}
          sendStatus={sendStatus}
        />
      )}

      {/* Multi-Collection Email Modal */}
      {showMultiEmailModal && (
        <MultiCollectionEmailModal
          isOpen={showMultiEmailModal}
          onClose={() => setShowMultiEmailModal(false)}
          collections={collections}
          onSendTest={(result) => {
            setSendStatus({ type: 'success', message: 'Email de test envoyé avec succès' });
          }}
          onSendNewsletter={(result) => {
            setSendStatus({ type: 'success', message: 'Newsletter envoyée avec succès' });
            setShowMultiEmailModal(false);
          }}
          isSending={isSending}
          sendStatus={sendStatus}
        />
      )}

      {/* Email History Modal */}
      {showEmailHistory && (
        <EmailHistory
          onClose={() => setShowEmailHistory(false)}
        />
      )}

      {/* Notifications */}
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}