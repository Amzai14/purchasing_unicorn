'use client';

import { useState } from 'react';
import { 
  ArrowLeft, 
  Mail, 
  Plus, 
  Edit, 
  Trash2, 
  FileText,
  FolderPlus
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';

export default function FolderDetailView({
  folder,
  subfolders = [],
  onSubfolderSelect,
  onCreateSubfolder,
  onUpdateFolder,
  onDeleteFolder,
  onOpenMultiFolderEmail,
  onBack
}) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [subfolderName, setSubfolderName] = useState('');
  const [subfolderDescription, setSubfolderDescription] = useState('');
  const [subfolderColor, setSubfolderColor] = useState('#3B82F6');
  const [subfolderIcon, setSubfolderIcon] = useState('📄');
  const [isCreating, setIsCreating] = useState(false);

  const [editName, setEditName] = useState(folder?.name || '');
  const [editDescription, setEditDescription] = useState(folder?.description || '');
  const [editColor, setEditColor] = useState(folder?.color || '#3B82F6');
  const [editIcon, setEditIcon] = useState(folder?.icon || '📁');
  const [isUpdating, setIsUpdating] = useState(false);

  const handleCreateSubfolder = async () => {
    if (!subfolderName.trim()) return;

    setIsCreating(true);
    try {
      await onCreateSubfolder({
        name: subfolderName.trim(),
        description: subfolderDescription.trim(),
        color: subfolderColor,
        icon: subfolderIcon,
        parentFolderId: folder._id || folder.id
      });
      
      setShowCreateDialog(false);
      setSubfolderName('');
      setSubfolderDescription('');
      setSubfolderColor('#3B82F6');
      setSubfolderIcon('📄');
    } catch (error) {
      console.error('Error creating subfolder:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateFolder = async () => {
    if (!editName.trim()) return;

    setIsUpdating(true);
    try {
      await onUpdateFolder(folder._id || folder.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        color: editColor,
        icon: editIcon
      });
      
      setShowEditDialog(false);
    } catch (error) {
      console.error('Error updating folder:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteFolder = () => {
    onDeleteFolder(folder._id || folder.id);
  };

  const totalArticles = subfolders.reduce((sum, sf) => {
    return sum + (sf.articlesCount || sf.computedArticlesCount || 0);
  }, 0);

  return (
    <div className="h-full bg-white">
      <div className="p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="hover:bg-gray-100"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            
            <div className="flex items-center gap-3">
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm"
                style={{ backgroundColor: folder.color || '#3B82F6' }}
              >
                {folder.icon || '📁'}
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">
                  {folder.name}
                </h1>
                {folder.description && (
                  <p className="text-sm text-gray-600 mt-1">
                    {folder.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEditDialog(true)}
            >
              <Edit className="h-4 w-4 mr-2" />
              Modifier
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleDeleteFolder}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Supprimer
            </Button>

            <Button
              onClick={() => onOpenMultiFolderEmail(folder)}
              disabled={subfolders.length === 0}
            >
              <Mail className="h-4 w-4 mr-2" />
              Envoyer le dossier
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Sous-dossiers
              </CardTitle>
              <FileText className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {subfolders.length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Articles totaux
              </CardTitle>
              <FileText className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {totalArticles}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Statut
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary" className="text-sm">
                {folder.isPublic ? 'Public' : 'Privé'}
              </Badge>
            </CardContent>
          </Card>
        </div>

        {/* Subfolders Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Sous-dossiers
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCreateDialog(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nouveau sous-dossier
            </Button>
          </div>

          {subfolders.length === 0 ? (
            <Card className="border-2 border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <FolderPlus className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Aucun sous-dossier
                </h3>
                <p className="text-sm text-gray-600 mb-4 text-center max-w-sm">
                  Créez des sous-dossiers pour organiser vos articles par thématique
                </p>
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Créer un sous-dossier
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {subfolders.map((subfolder) => {
                const articleCount = subfolder.articlesCount || subfolder.computedArticlesCount || 0;
                
                return (
                  <Card
                    key={subfolder._id || subfolder.id}
                    className="cursor-pointer hover:shadow-lg transition-all duration-200 border-2 hover:border-blue-200 group"
                    onClick={() => onSubfolderSelect(subfolder)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div 
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-xl shadow-sm group-hover:scale-110 transition-transform"
                          style={{ backgroundColor: subfolder.color || '#3B82F6' }}
                        >
                          {subfolder.icon || '📄'}
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {articleCount} articles
                        </Badge>
                      </div>
                      
                      <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                        {subfolder.name}
                      </h3>
                      
                      {subfolder.description && (
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {subfolder.description}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Subfolder Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Créer un sous-dossier</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="subfolder-name">Nom du sous-dossier *</Label>
              <Input
                id="subfolder-name"
                value={subfolderName}
                onChange={(e) => setSubfolderName(e.target.value)}
                placeholder="Ex: Logiciels SaaS"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subfolder-description">Description</Label>
              <Textarea
                id="subfolder-description"
                value={subfolderDescription}
                onChange={(e) => setSubfolderDescription(e.target.value)}
                placeholder="Description du sous-dossier (optionnel)"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="subfolder-icon">Icône</Label>
                <Input
                  id="subfolder-icon"
                  value={subfolderIcon}
                  onChange={(e) => setSubfolderIcon(e.target.value)}
                  placeholder="📄"
                  maxLength={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subfolder-color">Couleur</Label>
                <div className="flex gap-2">
                  <Input
                    id="subfolder-color"
                    type="color"
                    value={subfolderColor}
                    onChange={(e) => setSubfolderColor(e.target.value)}
                    className="w-20 h-10 cursor-pointer"
                  />
                  <Input
                    value={subfolderColor}
                    onChange={(e) => setSubfolderColor(e.target.value)}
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
              onClick={handleCreateSubfolder}
              disabled={!subfolderName.trim() || isCreating}
            >
              {isCreating ? 'Création...' : 'Créer'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Folder Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Modifier le dossier</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nom du dossier *</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nom du dossier"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Description du dossier (optionnel)"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-icon">Icône</Label>
                <Input
                  id="edit-icon"
                  value={editIcon}
                  onChange={(e) => setEditIcon(e.target.value)}
                  placeholder="📁"
                  maxLength={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-color">Couleur</Label>
                <div className="flex gap-2">
                  <Input
                    id="edit-color"
                    type="color"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    className="w-20 h-10 cursor-pointer"
                  />
                  <Input
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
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
              onClick={() => setShowEditDialog(false)}
              disabled={isUpdating}
            >
              Annuler
            </Button>
            <Button
              onClick={handleUpdateFolder}
              disabled={!editName.trim() || isUpdating}
            >
              {isUpdating ? 'Mise à jour...' : 'Mettre à jour'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

