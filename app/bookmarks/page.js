import { Suspense } from 'react';
import { Bookmark, Plus, Star, Tag, Calendar, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function BookmarksPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Bookmarks</h2>
          <p className="text-muted-foreground">
            Vos articles sauvegardés et organisés
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un bookmark
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total bookmarks</CardTitle>
            <Bookmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">247</div>
            <p className="text-xs text-muted-foreground">
              +12 cette semaine
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Favoris</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23</div>
            <p className="text-xs text-muted-foreground">
              Articles étoilés
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tags utilisés</CardTitle>
            <Tag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">15</div>
            <p className="text-xs text-muted-foreground">
              Catégories actives
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taux d'organisation</CardTitle>
            <Badge variant="secondary">85%</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">85%</div>
            <p className="text-xs text-muted-foreground">
              Bookmarks tagués
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <Input placeholder="Rechercher dans les bookmarks..." className="max-w-sm" />
        <Select defaultValue="all">
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filtrer par tag" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les tags</SelectItem>
            <SelectItem value="important">Important</SelectItem>
            <SelectItem value="innovation">Innovation</SelectItem>
            <SelectItem value="regulation">Réglementation</SelectItem>
            <SelectItem value="market">Marché</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="newest">
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Trier par" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Plus récents</SelectItem>
            <SelectItem value="oldest">Plus anciens</SelectItem>
            <SelectItem value="title">Titre A-Z</SelectItem>
            <SelectItem value="starred">Favoris d'abord</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bookmarks List */}
      <div className="space-y-4">
        {[
          {
            title: 'Nouvelles réglementations européennes sur la cybersécurité',
            description: 'Les nouvelles directives NIS2 et DORA impactent directement les achats IT...',
            url: 'https://example.com/article1',
            tags: ['réglementation', 'cybersécurité', 'IT'],
            isStarred: true,
            dateAdded: '2024-01-15',
            source: 'Les Echos'
          },
          {
            title: 'Tendances du marché des logiciels SaaS en 2024',
            description: 'Analyse des évolutions des prix et des fonctionnalités des solutions SaaS...',
            url: 'https://example.com/article2',
            tags: ['SaaS', 'marché', 'prix'],
            isStarred: false,
            dateAdded: '2024-01-14',
            source: 'ZDNet'
          },
          {
            title: 'Impact de l\'IA générative sur les processus d\'achat',
            description: 'Comment l\'intelligence artificielle transforme la sélection de fournisseurs...',
            url: 'https://example.com/article3',
            tags: ['IA', 'innovation', 'processus'],
            isStarred: true,
            dateAdded: '2024-01-13',
            source: 'Harvard Business Review'
          },
          {
            title: 'Développement durable dans les achats indirects',
            description: 'Stratégies pour intégrer la RSE dans les achats non-stratégiques...',
            url: 'https://example.com/article4',
            tags: ['RSE', 'développement durable', 'achats'],
            isStarred: false,
            dateAdded: '2024-01-12',
            source: 'Supply Chain Magazine'
          }
        ].map((bookmark, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-lg font-semibold truncate">{bookmark.title}</h3>
                    {bookmark.isStarred && (
                      <Star className="w-4 h-4 text-yellow-500 fill-current" />
                    )}
                  </div>
                  <p className="text-muted-foreground mb-3 line-clamp-2">{bookmark.description}</p>
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <span className="flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      Ajouté le {new Date(bookmark.dateAdded).toLocaleDateString('fr-FR')}
                    </span>
                    <span>Source: {bookmark.source}</span>
                  </div>
                  <div className="flex items-center space-x-2 mt-3">
                    {bookmark.tags.map((tag, tagIndex) => (
                      <Badge key={tagIndex} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  <Button variant="ghost" size="sm">
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Star className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <div className="text-center text-muted-foreground">
            <Bookmark className="h-8 w-8 mx-auto mb-2" />
            <p>Sélectionnez un bookmark dans la barre latérale pour voir les détails</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
