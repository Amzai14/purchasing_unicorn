"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  Mail, 
  Send, 
  Eye, 
  EyeOff, 
  Plus, 
  Minus, 
  Check, 
  X, 
  Search, 
  Filter, 
  SortAsc, 
  SortDesc, 
  Grid, 
  List, 
  FileText, 
  Users, 
  Settings, 
  Download, 
  Upload, 
  Share, 
  Copy, 
  Edit, 
  Trash2, 
  Star, 
  Archive, 
  Move, 
  MoreVertical,
  Clock,
  Calendar,
  Tag,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

export default function MultiFolderEmailModal({ 
  isOpen, 
  onClose, 
  folders = [], 
  subfolders = [], 
  articles = [],
  onSendEmail 
}) {
  const [selectedFolders, setSelectedFolders] = useState([]);
  const [selectedSubfolders, setSelectedSubfolders] = useState([]);
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [emailData, setEmailData] = useState({
    subject: '',
    recipients: '',
    introMessage: '',
    template: 'default'
  });
  const [activeTab, setActiveTab] = useState("folders"); // folders, articles, preview
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list"); // list, grid
  const [sortBy, setSortBy] = useState("name"); // name, date, articles
  const [sortOrder, setSortOrder] = useState("asc"); // asc, desc
  const [isLoading, setIsLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Build folder hierarchy with articles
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
          isExpanded: true,
          children: []
        },
        subfolders: [],
        articles: []
      },
      folders: {}
    };

    // Process folders (categories)
    folders.forEach(folder => {
      const folderSubfolders = subfolders.filter(subfolder => 
        subfolder.category && (subfolder.category._id === folder._id || subfolder.category === folder._id)
      );
      
      hierarchy.folders[folder._id] = {
        folder: {
          id: folder._id,
          name: folder.name,
          type: 'folder',
          icon: folder.icon,
          color: folder.color,
          description: folder.description,
          isExpanded: true,
          children: folderSubfolders.map(subfolder => ({
            id: subfolder.id,
            name: subfolder.name,
            type: 'subfolder',
            icon: subfolder.icon,
            color: subfolder.color,
            description: subfolder.description,
            articlesCount: subfolder.articlesCount || 0,
            isExpanded: true,
            children: []
          }))
        },
        subfolders: folderSubfolders,
        articles: []
      };
    });

    // Process uncategorized subfolders
    const uncategorizedSubfolders = subfolders.filter(subfolder => !subfolder.category);
    hierarchy.uncategorized.subfolders = uncategorizedSubfolders;
    hierarchy.uncategorized.folder.children = uncategorizedSubfolders.map(subfolder => ({
      id: subfolder.id,
      name: subfolder.name,
      type: 'subfolder',
      icon: subfolder.icon,
      color: subfolder.color,
      description: subfolder.description,
      articlesCount: subfolder.articlesCount || 0,
      isExpanded: true,
      children: []
    }));

    return hierarchy;
  }, [folders, subfolders]);

  // Filter items based on search
  const filteredItems = useMemo(() => {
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

  // Handle folder selection
  const handleSelectFolder = (folder) => {
    setSelectedFolders(prev => {
      if (prev.some(f => f.id === folder.id)) {
        return prev.filter(f => f.id !== folder.id);
      } else {
        return [...prev, folder];
      }
    });
  };

  const handleSelectSubfolder = (subfolder) => {
    setSelectedSubfolders(prev => {
      if (prev.some(s => s.id === subfolder.id)) {
        return prev.filter(s => s.id !== subfolder.id);
      } else {
        return [...prev, subfolder];
      }
    });
  };

  const handleSelectAllFolders = () => {
    const allFolders = [];
    Object.values(filteredItems.folders).forEach(folderData => {
      allFolders.push(folderData.folder);
    });
    allFolders.push(filteredItems.uncategorized.folder);
    setSelectedFolders(allFolders);
  };

  const handleSelectAllSubfolders = () => {
    const allSubfolders = [];
    Object.values(filteredItems.folders).forEach(folderData => {
      allSubfolders.push(...folderData.subfolders);
    });
    allSubfolders.push(...filteredItems.uncategorized.subfolders);
    setSelectedSubfolders(allSubfolders);
  };

  const handleClearSelection = () => {
    setSelectedFolders([]);
    setSelectedSubfolders([]);
    setSelectedArticles([]);
  };

  // Handle email sending
  const handleSendEmail = async () => {
    if (selectedFolders.length === 0 && selectedSubfolders.length === 0) return;
    
    setIsLoading(true);
    try {
      await onSendEmail({
        folders: selectedFolders,
        subfolders: selectedSubfolders,
        articles: selectedArticles,
        emailData
      });
      handleClearSelection();
      onClose();
    } catch (error) {
      console.error('Error sending email:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Generate preview content
  const generatePreviewContent = () => {
    let content = '';
    
    if (emailData.introMessage) {
      content += `<p>${emailData.introMessage}</p>\n\n`;
    }

    // Add folders
    selectedFolders.forEach(folder => {
      content += `<h2 style="color: ${folder.color}; border-bottom: 2px solid ${folder.color}; padding-bottom: 8px; margin-top: 24px;">${folder.icon} ${folder.name}</h2>\n`;
      
      const folderSubfolders = selectedSubfolders.filter(sub => 
        sub.category === folder.id || sub.category?._id === folder.id
      );
      
      folderSubfolders.forEach(subfolder => {
        content += `<h3 style="color: ${subfolder.color}; margin-top: 16px; margin-bottom: 8px;">${subfolder.icon} ${subfolder.name}</h3>\n`;
        content += `<ul>\n`;
        // Add articles here
        content += `</ul>\n\n`;
      });
    });

    // Add uncategorized subfolders
    const uncategorizedSubfolders = selectedSubfolders.filter(sub => !sub.category);
    if (uncategorizedSubfolders.length > 0) {
      content += `<h2 style="color: #6b7280; border-bottom: 2px solid #6b7280; padding-bottom: 8px; margin-top: 24px;">📁 Non catégorisé</h2>\n`;
      
      uncategorizedSubfolders.forEach(subfolder => {
        content += `<h3 style="color: ${subfolder.color}; margin-top: 16px; margin-bottom: 8px;">${subfolder.icon} ${subfolder.name}</h3>\n`;
        content += `<ul>\n`;
        // Add articles here
        content += `</ul>\n\n`;
      });
    }

    return content;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Newsletter multi-dossiers
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="folders" className="flex items-center gap-2">
                <Folder className="h-4 w-4" />
                Dossiers ({selectedFolders.length})
              </TabsTrigger>
              <TabsTrigger value="articles" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Articles ({selectedArticles.length})
              </TabsTrigger>
              <TabsTrigger value="preview" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Aperçu
              </TabsTrigger>
            </TabsList>

            {/* Folders Tab */}
            <TabsContent value="folders" className="flex-1 flex flex-col">
              <div className="flex items-center gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Rechercher des dossiers..."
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

              {/* Selection Actions */}
              <div className="flex items-center gap-2 mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAllFolders}
                  className="text-xs"
                >
                  Sélectionner tous les dossiers
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAllSubfolders}
                  className="text-xs"
                >
                  Sélectionner tous les sous-dossiers
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearSelection}
                  className="text-xs"
                >
                  Effacer la sélection
                </Button>
              </div>

              {/* Folders List */}
              <div className="flex-1 overflow-y-auto border rounded-lg p-4">
                <div className="space-y-4">
                  {/* Uncategorized Folder */}
                  <Card 
                    className={`cursor-pointer transition-colors ${
                      selectedFolders.some(f => f.id === 'uncategorized') ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleSelectFolder(filteredItems.uncategorized.folder)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Checkbox 
                          checked={selectedFolders.some(f => f.id === 'uncategorized')}
                          onChange={() => handleSelectFolder(filteredItems.uncategorized.folder)}
                        />
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                          style={{ backgroundColor: filteredItems.uncategorized.folder.color }}
                        >
                          <span className="text-lg">{filteredItems.uncategorized.folder.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900">
                            {filteredItems.uncategorized.folder.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {filteredItems.uncategorized.subfolders.length} sous-dossiers
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {filteredItems.uncategorized.subfolders.reduce((total, sub) => total + (sub.articlesCount || 0), 0)} articles
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Regular Folders */}
                  {Object.values(filteredItems.folders).map((folderData) => (
                    <Card 
                      key={folderData.folder.id}
                      className={`cursor-pointer transition-colors ${
                        selectedFolders.some(f => f.id === folderData.folder.id) ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                      }`}
                      onClick={() => handleSelectFolder(folderData.folder)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <Checkbox 
                            checked={selectedFolders.some(f => f.id === folderData.folder.id)}
                            onChange={() => handleSelectFolder(folderData.folder)}
                          />
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                            style={{ backgroundColor: folderData.folder.color }}
                          >
                            <span className="text-lg">{folderData.folder.icon}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900">
                              {folderData.folder.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {folderData.subfolders.length} sous-dossiers
                            </div>
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            {folderData.subfolders.reduce((total, sub) => total + (sub.articlesCount || 0), 0)} articles
                          </Badge>
                        </div>

                        {/* Subfolders */}
                        {folderData.subfolders.length > 0 && (
                          <div className="mt-3 ml-11 space-y-2">
                            {folderData.subfolders.map((subfolder) => (
                              <div
                                key={subfolder.id}
                                className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                                  selectedSubfolders.some(s => s.id === subfolder.id) ? 'bg-blue-50 border border-blue-300' : 'hover:bg-gray-50'
                                }`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectSubfolder(subfolder);
                                }}
                              >
                                <Checkbox 
                                  checked={selectedSubfolders.some(s => s.id === subfolder.id)}
                                  onChange={() => handleSelectSubfolder(subfolder)}
                                />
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
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Articles Tab */}
            <TabsContent value="articles" className="flex-1 flex flex-col">
              <div className="text-center py-12">
                <FileText className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Articles sélectionnés
                </h3>
                <p className="text-gray-500 mb-6">
                  Les articles seront automatiquement inclus selon les dossiers sélectionnés
                </p>
                <Badge variant="outline" className="text-sm">
                  {selectedFolders.length + selectedSubfolders.length} éléments sélectionnés
                </Badge>
              </div>
            </TabsContent>

            {/* Preview Tab */}
            <TabsContent value="preview" className="flex-1 flex flex-col">
              <div className="space-y-4">
                {/* Email Configuration */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Configuration de l'email</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sujet
                      </label>
                      <Input
                        placeholder="Sujet de l'email"
                        value={emailData.subject}
                        onChange={(e) => setEmailData(prev => ({ ...prev, subject: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Destinataires
                      </label>
                      <Input
                        placeholder="email1@example.com, email2@example.com"
                        value={emailData.recipients}
                        onChange={(e) => setEmailData(prev => ({ ...prev, recipients: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Message d'introduction
                      </label>
                      <textarea
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                        rows={3}
                        placeholder="Message d'introduction..."
                        value={emailData.introMessage}
                        onChange={(e) => setEmailData(prev => ({ ...prev, introMessage: e.target.value }))}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Preview Content */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Aperçu du contenu</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                      <div dangerouslySetInnerHTML={{ __html: generatePreviewContent() }} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {selectedFolders.length} dossiers
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {selectedSubfolders.length} sous-dossiers
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {selectedArticles.length} articles
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button 
              onClick={handleSendEmail}
              disabled={(selectedFolders.length === 0 && selectedSubfolders.length === 0) || isLoading}
              className="flex items-center gap-2"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Send className="h-4 w-4" />
              )}
              Envoyer l'email
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

