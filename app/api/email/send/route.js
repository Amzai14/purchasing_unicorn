import { NextResponse } from 'next/server';

// Configuration des services d'envoi d'email
const EMAIL_CONFIG = {
  // SendGrid (recommandé)
  sendgrid: {
    apiKey: process.env.SENDGRID_API_KEY,
    fromEmail: process.env.SENDGRID_FROM_EMAIL || 'noreply@achatnews.com',
    fromName: process.env.SENDGRID_FROM_NAME || 'AchatNews'
  },
  // Resend (alternative moderne)
  resend: {
    apiKey: process.env.RESEND_API_KEY,
    fromEmail: process.env.RESEND_FROM_EMAIL || 'noreply@achatnews.com'
  },
  // SMTP direct (pour entreprises)
  smtp: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    fromEmail: process.env.SMTP_FROM_EMAIL || 'noreply@achatnews.com'
  }
};

// Service d'envoi principal (SendGrid par défaut)
const EMAIL_SERVICE = process.env.EMAIL_SERVICE || 'sendgrid';

// Logging helper
const logError = (message, error = null) => {
  console.error(`[Email API] ${message}`, error);
};

const logInfo = (message) => {
  console.log(`[Email API] ${message}`);
};

// Validation helper
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Générer le HTML de la newsletter
function generateNewsletterHTML(data) {
  const {
    collection,
    articles,
    introMessage,
    trackingId,
    senderEmail,
    unsubscribeToken,
    baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
  } = data;

  const trackingPixel = `<img src="${baseUrl}/api/email/track?type=open&id=${trackingId}" width="1" height="1" style="display:none;" />`;
  
  const articlesHTML = articles.map((article, index) => {
    const trackedUrl = `${baseUrl}/api/email/track?type=article_${index}&id=${trackingId}&url=${encodeURIComponent(article.link || article.url)}`;
    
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
            <a href="${baseUrl}/api/email/unsubscribe?token=${unsubscribeToken}" class="unsubscribe">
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

// Envoyer via SendGrid
async function sendViaSendGrid(data) {
  const { apiKey, fromEmail, fromName } = EMAIL_CONFIG.sendgrid;
  
  if (!apiKey) {
    throw new Error('SendGrid API key not configured');
  }

  logInfo('Sending via SendGrid...');
  const htmlContent = generateNewsletterHTML(data);
  
  const emailData = {
    personalizations: data.recipients.map(recipient => ({
      to: [{ email: recipient }]
    })),
    from: {
      email: fromEmail,
      name: fromName
    },
    subject: `${data.collection.name} - Veille AchatNews`,
    content: [
      {
        type: 'text/html',
        value: htmlContent
      }
    ],
    tracking_settings: {
      click_tracking: {
        enable: true,
        enable_text: true
      },
      open_tracking: {
        enable: true
      }
    }
  };

  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(emailData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      let normalizedError = errorText;
      try {
        const parsedError = JSON.parse(errorText);
        if (parsedError && Array.isArray(parsedError.errors)) {
          const messages = parsedError.errors
            .map(err => (err && err.message) ? err.message : null)
            .filter(Boolean);
          if (messages.length > 0) {
            normalizedError = messages.join('; ');
          }
        }
      } catch (_) {
      }
      logError('SendGrid API error', { status: response.status, error: normalizedError });
      throw new Error(`SendGrid error: ${response.status} - ${normalizedError}`);
    }

    logInfo('SendGrid email sent successfully');
    return { success: true, service: 'sendgrid' };
  } catch (error) {
    logError('SendGrid send error', error);
    throw error;
  }
}

// Envoyer via Resend
async function sendViaResend(data) {
  const { apiKey, fromEmail } = EMAIL_CONFIG.resend;
  
  if (!apiKey) {
    throw new Error('Resend API key not configured');
  }

  logInfo('Sending via Resend...');
  const htmlContent = generateNewsletterHTML(data);
  
  const emailData = {
    from: fromEmail,
    to: data.recipients,
    subject: `${data.collection.name} - Veille AchatNews`,
    html: htmlContent
  };

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(emailData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      logError('Resend API error', { status: response.status, error: errorText });
      throw new Error(`Resend error: ${response.status} - ${errorText}`);
    }

    logInfo('Resend email sent successfully');
    return { success: true, service: 'resend' };
  } catch (error) {
    logError('Resend send error', error);
    throw error;
  }
}

// Envoyer via SMTP direct
async function sendViaSMTP(data) {
  const { host, port, user, pass, fromEmail } = EMAIL_CONFIG.smtp;
  
  if (!host || !port || !user || !pass) {
    throw new Error('SMTP configuration incomplete');
  }

  logInfo('Sending via SMTP...');

  try {
    // Utiliser nodemailer pour SMTP
    const nodemailer = require('nodemailer');
    
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: port === 465,
      auth: {
        user,
        pass
      },
      // Timeout settings
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000
    });

    const htmlContent = generateNewsletterHTML(data);
    
    const mailOptions = {
      from: fromEmail,
      to: data.recipients.join(', '),
      subject: `${data.collection.name} - Veille AchatNews`,
      html: htmlContent
    };

    const result = await transporter.sendMail(mailOptions);
    
    logInfo('SMTP email sent successfully', { messageId: result.messageId });
    return { success: true, service: 'smtp', messageId: result.messageId };
  } catch (error) {
    logError('SMTP send error', error);
    throw new Error(`SMTP error: ${error.message}`);
  }
}

