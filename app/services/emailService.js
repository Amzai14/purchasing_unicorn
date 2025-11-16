'use client';

// Service pour l'envoi d'emails avec tracking et analytics
const EMAIL_STORAGE_KEY = 'achatnews_email_sends';

// Logging helper
const logError = (message, error = null) => {
  console.error(`[EmailService] ${message}`, error);
};

const logInfo = (message, data = null) => {
  console.log(`[EmailService] ${message}`, data);
};

// Validation helper
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export class EmailService {
  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || '';
    logInfo('EmailService initialized', { baseUrl: this.baseUrl });
  }

  // Générer un ID unique pour le tracking
  generateTrackingId() {
    const trackingId = `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    logInfo('Generated tracking ID', { trackingId });
    return trackingId;
  }

  // Créer un lien tracké
  createTrackedLink(originalUrl, trackingId, linkType = 'article') {
    const trackingUrl = `${this.baseUrl}/api/email/track?type=${linkType}&id=${trackingId}&url=${encodeURIComponent(originalUrl)}`;
    logInfo('Created tracked link', { originalUrl, trackingUrl, linkType });
    return trackingUrl;
  }

  // Générer le HTML de la newsletter
  generateNewsletterHTML(data) {
    const {
      collection,
      articles,
      introMessage,
      trackingId,
      senderEmail,
      unsubscribeToken
    } = data;

    logInfo('Generating newsletter HTML', { 
      collectionName: collection?.name,
      articlesCount: articles?.length,
      trackingId 
    });

    const trackingPixel = `<img src="${this.baseUrl}/api/email/track?type=open&id=${trackingId}" width="1" height="1" style="display:none;" />`;
    
    const articlesHTML = articles.map((article, index) => {
      const trackedUrl = this.createTrackedLink(article.link || article.url, trackingId, `article_${index}`);
      
      return `
        <tr>
          <td style="padding: 20px 0; border-bottom: 1px solid #e5e7eb;">
            <div style="border-left: 4px solid #3b82f6; padding-left: 16px;">
              <h3 style="margin: 0 0 8px 0; font-size: 18px; font-weight: 600; color: #111827;">
                <a href="${trackedUrl}" style="color: #111827; text-decoration: none;">
                  ${article.title}
                </a>
              </h3>
              <p style="margin: 0 0 12px 0; font-size: 14px; color: #6b7280; line-height: 1.5;">
                ${article.description || article.contentSnippet || ''}
              </p>
              <div style="display: flex; justify-content: space-between; font-size: 12px; color: #9ca3af;">
                <span>${article.sourceName || article.source || 'Source'}</span>
                <span>${new Date(article.pubDate || article.publishedDate).toLocaleDateString('fr-FR')}</span>
              </div>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${collection.name} - AchatNews</title>
        <style>
          body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          .email-container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
          .header { background-color: #f8fafc; padding: 24px; text-align: center; }
          .content { padding: 24px; }
          .footer { background-color: #f8fafc; padding: 24px; text-align: center; font-size: 12px; color: #6b7280; }
          .logo { width: 32px; height: 32px; background-color: #3b82f6; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 14px; }
          .intro { margin-bottom: 24px; color: #374151; line-height: 1.6; }
          .unsubscribe { color: #3b82f6; text-decoration: none; }
          @media only screen and (max-width: 600px) {
            .email-container { width: 100% !important; }
            .content { padding: 16px !important; }
            .header { padding: 16px !important; }
          }
        </style>
      </head>
      <body>
        ${trackingPixel}
        <div class="email-container">
          <div class="header">
            <div class="logo">A</div>
            <h1 style="margin: 8px 0 4px 0; font-size: 20px; font-weight: 600; color: #111827;">AchatNews</h1>
            <p style="margin: 0; font-size: 14px; color: #6b7280;">Veille collaborative</p>
          </div>
          
          <div class="content">
            <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 600; color: #111827;">
              ${collection.name}
            </h2>
            
            ${introMessage ? `<div class="intro">${introMessage}</div>` : ''}
            
            <table style="width: 100%; border-collapse: collapse;">
              ${articlesHTML}
            </table>
          </div>
          
          <div class="footer">
            <p style="margin: 0;">
              Newsletter générée par AchatNews • 
              <a href="${this.baseUrl}/api/email/unsubscribe?token=${unsubscribeToken}" class="unsubscribe">
                Se désabonner
              </a>
            </p>
            <p style="margin: 8px 0 0 0; font-size: 11px;">
              Envoyé par ${senderEmail} • ${new Date().toLocaleDateString('fr-FR')}
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Validation des données d'envoi
  validateEmailData(data) {
    const errors = [];

    // Validation des destinataires
    if (!data.recipients || !Array.isArray(data.recipients) || data.recipients.length === 0) {
      errors.push('Au moins un destinataire est requis');
    } else {
      const invalidEmails = data.recipients.filter(email => !validateEmail(email));
      if (invalidEmails.length > 0) {
        errors.push(`Emails invalides: ${invalidEmails.join(', ')}`);
      }
    }

    // Validation de la collection
    if (!data.collection || !data.collection.name) {
      errors.push('Collection requise');
    }

    // Validation des articles
    if (!data.articles || !Array.isArray(data.articles) || data.articles.length === 0) {
      errors.push('Au moins un article est requis');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Envoyer un email de test
  async sendTestEmail(data) {
    logInfo('Starting test email send', { 
      recipientsCount: data.recipients?.length,
      articlesCount: data.articles?.length 
    });

    // Validation des données
    const validation = this.validateEmailData(data);
    if (!validation.isValid) {
      const errorMessage = validation.errors.join('; ');
      logError('Test email validation failed', { errors: validation.errors });
      throw new Error(errorMessage);
    }

    const trackingId = this.generateTrackingId();
    const unsubscribeToken = this.generateTrackingId();
    
    const emailData = {
      ...data,
      trackingId,
      unsubscribeToken,
      isTest: true
    };

    try {
      logInfo('Sending test email request to API');
      
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailData),
      });

      logInfo('Test email API response received', { 
        status: response.status,
        ok: response.ok 
      });

      if (!response.ok) {
        const errorData = await response.json();
        logError('Test email API error', { 
          status: response.status,
          error: errorData 
        });
        throw new Error(errorData.error || errorData.details || 'Erreur lors de l\'envoi du test');
      }

      const result = await response.json();
      logInfo('Test email sent successfully', result);
      
      // Sauvegarder l'envoi de test avec le trackingId de l'API
      this.saveEmailSend({
        ...emailData,
        id: result.trackingId || trackingId,
        trackingId: result.trackingId || trackingId,
        type: 'test',
        sentAt: new Date().toISOString(),
        status: 'sent'
      });

      return result;
    } catch (error) {
      logError('Test email send error', error);
      
      // Messages d'erreur personnalises
      const normalizedMessage = (typeof error.message === 'string') ? error.message.toLowerCase() : '';
      let errorMessage = (typeof error.message === 'string') ? error.message : 'Erreur lors de l\'envoi de l\'email.';
      if (normalizedMessage.includes('fetch')) {
        errorMessage = 'Erreur de connexion au serveur. Verifiez votre connexion internet.';
      } else if (normalizedMessage.includes('timeout')) {
        errorMessage = 'Le serveur ne repond pas. Veuillez reessayer dans quelques instants.';
      } else if (normalizedMessage.includes('api key')) {
        errorMessage = 'Configuration du service d\'email manquante. Contactez l\'administrateur.';
      } else if (normalizedMessage.includes('authentication')) {
        errorMessage = 'Erreur d\'authentification. Verifiez la configuration du service d\'email.';
      } else if (normalizedMessage.includes('credits')) {
        errorMessage = 'Credits SendGrid epuises. Contactez l\'administrateur pour recharger le quota.';
      }
      
      throw new Error(errorMessage);
    }
  }

  // Envoyer la newsletter
  async sendNewsletter(data) {
    logInfo('Starting newsletter send', { 
      recipientsCount: data.recipients?.length,
      articlesCount: data.articles?.length 
    });

    // Validation des données
    const validation = this.validateEmailData(data);
    if (!validation.isValid) {
      const errorMessage = validation.errors.join('; ');
      logError('Newsletter validation failed', { errors: validation.errors });
      throw new Error(errorMessage);
    }

    const trackingId = this.generateTrackingId();
    const unsubscribeToken = this.generateTrackingId();
    
    const emailData = {
      ...data,
      trackingId,
      unsubscribeToken,
      isTest: false
    };

    try {
      logInfo('Sending newsletter request to API');
      
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailData),
      });

      logInfo('Newsletter API response received', { 
        status: response.status,
        ok: response.ok 
      });

      if (!response.ok) {
        let errorData = null;
        try {
          errorData = await response.json();
        } catch (parseError) {
          logError('Newsletter API parse error', parseError);
        }
        logError('Newsletter API error', { 
          status: response.status,
          error: errorData 
        });
        const combinedMessage = errorData
          ? [errorData.error, errorData.details].filter(Boolean).join(': ')
          : "";
        throw new Error(combinedMessage || 'Erreur lors de l\'envoi de la newsletter');
      }

      const result = await response.json();
      logInfo('Newsletter sent successfully', result);
      
      // Sauvegarder l'envoi avec le trackingId de l'API
      this.saveEmailSend({
        ...emailData,
        id: result.trackingId || trackingId,
        trackingId: result.trackingId || trackingId,
        type: 'newsletter',
        sentAt: new Date().toISOString(),
        status: 'sent',
        recipients: data.recipients
      });

      return result;
    } catch (error) {
      logError('Newsletter send error', error);
      
      // Messages d'erreur personnalises
      const normalizedMessage = (typeof error.message === 'string') ? error.message.toLowerCase() : '';
      let errorMessage = (typeof error.message === 'string') ? error.message : 'Erreur lors de l\'envoi de l\'email.';
      if (normalizedMessage.includes('fetch')) {
        errorMessage = 'Erreur de connexion au serveur. Verifiez votre connexion internet.';
      } else if (normalizedMessage.includes('timeout')) {
        errorMessage = 'Le serveur ne repond pas. Veuillez reessayer dans quelques instants.';
      } else if (normalizedMessage.includes('api key')) {
        errorMessage = 'Configuration du service d\'email manquante. Contactez l\'administrateur.';
      } else if (normalizedMessage.includes('authentication')) {
        errorMessage = 'Erreur d\'authentification. Verifiez la configuration du service d\'email.';
      } else if (normalizedMessage.includes('credits')) {
        errorMessage = 'Credits SendGrid epuises. Contactez l\'administrateur pour recharger le quota.';
      }
      
      throw new Error(errorMessage);
    }
  }

  // Sauvegarder un envoi d'email
  saveEmailSend(emailData) {
    try {
      if (typeof window !== 'undefined') {
        const existingSends = JSON.parse(localStorage.getItem(EMAIL_STORAGE_KEY) || '[]');
        existingSends.push(emailData);
        localStorage.setItem(EMAIL_STORAGE_KEY, JSON.stringify(existingSends));
        logInfo('Email send saved to localStorage', { 
          id: emailData.id,
          type: emailData.type,
          collectionId: emailData.collectionId,
          recipientsCount: emailData.recipients?.length
        });
        console.log('[EmailService] Saved email data:', emailData);
      }
    } catch (error) {
      logError('Failed to save email send to localStorage', error);
    }
  }

  // Récupérer l'historique des envois
  getEmailHistory() {
    try {
      if (typeof window !== 'undefined') {
        const history = JSON.parse(localStorage.getItem(EMAIL_STORAGE_KEY) || '[]');
        logInfo('Retrieved email history', { count: history.length });
        console.log('[EmailService] Retrieved history:', history);
        return history;
      }
      return [];
    } catch (error) {
      logError('Failed to get email history', error);
      return [];
    }
  }

  // Récupérer les statistiques d'un envoi
  async getEmailStats(trackingId) {
    try {
      logInfo('Fetching email stats', { trackingId });
      
      const response = await fetch(`/api/email/stats/${trackingId}`);
      if (!response.ok) {
        logError('Failed to fetch email stats', { 
          status: response.status,
          trackingId 
        });
        return null;
      }
      
      const stats = await response.json();
      logInfo('Email stats retrieved', { trackingId, stats });
      return stats;
    } catch (error) {
      logError('Error fetching email stats', error);
      return null;
    }
  }

  // Marquer un article comme déjà envoyé
  markArticleAsSent(articleId, collectionId, sendDate) {
    try {
      if (typeof window !== 'undefined') {
        const sentArticles = JSON.parse(localStorage.getItem('achatnews_sent_articles') || '[]');
        sentArticles.push({
          articleId,
          collectionId,
          sendDate,
          timestamp: Date.now()
        });
        localStorage.setItem('achatnews_sent_articles', JSON.stringify(sentArticles));
        logInfo('Article marked as sent', { articleId, collectionId });
      }
    } catch (error) {
      logError('Failed to mark article as sent', error);
    }
  }

  // Vérifier si un article a déjà été envoyé
  isArticleSent(articleId, collectionId) {
    try {
      if (typeof window !== 'undefined') {
        const sentArticles = JSON.parse(localStorage.getItem('achatnews_sent_articles') || '[]');
        const isSent = sentArticles.some(sent => 
          sent.articleId === articleId && sent.collectionId === collectionId
        );
        return isSent;
      }
      return false;
    } catch (error) {
      logError('Error checking if article is sent', error);
      return false;
    }
  }

  // Récupérer les articles déjà envoyés pour une collection
  getSentArticlesForCollection(collectionId) {
    try {
      if (typeof window !== 'undefined') {
        const sentArticles = JSON.parse(localStorage.getItem('achatnews_sent_articles') || '[]');
        const filtered = sentArticles.filter(sent => sent.collectionId === collectionId);
        logInfo('Retrieved sent articles for collection', { 
          collectionId, 
          count: filtered.length 
        });
        return filtered;
      }
      return [];
    } catch (error) {
      logError('Error getting sent articles for collection', error);
      return [];
    }
  }

  // Vérifier la configuration du service d'email
  async checkEmailServiceStatus() {
    try {
      logInfo('Checking email service status');
      
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients: ['test@example.com'],
          collection: { name: 'Test' },
          articles: [{ title: 'Test', link: 'https://example.com' }],
          isTest: true
        }),
      });

      const result = await response.json();
      
      if (response.ok) {
        logInfo('Email service is working');
        return { status: 'ok', message: 'Service d\'email opérationnel' };
      } else {
        logError('Email service check failed', result);
        return { 
          status: 'error', 
          message: result.error || 'Service d\'email non configuré' 
        };
      }
    } catch (error) {
      logError('Email service check error', error);
      return { 
        status: 'error', 
        message: 'Impossible de vérifier le service d\'email' 
      };
    }
  }

  // Envoyer un email avec plusieurs collections
  async sendMultipleCollectionsEmail(data) {
    try {
      const {
        collectionIds,
        recipients,
        subject,
        introMessage,
        senderEmail,
        isTest = false
      } = data;

      logInfo('Sending multi-collection email', { 
        collectionIds, 
        recipientsCount: recipients.length,
        isTest 
      });

      const response = await fetch(`${this.baseUrl}/api/email/send-multiple`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          collectionIds,
          recipients,
          subject,
          introMessage,
          senderEmail,
          isTest
        })
      });

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Erreur lors de l\'envoi de l\'email');
      }

      logInfo('Multi-collection email sent successfully', { 
        trackingId: result.trackingId,
        recipientsCount: result.recipientsCount,
        collectionsCount: result.collectionsCount
      });

      return {
        success: true,
        trackingId: result.trackingId,
        recipientsCount: result.recipientsCount,
        collectionsCount: result.collectionsCount,
        service: result.service
      };
    } catch (error) {
      logError('Error sending multi-collection email', error);
      throw new Error(error.message || 'Erreur lors de l\'envoi de l\'email multi-collections');
    }
  }
}

// Instance singleton
const emailService = new EmailService();
export default emailService; 