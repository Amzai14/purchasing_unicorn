import { NextResponse } from 'next/server';

// Fonction pour sauvegarder un désabonnement
async function saveUnsubscribe(token, email) {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    return;
  }

  try {
    const { MongoClient } = require('mongodb');
    const client = new MongoClient(mongoUri);
    await client.connect();
    
    const db = client.db();
    await db.collection('email_unsubscribes').insertOne({
      token,
      email,
      timestamp: new Date(),
      ip: 'unknown' // Sera rempli par le tracking
    });
    
    await client.close();
  } catch (error) {
    console.error('Failed to save unsubscribe:', error);
  }
}

// Fonction pour vérifier si un email est désabonné
async function isUnsubscribed(email) {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    return false;
  }

  try {
    const { MongoClient } = require('mongodb');
    const client = new MongoClient(mongoUri);
    await client.connect();
    
    const db = client.db();
    const unsubscribe = await db.collection('email_unsubscribes').findOne({ email });
    
    await client.close();
    
    return !!unsubscribe;
  } catch (error) {
    console.error('Failed to check unsubscribe status:', error);
    return false;
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    
    if (!token) {
      return NextResponse.json({ error: 'Token de désabonnement requis' }, { status: 400 });
    }

    // Récupérer les informations de la requête
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';

    // Sauvegarder le désabonnement
    await saveUnsubscribe(token, 'unknown'); // L'email sera récupéré depuis le token si nécessaire

    // Retourner une page de confirmation de désabonnement
    const html = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Désabonnement - AchatNews</title>
        <style>
          body { 
            margin: 0; 
            padding: 0; 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background-color: #f8fafc;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
          }
          .container { 
            max-width: 500px; 
            margin: 0 auto; 
            background-color: #ffffff;
            border-radius: 12px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            padding: 48px;
            text-align: center;
          }
          .logo { 
            width: 64px; 
            height: 64px; 
            background-color: #3b82f6; 
            border-radius: 16px; 
            display: inline-flex; 
            align-items: center; 
            justify-content: center; 
            color: white; 
            font-weight: 600; 
            font-size: 28px;
            margin-bottom: 24px;
          }
          h1 { 
            margin: 0 0 16px 0; 
            font-size: 24px; 
            font-weight: 600; 
            color: #111827; 
          }
          p { 
            margin: 0 0 24px 0; 
            color: #6b7280; 
            line-height: 1.6; 
          }
          .button { 
            display: inline-block;
            padding: 12px 24px;
            background-color: #3b82f6;
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 500;
            transition: background-color 0.2s;
          }
          .button:hover { 
            background-color: #2563eb; 
          }
          .info { 
            margin-top: 32px;
            padding: 16px;
            background-color: #f8fafc;
            border-radius: 8px;
            font-size: 14px;
            color: #6b7280;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="logo">A</div>
          <h1>Désabonnement confirmé</h1>
          <p>
            Vous avez été désabonné avec succès de nos newsletters AchatNews.
            Vous ne recevrez plus d'emails de notre part.
          </p>
          <a href="/" class="button">Retour à AchatNews</a>
          <div class="info">
            <p>
              <strong>Besoin d'aide ?</strong><br>
              Si vous avez des questions ou souhaitez vous réabonner, 
              contactez-nous à support@achatnews.com
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Unsubscribe error:', error);
    return NextResponse.json({ error: 'Erreur lors du désabonnement' }, { status: 500 });
  }
}

// Endpoint pour vérifier le statut de désabonnement
export async function POST(request) {
  try {
    const { email } = await request.json();
    
    if (!email) {
      return NextResponse.json({ error: 'Email requis' }, { status: 400 });
    }

    const isUnsubscribed = await isUnsubscribed(email);
    
    return NextResponse.json({ 
      email, 
      unsubscribed: isUnsubscribed 
    });

  } catch (error) {
    console.error('Check unsubscribe error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la vérification du statut' },
      { status: 500 }
    );
  }
} 