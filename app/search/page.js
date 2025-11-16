import { Suspense } from 'react';
import { Search, Filter, Calendar, Tag, TrendingUp, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function SearchPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Recherche avancée</h2>
          <p className="text-muted-foreground">
            Trouvez précisément les articles qui vous intéressent
          </p>
        </div>
      </div>

      {/* Search Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recherches aujourd'hui</CardTitle>
            <Search className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23</div>
            <p className="text-xs text-muted-foreground">
              +5 depuis hier
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Articles indexés</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12,847</div>
            <p className="text-xs text-muted-foreground">
              Base de données
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Temps de réponse</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0.3s</div>
            <p className="text-xs text-muted-foreground">
              Recherche instantanée
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Précision</CardTitle>
            <Badge variant="secondary">94%</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">94%</div>
            <p className="text-xs text-muted-foreground">
              Résultats pertinents
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search Interface */}
      <Card>
        <CardHeader>
          <CardTitle>Recherche</CardTitle>
          <CardDescription>
            Utilisez les filtres dans la barre latérale pour affiner votre recherche
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <Input 
                  placeholder="Tapez votre recherche..." 
                  className="text-lg"
                />
              </div>
              <Button size="lg">
                <Search className="mr-2 h-4 w-4" />
                Rechercher
              </Button>
            </div>
            
            <div className="flex items-center space-x-4">
              <Select defaultValue="relevance">
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Pertinence</SelectItem>
                  <SelectItem value="date-desc">Plus récent</SelectItem>
                  <SelectItem value="date-asc">Plus ancien</SelectItem>
                  <SelectItem value="title">Titre A-Z</SelectItem>
                </SelectContent>
              </Select>
              
              <Select defaultValue="all">
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les sources</SelectItem>
                  <SelectItem value="rss">Flux RSS</SelectItem>
                  <SelectItem value="google-news">Google News</SelectItem>
                  <SelectItem value="manual">Saisie manuelle</SelectItem>
                </SelectContent>
              </Select>
              
              <Select defaultValue="all">
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Période" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toute période</SelectItem>
                  <SelectItem value="today">Aujourd'hui</SelectItem>
                  <SelectItem value="week">Cette semaine</SelectItem>
                  <SelectItem value="month">Ce mois</SelectItem>
                  <SelectItem value="year">Cette année</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Searches */}
      <Card>
        <CardHeader>
          <CardTitle>Recherches récentes</CardTitle>
          <CardDescription>
            Vos dernières recherches pour un accès rapide
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { query: 'cybersécurité réglementation', results: 23, date: '2024-01-15' },
              { query: 'SaaS pricing trends 2024', results: 15, date: '2024-01-14' },
              { query: 'IA générative achats', results: 8, date: '2024-01-13' },
              { query: 'développement durable supply chain', results: 31, date: '2024-01-12' },
              { query: 'blockchain procurement', results: 12, date: '2024-01-11' }
            ].map((search, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                <div className="flex items-center space-x-3">
                  <Search className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium">{search.query}</div>
                    <div className="text-sm text-muted-foreground">
                      {search.results} résultats • {new Date(search.date).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  Relancer
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Popular Tags */}
      <Card>
        <CardHeader>
          <CardTitle>Tags populaires</CardTitle>
          <CardDescription>
            Explorez les sujets les plus recherchés
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {[
              'cybersécurité', 'réglementation', 'SaaS', 'IA', 'blockchain',
              'développement durable', 'supply chain', 'innovation', 'prix',
              'marché', 'tendances', 'compliance', 'RSE', 'digital'
            ].map((tag, index) => (
              <Badge 
                key={index} 
                variant="outline" 
                className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Search Results Placeholder */}
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <div className="text-center text-muted-foreground">
            <Search className="h-8 w-8 mx-auto mb-2" />
            <p>Utilisez les filtres dans la barre latérale pour commencer votre recherche</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
