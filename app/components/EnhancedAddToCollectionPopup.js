"use client";
import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, X, FileIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { SimpleFileTree } from './ui/simple-file-tree';

export default function EnhancedAddToCollectionPopup({ article, onAddToCollection, onClose }) {
  const [collections, setCollections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDescription, setNewFolderDescription] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#3b82f6');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#3b82f6');

  useEffect(() => {
    fetchCollections();
    fetchCategories();
  }, []);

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

  // Transform data for file tree structure
  const treeElements = useMemo(() => {
    const elements = categories.map(category => ({
      id: category._id,
      name: category.name,
      isSelectable: true,
      children: collections
        .filter(collection => collection.category?._id === category._id)
        .map(collection => ({
          id: collection._id,
          name: collection.name,
          isSelectable: true,
          children: []
        }))
    }));

    return elements;
  }, [categories, collections]);

  const handleFolderSelect = (folderId) => {
    // Find the selected folder
    const findFolder = (elements, id) => {
      for (const element of elements) {
        if (element.id === id) {
          return element;
        }
        if (element.children) {
          const found = findFolder(element.children, id);
          if (found) return found;
        }
      }
      return null;
    };

    const folder = findFolder(treeElements, folderId);
    setSelectedFolder(folder);
  };

  const handleAddToFolder = async () => {
    if (!selectedFolder || !article) {
      return;
    }

    try {
      setLoading(true);
      
      const response = await fetch(`/api/collections/${selectedFolder.id}/articles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ articleId: article._id }),
      });

      if (response.ok) {
        onAddToCollection?.(selectedFolder);
        onClose();
      } else {
        throw new Error('Failed to add article to folder');
      }
    } catch (error) {
      console.error('Error adding article to folder:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;

    try {
      setLoading(true);
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newCategoryName,
          description: newCategoryDescription,
          color: newCategoryColor,
        }),
      });

      if (response.ok) {
        const newCategory = await response.json();
        setCategories(prev => [...prev, newCategory.data]);
        setNewCategoryName('');
        setNewCategoryDescription('');
        setShowCreateCategory(false);
      }
    } catch (error) {
      console.error('Error creating category:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim() || !selectedCategory) return;

    try {
      setLoading(true);
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newFolderName,
          description: newFolderDescription,
          color: newFolderColor,
          category: selectedCategory._id,
        }),
      });

      if (response.ok) {
        const newCollection = await response.json();
        setCollections(prev => [...prev, newCollection.data]);
        setNewFolderName('');
        setNewFolderDescription('');
        setShowCreateForm(false);
        setSelectedCategory(null);
      }
    } catch (error) {
      console.error('Error creating folder:', error);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div 
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] flex flex-col border border-gray-200 dark:border-gray-700"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Ajouter l'article à un dossier</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {article?.title || 'Article sélectionné'}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
          {/* File Tree */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">Structure des dossiers</h4>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setShowCreateCategory(!showCreateCategory)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle catégorie
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setShowCreateForm(!showCreateForm)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nouveau dossier
                </Button>
              </div>
            </div>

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

            {/* File Tree */}
            <div className="border rounded-lg h-64 overflow-auto p-2">
              <SimpleFileTree
                elements={treeElements}
                onFolderSelect={handleFolderSelect}
                selectedFolderId={selectedFolder?.id}
                className="h-full"
              />
            </div>
          </div>

          {/* Details Panel */}
          <div className="space-y-4">
            {selectedFolder && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Dossier sélectionné</CardTitle>
                  <CardDescription>
                    {selectedFolder.name}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={handleAddToFolder}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? 'Ajout en cours...' : 'Ajouter l\'article à ce dossier'}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Create Category Form */}
            {showCreateCategory && (
              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle className="text-base">Nouvelle catégorie</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="categoryName">Nom de la catégorie</Label>
                    <Input
                      id="categoryName"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Ex: IT & Télécoms"
                    />
                  </div>
                  <div>
                    <Label htmlFor="categoryDescription">Description</Label>
                    <Textarea
                      id="categoryDescription"
                      value={newCategoryDescription}
                      onChange={(e) => setNewCategoryDescription(e.target.value)}
                      placeholder="Description de la catégorie"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      onClick={handleCreateCategory}
                      disabled={loading || !newCategoryName.trim()}
                      size="sm"
                    >
                      Créer
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowCreateCategory(false)}
                      size="sm"
                    >
                      Annuler
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Create Folder Form */}
            {showCreateForm && (
              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle className="text-base">Nouveau dossier</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="folderName">Nom du dossier</Label>
                    <Input
                      id="folderName"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Ex: Logiciels"
                    />
                  </div>
                  <div>
                    <Label htmlFor="folderDescription">Description</Label>
                    <Textarea
                      id="folderDescription"
                      value={newFolderDescription}
                      onChange={(e) => setNewFolderDescription(e.target.value)}
                      placeholder="Description du dossier"
                    />
                  </div>
                  <div>
                    <Label htmlFor="folderCategory">Catégorie</Label>
                    <select
                      id="folderCategory"
                      value={selectedCategory?._id || ''}
                      onChange={(e) => {
                        const category = categories.find(cat => cat._id === e.target.value);
                        setSelectedCategory(category);
                      }}
                      className="w-full p-2 border rounded-md"
                    >
                      <option value="">Sélectionner une catégorie</option>
                      {categories.map(category => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      onClick={handleCreateFolder}
                      disabled={loading || !newFolderName.trim() || !selectedCategory}
                      size="sm"
                    >
                      Créer
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowCreateForm(false)}
                      size="sm"
                    >
                      Annuler
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
