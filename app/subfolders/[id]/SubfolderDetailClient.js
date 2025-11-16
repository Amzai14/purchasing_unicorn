'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Folder, Plus, Mail, Share2, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function SubfolderDetailClient({ subfolder }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleBack = () => {
    router.back();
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
          type: 'subfolder',
          subfolderId: subfolder._id,
          articles: subfolder.articles || []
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
    if (confirm('Êtes-vous sûr de vouloir supprimer ce sous-dossier?')) {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/subfolders/${subfolder._id}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          router.push('/folders');
        } else {
          alert('Erreur lors de la suppression');
        }
      } catch (error) {
        console.error('Error deleting subfolder:', error);
        alert('Erreur lors de la suppression');
      } finally {
        setIsLoading(false);
      }
    }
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
                style={{ backgroundColor: subfolder.color || '#3b82f6' }}
              >
                <Folder className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{subfolder.name}</h1>
                <p className="text-gray-600 mt-1">{subfolder.description}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <Badge variant="secondary">
                    {subfolder.articles?.length || 0} articles
                  </Badge>
                  {subfolder.parentCollection && (
                    <Badge variant="outline">
                      Sous-dossier de: {subfolder.parentCollection.name}
                    </Badge>
                  )}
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

        {/* Articles */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Articles</h2>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter des articles
            </Button>
          </div>

          {subfolder.articles && subfolder.articles.length > 0 ? (
            <div className="grid gap-4">
              {subfolder.articles.map((article, index) => (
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
                <p className="text-gray-600 mb-4">Ce sous-dossier ne contient aucun article pour le moment.</p>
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
