'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Folder, Plus, Mail, Share2, Edit, Trash2, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function FolderDetailClient({ folder, subfolders }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateSubfolder, setShowCreateSubfolder] = useState(false);
  const [newSubfolderName, setNewSubfolderName] = useState('');
  const [newSubfolderDescription, setNewSubfolderDescription] = useState('');
  const [newSubfolderColor, setNewSubfolderColor] = useState('#3b82f6');

  const handleBack = () => {
    router.back();
  };

  const handleCreateSubfolder = async () => {
    if (!newSubfolderName.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newSubfolderName,
          description: newSubfolderDescription,
          color: newSubfolderColor,
          category: folder.category?._id,
          parentCollection: folder._id,
          isPublic: false
        }),
      });

      if (response.ok) {
        const newSubfolder = await response.json();
        alert('Sous-dossier créé avec succès!');
        setShowCreateSubfolder(false);
        setNewSubfolderName('');
        setNewSubfolderDescription('');
        setNewSubfolderColor('#3b82f6');
        // Refresh the page to show the new subfolder
        window.location.reload();
      } else {
        alert('Erreur lors de la création du sous-dossier');
      }
    } catch (error) {
      console.error('Error creating subfolder:', error);
      alert('Erreur lors de la création du sous-dossier');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendEmail = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'folder',
          folderId: folder._id,
          articles: folder.articles || []
        }),
      });

      if (response.ok) {
        alert('Email envoyé avec succès!');
      } else {
        alert('Erreur lors de l\'envoi de l\'email');
      }
    } catch (error) {
      console.error('Error sending email:', error);
      alert('Erreur lors de l\'envoi de l\'email');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = () => {
    // TODO: Implement edit functionality
    alert('Fonctionnalité d\'édition à implémenter');
  };

  const handleDelete = async () => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce dossier?')) {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/collections/${folder._id}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          router.push('/folders');
        } else {
          alert('Erreur lors de la suppression');
        }
      } catch (error) {
        console.error('Error deleting folder:', error);
        alert('Erreur lors de la suppression');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleSubfolderClick = (subfolderId) => {
    router.push(`/subfolders/${subfolderId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={handleBack}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour
          </Button>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: folder.color || '#3b82f6' }}
              >
                <Folder className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{folder.name}</h1>
                <p className="text-gray-600 mt-1">{folder.description}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <Badge variant="secondary">
                    {folder.articles?.length || 0} articles
                  </Badge>
                  <Badge variant="outline">
                    {subfolders.length} sous-dossiers
                  </Badge>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleSendEmail}
                disabled={isLoading}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Mail className="h-4 w-4 mr-2" />
                Envoyer par email
              </Button>
              <Button variant="outline" onClick={handleEdit}>
                <Edit className="h-4 w-4 mr-2" />
                Modifier
              </Button>
              <Button variant="outline" onClick={handleDelete} className="text-red-600 hover:text-red-700">
                <Trash2 className="h-4 w-4 mr-2" />
                Supprimer
              </Button>
            </div>
          </div>
        </div>

        {/* Create Subfolder Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Sous-dossiers</h2>
            <Button
              onClick={() => setShowCreateSubfolder(!showCreateSubfolder)}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Créer un sous-dossier
            </Button>
          </div>

          {/* Create Subfolder Form */}
          {showCreateSubfolder && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Créer un nouveau sous-dossier</CardTitle>
                <CardDescription>
                  Créez un sous-dossier dans "{folder.name}"
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="subfolder-name">Nom du sous-dossier</Label>
                    <Input
                      id="subfolder-name"
                      value={newSubfolderName}
                      onChange={(e) => setNewSubfolderName(e.target.value)}
                      placeholder="Nom du sous-dossier"
                    />
                  </div>
                  <div>
                    <Label htmlFor="subfolder-description">Description</Label>
                    <Textarea
                      id="subfolder-description"
                      value={newSubfolderDescription}
                      onChange={(e) => setNewSubfolderDescription(e.target.value)}
                      placeholder="Description du sous-dossier"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="subfolder-color">Couleur</Label>
                    <Input
                      id="subfolder-color"
                      type="color"
                      value={newSubfolderColor}
                      onChange={(e) => setNewSubfolderColor(e.target.value)}
                      className="h-10 w-20"
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button
                      variant="outline"
                      onClick={() => setShowCreateSubfolder(false)}
                    >
                      Annuler
                    </Button>
                    <Button
                      onClick={handleCreateSubfolder}
                      disabled={!newSubfolderName.trim() || isLoading}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {isLoading ? 'Création...' : 'Créer'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Subfolders List */}
          {subfolders.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {subfolders.map((subfolder) => (
                <Card 
                  key={subfolder._id} 
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleSubfolderClick(subfolder._id)}
                >
                  <CardHeader>
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-8 h-8 rounded flex items-center justify-center"
                        style={{ backgroundColor: subfolder.color || '#3b82f6' }}
                      >
                        <FolderOpen className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <CardTitle className="text-lg">{subfolder.name}</CardTitle>
                        <CardDescription>{subfolder.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary">
                        {subfolder.articles?.length || 0} articles
                      </Badge>
                      <span className="text-sm text-gray-500">
                        Créé: {new Date(subfolder.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <FolderOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun sous-dossier</h3>
                <p className="text-gray-600 mb-4">Ce dossier ne contient aucun sous-dossier pour le moment.</p>
                <Button
                  onClick={() => setShowCreateSubfolder(true)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Créer le premier sous-dossier
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Articles */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Articles</h2>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter des articles
            </Button>
          </div>

          {folder.articles && folder.articles.length > 0 ? (
            <div className="grid gap-4">
              {folder.articles.map((article, index) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="text-lg">{article.title}</CardTitle>
                    <CardDescription>
                      {article.description || 'Aucune description disponible'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>Source: {article.sourceName}</span>
                        <span>Ajouté: {new Date(article.addedAt).toLocaleDateString('fr-FR')}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button variant="outline" size="sm">
                          <Share2 className="h-4 w-4 mr-2" />
                          Partager
                        </Button>
                        <Button variant="outline" size="sm">
                          Voir
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Folder className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun article</h3>
                <p className="text-gray-600 mb-4">Ce dossier ne contient aucun article pour le moment.</p>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Ajouter des articles
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
