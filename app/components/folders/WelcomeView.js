'use client';

import { useState } from 'react';
import { FolderOpen, FileText, FolderPlus, TrendingUp } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';

export default function WelcomeView({ stats, onCreateFolder }) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderDescription, setFolderDescription] = useState('');
  const [folderColor, setFolderColor] = useState('#3B82F6');
  const [folderIcon, setFolderIcon] = useState('📁');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateFolder = async () => {
    if (!folderName.trim()) return;

    setIsCreating(true);
    try {
      await onCreateFolder({
        name: folderName.trim(),
        description: folderDescription.trim(),
        color: folderColor,
        icon: folderIcon
      });
      
      setShowCreateDialog(false);
      setFolderName('');
      setFolderDescription('');
      setFolderColor('#3B82F6');
      setFolderIcon('📁');
    } catch (error) {
      console.error('Error creating folder:', error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <div className="max-w-4xl w-full space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 bg-blue-100 rounded-2xl flex items-center justify-center mb-6">
            <FolderOpen className="h-10 w-10 text-blue-600" />
          </div>
          <h1 className="text-4xl font-semibold text-gray-900">Dossiers de Veille</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Organisez vos articles par dossiers et sous-dossiers. Partagez facilement vos veilles avec votre équipe.
          </p>
          <Button 
            size="lg" 
            className="mt-6"
            onClick={() => setShowCreateDialog(true)}
          >
            <FolderPlus className="mr-2 h-5 w-5" />
            Créer un nouveau dossier
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Dossiers
              </CardTitle>
              <FolderOpen className="h-5 w-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {stats.totalFolders}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Dossiers principaux
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Sous-dossiers
              </CardTitle>
              <FileText className="h-5 w-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {stats.totalSubfolders}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Collections organisées
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Articles
              </CardTitle>
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {stats.totalArticles}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Articles organisés
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Start Guide */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg">Démarrage rapide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-blue-600 font-semibold">1</span>
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Créez un dossier</h3>
                <p className="text-sm text-gray-600">
                  Organisez vos veilles par thématique (IT, Marketing, Logistique, etc.)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-green-600 font-semibold">2</span>
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Ajoutez des sous-dossiers</h3>
                <p className="text-sm text-gray-600">
                  Créez des sous-dossiers pour affiner votre organisation
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-purple-600 font-semibold">3</span>
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Partagez par email</h3>
                <p className="text-sm text-gray-600">
                  Envoyez des newsletters professionnelles à votre équipe
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Folder Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Créer un nouveau dossier</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nom du dossier *</Label>
              <Input
                id="name"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Ex: IT & Télécoms"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={folderDescription}
                onChange={(e) => setFolderDescription(e.target.value)}
                placeholder="Description du dossier (optionnel)"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="icon">Icône</Label>
                <Input
                  id="icon"
                  value={folderIcon}
                  onChange={(e) => setFolderIcon(e.target.value)}
                  placeholder="📁"
                  maxLength={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="color">Couleur</Label>
                <div className="flex gap-2">
                  <Input
                    id="color"
                    type="color"
                    value={folderColor}
                    onChange={(e) => setFolderColor(e.target.value)}
                    className="w-20 h-10 cursor-pointer"
                  />
                  <Input
                    value={folderColor}
                    onChange={(e) => setFolderColor(e.target.value)}
                    placeholder="#3B82F6"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
              disabled={isCreating}
            >
              Annuler
            </Button>
            <Button
              onClick={handleCreateFolder}
              disabled={!folderName.trim() || isCreating}
            >
              {isCreating ? 'Création...' : 'Créer le dossier'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

