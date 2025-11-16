import { NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import connectDB from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { withTenantContext } from '@/lib/tenantContext';

const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID || 'default';

// Email service configuration
const EMAIL_CONFIG = {
  sendgrid: {
    apiKey: process.env.SENDGRID_API_KEY,
    fromEmail: process.env.SENDGRID_FROM_EMAIL || 'noreply@achatnews.com',
    fromName: process.env.SENDGRID_FROM_NAME || 'AchatNews'
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY,
    fromEmail: process.env.RESEND_FROM_EMAIL || 'noreply@achatnews.com'
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    fromEmail: process.env.SMTP_FROM_EMAIL || 'noreply@achatnews.com'
  }
};

const EMAIL_SERVICE = process.env.EMAIL_SERVICE || 'sendgrid';

// Generate HTML for multiple collections
function generateMultiCollectionHTML(data) {
  const {
    collections,
    articlesByCollection,
    introMessage,
    subject,
    trackingId,
    senderEmail,
    unsubscribeToken,
    baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
  } = data;

  const trackingPixel = `<img src="${baseUrl}/api/email/track?type=open&id=${trackingId}" width="1" height="1" style="display:none;" />`;
  
  // Generate HTML for each collection
  const collectionsHTML = collections.map((collection, collectionIndex) => {
    const collectionArticles = articlesByCollection[collection._id] || [];
    
    const articlesHTML = collectionArticles.map((article, articleIndex) => {
      const trackedUrl = `${baseUrl}/api/email/track?type=article_${collectionIndex}_${articleIndex}&id=${trackingId}&url=${encodeURIComponent(article.link || article.url)}`;
      
      return `
        <tr>
          <td style="padding: 12px 0; border-bottom: 1px solid #e5e7eb;">
            <div style="border-left: 3px solid ${collection.color || '#3b82f6'}; padding-left: 12px;">
              <h4 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 600; color: #111827;">
                <a href="${trackedUrl}" style="color: #111827; text-decoration: none;">
                  ${article.title}
                </a>
              </h4>
              <p style="margin: 0 0 8px 0; font-size: 13px; color: #6b7280; line-height: 1.4;">
                ${article.description || article.contentSnippet || ''}
              </p>
              <div style="display: flex; justify-content: space-between; font-size: 11px; color: #9ca3af;">
                <span>${article.sourceName || article.source || 'Source'}</span>
                <span>${new Date(article.pubDate || article.publishedDate).toLocaleDateString('fr-FR')}</span>
              </div>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <tr>
        <td style="padding: 24px 0 16px 0;">
          <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 600; color: #111827; border-bottom: 2px solid ${collection.color || '#3b82f6'}; padding-bottom: 8px;">
            ${collection.icon || '📁'} ${collection.name}
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            ${articlesHTML}
          </table>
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
      <title>${subject || 'Veille AchatNews'}</title>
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
            ${subject || `Veille du ${new Date().toLocaleDateString('fr-FR')}`}
          </h2>
          
          ${introMessage ? `<div class="intro">${introMessage}</div>` : ''}
          
          <table style="width: 100%; border-collapse: collapse;">
            ${collectionsHTML}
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

// Send via SendGrid
async function sendViaSendGrid(data) {
  const { apiKey, fromEmail, fromName } = EMAIL_CONFIG.sendgrid;
  
  if (!apiKey) {
    throw new Error('SendGrid API key not configured');
  }

  const htmlContent = generateMultiCollectionHTML(data);
  
  const emailData = {
    personalizations: data.recipients.map(recipient => ({
      to: [{ email: recipient }]
    })),
    from: {
      email: fromEmail,
      name: fromName
    },
    subject: data.subject || 'Veille AchatNews',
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
    throw new Error(`SendGrid error: ${response.status} - ${errorText}`);
  }

  return { success: true, service: 'sendgrid' };
}

// Send via Resend
async function sendViaResend(data) {
  const { apiKey, fromEmail } = EMAIL_CONFIG.resend;
  
  if (!apiKey) {
    throw new Error('Resend API key not configured');
  }

  const htmlContent = generateMultiCollectionHTML(data);
  
  const emailData = {
    from: fromEmail,
    to: data.recipients,
    subject: data.subject || 'Veille AchatNews',
    html: htmlContent
  };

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
    throw new Error(`Resend error: ${response.status} - ${errorText}`);
  }

  return { success: true, service: 'resend' };
}

// Main email sending function
async function sendEmail(data) {
  switch (EMAIL_SERVICE) {
    case 'sendgrid':
      return await sendViaSendGrid(data);
    case 'resend':
      return await sendViaResend(data);
    default:
      throw new Error(`Email service '${EMAIL_SERVICE}' not supported`);
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const body = await request.json();
    const tenantContext = request.tenantContext || null;
    const tenantId = tenantContext?.tenantId ?? session.user.tenantId ?? DEFAULT_TENANT_ID;

    // Validation
    if (!body.collectionIds || !Array.isArray(body.collectionIds) || body.collectionIds.length === 0) {
      return NextResponse.json({ error: 'Collection IDs are required' }, { status: 400 });
    }

    if (!body.recipients || !Array.isArray(body.recipients) || body.recipients.length === 0) {
      return NextResponse.json({ error: 'Recipients are required' }, { status: 400 });
    }

    // Fetch collections
    const collections = await Collection.find({
      _id: { $in: body.collectionIds },
      tenantId,
      owner: session.user.id,
      status: { $ne: 'deleted' }
    }).populate('category', 'name color icon').lean();

    if (collections.length !== body.collectionIds.length) {
      return NextResponse.json({ error: 'Some collections not found or not accessible' }, { status: 404 });
    }

    // Fetch articles for each collection
    const articlesByCollection = {};
    for (const collection of collections) {
      articlesByCollection[collection._id] = collection.articles || [];
    }

    // Generate tracking ID
    const trackingId = `multi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Prepare email data
    const emailData = {
      collections,
      articlesByCollection,
      recipients: body.recipients,
      subject: body.subject || `Veille du ${new Date().toLocaleDateString('fr-FR')}`,
      introMessage: body.introMessage || '',
      trackingId,
      senderEmail: body.senderEmail || session.user.email || 'noreply@achatnews.com',
      unsubscribeToken: `unsub_${trackingId}`,
      baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
    };

    // Send email
    const result = await sendEmail(emailData);

    return NextResponse.json({
      success: true,
      message: 'Multi-collection newsletter sent successfully',
      trackingId,
      recipientsCount: body.recipients.length,
      collectionsCount: collections.length,
      service: result.service
    });

  } catch (error) {
    console.error('Error sending multi-collection email:', error);
    return NextResponse.json({ 
      error: 'Failed to send email',
      details: error.message 
    }, { status: 500 });
  }
}
