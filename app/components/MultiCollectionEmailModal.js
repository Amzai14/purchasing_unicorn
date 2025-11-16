'use client';

import { useState, useEffect, useMemo } from 'react';
import { Dialog } from '@headlessui/react';
import { X, Mail, Eye, Send, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { useNotification } from './Notification';
import emailService from '../services/emailService';

const MultiCollectionEmailModal = ({ 
  isOpen, 
  onClose, 
  collections = [],
  onSendTest, 
  onSendNewsletter,
  isSending = false,
  sendStatus = null 
}) => {
  const [recipients, setRecipients] = useState('');
  const [subject, setSubject] = useState('');
  const [introMessage, setIntroMessage] = useState('');
  const [selectedCollections, setSelectedCollections] = useState([]);
  const [selectedArticles, setSelectedArticles] = useState({});
  const [previewMode, setPreviewMode] = useState(false);
  const [errors, setErrors] = useState({});
  const [isValidating, setIsValidating] = useState(false);
  const { showError, showSuccess } = useNotification();

  // Initialize selected collections when modal opens
  useEffect(() => {
    if (isOpen && collections.length > 0) {
      setSelectedCollections(collections.map(c => c._id));
      setSubject(`Veille du ${new Date().toLocaleDateString('fr-FR')}`);
      setErrors({});
    }
  }, [isOpen, collections]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setRecipients('');
      setSubject('');
      setIntroMessage('');
      setSelectedCollections([]);
      setSelectedArticles({});
      setErrors({});
      setPreviewMode(false);
    }
  }, [isOpen]);

  const recipientCount = useMemo(() => {
    if (!recipients.trim()) return 0;
    return recipients.split(/[,\n]/).filter(email => email.trim()).length;
  }, [recipients]);

  const selectedCollectionsData = useMemo(() => {
    return collections.filter(c => selectedCollections.includes(c._id));
  }, [collections, selectedCollections]);

  const allSelectedArticles = useMemo(() => {
    const articles = {};
    selectedCollectionsData.forEach(collection => {
      articles[collection._id] = selectedArticles[collection._id] || [];
    });
    return articles;
  }, [selectedCollectionsData, selectedArticles]);

  const handleCollectionToggle = (collectionId) => {
    setSelectedCollections(prev => 
      prev.includes(collectionId) 
        ? prev.filter(id => id !== collectionId)
        : [...prev, collectionId]
    );
  };

  const handleArticleToggle = (collectionId, articleId) => {
    setSelectedArticles(prev => {
      const collectionArticles = prev[collectionId] || [];
      const isSelected = collectionArticles.includes(articleId);
      
      return {
        ...prev,
        [collectionId]: isSelected 
          ? collectionArticles.filter(id => id !== articleId)
          : [...collectionArticles, articleId]
      };
    });
  };

  const handleSelectAllArticles = (collectionId) => {
    const collection = collections.find(c => c._id === collectionId);
    if (!collection) return;

    setSelectedArticles(prev => ({
      ...prev,
      [collectionId]: collection.articles?.map(article => article.articleId) || []
    }));
  };

  const handleDeselectAllArticles = (collectionId) => {
    setSelectedArticles(prev => ({
      ...prev,
      [collectionId]: []
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!recipients.trim()) {
      newErrors.recipients = 'Destinataires requis';
    } else if (recipientCount === 0) {
      newErrors.recipients = 'Au moins un email valide requis';
    }

    if (!subject.trim()) {
      newErrors.subject = 'Sujet requis';
    }

    if (selectedCollections.length === 0) {
      newErrors.collections = 'Au moins une collection doit être sélectionnée';
    }

    // Check if at least one collection has articles selected
    const hasSelectedArticles = Object.values(allSelectedArticles).some(articles => articles.length > 0);
    if (!hasSelectedArticles) {
      newErrors.articles = 'Au moins un article doit être sélectionné';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleTestSend = async () => {
    if (!validateForm()) return;

    setIsValidating(true);
    try {
      const result = await emailService.sendMultipleCollectionsEmail({
        collectionIds: selectedCollections,
        recipients: ['test@example.com'],
        subject,
        introMessage,
        senderEmail: 'test@achatnews.com',
        isTest: true
      });

      showSuccess('Email de test envoyé avec succès');
      if (onSendTest) onSendTest(result);
    } catch (error) {
      console.error('Error sending test email:', error);
      showError('Erreur lors de l\'envoi de l\'email de test');
    } finally {
      setIsValidating(false);
    }
  };

  const handleSendNewsletter = async () => {
    if (!validateForm()) return;

    setIsValidating(true);
    try {
      const recipientList = recipients.split(/[,\n]/).map(email => email.trim()).filter(Boolean);
      
      const result = await emailService.sendMultipleCollectionsEmail({
        collectionIds: selectedCollections,
        recipients: recipientList,
        subject,
        introMessage,
        senderEmail: 'noreply@achatnews.com',
        isTest: false
      });

      showSuccess('Newsletter envoyée avec succès');
      if (onSendNewsletter) onSendNewsletter(result);
      onClose();
    } catch (error) {
      console.error('Error sending newsletter:', error);
      showError('Erreur lors de l\'envoi de la newsletter');
    } finally {
      setIsValidating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
      
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="w-full max-w-6xl bg-white rounded-lg shadow-xl">
          <div className="flex items-center justify-between p-6 border-b">
            <Dialog.Title className="text-xl font-semibold">
              Envoyer une newsletter multi-collections
            </Dialog.Title>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="flex h-[calc(90vh-120px)]">
            {/* Left Panel - Configuration */}
            <Card className="w-1/2 h-full space-y-4 border-r border-gray-200 overflow-y-auto">
              {/* Recipients */}
              <div className="p-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Destinataires * ({recipientCount})
                </label>
                <textarea
                  value={recipients}
                  onChange={(e) => setRecipients(e.target.value)}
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
              </div>

              {/* Subject */}
              <div className="p-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sujet *
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Sujet de la newsletter"
                  className={`w-full p-3 border rounded-lg ${
                    errors.subject ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'
                  } focus:ring-1 focus:ring-blue-500`}
                />
                {errors.subject && (
                  <p className="mt-1 text-sm text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.subject}
                  </p>
                )}
              </div>

              {/* Intro Message */}
              <div className="p-4">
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

              {/* Collections Selection */}
              <div className="p-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Collections à inclure ({selectedCollections.length}/{collections.length})
                </label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {collections.map((collection) => (
                    <label key={collection._id} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedCollections.includes(collection._id)}
                        onChange={() => handleCollectionToggle(collection._id)}
                        className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{collection.icon}</span>
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {collection.name}
                          </p>
                        </div>
                        <p className="text-xs text-gray-500">
                          {collection.articles?.length || 0} article(s)
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
                {errors.collections && (
                  <p className="mt-1 text-sm text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.collections}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="p-4 flex space-x-3">
                <Button
                  onClick={handleTestSend}
                  variant="secondary"
                  className="flex-1"
                  disabled={isSending || isValidating}
                >
                  {isValidating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Eye className="h-4 w-4 mr-2" />
                  )}
                  {isValidating ? 'Envoi...' : 'Test d\'envoi'}
                </Button>
                <Button
                  onClick={handleSendNewsletter}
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
                <div className={`p-4 mx-4 rounded-lg flex items-center ${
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
            </Card>

            {/* Right Panel - Preview */}
            <Card className="w-1/2 h-full overflow-y-auto">
              <div className="p-6">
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
                        {subject || 'Sujet de la newsletter'}
                      </h1>
                      {introMessage && (
                        <p className="text-gray-600 mb-4">{introMessage}</p>
                      )}
                    </div>

                    <div className="space-y-6">
                      {selectedCollectionsData.map((collection) => (
                        <div key={collection._id}>
                          <h2 
                            className="text-lg font-semibold mb-3 pb-2 border-b-2"
                            style={{ 
                              color: collection.color || '#3b82f6',
                              borderBottomColor: collection.color || '#3b82f6'
                            }}
                          >
                            {collection.icon} {collection.name}
                          </h2>
                          <div className="space-y-3">
                            {collection.articles?.slice(0, 3).map((article, index) => (
                              <div key={article.articleId} className="border-l-4 pl-4" style={{ borderLeftColor: collection.color || '#3b82f6' }}>
                                <h3 className="font-medium text-gray-900 mb-1">
                                  {article.title}
                                </h3>
                                <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                                  {article.description}
                                </p>
                                <div className="flex items-center justify-between text-xs text-gray-500">
                                  <span>{article.sourceName}</span>
                                  <span>{new Date(article.pubDate).toLocaleDateString()}</span>
                                </div>
                              </div>
                            ))}
                            {collection.articles?.length > 3 && (
                              <p className="text-sm text-gray-500">
                                +{collection.articles.length - 3} autres articles...
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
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
              </div>
            </Card>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default MultiCollectionEmailModal;
