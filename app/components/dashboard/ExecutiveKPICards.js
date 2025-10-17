'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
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
  XCircle
} from 'lucide-react';

export default function ExecutiveKPICards({ kpis }) {
  if (!kpis) return null;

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

  const getStatusBgColor = (status) => {
    switch (status) {
      case 'excellent': return 'bg-green-50';
      case 'good': return 'bg-blue-50';
      case 'needs_attention':
      case 'needs_optimization':
      case 'needs_improvement':
      case 'needs_expansion':
      case 'needs_engagement': return 'bg-orange-50';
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

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const kpiCards = [
    {
      title: 'Conformité Fournisseurs',
      value: `${kpis.supplierComplianceRate.rate}%`,
      subtitle: `${kpis.supplierComplianceRate.compliantArticles} articles conformes`,
      icon: Shield,
      status: kpis.supplierComplianceRate.status,
      trend: kpis.supplierComplianceRate.trend,
      description: 'Taux de conformité des fournisseurs surveillés'
    },
    {
      title: 'Économies Estimées',
      value: formatCurrency(kpis.costSavingsMetrics.estimatedSavings),
      subtitle: `ROI: ${kpis.costSavingsMetrics.roi}%`,
      icon: DollarSign,
      status: kpis.costSavingsMetrics.status,
      trend: kpis.costSavingsMetrics.trend,
      description: 'Économies réalisées grâce à l\'intelligence d\'achat'
    },
    {
      title: 'Efficacité Cycle',
      value: `${kpis.cycleTimeMetrics.efficiency}%`,
      subtitle: `${kpis.cycleTimeMetrics.averageProcessingTime}h en moyenne`,
      icon: ClockIcon,
      status: kpis.cycleTimeMetrics.status,
      trend: kpis.cycleTimeMetrics.trend,
      description: 'Efficacité du traitement des informations critiques'
    },
    {
      title: 'Qualité Intelligence',
      value: `${kpis.intelligenceQualityScore.score}%`,
      subtitle: `${kpis.intelligenceQualityScore.highRelevanceArticles} articles pertinents`,
      icon: Target,
      status: kpis.intelligenceQualityScore.status,
      trend: kpis.intelligenceQualityScore.trend,
      description: 'Score de qualité de l\'intelligence d\'achat'
    },
    {
      title: 'ROI Intelligence',
      value: formatCurrency(kpis.roiMetrics.roi),
      subtitle: `${kpis.roiMetrics.engagementRate}% d'engagement`,
      icon: BarChart3,
      status: kpis.roiMetrics.status,
      trend: kpis.roiMetrics.trend,
      description: 'Retour sur investissement de l\'intelligence d\'achat'
    },
    {
      title: 'Diversification Sources',
      value: `${kpis.sourceDiversification.score}%`,
      subtitle: `${kpis.sourceDiversification.uniqueSources} sources uniques`,
      icon: Target,
      status: kpis.sourceDiversification.status,
      trend: kpis.sourceDiversification.trend,
      description: 'Diversification des sources d\'information'
    },
    {
      title: 'Adoption Équipe',
      value: `${kpis.teamAdoptionRate.adoptionRate}%`,
      subtitle: `${kpis.teamAdoptionRate.activeUsers}/${kpis.teamAdoptionRate.totalUsers} utilisateurs actifs`,
      icon: PersonIcon,
      status: kpis.teamAdoptionRate.status,
      trend: kpis.teamAdoptionRate.trend,
      description: 'Taux d\'adoption de l\'équipe'
    },
    {
      title: 'Alertes Risque',
      value: kpis.riskAlerts.criticalAlerts,
      subtitle: `${kpis.riskAlerts.totalAlerts} alertes totales`,
      icon: AlertTriangle,
      status: kpis.riskAlerts.status,
      trend: kpis.riskAlerts.trend,
      description: 'Alertes critiques de risque fournisseur'
    }
  ];

  return (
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
  );
}
