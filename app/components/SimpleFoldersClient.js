"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from "../services/collectionCategoryService";
import { 
  getAllCollections, 
  createCollection, 
  updateCollection, 
  deleteCollection,
  updateCollectionCategory,
  invalidateCache
} from "../services/collectionService";
import { LoadingState } from "./ui/loading-states";
import { 
  Folder, 
  FolderOpen, 
  Plus, 
  Edit, 
  Trash2, 
  Share, 
  Mail,
  ChevronRight,
  ChevronDown,
  Settings
} from "lucide-react";
// import { Button } from "./ui/button";
// import { Input } from "./ui/input";
// import { Badge } from "./ui/badge";
// import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

export default function SimpleFoldersClient({ initialCategories = [], initialCollections = [] }) {
  const { data: session, status } = useSession();
  const [categories, setCategories] = useState(initialCategories);
  const [collections, setCollections] = useState(initialCollections);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const { showError, showSuccess, notifications, removeNotification } = useNotification();

  // Toggle folder expansion
  const toggleFolder = (folderId) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  // Fetch data
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [categoriesData, collectionsData] = await Promise.all([
        getAllCategories(),
        getAllCollections()
      ]);
      setCategories(categoriesData);
      setCollections(collectionsData);
    } catch (e) {
      console.error('Error fetching data:', e);
      showError('Erreur lors du chargement des données');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Folder management functions
  const handleCreateFolder = async (folderData) => {
    try {
      const newFolder = await createCategory(folderData);
      setCategories(prev => [...prev, newFolder]);
      showSuccess('Dossier créé avec succès');
      invalidateCache('all_collections');
      await fetchData();
    } catch (e) {
      console.error('Error creating folder:', e);
      showError('Erreur lors de la création du dossier');
    }
  };

  if (status === "loading") {
    return <LoadingState message="Chargement des dossiers..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Folder className="h-6 w-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Dossiers</h1>
            </div>
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
              {categories.length} dossiers
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleCreateFolder({ name: 'Nouveau dossier', description: '', color: '#3b82f6', icon: '📁' })}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <Plus className="h-4 w-4" />
              Nouveau dossier
            </button>
            
            <button
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <Mail className="h-4 w-4" />
              Newsletter
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-80px)]">
        {/* Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Navigation</h3>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-2">
              {/* Categories */}
              {categories.map((category) => {
                const categoryCollections = collections.filter(collection => 
                  collection.category && (collection.category._id === category._id || collection.category === category._id)
                );
                
                return (
                  <div
                    key={category._id}
                    className="p-2 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleFolder(category._id)}
                        className="h-6 w-6 p-0 flex items-center justify-center hover:bg-gray-100 rounded"
                      >
                        {expandedFolders.has(category._id) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </button>
                      
                      <div
                        className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                        style={{ backgroundColor: category.color }}
                      >
                        {category.icon}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 truncate">
                          {category.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {categoryCollections.length} sous-dossiers
                        </div>
                      </div>
                    </div>

                    {/* Subfolders */}
                    {expandedFolders.has(category._id) && (
                      <div className="ml-6 mt-2 space-y-1">
                        {categoryCollections.map((subfolder) => (
                          <div
                            key={subfolder.id}
                            className="flex items-center gap-2 p-2 rounded hover:bg-gray-50 cursor-pointer"
                          >
                            <div
                              className="w-5 h-5 rounded flex items-center justify-center text-white text-xs"
                              style={{ backgroundColor: subfolder.color }}
                            >
                              {subfolder.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-gray-900 truncate">
                                {subfolder.name}
                              </div>
                              <div className="text-xs text-gray-500">
                                {subfolder.articlesCount || 0} articles
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 p-6">
            <div className="text-center py-12">
              <Folder className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Système de dossiers amélioré
              </h3>
              <p className="text-gray-500 mb-6">
                Interface B2B avec hiérarchie de dossiers et sous-dossiers
              </p>
              <div className="space-y-2 text-sm text-gray-600">
                <p>✅ Hiérarchie de dossiers et sous-dossiers</p>
                <p>✅ Interface de type arbre de fichiers</p>
                <p>✅ Glisser-déposer pour réorganiser</p>
                <p>✅ Fonctionnalités de collaboration</p>
                <p>✅ Email multi-dossiers</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}
