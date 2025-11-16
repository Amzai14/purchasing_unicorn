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

export default function MultiFolderEmailModal({
  isOpen,
  onClose,
  folder,
  subfolders = [],
  onSuccess
}) {
  const [recipients, setRecipients] = useState('');
  const [subject, setSubject] = useState('');
  const [introMessage, setIntroMessage] = useState('');
  const [selectedSubfolders, setSelectedSubfolders] = useState([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errors, setErrors] = useState({});
  const [subfolderArticles, setSubfolderArticles] = useState({});
  const [loadingArticles, setLoadingArticles] = useState(false);

  // Initialize with all subfolders selected
  useEffect(() => {
    if (isOpen && subfolders.length > 0) {
      setSelectedSubfolders(subfolders.map(sf => sf._id || sf.id));
      setSubject(`Veille ${folder.name} - ${new Date().toLocaleDateString('fr-FR')}`);
      setErrors({});
      loadAllArticles();
    }
  }, [isOpen, subfolders, folder]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setRecipients('');
      setSubject('');
      setIntroMessage('');
      setSelectedSubfolders([]);
      setErrors({});
      setPreviewMode(false);
      setSubfolderArticles({});
    }
  }, [isOpen]);

  // Load articles for all subfolders
  const loadAllArticles = async () => {
    setLoadingArticles(true);
    try {
      const articlesMap = {};
      for (const subfolder of subfolders) {
        const subfolderId = subfolder._id || subfolder.id;
        try {
          const articles = await getArticlesInCollection(subfolderId);
          articlesMap[subfolderId] = articles || [];
        } catch (error) {
          console.error(`Error loading articles for subfolder ${subfolderId}:`, error);
          articlesMap[subfolderId] = [];
        }
      }
      setSubfolderArticles(articlesMap);
    } catch (error) {
      console.error('Error loading articles:', error);
    } finally {
      setLoadingArticles(false);
    }
  };

  const recipientCount = useMemo(() => {
    if (!recipients.trim()) return 0;
    return recipients.split(/[,\n]/).filter(email => email.trim()).length;
  }, [recipients]);

  const selectedSubfoldersData = useMemo(() => {
    return subfolders.filter(sf => 
      selectedSubfolders.includes(sf._id || sf.id)
    );
  }, [subfolders, selectedSubfolders]);

  const totalArticles = useMemo(() => {
    return selectedSubfoldersData.reduce((sum, sf) => {
      const subfolderId = sf._id || sf.id;
      const articles = subfolderArticles[subfolderId] || [];
      return sum + articles.length;
    }, 0);
  }, [selectedSubfoldersData, subfolderArticles]);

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

    if (selectedSubfolders.length === 0) {
      newErrors.subfolders = 'Sélectionnez au moins un sous-dossier';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleToggleSubfolder = (subfolderId) => {
    setSelectedSubfolders(prev => {
      if (prev.includes(subfolderId)) {
        return prev.filter(id => id !== subfolderId);
      } else {
        return [...prev, subfolderId];
      }
    });
  };

  const handleSelectAll = () => {
    setSelectedSubfolders(subfolders.map(sf => sf._id || sf.id));
  };

  const handleDeselectAll = () => {
    setSelectedSubfolders([]);
  };

  const handleTestSend = async () => {
    if (!validateForm()) return;

    setIsSending(true);
    try {
      const recipientList = recipients.split(/[,\n]/).map(email => email.trim()).filter(Boolean);
      const testRecipient = [recipientList[0]];

      await emailService.sendMultipleCollectionsEmail({
        collectionIds: selectedSubfolders,
        recipients: testRecipient,
        subject: `[TEST] ${subject}`,
        introMessage,
        senderEmail: 'noreply@achatnews.com',
        isTest: true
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

      await emailService.sendMultipleCollectionsEmail({
        collectionIds: selectedSubfolders,
        recipients: recipientList,
        subject,
        introMessage,
        senderEmail: 'noreply@achatnews.com',
        isTest: false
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

    selectedSubfoldersData.forEach((subfolder) => {
      const subfolderId = subfolder._id || subfolder.id;
      const articles = subfolderArticles[subfolderId] || [];
      
      preview += `
        <div style="margin-bottom: 32px;">
          <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 600; color: #111827; border-bottom: 2px solid ${subfolder.color || '#3B82F6'}; padding-bottom: 8px;">
            ${subfolder.icon || '📄'} ${subfolder.name}
          </h2>
          <div style="margin-left: 16px;">
            ${articles.slice(0, 5).map(article => `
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
            `).join('')}
            ${articles.length > 5 ? `<p style="color: #6b7280; font-size: 13px;">... et ${articles.length - 5} autres articles</p>` : ''}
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
            Envoyer le dossier: {folder.name}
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

            {/* Subfolder Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>
                  Sous-dossiers à inclure *
                  <Badge variant="secondary" className="ml-2">
                    {selectedSubfolders.length}/{subfolders.length}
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

              <div className="grid gap-3 max-h-64 overflow-y-auto p-1">
                {subfolders.map((subfolder) => {
                  const subfolderId = subfolder._id || subfolder.id;
                  const isSelected = selectedSubfolders.includes(subfolderId);
                  const articles = subfolderArticles[subfolderId] || [];

                  return (
                    <Card
                      key={subfolderId}
                      className={`cursor-pointer transition-all ${
                        isSelected ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-300'
                      }`}
                      onClick={() => handleToggleSubfolder(subfolderId)}
                    >
                      <CardContent className="p-4 flex items-center gap-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleSubfolder(subfolderId)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div 
                          className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: subfolder.color || '#3B82F6' }}
                        >
                          {subfolder.icon || '📄'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 truncate">
                            {subfolder.name}
                          </div>
                          <div className="text-sm text-gray-600">
                            {articles.length} article{articles.length > 1 ? 's' : ''}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {errors.subfolders && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {errors.subfolders}
                </p>
              )}
            </div>

            {/* Stats */}
            <Card className="bg-gray-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Total des articles à envoyer:</span>
                  <Badge variant="secondary" className="text-base">
                    {totalArticles} articles
                  </Badge>
                </div>
              </CardContent>
            </Card>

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

