'use client';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { 
  MinusIcon,
  ArrowUpIcon,
  ArrowDownIcon
} from '@radix-ui/react-icons';
import { 
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertTriangle,
  XCircle
} from 'lucide-react';

export default function ExecutiveAnalytics({ kpis }) {
  if (!kpis) return null;

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const getTrendIcon = (trend) => {
    if (!trend) return <MinusIcon className="w-4 h-4 text-gray-400" />;
    
    switch (trend.direction) {
      case 'improving':
        return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'declining':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      default:
        return <MinusIcon className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'excellent':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'good':
        return <CheckCircle className="w-5 h-5 text-blue-600" />;
      case 'critical':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-orange-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-blue-600';
      case 'needs_attention':
      case 'needs_optimization':
      case 'needs_improvement':
      case 'needs_expansion':
      case 'needs_engagement': return 'text-orange-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getRecommendations = () => {
    const recommendations = [];

    if (kpis.feedHealth && kpis.feedHealth.status === 'critical') {
      recommendations.push({
        priority: 'high',
        title: 'Santé des Feeds Critique',
        description: 'Plusieurs sources d\'information ne fonctionnent pas correctement',
        action: 'Vérifier la configuration des feeds et ajouter des sources de secours'
      });
    }

    if (kpis.articleFreshness && kpis.articleFreshness.status === 'critical') {
      recommendations.push({
        priority: 'high',
        title: 'Articles Obsolètes',
        description: 'Trop d\'articles anciens dans le système',
        action: 'Augmenter la fréquence de récupération des articles'
      });
    }

    if (kpis.localStorageUtilization && kpis.localStorageUtilization.status === 'critical') {
      recommendations.push({
        priority: 'high',
        title: 'Stockage Local Sature',
        description: 'Le stockage local approche de sa limite',
        action: 'Nettoyer les anciens articles ou migrer vers une base de données'
      });
    }

    if (kpis.sourceDiversity && kpis.sourceDiversity.status === 'needs_attention') {
      recommendations.push({
        priority: 'medium',
        title: 'Diversifier les Sources',
        description: 'Élargir la couverture des sources d\'information',
        action: 'Ajouter de nouvelles sources spécialisées'
      });
    }

    if (kpis.articleEngagement && kpis.articleEngagement.status === 'needs_attention') {
      recommendations.push({
        priority: 'medium',
        title: 'Améliorer l\'Engagement',
        description: 'Faible taux d\'engagement avec les articles',
        action: 'Améliorer la qualité du contenu et la personnalisation'
      });
    }

    return recommendations;
  };

  const recommendations = getRecommendations();

  return (
    <div className="space-y-6">
      {/* Résumé Exécutif */}
      <Card className="border-gray-200">
        <CardHeader>
          <CardTitle className="text-lg font-light text-gray-900">
            Résumé Exécutif - 30 derniers jours
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-light text-gray-900 mb-2">
                {kpis.feedHealth ? kpis.feedHealth.score : 0}%
              </div>
              <div className="text-sm text-gray-600">Santé des Feeds</div>
              <div className="flex items-center justify-center mt-2">
                {getStatusIcon(kpis.feedHealth?.status)}
                <span className={`text-xs ml-1 ${getStatusColor(kpis.feedHealth?.status)}`}>
                  {kpis.feedHealth?.status || 'unknown'}
                </span>
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-light text-gray-900 mb-2">
                {kpis.articleFreshness ? kpis.articleFreshness.rate : 0}%
              </div>
              <div className="text-sm text-gray-600">Fraîcheur des Articles</div>
              <div className="flex items-center justify-center mt-2">
                {getStatusIcon(kpis.articleFreshness?.status)}
                <span className={`text-xs ml-1 ${getStatusColor(kpis.articleFreshness?.status)}`}>
                  {kpis.articleFreshness?.status || 'unknown'}
                </span>
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-light text-gray-900 mb-2">
                {kpis.sourceDiversity ? kpis.sourceDiversity.index : 0}%
              </div>
              <div className="text-sm text-gray-600">Diversité des Sources</div>
              <div className="flex items-center justify-center mt-2">
                {getStatusIcon(kpis.sourceDiversity?.status)}
                <span className={`text-xs ml-1 ${getStatusColor(kpis.sourceDiversity?.status)}`}>
                  {kpis.sourceDiversity?.status || 'unknown'}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommandations */}
      {recommendations.length > 0 && (
        <Card className="border-gray-200">
          <CardHeader>
            <CardTitle className="text-lg font-light text-gray-900">
              Recommandations Prioritaires
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recommendations.map((rec, index) => (
                <div key={index} className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    rec.priority === 'high' ? 'bg-red-500' : 
                    rec.priority === 'medium' ? 'bg-orange-500' : 'bg-blue-500'
                  }`}></div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{rec.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{rec.description}</p>
                    <p className="text-sm text-blue-600 mt-2 font-medium">{rec.action}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Métriques Détaillées */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-gray-200">
          <CardHeader>
            <CardTitle className="text-lg font-light text-gray-900">
              Performance Intelligence
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Précision Mots-clés</span>
                <span className="text-sm font-medium">{kpis.keywordPrecision ? kpis.keywordPrecision.score : 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full" 
                  style={{ width: `${kpis.keywordPrecision ? kpis.keywordPrecision.score : 0}%` }}
                ></div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Engagement Articles</span>
                <span className="text-sm font-medium">{kpis.articleEngagement ? kpis.articleEngagement.rate : 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-600 h-2 rounded-full" 
                  style={{ width: `${kpis.articleEngagement ? kpis.articleEngagement.rate : 0}%` }}
                ></div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Taux d'Ouverture</span>
                <span className="text-sm font-medium">{kpis.digestOpenRate ? kpis.digestOpenRate.rate : 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-purple-600 h-2 rounded-full" 
                  style={{ width: `${kpis.digestOpenRate ? kpis.digestOpenRate.rate : 0}%` }}
                ></div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardHeader>
            <CardTitle className="text-lg font-light text-gray-900">
              Gestion des Risques
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Efficacité Déduplication</span>
                <span className={`text-sm font-medium ${kpis.deduplicationEfficiency && kpis.deduplicationEfficiency.efficiency > 25 ? 'text-orange-600' : 'text-green-600'}`}>
                  {kpis.deduplicationEfficiency ? kpis.deduplicationEfficiency.efficiency : 0}%
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Utilisation Stockage</span>
                <span className={`text-sm font-medium ${getStatusColor(kpis.localStorageUtilization?.status)}`}>
                  {kpis.localStorageUtilization ? kpis.localStorageUtilization.utilization : 0}%
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Articles Masqués</span>
                <span className="text-sm font-medium">{kpis.keywordPrecision ? kpis.keywordPrecision.hiddenArticles : 0}</span>
              </div>
              
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-600">
                  <strong>Dernière mise à jour:</strong> {(() => {
                    try {
                      return new Date(kpis.calculatedAt).toLocaleString('fr-FR');
                    } catch (error) {
                      return 'Date inconnue';
                    }
                  })()}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  <strong>Période:</strong> {kpis.period}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
