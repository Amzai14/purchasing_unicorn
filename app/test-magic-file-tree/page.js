"use client";
import { useState, useEffect } from 'react';
import { SimpleFileTree } from '@/components/ui/simple-file-tree';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function TestMagicFileTreePage() {
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch categories
      const categoriesResponse = await fetch('/api/categories');
      if (categoriesResponse.ok) {
        const categoriesData = await categoriesResponse.json();
        setCategories(categoriesData.data || []);
      }

      // Fetch collections
      const collectionsResponse = await fetch('/api/collections');
      if (collectionsResponse.ok) {
        const collectionsData = await collectionsResponse.json();
        setCollections(collectionsData.data || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Transform data for file tree structure
  const treeElements = categories.map(category => ({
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


  if (loading) {
    return (
      <div className="container mx-auto p-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2">Chargement des dossiers...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Test Magic UI File Tree</h1>
        <p className="text-gray-600">
          Démonstration du composant Magic UI File Tree intégré dans AchatNews
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* File Tree */}
        <Card>
          <CardHeader>
            <CardTitle>Structure des dossiers</CardTitle>
            <CardDescription>
              Naviguez dans la hiérarchie des catégories et dossiers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-96 border rounded-lg overflow-auto p-2">
              <SimpleFileTree
                elements={treeElements}
                onFolderSelect={handleFolderSelect}
                selectedFolderId={selectedFolder?.id}
                className="h-full"
              />
            </div>
          </CardContent>
        </Card>

        {/* Selected Folder Info */}
        <Card>
          <CardHeader>
            <CardTitle>Dossier sélectionné</CardTitle>
            <CardDescription>
              Informations sur le dossier actuellement sélectionné
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedFolder ? (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg">{selectedFolder.name}</h3>
                  <p className="text-sm text-gray-600">ID: {selectedFolder.id}</p>
                </div>
                <div className="space-y-2">
                  <Button 
                    onClick={() => console.log('Add article to:', selectedFolder)}
                    className="w-full"
                  >
                    Ajouter un article
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => console.log('View folder:', selectedFolder)}
                    className="w-full"
                  >
                    Voir le dossier
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                <p>Sélectionnez un dossier pour voir ses détails</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Features Demo */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Fonctionnalités du Magic UI File Tree</CardTitle>
          <CardDescription>
            Liste des fonctionnalités implémentées
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold">✅ Fonctionnalités implémentées</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• Structure hiérarchique des dossiers</li>
                <li>• Expansion/collapse des catégories</li>
                <li>• Sélection des dossiers</li>
                <li>• Bouton de toggle pour tous les éléments</li>
                <li>• Interface responsive</li>
                <li>• Intégration avec les données réelles</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">🎯 Utilisation</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• Popup d'ajout d'articles</li>
                <li>• Sidebar de navigation</li>
                <li>• Navigation hiérarchique</li>
                <li>• Gestion des états</li>
                <li>• Interface utilisateur intuitive</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
