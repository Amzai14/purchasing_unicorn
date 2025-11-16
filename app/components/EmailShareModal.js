'use client';

import { useState, useEffect, useMemo } from 'react';
import { Dialog } from '@headlessui/react';
import { X, Mail, Eye, Send, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';

const EmailShareModal = ({ 
  isOpen, 
  onClose, 
  collection, 
  articles, 
  onSendTest, 
  onSendNewsletter,
  isSending = false,
  sendStatus = null 
}) => {
  const [recipients, setRecipients] = useState('');
  const [introMessage, setIntroMessage] = useState('');
  const [subject, setSubject] = useState('');
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [errors, setErrors] = useState({});
  const [isValidating, setIsValidating] = useState(false);
  const [notification, setNotification] = useState(null);

  // Debug logging - réduit pour éviter la boucle infinie
  useEffect(() => {}, [isOpen, collection?.name, articles?.length]);

  // Initialiser les articles sélectionnés quand le modal s'ouvre
  useEffect(() => {
    if (isOpen && articles) {
      setSelectedArticles(articles.map(article => article.id || article._id));
      setErrors({});
    }
  }, [isOpen, articles]);

  // Réinitialiser le formulaire quand le modal se ferme
  useEffect(() => {
    if (!isOpen) {
      setRecipients('');
      setIntroMessage('');
      setSubject('');
      setSelectedArticles([]);
      setErrors({});
      setPreviewMode(false);
      setNotification(null);
    }
  }, [isOpen]);

  const handleRecipientsChange = (value) => {
    setRecipients(value);
    if (errors.recipients) {
      setErrors(prev => ({ ...prev, recipients: null }));
    }
  };

  const handleArticleToggle = (articleId) => {
    setSelectedArticles(prev => 
      prev.includes(articleId) 
        ? prev.filter(id => id !== articleId)
        : [...prev, articleId]
    );
    
    if (errors.articles) {
      setErrors(prev => ({ ...prev, articles: null }));
    }
  };

  const validateForm = async () => {
    setIsValidating(true);
    const newErrors = {};
    
    // Validation des destinataires
    if (!recipients.trim()) {
      newErrors.recipients = 'Veuillez saisir au moins un destinataire';
    } else {
      const emails = recipients.split(/[,\n]/).map(email => email.trim()).filter(Boolean);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const invalidEmails = emails.filter(email => !emailRegex.test(email));
      
      if (invalidEmails.length > 0) {
        newErrors.recipients = `Emails invalides: ${invalidEmails.join(', ')}`;
      }
    }

    // Validation des articles
    if (selectedArticles.length === 0) {
      newErrors.articles = 'Veuillez sélectionner au moins un article';
    }
    setErrors(newErrors);
    setIsValidating(false);
    return Object.keys(newErrors).length === 0;
  };

  const showNotification = (type, message, title = '') => {
    setNotification({ type, message, title });
    setTimeout(() => setNotification(null), 5000);
  };

    const handleTestSend = async () => {
    if (!onSendTest) {
      showNotification('error', "Fonction d'envoi de test non disponible");
      return;
    }
    const isValid = await validateForm();
    if (!isValid) {
      showNotification('error', "Veuillez corriger les erreurs avant d'envoyer le test");
      return;
    }
    const selectedArticlesData = articles.filter(a => selectedArticles.includes(a.id || a._id));
    try {
      showNotification('info', "Envoi du test en cours...", "Test d'envoi");
      await onSendTest({
        recipients: recipients.split(/[\,\n]/).map(e => e.trim()).filter(Boolean),
        introMessage,
        articles: selectedArticlesData,
        collection
      });
      showNotification('success', 'Email de test envoye avec succes ! Verifiez votre boite de reception.', 'Test reussi');
    } catch (error) {
      showNotification('error', error.message || "Erreur lors de l'envoi du test", 'Echec du test');
    }
  };

      const handleSendNewsletter = async () => {
    if (!onSendNewsletter) {
      showNotification('error', "Fonction d'envoi de newsletter non disponible");
      return;
    }
    const isValid = await validateForm();
    if (!isValid) {
      showNotification('error', "Veuillez corriger les erreurs avant d'envoyer la newsletter");
      return;
    }
    const selectedArticlesData = articles.filter(a => selectedArticles.includes(a.id || a._id));
    const recipientCount = recipients.split(/[\,\n]/).map(e => e.trim()).filter(Boolean).length;
    if (recipientCount > 50) {
      showNotification('warning', 'Vous allez envoyer a ' + recipientCount + ' destinataires. Assurez-vous que tous les emails sont valides.', 'Nombre eleve de destinataires');
    }
    try {
      showNotification('info', 'Envoi de la newsletter en cours...', 'Envoi en cours');
      await onSendNewsletter({
        recipients: recipients.split(/[\,\n]/).map(e => e.trim()).filter(Boolean),
        introMessage,
        articles: selectedArticlesData,
        collection
      });
      showNotification('success', 'Newsletter envoyee avec succes a ' + recipientCount + ' destinataire(s) !', 'Envoi reussi');
      setTimeout(() => { onClose(); }, 2000);
    } catch (error) {
      showNotification('error', error.message || "Erreur lors de l'envoi de la newsletter", "Echec de l'envoi");
    }
  };

  // Memoize the filtered list to avoid recomputing on every keystroke
  const filteredArticles = useMemo(() => {
    if (!Array.isArray(articles) || selectedArticles.length === 0) return [];
    const sel = new Set(selectedArticles);
    return articles.filter((a) => sel.has(a.id || a._id));
  }, [articles, selectedArticles]);

  // Limit preview rendering for very large selections (improves responsiveness)
  const [previewLimit, setPreviewLimit] = useState(50);
  const limitedPreview = useMemo(() => filteredArticles.slice(0, previewLimit), [filteredArticles, previewLimit]);

  const recipientCount = recipients.split(/[,\n]/).map(email => email.trim()).filter(Boolean).length;

  // Debug: vérifier que les boutons sont bien rendus
  useEffect(() => {
    if (isOpen) {
    }
  }, [isOpen, selectedArticles.length]);

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
      
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="w-full max-w-4xl max-h-[90vh] bg-white rounded-xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[--color-border]">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Mail className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <Dialog.Title className="text-xl font-semibold text-gray-900">
                  Partager la collection
                </Dialog.Title>
                <p className="text-sm text-gray-500">
                  {collection?.name} • {articles?.length || 0} articles
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex h-[calc(90vh-120px)]">
            {/* Left Panel - Configuration */}
            <Card className="w-1/2 h-full space-y-4 border-r border-[--color-border] overflow-y-auto">
              {/* Recipients */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Destinataires * ({recipientCount})
                </label>
                <textarea
                  value={recipients}
                  onChange={(e) => handleRecipientsChange(e.target.value)}
                  placeholder="email1@entreprise.com, email2@entreprise.com"
                  className={`w-full p-3 border rounded-lg resize-none ${
                    errors.recipients ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'
                  } focus:ring-1 focus:ring-blue-500`}
                  rows={3}
                />
                {errors.recipients && (
                  <p className="mt-1 text-sm text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.recipients}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  Séparez les emails par des virgules ou des retours à la ligne
                </p>
                {recipientCount > 50 && (
                  <p className="mt-1 text-xs text-yellow-600 flex items-center">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Nombre élevé de destinataires ({recipientCount})
                  </p>
                )}
              </div>

              {/* Intro Message */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message d'introduction
                </label>
                <textarea
                  value={introMessage}
                  onChange={(e) => setIntroMessage(e.target.value)}
                  placeholder="Bonjour, voici ma veille sur..."
                  className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  rows={4}
                />
              </div>

              {/* Subject Line */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sujet de l'email
                </label>
                <input
                  type="text"
                  value={subject || `${collection?.name} - Veille AchatNews`}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={`${collection?.name} - Veille AchatNews`}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Articles Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Articles à inclure ({selectedArticles.length}/{articles?.length || 0})
                </label>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {articles?.map((article) => (
                    <label key={article.id || article._id} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedArticles.includes(article.id || article._id)}
                        onChange={() => handleArticleToggle(article.id || article._id)}
                        className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {article.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          {article.sourceName || article.source} • {(() => {
                            try {
                              const dateValue = article.pubDate || article.publishedDate;
                              return dateValue ? new Date(dateValue).toLocaleDateString() : 'Date inconnue';
                            } catch (error) {
                              return 'Date inconnue';
                            }
                          })()}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
                {errors.articles && (
                  <p className="mt-1 text-sm text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.articles}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                <Button
                  onClick={() => {
                    handleTestSend();
                  }}
                  variant="secondary"
                  className="flex-1"
                  disabled={isSending || isValidating}
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Eye className="h-4 w-4 mr-2" />
                  )}
                  {isSending ? 'Envoi...' : 'Test d\'envoi'}
                </Button>
                <Button
                  onClick={() => {
                    handleSendNewsletter();
                  }}
                  variant="primary"
                  className="flex-1"
                  disabled={isSending || isValidating}
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  {isSending ? 'Envoi...' : 'Envoyer'}
                </Button>
              </div>

              {/* Status Messages */}
              {sendStatus && (
                <div className={`mt-4 p-3 rounded-lg flex items-center ${
                  sendStatus.type === 'success' 
                    ? 'bg-green-50 text-green-800' 
                    : 'bg-red-50 text-red-800'
                }`}>
                  {sendStatus.type === 'success' ? (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  ) : (
                    <AlertCircle className="h-4 w-4 mr-2" />
                  )}
                  <span className="text-sm">{sendStatus.message}</span>
                </div>
              )}

              {/* Notification locale */}
              {notification && (
                <div className={`mt-4 p-3 rounded-lg flex items-center ${
                  notification.type === 'success' 
                    ? 'bg-green-50 text-green-800' 
                    : notification.type === 'error'
                    ? 'bg-red-50 text-red-800'
                    : notification.type === 'warning'
                    ? 'bg-yellow-50 text-yellow-800'
                    : 'bg-blue-50 text-blue-800'
                }`}>
                  {notification.type === 'success' ? (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  ) : notification.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 mr-2" />
                  ) : (
                    <AlertCircle className="h-4 w-4 mr-2" />
                  )}
                  <div>
                    {notification.title && (
                      <p className="text-sm font-medium">{notification.title}</p>
                    )}
                    <p className="text-sm">{notification.message}</p>
                  </div>
                </div>
              )}
            </Card>

            {/* Right Panel - Preview */}
            <Card className="w-1/2 h-full overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Aperçu de la newsletter</h3>
                <button
                  onClick={() => setPreviewMode(!previewMode)}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  {previewMode ? 'Vue desktop' : 'Vue mobile'}
                </button>
              </div>

              <div className={`bg-white rounded-lg shadow-sm border ${
                previewMode ? 'max-w-sm mx-auto' : ''
              }`}>
                <div className="p-6">
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">A</span>
                    </div>
                    <div className="ml-3">
                      <h2 className="text-lg font-semibold text-gray-900">AchatNews</h2>
                      <p className="text-sm text-gray-500">Veille collaborative</p>
                    </div>
                  </div>

                  <div className="mb-6">
                    <h1 className="text-xl font-semibold text-gray-900 mb-2">
                      {collection?.name}
                    </h1>
                    {introMessage && (
                      <p className="text-gray-600 mb-4">{introMessage}</p>
                    )}
                  </div>

                  <div className="space-y-4">
                    {limitedPreview.map((article, index) => (
                      <div key={article.id || article._id} className="border-l-4 border-blue-500 pl-4">
                        <h3 className="font-medium text-gray-900 mb-1">
                          {article.title}
                        </h3>
                        <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                          {article.description || article.contentSnippet}
                        </p>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>{article.sourceName || article.source}</span>
                          <span>{(() => {
                            try {
                              const dateValue = article.pubDate || article.publishedDate;
                              return dateValue ? new Date(dateValue).toLocaleDateString() : 'Date inconnue';
                            } catch (error) {
                              return 'Date inconnue';
                            }
                          })()}</span>
                        </div>
                      </div>
                    ))}
                    {filteredArticles.length > previewLimit && (
                      <div className="text-center pt-2">
                        <button
                          onClick={() => setPreviewLimit((n) => n + 50)}
                          className="text-sm text-blue-600 hover:underline"
                        >
                          Afficher plus d'articles ({filteredArticles.length - previewLimit} restants)
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 pt-6 border-t border-gray-200">
                    <p className="text-xs text-gray-500 text-center">
                      Newsletter générée par AchatNews • 
                      <a href="#" className="text-blue-600 hover:underline ml-1">
                        Se désabonner
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default EmailShareModal; 












