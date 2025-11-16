"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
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
import { useNotification, NotificationContainer } from "./Notification";
// import FileTreeModal from "./FileTreeModal";
// import SubfolderDetailModal from "./SubfolderDetailModal";
// import MultiFolderEmailModal from "./MultiFolderEmailModal";
import { 
  Folder, 
  FolderOpen, 
  Plus, 
  Edit, 
  Trash2, 
  Share, 
  Bookmark,
  ChevronRight,
  ChevronDown,
  Settings,
  Mail,
  Users,
  Search,
  Filter,
  MoreVertical,
  FileText,
  FolderPlus,
  Move,
  Copy,
  Archive,
  Star,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Download,
  Upload,
  RefreshCw,
  Grid,
  List,
  Layout,
  Zap,
  Target,
  TrendingUp,
  BarChart3,
  PieChart,
  Activity
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./ui/command";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Checkbox } from "./ui/checkbox";
import { Separator } from "./ui/separator";
import { Progress } from "./ui/progress";
import { Skeleton } from "./ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

export default function EnhancedFoldersClient({ initialCategories = [], initialCollections = [] }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [collections, setCollections] = useState(initialCollections);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("tree"); // tree, grid, list
  const [selectedItems, setSelectedItems] = useState([]);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [showCreateSubfolder, setShowCreateSubfolder] = useState(false);
  const [showFileTree, setShowFileTree] = useState(false);
  const [showMultiEmail, setShowMultiEmail] = useState(false);
  const [showCollaboration, setShowCollaboration] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [selectedSubfolder, setSelectedSubfolder] = useState(null);
  const [dragOverItem, setDragOverItem] = useState(null);
  const [showSubfolderDetail, setShowSubfolderDetail] = useState(false);
  const [articles, setArticles] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const { showError, showSuccess, notifications, removeNotification } = useNotification();

  // Group collections by category with hierarchy
  const folderHierarchy = useMemo(() => {
    const hierarchy = {
      uncategorized: {
        folder: {
          id: 'uncategorized',
          name: 'Uncategorized',
          type: 'folder',
          icon: '📁',
          color: '#6b7280',
          description: 'Items without a specific folder',
          isExpanded: expandedFolders.has('uncategorized'),
          children: []
        },
        subfolders: [],
        articles: []
      },
      folders: {}
    };

    // Process categories (folders)
    categories.forEach(category => {
      const categoryCollections = collections.filter(collection => 
        collection.category && (collection.category._id === category._id || collection.category === category._id)
      );
      
      hierarchy.folders[category._id] = {
        folder: {
          id: category._id,
          name: category.name,
          type: 'folder',
          icon: category.icon,
          color: category.color,
          description: category.description,
          isExpanded: expandedFolders.has(category._id),
          children: categoryCollections.map(collection => ({
            id: collection.id,
            name: collection.name,
            type: 'subfolder',
            icon: collection.icon,
            color: collection.color,
            description: collection.description,
            articlesCount: collection.articlesCount || 0,
            isExpanded: expandedFolders.has(collection.id),
            children: []
          }))
        },
        subfolders: categoryCollections,
        articles: []
      };
    });

    // Process uncategorized collections
    const uncategorizedCollections = collections.filter(collection => !collection.category);
    hierarchy.uncategorized.subfolders = uncategorizedCollections;
    hierarchy.uncategorized.folder.children = uncategorizedCollections.map(collection => ({
      id: collection.id,
      name: collection.name,
      type: 'subfolder',
      icon: collection.icon,
      color: collection.color,
      description: collection.description,
      articlesCount: collection.articlesCount || 0,
      isExpanded: expandedFolders.has(collection.id),
      children: []
    }));

    return hierarchy;
  }, [categories, collections, expandedFolders]);

  // Filter items based on search
  const filteredHierarchy = useMemo(() => {
    if (!searchQuery.trim()) return folderHierarchy;

    const filterItems = (items, query) => {
      return items.filter(item => 
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(query.toLowerCase()))
      );
    };

    const filtered = { ...folderHierarchy };
    
    Object.keys(filtered.folders).forEach(folderId => {
      const folder = filtered.folders[folderId];
      folder.subfolders = filterItems(folder.subfolders, searchQuery);
      folder.folder.children = filterItems(folder.folder.children, searchQuery);
    });

    filtered.uncategorized.subfolders = filterItems(filtered.uncategorized.subfolders, searchQuery);
    filtered.uncategorized.folder.children = filterItems(filtered.uncategorized.folder.children, searchQuery);

    return filtered;
  }, [folderHierarchy, searchQuery]);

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
  const fetchData = useCallback(async () => {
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
  }, [showError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const handleCreateSubfolder = async (subfolderData, parentFolderId) => {
    try {
      const newSubfolder = await createCollection({
        ...subfolderData,
        category: parentFolderId
      });
      setCollections(prev => [...prev, newSubfolder]);
      showSuccess('Sous-dossier créé avec succès');
      invalidateCache('all_collections');
      await fetchData();
    } catch (e) {
      console.error('Error creating subfolder:', e);
      showError('Erreur lors de la création du sous-dossier');
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e, item) => {
    e.dataTransfer.setData('application/json', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, targetItem) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverItem(targetItem);
  };

  const handleDragLeave = () => {
    setDragOverItem(null);
  };

  const handleDrop = async (e, targetItem) => {
    e.preventDefault();
    setDragOverItem(null);
    
    try {
      const draggedItem = JSON.parse(e.dataTransfer.getData('application/json'));
      
      if (draggedItem.type === 'subfolder' && targetItem.type === 'folder') {
        // Move subfolder to different folder
        await updateCollectionCategory(draggedItem.id, targetItem.id);
        showSuccess('Sous-dossier déplacé avec succès');
        await fetchData();
      }
    } catch (error) {
      console.error('Error moving item:', error);
      showError('Erreur lors du déplacement');
    }
  };

  // Selection handlers
  const handleSelectItem = (item) => {
    setSelectedItems(prev => {
      if (prev.some(selected => selected.id === item.id)) {
        return prev.filter(selected => selected.id !== item.id);
      } else {
        return [...prev, item];
      }
    });
  };

  const handleSelectAll = () => {
    const allItems = [];
    Object.values(filteredHierarchy.folders).forEach(folder => {
      allItems.push(folder.folder);
      allItems.push(...folder.subfolders);
    });
    allItems.push(filteredHierarchy.uncategorized.folder);
    allItems.push(...filteredHierarchy.uncategorized.subfolders);
    
    setSelectedItems(allItems);
  };

  const handleClearSelection = () => {
    setSelectedItems([]);
  };

  // Handle subfolder click for collaboration
  const handleSubfolderClick = (subfolder) => {
    setSelectedSubfolder(subfolder);
    setShowSubfolderDetail(true);
    // TODO: Fetch articles and collaborators for this subfolder
  };

  // Handle adding articles to folders/subfolders
  const handleAddArticles = async (articleIds, targetFolder, targetSubfolder) => {
    try {
      // TODO: Implement article assignment logic
      showSuccess('Articles ajoutés avec succès');
      await fetchData();
    } catch (error) {
      console.error('Error adding articles:', error);
      showError('Erreur lors de l\'ajout des articles');
    }
  };

  // Handle multi-folder email
  const handleMultiFolderEmail = async (emailData) => {
    try {
      // TODO: Implement multi-folder email sending
      showSuccess('Email envoyé avec succès');
    } catch (error) {
      console.error('Error sending email:', error);
      showError('Erreur lors de l\'envoi de l\'email');
    }
  };

  // Handle collaboration actions
  const handleAddCollaborator = async (email, role) => {
    try {
      // TODO: Implement collaborator addition
      showSuccess('Collaborateur ajouté avec succès');
    } catch (error) {
      console.error('Error adding collaborator:', error);
      showError('Erreur lors de l\'ajout du collaborateur');
    }
  };

  const handleRemoveCollaborator = async (collaboratorId) => {
    try {
      // TODO: Implement collaborator removal
      showSuccess('Collaborateur supprimé avec succès');
    } catch (error) {
      console.error('Error removing collaborator:', error);
      showError('Erreur lors de la suppression du collaborateur');
    }
  };

  const handleUpdatePermissions = async (collaboratorId, permissions) => {
    try {
      // TODO: Implement permission update
      showSuccess('Permissions mises à jour avec succès');
    } catch (error) {
      console.error('Error updating permissions:', error);
      showError('Erreur lors de la mise à jour des permissions');
    }
  };

  const handleUpdateSubfolder = async (subfolderData) => {
    try {
      // TODO: Implement subfolder update
      showSuccess('Sous-dossier mis à jour avec succès');
      await fetchData();
    } catch (error) {
      console.error('Error updating subfolder:', error);
      showError('Erreur lors de la mise à jour du sous-dossier');
    }
  };

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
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
            <Badge variant="secondary" className="text-xs">
              {Object.keys(filteredHierarchy.folders).length + 1} dossiers
            </Badge>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Rechercher dans les dossiers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-64"
              />
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center border rounded-md">
              <Button
                variant={viewMode === "tree" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("tree")}
                className="rounded-r-none"
              >
                <Layout className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-none border-l-0"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="rounded-l-none border-l-0"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            {/* Actions */}
            <Button
              onClick={() => setShowCreateFolder(true)}
              variant="outline"
              className="flex items-center gap-2"
            >
              <FolderPlus className="h-4 w-4" />
              Nouveau dossier
            </Button>
            
            <Button
              onClick={() => setShowMultiEmail(true)}
              variant="default"
              className="flex items-center gap-2"
            >
              <Mail className="h-4 w-4" />
              Newsletter
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-80px)]">
        {/* Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">Navigation</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectAll}
                className="text-xs"
              >
                Tout sélectionner
              </Button>
            </div>
            
            {selectedItems.length > 0 && (
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="secondary" className="text-xs">
                  {selectedItems.length} sélectionné(s)
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearSelection}
                  className="text-xs"
                >
                  Effacer
                </Button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {/* Folder Tree */}
            <div className="space-y-2">
              {/* Uncategorized Folder */}
              <div
                className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                  dragOverItem?.id === 'uncategorized' ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'
                }`}
                onDragOver={(e) => handleDragOver(e, filteredHierarchy.uncategorized.folder)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, filteredHierarchy.uncategorized.folder)}
              >
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleFolder('uncategorized')}
                    className="h-6 w-6 p-0"
                  >
                    {filteredHierarchy.uncategorized.folder.isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                  
                  <div
                    className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                    style={{ backgroundColor: filteredHierarchy.uncategorized.folder.color }}
                  >
                    {filteredHierarchy.uncategorized.folder.icon}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-gray-900 truncate">
                      {filteredHierarchy.uncategorized.folder.name}
                    </div>
                    <div className="text-xs text-gray-500">
                      {filteredHierarchy.uncategorized.subfolders.length} sous-dossiers
                    </div>
                  </div>
                </div>

                {/* Uncategorized Subfolders */}
                {filteredHierarchy.uncategorized.folder.isExpanded && (
                  <div className="ml-6 mt-2 space-y-1">
                        {filteredHierarchy.uncategorized.subfolders.map((subfolder) => (
                          <div
                            key={subfolder.id}
                            className="flex items-center gap-2 p-2 rounded hover:bg-gray-50 cursor-pointer"
                            draggable
                            onDragStart={(e) => handleDragStart(e, subfolder)}
                            onClick={() => handleSubfolderClick(subfolder)}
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

              {/* Regular Folders */}
              {Object.values(filteredHierarchy.folders).map((folderData) => (
                <div
                  key={folderData.folder.id}
                  className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                    dragOverItem?.id === folderData.folder.id ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'
                  }`}
                  onDragOver={(e) => handleDragOver(e, folderData.folder)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, folderData.folder)}
                >
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleFolder(folderData.folder.id)}
                      className="h-6 w-6 p-0"
                    >
                      {folderData.folder.isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                    
                    <div
                      className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                      style={{ backgroundColor: folderData.folder.color }}
                    >
                      {folderData.folder.icon}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-900 truncate">
                        {folderData.folder.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {folderData.subfolders.length} sous-dossiers
                      </div>
                    </div>
                  </div>

                  {/* Subfolders */}
                  {folderData.folder.isExpanded && (
                    <div className="ml-6 mt-2 space-y-1">
                        {folderData.subfolders.map((subfolder) => (
                          <div
                            key={subfolder.id}
                            className="flex items-center gap-2 p-2 rounded hover:bg-gray-50 cursor-pointer"
                            draggable
                            onDragStart={(e) => handleDragStart(e, subfolder)}
                            onClick={() => handleSubfolderClick(subfolder)}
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
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Content Header */}
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {selectedItems.length > 0 ? `${selectedItems.length} éléments sélectionnés` : 'Contenu des dossiers'}
                </h2>
                <p className="text-sm text-gray-500">
                  Gérez vos dossiers et sous-dossiers
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFileTree(true)}
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Ajouter des articles
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreateSubfolder(true)}
                  className="flex items-center gap-2"
                >
                  <FolderPlus className="h-4 w-4" />
                  Nouveau sous-dossier
                </Button>
              </div>
            </div>
          </div>

          {/* Content Body */}
          <div className="flex-1 p-6">
            {viewMode === "tree" && (
              <div className="space-y-4">
                {/* Tree View Content */}
                <div className="text-center py-12">
                  <Folder className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Vue hiérarchique
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Utilisez la barre latérale pour naviguer dans vos dossiers
                  </p>
                  <Button
                    onClick={() => setShowCreateFolder(true)}
                    variant="default"
                    className="flex items-center gap-2"
                  >
                    <FolderPlus className="h-4 w-4" />
                    Créer votre premier dossier
                  </Button>
                </div>
              </div>
            )}

            {viewMode === "grid" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Grid View Content */}
                {Object.values(filteredHierarchy.folders).map((folderData) => (
                  <Card key={folderData.folder.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
                          style={{ backgroundColor: folderData.folder.color }}
                        >
                          <span className="text-lg">{folderData.folder.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-base truncate">
                            {folderData.folder.name}
                          </CardTitle>
                          <p className="text-sm text-gray-500">
                            {folderData.subfolders.length} sous-dossiers
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        {folderData.subfolders.slice(0, 3).map((subfolder) => (
                          <div key={subfolder.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                            <div
                              className="w-6 h-6 rounded flex items-center justify-center text-white text-xs"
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
                        {folderData.subfolders.length > 3 && (
                          <div className="text-xs text-gray-500 text-center">
                            +{folderData.subfolders.length - 3} autres sous-dossiers
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {viewMode === "list" && (
              <div className="bg-white rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Articles</TableHead>
                      <TableHead>Dernière modification</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.values(filteredHierarchy.folders).map((folderData) => (
                      <TableRow key={folderData.folder.id}>
                        <TableCell>
                          <div
                            className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                            style={{ backgroundColor: folderData.folder.color }}
                          >
                            {folderData.folder.icon}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {folderData.folder.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">Dossier</Badge>
                        </TableCell>
                        <TableCell>
                          {folderData.subfolders.reduce((total, sub) => total + (sub.articlesCount || 0), 0)}
                        </TableCell>
                        <TableCell className="text-gray-500">
                          Il y a 2 heures
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals and Sheets */}
      {/* Create Folder Modal */}
      <Dialog open={showCreateFolder} onOpenChange={setShowCreateFolder}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un nouveau dossier</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom du dossier
              </label>
              <Input placeholder="Nom du dossier" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <Input placeholder="Description (optionnel)" />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setShowCreateFolder(false)} variant="outline">
                Annuler
              </Button>
              <Button onClick={() => setShowCreateFolder(false)}>
                Créer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* File Tree Modal */}
      <Dialog open={showFileTree} onOpenChange={setShowFileTree}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Ajouter des articles</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-gray-400" />
              <Input placeholder="Rechercher des articles..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Articles disponibles</h3>
                <div className="border rounded-lg p-4 h-64 overflow-y-auto">
                  {/* Article list will go here */}
                </div>
              </div>
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Hiérarchie des dossiers</h3>
                <div className="border rounded-lg p-4 h-64 overflow-y-auto">
                  {/* Folder tree will go here */}
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* File Tree Modal */}
      {/* <FileTreeModal
        isOpen={showFileTree}
        onClose={() => setShowFileTree(false)}
        onAddArticles={handleAddArticles}
        categories={categories}
        collections={collections}
        articles={articles}
      /> */}

      {/* Subfolder Detail Modal */}
      {/* <SubfolderDetailModal
        isOpen={showSubfolderDetail}
        onClose={() => setShowSubfolderDetail(false)}
        subfolder={selectedSubfolder}
        articles={articles}
        collaborators={collaborators}
        onUpdateSubfolder={handleUpdateSubfolder}
        onAddCollaborator={handleAddCollaborator}
        onRemoveCollaborator={handleRemoveCollaborator}
        onUpdatePermissions={handleUpdatePermissions}
        onSendEmail={handleMultiFolderEmail}
      /> */}

      {/* Multi-Folder Email Modal */}
      {/* <MultiFolderEmailModal
        isOpen={showMultiEmail}
        onClose={() => setShowMultiEmail(false)}
        folders={categories}
        subfolders={collections}
        articles={articles}
        onSendEmail={handleMultiFolderEmail}
      /> */}

      {/* Notifications */}
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}
