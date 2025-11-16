"use client";
import { useState, useEffect } from 'react';
import { Plus, Folder, FolderOpen, Search, Check, ChevronRight, ChevronDown, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export default function AddToCollectionModal({ article, onAddToCollection }) {
  const [collections, setCollections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCollections, setSelectedCollections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDescription, setNewFolderDescription] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#3b82f6');
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    if (open) {
      fetchCollections();
      fetchCategories();
    }
  }, [open]);

  const fetchCollections = async () => {
    try {
      const response = await fetch('/api/collections');
      if (response.ok) {
        const data = await response.json();
        setCollections(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching collections:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleCollectionToggle = (collectionId) => {
    setSelectedCollections(prev => 
      prev.includes(collectionId) 
        ? prev.filter(id => id !== collectionId)
        : [...prev, collectionId]
    );
  };

  const handleAddToCollections = async () => {
    if (selectedCollections.length === 0) return;

    setLoading(true);
    try {
      const response = await fetch('/api/collections/add-article', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          articleId: article.id,
          collectionIds: selectedCollections
        }),
      });

      if (response.ok) {
        onAddToCollection?.(selectedCollections);
        setOpen(false);
        setSelectedCollections([]);
      }
    } catch (error) {
      console.error('Error adding article to collections:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = (categoryId) => {
    setExpandedCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    setLoading(true);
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
        setSelectedCollections(prev => [...prev, newCollection.data._id]);
        setShowCreateForm(false);
        setNewFolderName('');
        setNewFolderDescription('');
        setSelectedCategory(null);
      }
    } catch (error) {
      console.error('Error creating folder:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCollections = collections.filter(collection =>
    collection.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    collection.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const collectionsByCategory = categories.map(category => ({
    ...category,
    collections: collections.filter(c => c.category?._id === category._id)
  }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Ajouter à un dossier
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ajouter l'article à un dossier</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Article preview */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Article sélectionné</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-start space-x-3">
                {article.image && (
                  <img 
                    src={article.image} 
                    alt={article.title}
                    className="w-16 h-16 object-cover rounded-md"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium line-clamp-2">{article.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {article.description}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher des dossiers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Folder Tree */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Dossiers disponibles</h3>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowCreateForm(!showCreateForm)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Nouveau dossier
              </Button>
            </div>

            {/* Create Folder Form */}
            {showCreateForm && (
              <Card className="border-dashed">
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Créer un nouveau dossier</h4>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setShowCreateForm(false)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid gap-3">
                      <div>
                        <Label htmlFor="folder-name">Nom du dossier</Label>
                        <Input
                          id="folder-name"
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          placeholder="Nom du dossier"
                        />
                      </div>
                      <div>
                        <Label htmlFor="folder-description">Description</Label>
                        <Textarea
                          id="folder-description"
                          value={newFolderDescription}
                          onChange={(e) => setNewFolderDescription(e.target.value)}
                          placeholder="Description du dossier"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="folder-color">Couleur</Label>
                          <Input
                            id="folder-color"
                            type="color"
                            value={newFolderColor}
                            onChange={(e) => setNewFolderColor(e.target.value)}
                            className="h-10"
                          />
                        </div>
                        <div>
                          <Label htmlFor="folder-category">Catégorie</Label>
                          <Select value={selectedCategory?._id || ''} onValueChange={(value) => {
                            const category = categories.find(c => c._id === value);
                            setSelectedCategory(category);
                          }}>
                            <SelectTrigger>
                              <SelectValue placeholder="Sélectionner une catégorie" />
                            </SelectTrigger>
                            <SelectContent>
                              {categories.map((category) => (
                                <SelectItem key={category._id} value={category._id}>
                                  {category.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                          Annuler
                        </Button>
                        <Button onClick={handleCreateFolder} disabled={!newFolderName.trim() || loading}>
                          {loading ? 'Création...' : 'Créer'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Folder Tree */}
            <div className="max-h-64 overflow-y-auto space-y-2">
              {categories.map((category) => {
                const categoryCollections = collections.filter(c => c.category?._id === category._id);
                const isExpanded = expandedCategories.includes(category._id);
                
                return (
                  <div key={category._id}>
                    <div 
                      className="flex items-center justify-between p-2 hover:bg-gray-50 rounded cursor-pointer"
                      onClick={() => toggleCategory(category._id)}
                    >
                      <div className="flex items-center space-x-2">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: category.color || '#3b82f6' }}
                        />
                        <span className="text-sm font-medium">{category.name}</span>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {categoryCollections.length} dossier{categoryCollections.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                    
                    {isExpanded && (
                      <div className="ml-6 space-y-1">
                        {categoryCollections
                          .filter(collection =>
                            collection.name.toLowerCase().includes(searchTerm.toLowerCase())
                          )
                          .map((collection) => (
                            <div 
                              key={collection._id}
                              className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                                selectedCollections.includes(collection._id) 
                                  ? 'bg-blue-50 border border-blue-200' 
                                  : 'hover:bg-gray-50'
                              }`}
                              onClick={() => handleCollectionToggle(collection._id)}
                            >
                              <div className="flex items-center space-x-2">
                                <Folder className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">{collection.name}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant="outline" className="text-xs">
                                  {collection.articlesCount || 0} articles
                                </Badge>
                                {selectedCollections.includes(collection._id) && (
                                  <Check className="h-4 w-4 text-blue-500" />
                                )}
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

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              {selectedCollections.length} dossier{selectedCollections.length !== 1 ? 's' : ''} sélectionné{selectedCollections.length !== 1 ? 's' : ''}
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Annuler
              </Button>
              <Button 
                onClick={handleAddToCollections}
                disabled={selectedCollections.length === 0 || loading}
              >
                {loading ? 'Ajout...' : `Ajouter à ${selectedCollections.length} dossier${selectedCollections.length !== 1 ? 's' : ''}`}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
