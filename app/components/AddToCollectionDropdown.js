"use client";
import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Folder, Plus, Search, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';

export default function AddToCollectionDropdown({ article, onAddToCollection, onClose }) {
  const [isOpen, setIsOpen] = useState(false);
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
  
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      fetchCollections();
      fetchCategories();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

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

  const handleFolderSelect = (collection) => {
    setSelectedFolder(collection);
  };

  const handleAddToFolder = async () => {
    if (!selectedFolder || !article) {
      return;
    }

    try {
      setLoading(true);
      
      const response = await fetch(`/api/collections/${selectedFolder._id}/articles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ articleId: article._id }),
      });

      if (response.ok) {
        onAddToCollection?.(selectedFolder);
        setIsOpen(false);
        setSelectedFolder(null);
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

  const filteredCollections = collections.filter(collection => 
    collection.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="relative" ref={dropdownRef}>
      <Button 
        variant="outline" 
        size="sm" 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full justify-between"
      >
        <div className="flex items-center">
          <Folder className="w-4 h-4 mr-2" />
          Ajouter à un dossier
        </div>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </Button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          <div className="p-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium">Sélectionner un dossier</h3>
              <Button variant="ghost" size="sm" onClick={() => setIsOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher des dossiers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Collections List */}
            <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
              {filteredCollections.map((collection) => (
                <div
                  key={collection._id}
                  className={`p-2 rounded-md cursor-pointer transition-colors ${
                    selectedFolder?._id === collection._id
                      ? 'bg-blue-100 dark:bg-blue-900'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                  onClick={() => handleFolderSelect(collection)}
                >
                  <div className="flex items-center">
                    <Folder className="w-4 h-4 mr-2 text-muted-foreground" />
                    <span className="text-sm">{collection.name}</span>
                  </div>
                </div>
              ))}
              
              {filteredCollections.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Aucun dossier trouvé
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-2">
              <Button 
                onClick={handleAddToFolder}
                disabled={loading || !selectedFolder}
                size="sm"
                className="flex-1"
              >
                {loading ? 'Ajout...' : 'Ajouter'}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowCreateForm(true)}
                size="sm"
              >
                <Plus className="w-4 h-4 mr-1" />
                Nouveau
              </Button>
            </div>

            {/* Create Folder Form */}
            {showCreateForm && (
              <div className="mt-4 p-4 border-t border-gray-200 dark:border-gray-700">
                <h4 className="text-sm font-medium mb-3">Créer un nouveau dossier</h4>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="folderName" className="text-xs">Nom du dossier</Label>
                    <Input
                      id="folderName"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Ex: Logiciels"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="folderDescription" className="text-xs">Description</Label>
                    <Textarea
                      id="folderDescription"
                      value={newFolderDescription}
                      onChange={(e) => setNewFolderDescription(e.target.value)}
                      placeholder="Description du dossier"
                      className="text-sm"
                      rows={2}
                    />
                  </div>
                  <div>
                    <Label htmlFor="folderCategory" className="text-xs">Catégorie</Label>
                    <select
                      id="folderCategory"
                      value={selectedCategory?._id || ''}
                      onChange={(e) => {
                        const category = categories.find(cat => cat._id === e.target.value);
                        setSelectedCategory(category);
                      }}
                      className="w-full p-2 border rounded-md text-sm"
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
                      className="flex-1"
                    >
                      {loading ? 'Création...' : 'Créer'}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowCreateForm(false)}
                      size="sm"
                    >
                      Annuler
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}









