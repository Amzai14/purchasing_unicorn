import { NextResponse } from 'next/server';

// Fonction pour récupérer les statistiques détaillées
async function getDetailedStats(trackingId) {
  console.log(`[Stats API] Getting detailed stats for trackingId: ${trackingId}`);
  
  const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    console.log(`[Stats API] Using file fallback for trackingId: ${trackingId}`);
    // Fallback: lire depuis le fichier local
    const fs = require('fs');
    const trackingFile = 'email_tracking.json';
    const emailSendsFile = 'email_sends.json';
    
    try {
      if (!fs.existsSync(trackingFile) || !fs.existsSync(emailSendsFile)) {
        console.log(`[Stats API] Files not found: ${trackingFile} or ${emailSendsFile}`);
        return null;
      }
      
      const trackingData = JSON.parse(fs.readFileSync(trackingFile, 'utf8'));
      const emailSends = JSON.parse(fs.readFileSync(emailSendsFile, 'utf8'));
      
      const events = trackingData.filter(event => event.trackingId === trackingId);
      const emailSend = emailSends.find(send => send.trackingId === trackingId);
      
      if (!emailSend) {
        console.log(`[Stats API] No email send found for trackingId: ${trackingId}`);
        return null;
      }
      
      // Compter les ouvertures
      const opens = events.filter(event => event.type === 'open').length;
      
      // Compter les clics par article
      const clicks = events.filter(event => event.type.startsWith('article_'));
      const clicksByArticle = {};
      clicks.forEach(click => {
        const articleIndex = click.type.replace('article_', '');
        clicksByArticle[articleIndex] = (clicksByArticle[articleIndex] || 0) + 1;
      });
      
      const totalClicks = clicks.length;
      const totalRecipients = emailSend?.recipients?.length || 0;
      const openRate = totalRecipients > 0 ? (opens / totalRecipients * 100).toFixed(2) : 0;
      const clickRate = opens > 0 ? (totalClicks / opens * 100).toFixed(2) : 0;
      
      console.log(`[Stats API] File stats for trackingId: ${trackingId}`, {
        opens,
        totalClicks,
        totalRecipients,
        openRate,
        clickRate
      });
      
      return {
        trackingId,
        emailSend,
        opens,
        totalClicks,
        openRate: `${openRate}%`,
        clickRate: `${clickRate}%`,
        clicksByArticle,
        totalRecipients,
        sentAt: emailSend?.sentAt || new Date().toISOString(),
        isTest: emailSend?.isTest || false
      };
    } catch (error) {
      console.error('Failed to read tracking data from file:', error);
      return null;
    }
  }

  try {
    const { MongoClient } = require('mongodb');
    const client = new MongoClient(mongoUri);
    await client.connect();
    
    const db = client.db();
    
    // Récupérer les informations de l'envoi
    const emailSend = await db.collection('email_sends').findOne({ trackingId });
    if (!emailSend) {
      await client.close();
      return null;
    }
    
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
    
    // Récupérer les détails des clics (pour analytics avancés)
    const clickDetails = await db.collection('email_tracking').find({
      trackingId,
      type: { $regex: /^article_/ }
    }).toArray();
    
    await client.close();
    
    // Calculer les taux
    const totalRecipients = emailSend.recipients?.length || 0;
    const totalClicks = clicks.reduce((sum, click) => sum + click.count, 0);
    const openRate = totalRecipients > 0 ? (opens / totalRecipients * 100).toFixed(2) : 0;
    const clickRate = opens > 0 ? (totalClicks / opens * 100).toFixed(2) : 0;
    
    // Organiser les clics par article
    const clicksByArticle = clicks.reduce((acc, click) => {
      const articleIndex = click._id.replace('article_', '');
      acc[articleIndex] = click.count;
      return acc;
    }, {});
    
    return {
      trackingId,
      emailSend,
      opens,
      totalClicks,
      openRate: `${openRate}%`,
      clickRate: `${clickRate}%`,
      clicksByArticle,
      clickDetails,
      totalRecipients,
      sentAt: emailSend.sentAt,
      isTest: emailSend.isTest || false
    };
  } catch (error) {
    console.error('Failed to get detailed stats:', error);
    return null;
  }
}

export async function GET(request, { params }) {
  try {
    const { trackingId } = await params;
    
    console.log(`[Stats API] Request for trackingId: ${trackingId}`);
    
    if (!trackingId) {
      return NextResponse.json({ error: 'Tracking ID requis' }, { status: 400 });
    }

    const stats = await getDetailedStats(trackingId);
    
    if (!stats) {
      console.log(`[Stats API] No stats found for trackingId: ${trackingId}`);
      return NextResponse.json({ error: 'Statistiques non trouvées' }, { status: 404 });
    }

    console.log(`[Stats API] Stats found for trackingId: ${trackingId}`, {
      opens: stats.opens,
      totalClicks: stats.totalClicks,
      totalRecipients: stats.totalRecipients
    });

    return NextResponse.json(stats);

  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des statistiques' },
      { status: 500 }
    );
  }
}

// Endpoint pour supprimer les statistiques (optionnel)
export async function DELETE(request, { params }) {
  try {
    const { trackingId } = await params;
    
    if (!trackingId) {
      return NextResponse.json({ error: 'Tracking ID requis' }, { status: 400 });
    }

    const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
    if (!mongoUri) {
      return NextResponse.json({ error: 'Base de données non configurée' }, { status: 500 });
    }

    const { MongoClient } = require('mongodb');
    const client = new MongoClient(mongoUri);
    await client.connect();
    
    const db = client.db();
    
    // Vérifier que l'envoi existe
    const emailSend = await db.collection('email_sends').findOne({ trackingId });
    if (!emailSend) {
      await client.close();
      return NextResponse.json({ error: 'Envoi non trouvé' }, { status: 404 });
    }
    
    // Supprimer les données de tracking
    await db.collection('email_tracking').deleteMany({ trackingId });
    await db.collection('email_sends').deleteOne({ trackingId });
    
    await client.close();
    
    return NextResponse.json({ success: true, message: 'Statistiques supprimées' });

  } catch (error) {
    console.error('Delete stats error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression des statistiques' },
      { status: 500 }
    );
  }
} 