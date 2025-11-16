"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import FolderDetailView from "./FolderDetailView";
import SubfolderDetailView from "./SubfolderDetailView";
import { 
  Search, 
  Folder, 
  FolderOpen, 
  FileText, 
  ChevronRight, 
  ChevronDown,
  Plus,
  Check,
  X,
  Filter,
  SortAsc,
  SortDesc,
  Grid,
  List,
  Eye,
  EyeOff,
  Settings,
  Trash2,
  Edit,
  Share2
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Checkbox } from "./ui/checkbox";
import { Separator } from "./ui/separator";
import { Progress } from "./ui/progress";
import { Skeleton } from "./ui/skeleton";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { EnhancedFoldersSidebar } from "./EnhancedFoldersSidebar";

export default function EnhancedFoldersPage({ initialCategories = [], initialCollections = [] }) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [collections, setCollections] = useState(initialCollections);
  const [articles, setArticles] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("overview"); // "overview", "folder", "subfolder"
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [filterBy, setFilterBy] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAddArticlesDialog, setShowAddArticlesDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDescription, setNewFolderDescription] = useState("");
  const [newFolderColor, setNewFolderColor] = useState("#3b82f6");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [selectedSubfolder, setSelectedSubfolder] = useState(null);

  // Fetch data on component mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [categoriesRes, collectionsRes, articlesRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/collections'),
          fetch('/api/articles')
        ]);

        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          setCategories(categoriesData.data || []);
        }

        if (collectionsRes.ok) {
          const collectionsData = await collectionsRes.json();
          setCollections(collectionsData.data || []);
        }

        if (articlesRes.ok) {
          const articlesData = await articlesRes.json();
          setArticles(articlesData.data || []);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Build folder hierarchy
  const folderHierarchy = useMemo(() => {
    const hierarchy = {
      uncategorized: {
        folder: {
          id: 'uncategorized',
          name: 'Non catégorisé',
          type: 'folder',
          icon: '📁',
          color: '#6b7280',
          description: 'Articles sans dossier',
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
            id: collection._id,
            name: collection.name,
            type: 'subfolder',
            icon: collection.icon,
            color: collection.color,
            description: collection.description,
            articlesCount: collection.articlesCount || 0,
            isExpanded: expandedFolders.has(collection._id),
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
      id: collection._id,
      name: collection.name,
      type: 'subfolder',
      icon: collection.icon,
      color: collection.color,
      description: collection.description,
      articlesCount: collection.articlesCount || 0,
      isExpanded: expandedFolders.has(collection._id),
      children: []
    }));

    return hierarchy;
  }, [categories, collections, expandedFolders]);

  // Filter and sort articles
  const filteredArticles = useMemo(() => {
    let filtered = articles;

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(article => 
        article.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.author?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply status filter
    if (filterBy === 'unassigned') {
      filtered = filtered.filter(article => !article.collection);
    } else if (filterBy === 'assigned') {
      filtered = filtered.filter(article => article.collection);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'title':
          aValue = a.title || '';
          bValue = b.title || '';
          break;
        case 'date':
          aValue = new Date(a.publishedAt || a.createdAt || 0);
          bValue = new Date(b.publishedAt || b.createdAt || 0);
          break;
        case 'author':
          aValue = a.author || '';
          bValue = b.author || '';
          break;
        default:
          aValue = a.title || '';
          bValue = b.title || '';
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [articles, searchQuery, filterBy, sortBy, sortOrder]);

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

  // Handle item selection
  const toggleItemSelection = (itemId, type) => {
    const itemKey = `${type}-${itemId}`;
    setSelectedItems(prev => {
      if (prev.includes(itemKey)) {
        return prev.filter(id => id !== itemKey);
      } else {
        return [...prev, itemKey];
      }
    });
  };

  const handleSelectAll = () => {
    const allItems = [
      ...categories.map(cat => `category-${cat._id}`),
      ...collections.map(col => `collection-${col._id}`)
    ];
    setSelectedItems(allItems);
  };

  const handleClearSelection = () => {
    setSelectedItems([]);
  };

  // Handle folder creation
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newFolderName,
          description: newFolderDescription,
          color: newFolderColor,
          category: selectedCategory?._id,
          isPublic: false
        }),
      });

      if (response.ok) {
        const newCollection = await response.json();
        setCollections(prev => [...prev, newCollection.data]);
        setShowCreateDialog(false);
        setNewFolderName('');
        setNewFolderDescription('');
        setNewFolderColor('#3b82f6');
        setSelectedCategory(null);
      }
    } catch (error) {
      console.error('Error creating folder:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle adding articles to folders
  const handleAddArticlesToFolder = async (articleIds, targetFolder, targetSubfolder) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/collections/add-articles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          articleIds,
          collectionId: targetSubfolder?.id || targetFolder.id,
        }),
      });

      if (response.ok) {
        // Refresh collections data
        const collectionsRes = await fetch('/api/collections');
        if (collectionsRes.ok) {
          const collectionsData = await collectionsRes.json();
          setCollections(collectionsData.data || []);
        }
      }
    } catch (error) {
      console.error('Error adding articles to folder:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Navigation handlers
  const handleFolderClick = (folder) => {
    setSelectedFolder(folder);
    setSelectedSubfolder(null);
    setViewMode("folder");
  };

  const handleSubfolderClick = (subfolder) => {
    setSelectedSubfolder(subfolder);
    setViewMode("subfolder");
  };

  const handleBackToOverview = () => {
    setSelectedFolder(null);
    setSelectedSubfolder(null);
    setViewMode("overview");
  };

  const handleBackToFolder = () => {
    setSelectedSubfolder(null);
    setViewMode("folder");
  };

  // Email handlers
  const handleSendEmail = async (emailData) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailData),
      });

      if (response.ok) {
        console.log('Email sent successfully');
      }
    } catch (error) {
      console.error('Error sending email:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Get collections for a category
  const getCollectionsForCategory = (categoryId) => {
    return collections.filter(collection => 
      collection.category && (collection.category._id === categoryId || collection.category === categoryId)
    );
  };

  // Get articles for a collection
  const getArticlesForCollection = (collectionId) => {
    return articles.filter(article => article.collection === collectionId);
  };

  // Tree component for folders
  const FolderTree = ({ category }) => {
    const categoryCollections = getCollectionsForCategory(category._id);
    const isSelected = selectedItems.includes(`category-${category._id}`);
    const isExpanded = expandedFolders.has(category._id);

    return (
      <div className="space-y-1">
        <div
          className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
            isSelected ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
          }`}
          onClick={() => {
            toggleItemSelection(category._id, 'category');
            handleFolderClick(category);
          }}
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              toggleFolder(category._id);
            }}
            className="h-6 w-6 p-0"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </Button>
          
          <div
            className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
            style={{ backgroundColor: category.color || '#3b82f6' }}
          >
            {category.icon || '📁'}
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
        {isExpanded && (
          <div className="ml-6 space-y-1">
            {categoryCollections.map((collection) => (
              <SubfolderTree key={collection._id} collection={collection} />
            ))}
          </div>
        )}
      </div>
    );
  };

  // Tree component for subfolders (collections)
  const SubfolderTree = ({ collection }) => {
    const collectionArticles = getArticlesForCollection(collection._id);
    const isSelected = selectedItems.includes(`collection-${collection._id}`);

    return (
      <div
        className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
          isSelected ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
        }`}
        onClick={() => {
          toggleItemSelection(collection._id, 'collection');
          handleSubfolderClick(collection);
        }}
      >
        <div
          className="w-5 h-5 rounded flex items-center justify-center text-white text-xs"
          style={{ backgroundColor: collection.color || '#3b82f6' }}
        >
          {collection.icon || '📄'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-gray-900 truncate">
            {collection.name}
          </div>
          <div className="text-xs text-gray-500">
            {collectionArticles.length} articles
          </div>
        </div>
      </div>
    );
  };

  // Main content area
  const MainContent = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      );
    }

    // Show subfolder detail view
    if (viewMode === "subfolder" && selectedSubfolder) {
      const subfolderArticles = getArticlesForCollection(selectedSubfolder._id);
      return (
        <SubfolderDetailView
          subfolder={selectedSubfolder}
          articles={subfolderArticles}
          onSendEmail={handleSendEmail}
          onBack={handleBackToFolder}
        />
      );
    }

    // Show folder detail view
    if (viewMode === "folder" && selectedFolder) {
      const folderCollections = getCollectionsForCategory(selectedFolder._id);
      const folderArticles = articles.filter(article => 
        folderCollections.some(collection => collection._id === article.collection)
      );
      return (
        <FolderDetailView
          folder={selectedFolder}
          subfolders={folderCollections}
          articles={folderArticles}
          onSendEmail={handleSendEmail}
          onAddSubfolder={() => setShowCreateDialog(true)}
          onEditFolder={() => {}}
          onDeleteFolder={() => {}}
        />
      );
    }

    // Show overview
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dossiers</h1>
            <p className="text-muted-foreground">
              Organisez vos articles par dossiers et collections
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button onClick={() => setShowAddArticlesDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Ajouter des articles
            </Button>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Nouveau dossier
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total dossiers</CardTitle>
              <Folder className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{collections.length}</div>
              <p className="text-xs text-muted-foreground">
                +2 ce mois
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Articles organisés</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {collections.reduce((sum, c) => sum + (c.articlesCount || 0), 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                +12% ce mois
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dossiers publics</CardTitle>
              <Share2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {collections.filter(c => c.isPublic).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Partagés avec l'équipe
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Taux d'organisation</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">78%</div>
              <p className="text-xs text-muted-foreground">
                Articles classés
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Content */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Magic UI File Tree Sidebar */}
          <div className="lg:col-span-1">
            <EnhancedFoldersSidebar 
              categories={categories}
              collections={collections}
              selectedFolderId={selectedFolder?._id}
              onFolderSelect={(folderId) => {
                const folder = collections.find(c => c._id === folderId);
                if (folder) {
                  setSelectedFolder(folder);
                  setViewMode("folder");
                }
              }}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Articles</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Search and Filters */}
                  <div className="flex items-center space-x-4">
                    <div className="flex-1">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Rechercher des articles..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <Select value={filterBy} onValueChange={setFilterBy}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Filtrer par" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous</SelectItem>
                        <SelectItem value="unassigned">Non assignés</SelectItem>
                        <SelectItem value="assigned">Assignés</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Trier par" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="title">Titre</SelectItem>
                        <SelectItem value="date">Date</SelectItem>
                        <SelectItem value="author">Auteur</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Articles List */}
                  <div className="space-y-2">
                    {filteredArticles.map((article) => (
                      <div
                        key={article._id}
                        className="flex items-center space-x-4 p-3 border rounded-lg hover:bg-gray-50"
                      >
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-gray-900 truncate">
                            {article.title}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {article.author} • {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          {article.collection ? (
                            <Badge variant="secondary" className="text-xs">
                              Assigné
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">
                              Libre
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MainContent />

      {/* Create Folder Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un nouveau dossier</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Nom du dossier</Label>
              <Input
                id="name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Nom du dossier"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={newFolderDescription}
                onChange={(e) => setNewFolderDescription(e.target.value)}
                placeholder="Description du dossier"
              />
            </div>
            <div>
              <Label htmlFor="color">Couleur</Label>
              <Input
                id="color"
                type="color"
                value={newFolderColor}
                onChange={(e) => setNewFolderColor(e.target.value)}
                className="w-20"
              />
            </div>
            <div>
              <Label htmlFor="category">Catégorie (optionnel)</Label>
              <Select value={selectedCategory?._id || "none"} onValueChange={(value) => {
                if (value === "none") {
                  setSelectedCategory(null);
                } else {
                  const category = categories.find(c => c._id === value);
                  setSelectedCategory(category);
                }
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Aucune catégorie</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category._id} value={category._id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Annuler
              </Button>
              <Button onClick={handleCreateFolder} disabled={!newFolderName.trim() || isLoading}>
                {isLoading ? "Création..." : "Créer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Articles Dialog */}
      <Dialog open={showAddArticlesDialog} onOpenChange={setShowAddArticlesDialog}>
        <DialogContent className="max-w-6xl h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Ajouter des articles aux dossiers
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 flex gap-4 overflow-hidden">
            {/* Left Panel - Articles */}
            <div className="flex-1 flex flex-col">
              <div className="flex items-center gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Rechercher des articles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Articles List */}
              <div className="flex-1 overflow-y-auto border rounded-lg">
                <div className="p-4 space-y-2">
                  {filteredArticles.map((article) => (
                    <div
                      key={article._id}
                      className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50"
                    >
                      <Checkbox />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm text-gray-900 truncate">
                          {article.title}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {article.author} • {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant={article.collection ? "secondary" : "outline"} className="text-xs">
                        {article.collection ? "Assigné" : "Libre"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Panel - Folder Tree */}
            <div className="w-80 flex flex-col">
              <div className="mb-4">
                <h3 className="font-medium text-gray-900 mb-2">Hiérarchie des dossiers</h3>
                <p className="text-sm text-gray-500">
                  Sélectionnez un dossier ou sous-dossier pour y ajouter les articles
                </p>
              </div>

              <div className="flex-1 overflow-y-auto border rounded-lg p-4">
                <div className="space-y-2">
                  {/* Uncategorized Folder */}
                  <div className="p-2 rounded-lg border cursor-pointer transition-colors hover:bg-gray-50">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleFolder('uncategorized')}
                        className="h-6 w-6 p-0"
                      >
                        {expandedFolders.has('uncategorized') ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                      
                      <div
                        className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                        style={{ backgroundColor: '#6b7280' }}
                      >
                        📁
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 truncate">
                          Non catégorisé
                        </div>
                        <div className="text-xs text-gray-500">
                          {collections.filter(c => !c.category).length} sous-dossiers
                        </div>
                      </div>
                    </div>

                    {/* Uncategorized Subfolders */}
                    {expandedFolders.has('uncategorized') && (
                      <div className="ml-6 mt-2 space-y-1">
                        {collections.filter(c => !c.category).map((subfolder) => (
                          <div
                            key={subfolder._id}
                            className="flex items-center gap-2 p-2 rounded cursor-pointer transition-colors hover:bg-gray-50"
                          >
                            <div
                              className="w-5 h-5 rounded flex items-center justify-center text-white text-xs"
                              style={{ backgroundColor: subfolder.color || '#3b82f6' }}
                            >
                              {subfolder.icon || '📄'}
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
                  {Object.values(folderHierarchy.folders).map((folderData) => (
                    <div
                      key={folderData.folder.id}
                      className="p-2 rounded-lg border cursor-pointer transition-colors hover:bg-gray-50"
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
                              key={subfolder._id}
                              className="flex items-center gap-2 p-2 rounded cursor-pointer transition-colors hover:bg-gray-50"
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
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setShowCreateDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Créer un nouveau dossier
              </Button>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setShowAddArticlesDialog(false)}>
                Annuler
              </Button>
              <Button 
                onClick={() => setShowAddArticlesDialog(false)}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Ajouter
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}