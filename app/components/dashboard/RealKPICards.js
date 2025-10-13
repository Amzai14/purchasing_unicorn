'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { 
  MinusIcon,
  CheckCircledIcon,
  ClockIcon,
  ActivityLogIcon,
  Cross2Icon,
  PersonIcon,
  LightningBoltIcon
} from '@radix-ui/react-icons';
import { 
  TrendingUp,
  TrendingDown,
  DollarSign, 
  Target, 
  BarChart3, 
  Shield, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Database,
  Eye,
  Share2,
  Mail
} from 'lucide-react';

export default function RealKPICards({ kpis, basicStats }) {
  if (!kpis) return null;

  const getStatusColor = (status) => {
    switch (status) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-blue-600';
      case 'needs_attention': return 'text-orange-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusBgColor = (status) => {
    switch (status) {
      case 'excellent': return 'bg-green-50';
      case 'good': return 'bg-blue-50';
      case 'needs_attention': return 'bg-orange-50';
      case 'critical': return 'bg-red-50';
      default: return 'bg-gray-50';
    }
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

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const kpiCards = [
    {
      title: 'Feed Health Score',
      value: `${kpis.feedHealth.score}%`,
      subtitle: `${kpis.feedHealth.activeFeeds}/${kpis.feedHealth.totalFeeds} feeds actifs`,
      icon: Shield,
      status: kpis.feedHealth.status,
      trend: kpis.feedHealth.trend,
      description: 'Santé globale des sources d\'information'
    },
    {
      title: 'Article Freshness',
      value: `${kpis.articleFreshness.rate}%`,
      subtitle: `${kpis.articleFreshness.freshArticles}/${kpis.articleFreshness.totalArticles} articles récents`,
      icon: ClockIcon,
      status: kpis.articleFreshness.status,
      trend: kpis.articleFreshness.trend,
      description: 'Articles publiés dans les dernières 24h'
    },
    {
      title: 'Deduplication Efficiency',
      value: `${kpis.deduplicationEfficiency.efficiency}%`,
      subtitle: `${kpis.deduplicationEfficiency.uniqueArticles} articles uniques`,
      icon: Target,
      status: kpis.deduplicationEfficiency.status,
      trend: kpis.deduplicationEfficiency.trend,
      description: 'Efficacité de la déduplication des articles'
    },
    {
      title: 'Keyword Precision',
      value: `${kpis.keywordPrecision.score}%`,
      subtitle: `${kpis.keywordPrecision.feedsWithKeywords}/${kpis.keywordPrecision.totalFeeds} feeds avec filtres`,
      icon: BarChart3,
      status: kpis.keywordPrecision.status,
      trend: kpis.keywordPrecision.trend,
      description: 'Précision du filtrage par mots-clés'
    },
    {
      title: 'Article Engagement',
      value: `${kpis.articleEngagement.rate}%`,
      subtitle: `${kpis.articleEngagement.engagedArticles} articles partagés`,
      icon: Share2,
      status: kpis.articleEngagement.status,
      trend: kpis.articleEngagement.trend,
      description: 'Taux d\'engagement des articles'
    },
    {
      title: 'Digest Open Rate',
      value: `${kpis.digestOpenRate.rate}%`,
      subtitle: `${kpis.digestOpenRate.estimatedOpens} ouvertures estimées`,
      icon: Mail,
      status: kpis.digestOpenRate.status,
      trend: kpis.digestOpenRate.trend,
      description: 'Taux d\'ouverture des newsletters'
    },
    {
      title: 'Source Diversity',
      value: `${kpis.sourceDiversity.index}%`,
      subtitle: `${kpis.sourceDiversity.uniqueSources} sources uniques`,
      icon: ActivityLogIcon,
      status: kpis.sourceDiversity.status,
      trend: kpis.sourceDiversity.trend,
      description: 'Diversité des sources d\'information'
    },
    {
      title: 'Storage Usage',
      value: `${kpis.localStorageUtilization.utilization}%`,
      subtitle: `${kpis.localStorageUtilization.usedMB} MB utilisés`,
      icon: Database,
      status: kpis.localStorageUtilization.status,
      trend: kpis.localStorageUtilization.trend,
      description: 'Utilisation du stockage local'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Basic Stats Row */}
      {basicStats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-gray-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Articles
              </CardTitle>
              <ActivityLogIcon className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {basicStats.totalArticles.toLocaleString()}
              </div>
              <p className="text-xs text-gray-500">
                {basicStats.unreadArticles} non lus
              </p>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Active Feeds
              </CardTitle>
              <CheckCircledIcon className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {basicStats.activeFeeds}
              </div>
              <p className="text-xs text-gray-500">
                sur {basicStats.totalFeeds} total
              </p>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Email Sends
              </CardTitle>
              <Mail className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {basicStats.dailyInsights}
              </div>
              <p className="text-xs text-gray-500">
                newsletters envoyées
              </p>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Last Updated
              </CardTitle>
              <ClockIcon className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {(() => {
                  try {
                    return new Date(basicStats.lastUpdated).toLocaleTimeString('fr-FR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    });
                  } catch (error) {
                    return 'Heure inconnue';
                  }
                })()}
              </div>
              <p className="text-xs text-gray-500">
                {(() => {
                  try {
                    return new Date(basicStats.lastUpdated).toLocaleDateString('fr-FR');
                  } catch (error) {
                    return 'Date inconnue';
                  }
                })()}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main KPI Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card, index) => {
          const IconComponent = card.icon;
          const StatusIcon = getStatusIcon(card.status);
          
          return (
            <Card key={index} className="border-gray-200 hover:border-gray-300 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-light text-gray-600">
                  {card.title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${getStatusBgColor(card.status)}`}>
                  <IconComponent className={`h-4 w-4 ${getStatusColor(card.status)}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-2xl font-light text-gray-900">
                    {card.value}
                  </div>
                  <div className="flex items-center space-x-1">
                    {getTrendIcon(card.trend)}
                    {card.trend && (
                      <span className={`text-xs ${card.trend.direction === 'improving' ? 'text-green-600' : card.trend.direction === 'declining' ? 'text-red-600' : 'text-gray-400'}`}>
                        {card.trend.percentage}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500">
                    {card.subtitle}
                  </p>
                  {StatusIcon}
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  {card.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
