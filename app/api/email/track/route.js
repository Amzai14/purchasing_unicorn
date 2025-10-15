import { NextResponse } from 'next/server';

// Fonction pour sauvegarder les événements de tracking
async function saveTrackingEvent(eventData) {
  // Toujours logger l'événement pour debug
  console.log('Tracking event:', eventData);
  
  const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    // Fallback: sauvegarder dans un fichier local
    const fs = require('fs');
    const trackingFile = 'email_tracking.json';
    
    try {
      let trackingData = [];
      if (fs.existsSync(trackingFile)) {
        trackingData = JSON.parse(fs.readFileSync(trackingFile, 'utf8'));
      }
      trackingData.push(eventData);
      fs.writeFileSync(trackingFile, JSON.stringify(trackingData, null, 2));
      console.log('Tracking event saved to file');
    } catch (error) {
      console.error('Failed to save tracking event to file:', error);
    }
    return;
  }

  try {
    const { MongoClient } = require('mongodb');
    const client = new MongoClient(mongoUri);
    await client.connect();
    
    const db = client.db();
    await db.collection('email_tracking').insertOne({
      ...eventData,
      timestamp: new Date(),
      userAgent: eventData.userAgent || 'unknown',
      ip: eventData.ip || 'unknown'
    });
    
    await client.close();
  } catch (error) {
    console.error('Failed to save tracking event:', error);
  }
}

// Fonction pour récupérer les statistiques de tracking
async function getTrackingStats(trackingId) {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    return null;
  }

  try {
    const { MongoClient } = require('mongodb');
    const client = new MongoClient(mongoUri);
    await client.connect();
    
    const db = client.db();
    
    // Compter les ouvertures
    const opens = await db.collection('email_tracking').countDocuments({
      trackingId,
      type: 'open'
    });
    
    // Compter les clics par article
    const clicks = await db.collection('email_tracking').aggregate([
      { $match: { trackingId, type: { $regex: /^article_/ } } },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]).toArray();
    
    await client.close();
    
    return {
      opens,
      clicks: clicks.reduce((acc, click) => {
        acc[click._id] = click.count;
        return acc;
      }, {}),
      totalClicks: clicks.reduce((sum, click) => sum + click.count, 0)
    };
  } catch (error) {
    console.error('Failed to get tracking stats:', error);
    return null;
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const trackingId = searchParams.get('id');
    const url = searchParams.get('url');
    
    if (!type || !trackingId) {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 });
    }

    // Récupérer les informations de la requête
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';

    const eventData = {
      trackingId,
      type,
      userAgent,
      ip,
      timestamp: new Date()
    };

    // Traitement selon le type d'événement
    if (type === 'open') {
      // Tracking d'ouverture - retourner un pixel transparent
      await saveTrackingEvent(eventData);
      
      const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
      
      return new NextResponse(pixel, {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
    } 
    else if (type.startsWith('article_')) {
      // Tracking de clic sur article - rediriger vers l'URL originale
      await saveTrackingEvent({
        ...eventData,
        originalUrl: url
      });
      
      // Rediriger vers l'URL originale
      if (url) {
        return NextResponse.redirect(url);
      } else {
        return NextResponse.json({ error: 'URL manquante' }, { status: 400 });
      }
    }
    else {
      return NextResponse.json({ error: 'Type de tracking non supporté' }, { status: 400 });
    }

  } catch (error) {
    console.error('Tracking error:', error);
    return NextResponse.json({ error: 'Erreur de tracking' }, { status: 500 });
  }
}

// Endpoint pour récupérer les statistiques
export async function POST(request) {
  try {
    const { trackingId } = await request.json();
    
    if (!trackingId) {
      return NextResponse.json({ error: 'Tracking ID requis' }, { status: 400 });
    }

    const stats = await getTrackingStats(trackingId);
    
    if (!stats) {
      return NextResponse.json({ error: 'Statistiques non disponibles' }, { status: 404 });
    }

    return NextResponse.json(stats);

  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Erreur lors de la récupération des statistiques' }, { status: 500 });
  }
} 