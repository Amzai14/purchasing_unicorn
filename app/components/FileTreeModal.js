"use client";

import { useState, useEffect, useMemo } from "react";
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
  EyeOff
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Checkbox } from "./ui/checkbox";
import { Separator } from "./ui/separator";
import { Progress } from "./ui/progress";
import { Skeleton } from "./ui/skeleton";

export default function FileTreeModal({ 
  isOpen, 
  onClose, 
  onAddArticles, 
  categories = [], 
  collections = [], 
  articles = [] 
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [targetFolder, setTargetFolder] = useState(null);
  const [targetSubfolder, setTargetSubfolder] = useState(null);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [viewMode, setViewMode] = useState("list"); // list, grid
  const [sortBy, setSortBy] = useState("title"); // title, date, author
  const [sortOrder, setSortOrder] = useState("asc"); // asc, desc
  const [filterBy, setFilterBy] = useState("all"); // all, unassigned, assigned
  const [isLoading, setIsLoading] = useState(false);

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

  // Handle article selection
  const handleSelectArticle = (articleId) => {
    setSelectedArticles(prev => {
      if (prev.includes(articleId)) {
        return prev.filter(id => id !== articleId);
      } else {
        return [...prev, articleId];
      }
    });
  };

  const handleSelectAll = () => {
    setSelectedArticles(filteredArticles.map(article => article.id));
  };

  const handleClearSelection = () => {
    setSelectedArticles([]);
  };

  // Handle target selection
  const handleSelectTarget = (folder, subfolder = null) => {
    setTargetFolder(folder);
    setTargetSubfolder(subfolder);
  };

  // Handle adding articles
  const handleAddArticles = async () => {
    if (selectedArticles.length === 0) return;
    if (!targetFolder) return;

    setIsLoading(true);
    try {
      await onAddArticles(selectedArticles, targetFolder, targetSubfolder);
      setSelectedArticles([]);
      setTargetFolder(null);
      setTargetSubfolder(null);
      onClose();
    } catch (error) {
      console.error('Error adding articles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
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
              
              <div className="flex items-center gap-1">
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                >
                  <Grid className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Filters and Sorting */}
            <div className="flex items-center gap-2 mb-4">
              <select
                value={filterBy}
                onChange={(e) => setFilterBy(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">Tous les articles</option>
                <option value="unassigned">Non assignés</option>
                <option value="assigned">Assignés</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm"
              >
                <option value="title">Titre</option>
                <option value="date">Date</option>
                <option value="author">Auteur</option>
              </select>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              >
                {sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
              </Button>

              {selectedArticles.length > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  <Badge variant="secondary" className="text-xs">
                    {selectedArticles.length} sélectionné(s)
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSelectAll}
                    className="text-xs"
                  >
                    Tout sélectionner
                  </Button>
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

            {/* Articles List */}
            <div className="flex-1 overflow-y-auto border rounded-lg">
              {viewMode === "list" ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>Titre</TableHead>
                      <TableHead>Auteur</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredArticles.map((article) => (
                      <TableRow 
                        key={article.id}
                        className={`cursor-pointer hover:bg-gray-50 ${
                          selectedArticles.includes(article.id) ? 'bg-blue-50' : ''
                        }`}
                        onClick={() => handleSelectArticle(article.id)}
                      >
                        <TableCell>
                          <Checkbox 
                            checked={selectedArticles.includes(article.id)}
                            onChange={() => handleSelectArticle(article.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="max-w-xs truncate">
                            {article.title}
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-500">
                          {article.author}
                        </TableCell>
                        <TableCell className="text-gray-500">
                          {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {article.collection ? (
                            <Badge variant="secondary" className="text-xs">
                              Assigné
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">
                              Libre
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredArticles.map((article) => (
                    <Card 
                      key={article.id}
                      className={`cursor-pointer hover:shadow-md transition-shadow ${
                        selectedArticles.includes(article.id) ? 'ring-2 ring-blue-500' : ''
                      }`}
                      onClick={() => handleSelectArticle(article.id)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start gap-3">
                          <Checkbox 
                            checked={selectedArticles.includes(article.id)}
                            onChange={() => handleSelectArticle(article.id)}
                          />
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-sm line-clamp-2">
                              {article.title}
                            </CardTitle>
                            <p className="text-xs text-gray-500 mt-1">
                              {article.author}
                            </p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex items-center justify-between">
                          <Badge 
                            variant={article.collection ? "secondary" : "outline"}
                            className="text-xs"
                          >
                            {article.collection ? "Assigné" : "Libre"}
                          </Badge>
                          <span className="text-xs text-gray-500">
                            {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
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
                <div
                  className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                    targetFolder?.id === 'uncategorized' ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => handleSelectTarget(folderHierarchy.uncategorized.folder)}
                >
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFolder('uncategorized');
                      }}
                      className="h-6 w-6 p-0"
                    >
                      {folderHierarchy.uncategorized.folder.isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                    
                    <div
                      className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                      style={{ backgroundColor: folderHierarchy.uncategorized.folder.color }}
                    >
                      {folderHierarchy.uncategorized.folder.icon}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-900 truncate">
                        {folderHierarchy.uncategorized.folder.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {folderHierarchy.uncategorized.subfolders.length} sous-dossiers
                      </div>
                    </div>
                  </div>

                  {/* Uncategorized Subfolders */}
                  {folderHierarchy.uncategorized.folder.isExpanded && (
                    <div className="ml-6 mt-2 space-y-1">
                      {folderHierarchy.uncategorized.subfolders.map((subfolder) => (
                        <div
                          key={subfolder.id}
                          className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                            targetSubfolder?.id === subfolder.id ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectTarget(folderHierarchy.uncategorized.folder, subfolder);
                          }}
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
                {Object.values(folderHierarchy.folders).map((folderData) => (
                  <div
                    key={folderData.folder.id}
                    className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                      targetFolder?.id === folderData.folder.id ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleSelectTarget(folderData.folder)}
                  >
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFolder(folderData.folder.id);
                        }}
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
                            className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                              targetSubfolder?.id === subfolder.id ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectTarget(folderData.folder, subfolder);
                            }}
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
            {selectedArticles.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                {selectedArticles.length} article(s) sélectionné(s)
              </Badge>
            )}
            {targetFolder && (
              <Badge variant="outline" className="text-xs">
                Destination: {targetFolder.name}
                {targetSubfolder && ` > ${targetSubfolder.name}`}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button 
              onClick={handleAddArticles}
              disabled={selectedArticles.length === 0 || !targetFolder || isLoading}
              className="flex items-center gap-2"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Ajouter {selectedArticles.length > 0 ? `(${selectedArticles.length})` : ''}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

