'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Mail, MousePointer, Eye, Calendar, Users, TrendingUp } from 'lucide-react';

const EmailStats = ({ trackingId, onClose }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    if (trackingId) {
      fetchStats();
    }
  }, [trackingId]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/email/stats/${trackingId}`);
      
      if (!response.ok) {
        throw new Error('Erreur lors de la récupération des statistiques');
      }
      
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const simulateOpen = async (trackingId) => {
    try {
      setSimulating(true);
      const response = await fetch(`/api/email/track?type=open&id=${trackingId}`);
      if (response.ok) {
        // Rafraîchir les stats après simulation
        await fetchStats();
      }
    } catch (error) {
      console.error('Error simulating open:', error);
    } finally {
      setSimulating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Chargement des statistiques...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-6">
        <div className="text-center text-gray-500">
          <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p>Aucune statistique disponible</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-6 max-h-[80vh] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Statistiques de la newsletter</h3>
          <p className="text-sm text-gray-500">
            Envoyée le {formatDate(stats.sentAt)}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Destinataires</p>
              <p className="text-lg font-semibold text-gray-900">{stats.totalRecipients}</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Eye className="h-5 w-5 text-green-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Ouvertures</p>
              <p className="text-lg font-semibold text-gray-900">{stats.opens}</p>
              <p className="text-xs text-gray-500">{stats.openRate}</p>
              {stats.opens === 0 ? (
                <div className="mt-1">
                  <p className="text-xs text-orange-600 mb-1">
                    ⚠️ Les clients email bloquent souvent le tracking
                  </p>
                  <button
                    onClick={() => simulateOpen(trackingId)}
                    disabled={simulating}
                    className="text-xs text-blue-600 hover:text-blue-800 underline disabled:opacity-50"
                  >
                    {simulating ? '⏳ Simulation...' : '🧪 Simuler une ouverture pour test'}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-green-600 mt-1">
                  ✅ Ouvertures détectées directement
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <MousePointer className="h-5 w-5 text-purple-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Clics</p>
              <p className="text-lg font-semibold text-gray-900">{stats.totalClicks}</p>
              <p className="text-xs text-gray-500">{stats.clickRate}</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <TrendingUp className="h-5 w-5 text-orange-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Taux d'engagement</p>
              <p className="text-lg font-semibold text-gray-900">
                {stats.totalClicks > 0 && stats.opens > 0 
                  ? `${((stats.totalClicks / stats.opens) * 100).toFixed(1)}%`
                  : '0%'
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Articles Performance */}
      {stats.emailSend?.articles && stats.emailSend.articles.length > 0 && (
        <div className="mb-6">
          <h4 className="text-md font-semibold text-gray-900 mb-4">Performance par article</h4>
          <div className="space-y-3">
            {stats.emailSend.articles.map((article, index) => {
              const clicks = stats.clicksByArticle[index] || stats.clicksByArticle[`article_${index}`] || 0;
              const clickRate = stats.opens > 0 ? ((clicks / stats.opens) * 100).toFixed(1) : 0;
              
              return (
                <div key={article.id || index} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {article.title || `Article ${index + 1}`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {clicks} clic{clicks > 1 ? 's' : ''} • {clickRate}% de taux de clic
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${Math.min(clickRate, 100)}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-500">{clickRate}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Timeline */}
      {stats.clickDetails && stats.clickDetails.length > 0 && (
        <div>
          <h4 className="text-md font-semibold text-gray-900 mb-4">Activité récente</h4>
          <div className="bg-white border border-gray-200 rounded-lg">
            <div className="max-h-48 overflow-y-auto">
              {stats.clickDetails.slice(0, 10).map((click, index) => (
                <div key={index} className="flex items-center justify-between p-3 border-b border-gray-100 last:border-b-0">
                  <div className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Clic sur article {click.type.replace('article_', '')}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(() => {
                          try {
                            return new Date(click.timestamp).toLocaleString('fr-FR');
                          } catch (error) {
                            return 'Date inconnue';
                          }
                        })()}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">
                    {click.ip !== 'unknown' ? click.ip : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>ID de suivi: {trackingId}</span>
          <span>{stats.isTest ? 'Test' : 'Newsletter'}</span>
        </div>
      </div>
    </div>
  );
};

export default EmailStats; 