'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Folder, FolderOpen } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { useNotification } from './Notification';

export default function CollectionCategoryManager({ 
  categories = [], 
  onCategoryCreate, 
  onCategoryUpdate, 
  onCategoryDelete,
  onCategorySelect 
}) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3b82f6',
    icon: '📁'
  });
  const { showError, showSuccess } = useNotification();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showError('Le nom de la catégorie est requis');
      return;
    }

    try {
      if (editingCategory) {
        await onCategoryUpdate(editingCategory._id, formData);
        setEditingCategory(null);
        showSuccess('Catégorie modifiée avec succès');
      } else {
        await onCategoryCreate(formData);
        showSuccess('Catégorie créée avec succès');
      }
      setFormData({ name: '', description: '', color: '#3b82f6', icon: '📁' });
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error saving category:', error);
      showError('Erreur lors de la sauvegarde de la catégorie');
    }
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      color: category.color || '#3b82f6',
      icon: category.icon || '📁'
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (category) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer la catégorie "${category.name}" ?`)) {
      return;
    }

    try {
      await onCategoryDelete(category._id);
      showSuccess('Catégorie supprimée avec succès');
    } catch (error) {
      console.error('Error deleting category:', error);
      showError('Erreur lors de la suppression de la catégorie');
    }
  };

  const handleCancel = () => {
    setShowCreateForm(false);
    setEditingCategory(null);
    setFormData({ name: '', description: '', color: '#3b82f6', icon: '📁' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Catégories</h3>
        <Button
          onClick={() => setShowCreateForm(true)}
          size="sm"
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Nouvelle catégorie
        </Button>
      </div>

      {/* Categories List */}
      <div className="space-y-2">
        {categories.map((category) => (
          <Card key={category._id} className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{category.icon}</span>
                <div>
                  <h4 className="font-medium">{category.name}</h4>
                  <p className="text-sm text-gray-500">
                    {category.collectionsCount || 0} collection(s)
                  </p>
                  {category.description && (
                    <p className="text-xs text-gray-400 mt-1">{category.description}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(category)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(category)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <Card className="p-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Nom de la catégorie *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ex: Veille IT, Achats généraux..."
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={2}
                placeholder="Description optionnelle..."
              />
            </div>

            <div className="flex gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Couleur</label>
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-12 h-10 border rounded cursor-pointer"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Icône</label>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="w-12 h-10 border rounded text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="📁"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                {editingCategory ? 'Modifier' : 'Créer'}
              </Button>
              <Button 
                type="button" 
                variant="secondary"
                onClick={handleCancel}
                className="flex-1"
              >
                Annuler
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
