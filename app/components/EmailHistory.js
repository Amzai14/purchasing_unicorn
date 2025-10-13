'use client';

import { useState, useEffect } from 'react';
import { Mail, Calendar, Users, Eye, MousePointer, TrendingUp, BarChart3 } from 'lucide-react';
import EmailStats from './EmailStats';
import emailService from '../services/emailService';

const EmailHistory = ({ collectionId, onClose }) => {
  const [emailHistory, setEmailHistory] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [showStats, setShowStats] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({});

  useEffect(() => {
    loadEmailHistory();
  }, [collectionId]);

  const loadEmailHistory = async () => {
    try {
      const history = emailService.getEmailHistory();
      const filteredHistory = collectionId 
        ? history.filter(email => email.collectionId === collectionId)
        : history;
      
      const sortedHistory = filteredHistory.sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));
      setEmailHistory(sortedHistory);
      // Performance: do not prefetch stats for every email here.
      // EmailStats component fetches detailed stats on demand when user opens it.
      setStatsData({});
    } catch (error) {
      console.error('Error loading email history:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (type) => {
    return type === 'test' ? 'text-orange-600' : 'text-blue-600';
  };

  const getStatusIcon = (type) => {
    return type === 'test' ? '🧪' : '📧';
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Chargement de l'historique...</span>
        </div>
      </div>
    );
  }

  if (emailHistory.length === 0) {
    return (
      <div className="p-6">
        {/* Header avec bouton de fermeture */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Historique des envois</h3>
            <p className="text-sm text-gray-500">Aucun envoi</p>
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
        
        {/* Contenu vide */}
        <div className="text-center text-gray-500">
          <Mail className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p>Aucun envoi d'email pour cette collection</p>
          <p className="text-sm mt-2">Les newsletters envoyées apparaîtront ici</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Historique des envois</h3>
          <p className="text-sm text-gray-500">
            {emailHistory.length} envoi{emailHistory.length > 1 ? 's' : ''}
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

      {/* Email History List */}
      <div className="space-y-4">
        {emailHistory.map((email) => (
          <div
            key={email.id}
            className="bg-white border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">
                  {getStatusIcon(email.type)}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-medium text-gray-900">
                      {email.type === 'test' ? 'Test d\'envoi' : 'Newsletter'}
                    </h4>
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(email.type)} bg-opacity-10`}>
                      {email.type}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {formatDate(email.sentAt)}
                  </p>
                  {email.recipients && (
                    <p className="text-xs text-gray-400">
                      {email.recipients.length} destinataire{email.recipients.length > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    setSelectedEmail(email);
                    setShowStats(true);
                  }}
                  className="flex items-center px-3 py-1.5 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <BarChart3 className="h-4 w-4 mr-1" />
                  Statistiques
                </button>
              </div>
            </div>

                         {/* Quick Stats */}
             {email.trackingId && (
               <div className="mt-3 pt-3 border-t border-gray-100">
                 <div className="grid grid-cols-4 gap-4 text-xs">
                   <div className="text-center">
                     <div className="flex items-center justify-center mb-1">
                       <Users className="h-3 w-3 text-gray-400 mr-1" />
                     </div>
                     <span className="text-gray-500">Destinataires</span>
                     <p className="font-medium text-gray-900">
                       {email.recipients?.length || 0}
                     </p>
                   </div>
                   <div className="text-center">
                     <div className="flex items-center justify-center mb-1">
                       <Eye className="h-3 w-3 text-green-400 mr-1" />
                     </div>
                     <span className="text-gray-500">Ouvertures</span>
                     <p className="font-medium text-gray-900">
                       <span className="text-green-600">
                         {statsData[email.trackingId]?.opens || 0}
                       </span>
                     </p>
                   </div>
                   <div className="text-center">
                     <div className="flex items-center justify-center mb-1">
                       <MousePointer className="h-3 w-3 text-purple-400 mr-1" />
                     </div>
                     <span className="text-gray-500">Clics</span>
                     <p className="font-medium text-gray-900">
                       <span className="text-purple-600">
                         {statsData[email.trackingId]?.totalClicks || 0}
                       </span>
                     </p>
                   </div>
                   <div className="text-center">
                     <div className="flex items-center justify-center mb-1">
                       <TrendingUp className="h-3 w-3 text-orange-400 mr-1" />
                     </div>
                     <span className="text-gray-500">Engagement</span>
                     <p className="font-medium text-gray-900">
                       <span className="text-orange-600">
                         {email.recipients?.length > 0 
                           ? Math.round(((statsData[email.trackingId]?.opens || 0) / email.recipients.length) * 100)
                           : 0}%
                       </span>
                     </p>
                   </div>
                 </div>
               </div>
             )}
          </div>
        ))}
      </div>

      {/* Stats Modal */}
      {showStats && selectedEmail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl max-h-[90vh] overflow-hidden">
            <EmailStats
              trackingId={selectedEmail.trackingId}
              onClose={() => {
                setShowStats(false);
                setSelectedEmail(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailHistory; 
