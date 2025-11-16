'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Mail, Eye, Send, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import emailService from '../../services/emailService';
import { getArticlesInCollection } from '../../services/collectionService';

export default function SingleSubfolderEmailModal({
  isOpen,
  onClose,
  subfolder,
  onSuccess
}) {
  const [recipients, setRecipients] = useState('');
  const [subject, setSubject] = useState('');
  const [introMessage, setIntroMessage] = useState('');
  const [articles, setArticles] = useState([]);
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [errors, setErrors] = useState({});
  const [loadingArticles, setLoadingArticles] = useState(false);

  // Load articles when modal opens
  useEffect(() => {
    if (isOpen && subfolder) {
      setSubject(`Veille ${subfolder.name} - ${new Date().toLocaleDateString('fr-FR')}`);
      setErrors({});
      loadArticles();
    }
  }, [isOpen, subfolder]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setRecipients('');
      setSubject('');
      setIntroMessage('');
      setArticles([]);
      setSelectedArticles([]);
      setErrors({});
    }
  }, [isOpen]);

  const loadArticles = async () => {
    setLoadingArticles(true);
    try {
      const subfolderId = subfolder._id || subfolder.id;
      const loadedArticles = await getArticlesInCollection(subfolderId);
      setArticles(loadedArticles || []);
      setSelectedArticles((loadedArticles || []).map(a => a.id || a._id));
    } catch (error) {
      console.error('Error loading articles:', error);
      setArticles([]);
    } finally {
      setLoadingArticles(false);
    }
  };

  const recipientCount = useMemo(() => {
    if (!recipients.trim()) return 0;
    return recipients.split(/[,\n]/).filter(email => email.trim()).length;
  }, [recipients]);

  const selectedArticlesData = useMemo(() => {
    return articles.filter(a => selectedArticles.includes(a.id || a._id));
  }, [articles, selectedArticles]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!recipients.trim()) {
      newErrors.recipients = 'Au moins un destinataire est requis';
    } else {
      const emailList = recipients.split(/[,\n]/).map(e => e.trim()).filter(Boolean);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const invalidEmails = emailList.filter(email => !emailRegex.test(email));
      if (invalidEmails.length > 0) {
        newErrors.recipients = `Emails invalides: ${invalidEmails.join(', ')}`;
      }
    }

    if (!subject.trim()) {
      newErrors.subject = 'Le sujet est requis';
    }

    if (selectedArticles.length === 0) {
      newErrors.articles = 'Sélectionnez au moins un article';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleToggleArticle = (articleId) => {
    setSelectedArticles(prev => {
      if (prev.includes(articleId)) {
        return prev.filter(id => id !== articleId);
      } else {
        return [...prev, articleId];
      }
    });
  };

  const handleSelectAll = () => {
    setSelectedArticles(articles.map(a => a.id || a._id));
  };

  const handleDeselectAll = () => {
    setSelectedArticles([]);
  };

  const handleTestSend = async () => {
    if (!validateForm()) return;

    setIsSending(true);
    try {
      const recipientList = recipients.split(/[,\n]/).map(email => email.trim()).filter(Boolean);
      const testRecipient = [recipientList[0]];

      await emailService.sendTestEmail({
        collectionId: subfolder._id || subfolder.id,
        recipients: testRecipient,
        subject: `[TEST] ${subject}`,
        introMessage,
        articles: selectedArticlesData
      });

      onSuccess?.();
    } catch (error) {
      console.error('Error sending test email:', error);
      setErrors({ send: error.message || 'Erreur lors de l\'envoi du test' });
    } finally {
      setIsSending(false);
    }
  };

  const handleSendNewsletter = async () => {
    if (!validateForm()) return;

    setIsSending(true);
    try {
      const recipientList = recipients.split(/[,\n]/).map(email => email.trim()).filter(Boolean);

      await emailService.sendNewsletter({
        collectionId: subfolder._id || subfolder.id,
        recipients: recipientList,
        subject,
        introMessage,
        articles: selectedArticlesData
      });

      onSuccess?.();
    } catch (error) {
      console.error('Error sending newsletter:', error);
      setErrors({ send: error.message || 'Erreur lors de l\'envoi de la newsletter' });
    } finally {
      setIsSending(false);
    }
  };

  const generatePreview = () => {
    let preview = '';
    
    if (introMessage) {
      preview += `<div style="margin-bottom: 24px; color: #374151; line-height: 1.6;">${introMessage}</div>`;
    }

    preview += `
      <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 600; color: #111827; border-bottom: 2px solid ${subfolder.color || '#3B82F6'}; padding-bottom: 8px;">
        ${subfolder.icon || '📄'} ${subfolder.name}
      </h2>
    `;

    selectedArticlesData.forEach(article => {
      preview += `
        <div style="margin-bottom: 16px; padding-left: 12px; border-left: 3px solid ${subfolder.color || '#3B82F6'};">
          <h4 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 600; color: #111827;">
            ${article.title}
          </h4>
          <p style="margin: 0 0 8px 0; font-size: 13px; color: #6b7280; line-height: 1.4;">
            ${article.description || article.contentSnippet || ''}
          </p>
          <div style="font-size: 11px; color: #9ca3af;">
            ${article.sourceName || article.source || 'Source'} • ${new Date(article.pubDate || article.publishedDate).toLocaleDateString('fr-FR')}
          </div>
        </div>
      `;
    });

    return preview;
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Envoyer le sous-dossier: {subfolder.name}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="compose" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="compose">Composer</TabsTrigger>
            <TabsTrigger value="preview">Aperçu</TabsTrigger>
          </TabsList>

          <TabsContent value="compose" className="flex-1 overflow-y-auto space-y-4 p-1">
            {/* Recipients */}
            <div className="space-y-2">
              <Label htmlFor="recipients">
                Destinataires * 
                {recipientCount > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {recipientCount} destinataire{recipientCount > 1 ? 's' : ''}
                  </Badge>
                )}
              </Label>
              <Textarea
                id="recipients"
                value={recipients}
                onChange={(e) => setRecipients(e.target.value)}
                placeholder="email1@example.com, email2@example.com&#10;ou un email par ligne"
                rows={3}
                className={errors.recipients ? 'border-red-500' : ''}
              />
              {errors.recipients && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {errors.recipients}
                </p>
              )}
            </div>

            {/* Subject */}
            <div className="space-y-2">
              <Label htmlFor="subject">Sujet *</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Sujet de l'email"
                className={errors.subject ? 'border-red-500' : ''}
              />
              {errors.subject && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {errors.subject}
                </p>
              )}
            </div>

            {/* Intro Message */}
            <div className="space-y-2">
              <Label htmlFor="intro">Message d'introduction</Label>
              <Textarea
                id="intro"
                value={introMessage}
                onChange={(e) => setIntroMessage(e.target.value)}
                placeholder="Message optionnel qui apparaîtra au début de l'email"
                rows={3}
              />
            </div>

            {/* Article Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>
                  Articles à inclure *
                  <Badge variant="secondary" className="ml-2">
                    {selectedArticles.length}/{articles.length}
                  </Badge>
                </Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleSelectAll}
                  >
                    Tout sélectionner
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDeselectAll}
                  >
                    Tout désélectionner
                  </Button>
                </div>
              </div>

              {loadingArticles ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                </div>
              ) : (
                <div className="grid gap-2 max-h-96 overflow-y-auto p-1">
                  {articles.map((article) => {
                    const articleId = article.id || article._id;
                    const isSelected = selectedArticles.includes(articleId);

                    return (
                      <Card
                        key={articleId}
                        className={`cursor-pointer transition-all ${
                          isSelected ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-300'
                        }`}
                        onClick={() => handleToggleArticle(articleId)}
                      >
                        <CardContent className="p-3 flex items-start gap-3">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => handleToggleArticle(articleId)}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-sm line-clamp-2">
                              {article.title}
                            </div>
                            <div className="text-xs text-gray-600 mt-1 line-clamp-1">
                              {article.description || article.contentSnippet || ''}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {article.sourceName || article.source || 'Source'} • {new Date(article.pubDate || article.publishedDate).toLocaleDateString('fr-FR')}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {errors.articles && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {errors.articles}
                </p>
              )}
            </div>

            {errors.send && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="p-4 flex items-center gap-2 text-red-600">
                  <AlertCircle className="h-5 w-5" />
                  <span>{errors.send}</span>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="preview" className="flex-1 overflow-y-auto p-1">
            <Card>
              <CardContent className="p-6">
                <div className="prose max-w-none">
                  <h2 className="text-2xl font-semibold mb-4">{subject || 'Sujet de l\'email'}</h2>
                  <div dangerouslySetInnerHTML={{ __html: generatePreview() }} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSending}
          >
            Annuler
          </Button>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleTestSend}
              disabled={isSending || !recipients.trim()}
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Envoyer un test
            </Button>

            <Button
              onClick={handleSendNewsletter}
              disabled={isSending}
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Mail className="h-4 w-4 mr-2" />
              )}
              Envoyer la newsletter
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