// Fonction principale d'envoi
async function sendEmail(data) {
  logInfo(`Attempting to send email via ${EMAIL_SERVICE}`);
  
  switch (EMAIL_SERVICE) {
    case 'sendgrid':
      return await sendViaSendGrid(data);
    case 'resend':
      return await sendViaResend(data);
    case 'smtp':
      return await sendViaSMTP(data);
    default:
      throw new Error(`Email service '${EMAIL_SERVICE}' not supported`);
  }
}

export async function POST(request) {
  try {
    logInfo('Email send request received');
    
    // Vérifier la méthode HTTP
    if (request.method !== 'POST') {
      return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const data = await request.json();
    logInfo('Request data received', { 
      recipientsCount: data.recipients?.length,
      articlesCount: data.articles?.length,
      isTest: data.isTest
    });
    
    // Validation des données
    if (!data.recipients || !Array.isArray(data.recipients) || data.recipients.length === 0) {
      logError('Validation failed: No recipients');
      return NextResponse.json({ 
        error: 'Destinataires requis',
        details: 'Veuillez saisir au moins un destinataire valide'
      }, { status: 400 });
    }

    if (!data.collection || !data.articles || !Array.isArray(data.articles)) {
      logError('Validation failed: Missing collection or articles');
      return NextResponse.json({ 
        error: 'Collection et articles requis',
        details: 'Veuillez sélectionner une collection et au moins un article'
      }, { status: 400 });
    }

    // Validation des emails
    const invalidEmails = data.recipients.filter(email => !validateEmail(email));
    if (invalidEmails.length > 0) {
      logError('Validation failed: Invalid emails', { invalidEmails });
      return NextResponse.json({ 
        error: 'Emails invalides',
        details: `Emails invalides: ${invalidEmails.join(', ')}`
      }, { status: 400 });
    }

    // Vérifier la configuration du service d'email
    const serviceConfig = EMAIL_CONFIG[EMAIL_SERVICE];
    if (!serviceConfig) {
      logError('Email service not configured', { service: EMAIL_SERVICE });
      return NextResponse.json({ 
        error: 'Service d\'email non configuré',
        details: `Le service ${EMAIL_SERVICE} n'est pas configuré`
      }, { status: 500 });
    }

    // Générer un trackingId unique
    const trackingId = `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Ajouter l'email de l'expéditeur (pour l'instant, utiliser une valeur par défaut)
    const emailData = {
      ...data,
      trackingId,
      senderEmail: data.senderEmail || 'noreply@achatnews.com',
      baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
    };

    logInfo('Sending email...', { 
      service: EMAIL_SERVICE,
      recipientsCount: emailData.recipients.length,
      isTest: emailData.isTest
    });

    // Envoyer l'email
    const result = await sendEmail(emailData);

    // Sauvegarder les statistiques (optionnel)
    const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
    if (mongoUri) {
      try {
        const { MongoClient } = require('mongodb');
        const client = new MongoClient(mongoUri);
        await client.connect();
        
        const db = client.db();
        await db.collection('email_sends').insertOne({
          trackingId: trackingId,
          collectionId: data.collection.id,
          senderId: data.senderId || 'unknown',
          recipients: data.recipients,
          articles: data.articles.map(article => ({
            id: article.id || article._id,
            title: article.title,
            link: article.link,
            description: article.description
          })),
          sentAt: new Date(),
          service: result.service,
          isTest: data.isTest || false
        });
        
        await client.close();
        logInfo('Email stats saved to database');
      } catch (dbError) {
        logError('Failed to save email stats to database', dbError);
        // Ne pas faire échouer l'envoi si la sauvegarde des stats échoue
      }
    } else {
      // Fallback: sauvegarder dans un fichier local
      try {
        const fs = require('fs');
        const emailSendsFile = 'email_sends.json';
        
        let emailSends = [];
        if (fs.existsSync(emailSendsFile)) {
          emailSends = JSON.parse(fs.readFileSync(emailSendsFile, 'utf8'));
        }
        
        emailSends.push({
          trackingId: trackingId,
          collectionId: data.collection.id,
          senderId: data.senderId || 'unknown',
          recipients: data.recipients,
          articles: data.articles.map(article => ({
            id: article.id || article._id,
            title: article.title,
            link: article.link,
            description: article.description
          })),
          sentAt: new Date().toISOString(),
          service: result.service,
          isTest: data.isTest || false
        });
        
        fs.writeFileSync(emailSendsFile, JSON.stringify(emailSends, null, 2));
        logInfo('Email stats saved to file');
      } catch (fileError) {
        logError('Failed to save email stats to file', fileError);
      }
    }

    logInfo('Email sent successfully', { 
      service: result.service,
      recipientsCount: emailData.recipients.length,
      isTest: emailData.isTest
    });

    return NextResponse.json({
      success: true,
      message: data.isTest ? 'Email de test envoyé avec succès' : 'Newsletter envoyée avec succès',
      trackingId: trackingId,
      recipientsCount: data.recipients.length,
      service: result.service
    });

  } catch (error) {
    logError('Email send error', error);
    
    // Messages d'erreur personnalisés selon le type d'erreur
    const rawMessage = (typeof error.message === 'string') ? error.message : '';
    const normalizedMessage = rawMessage.toLowerCase();

    let errorMessage = 'Erreur lors de l\'envoi de l\'email';
    let errorDetails = rawMessage;
    
    if (normalizedMessage.includes('api key')) {
      errorMessage = 'Configuration du service d\'email manquante';
      errorDetails = 'Veuillez configurer les cles API dans les variables d\'environnement';
    } else if (normalizedMessage.includes('timeout')) {
      errorMessage = 'Timeout lors de l\'envoi';
      errorDetails = 'Le serveur d\'email ne repond pas. Veuillez reessayer.';
    } else if (normalizedMessage.includes('authentication')) {
      errorMessage = 'Erreur d\'authentification';
      errorDetails = 'Verifiez vos identifiants de service d\'email';
    } else if (normalizedMessage.includes('credits')) {
      errorMessage = 'Credits SendGrid epuises';
      errorDetails = 'Le compte SendGrid a depasse son quota. Mettez a jour le forfait ou rechargez les credits disponibles.';
    }
    
    return NextResponse.json(
      { 
        error: errorMessage, 
        details: errorDetails,
        service: EMAIL_SERVICE
      },
      { status: 500 }
    );
  }
} 