"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  Users, 
  Settings, 
  Share, 
  Mail, 
  Download, 
  Upload, 
  Edit, 
  Trash2, 
  Plus, 
  Search, 
  Filter, 
  SortAsc, 
  SortDesc, 
  Grid, 
  List, 
  Eye, 
  EyeOff, 
  Lock, 
  Unlock, 
  Star, 
  Archive, 
  Move, 
  Copy, 
  MoreVertical,
  UserPlus,
  UserMinus,
  Shield,
  Crown,
  Clock,
  MessageSquare,
  Bell,
  CheckCircle,
  AlertCircle,
  XCircle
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
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

export default function SubfolderDetailModal({ 
  isOpen, 
  onClose, 
  subfolder, 
  articles = [], 
  collaborators = [],
  onUpdateSubfolder,
  onAddCollaborator,
  onRemoveCollaborator,
  onUpdatePermissions,
  onSendEmail
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [viewMode, setViewMode] = useState("list"); // list, grid
  const [sortBy, setSortBy] = useState("title"); // title, date, author
  const [sortOrder, setSortOrder] = useState("asc"); // asc, desc
  const [activeTab, setActiveTab] = useState("articles"); // articles, collaborators, settings
  const [isLoading, setIsLoading] = useState(false);
  const [showAddCollaborator, setShowAddCollaborator] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);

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
  }, [articles, searchQuery, sortBy, sortOrder]);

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

  // Handle collaboration actions
  const handleAddCollaborator = async (email, role) => {
    setIsLoading(true);
    try {
      await onAddCollaborator(email, role);
      setShowAddCollaborator(false);
    } catch (error) {
      console.error('Error adding collaborator:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveCollaborator = async (collaboratorId) => {
    setIsLoading(true);
    try {
      await onRemoveCollaborator(collaboratorId);
    } catch (error) {
      console.error('Error removing collaborator:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePermissions = async (collaboratorId, permissions) => {
    setIsLoading(true);
    try {
      await onUpdatePermissions(collaboratorId, permissions);
    } catch (error) {
      console.error('Error updating permissions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (selectedArticles.length === 0) return;
    
    setIsLoading(true);
    try {
      await onSendEmail(selectedArticles);
      setSelectedArticles([]);
    } catch (error) {
      console.error('Error sending email:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!subfolder) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl h-[90vh]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
              style={{ backgroundColor: subfolder.color }}
            >
              <span className="text-lg">{subfolder.icon}</span>
            </div>
            <div>
              <DialogTitle className="text-xl">{subfolder.name}</DialogTitle>
              <p className="text-sm text-gray-500">{subfolder.description}</p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="articles" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Articles ({articles.length})
              </TabsTrigger>
              <TabsTrigger value="collaborators" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Collaborateurs ({collaborators.length})
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Paramètres
              </TabsTrigger>
            </TabsList>

            {/* Articles Tab */}
            <TabsContent value="articles" className="flex-1 flex flex-col">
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

              {/* Filters and Actions */}
              <div className="flex items-center gap-2 mb-4">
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
                      variant="outline"
                      size="sm"
                      onClick={handleSendEmail}
                      className="flex items-center gap-2"
                    >
                      <Mail className="h-4 w-4" />
                      Envoyer par email
                    </Button>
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
                        <TableHead className="w-12"></TableHead>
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
                            <Badge variant="secondary" className="text-xs">
                              Assigné
                            </Badge>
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
                            <Badge variant="secondary" className="text-xs">
                              Assigné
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
            </TabsContent>

            {/* Collaborators Tab */}
            <TabsContent value="collaborators" className="flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-gray-900">Collaborateurs</h3>
                <Button
                  onClick={() => setShowAddCollaborator(true)}
                  className="flex items-center gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  Ajouter un collaborateur
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="space-y-3">
                  {collaborators.map((collaborator) => (
                    <Card key={collaborator.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={collaborator.avatar} />
                            <AvatarFallback>
                              {collaborator.name?.charAt(0) || collaborator.email?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900">
                              {collaborator.name || collaborator.email}
                            </div>
                            <div className="text-sm text-gray-500">
                              {collaborator.email}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Badge 
                              variant={collaborator.role === 'owner' ? 'default' : 'secondary'}
                              className="text-xs"
                            >
                              {collaborator.role === 'owner' ? (
                                <Crown className="h-3 w-3 mr-1" />
                              ) : collaborator.role === 'admin' ? (
                                <Shield className="h-3 w-3 mr-1" />
                              ) : null}
                              {collaborator.role}
                            </Badge>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowPermissions(true)}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                            
                            {collaborator.role !== 'owner' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveCollaborator(collaborator.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <UserMinus className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings" className="flex-1 flex flex-col">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Informations du sous-dossier</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nom
                      </label>
                      <Input defaultValue={subfolder.name} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                      </label>
                      <Input defaultValue={subfolder.description} />
                    </div>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Couleur
                        </label>
                        <Input 
                          type="color" 
                          defaultValue={subfolder.color}
                          className="h-10"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Icône
                        </label>
                        <Input defaultValue={subfolder.icon} />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Permissions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">Accès public</div>
                        <div className="text-sm text-gray-500">
                          Permettre l'accès sans invitation
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        <Lock className="h-4 w-4 mr-2" />
                        Privé
                      </Button>
                    </div>
                    
                    <Separator />
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">Notifications</div>
                        <div className="text-sm text-gray-500">
                          Recevoir des notifications pour ce sous-dossier
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        <Bell className="h-4 w-4 mr-2" />
                        Activé
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg text-red-600">Zone de danger</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">Archiver le sous-dossier</div>
                        <div className="text-sm text-gray-500">
                          Masquer le sous-dossier sans le supprimer
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="text-orange-600">
                        <Archive className="h-4 w-4 mr-2" />
                        Archiver
                      </Button>
                    </div>
                    
                    <Separator />
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">Supprimer le sous-dossier</div>
                        <div className="text-sm text-gray-500">
                          Cette action est irréversible
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="text-red-600">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Supprimer
                      </Button>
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
            <Badge variant="outline" className="text-xs">
              {articles.length} articles
            </Badge>
            <Badge variant="outline" className="text-xs">
              {collaborators.length} collaborateurs
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Fermer
            </Button>
            <Button onClick={() => onUpdateSubfolder(subfolder)}>
              Sauvegarder
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

