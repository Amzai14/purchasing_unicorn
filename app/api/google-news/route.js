// app/api/google-news/route.js
import { NextResponse } from 'next/server';
// Utiliser undici pour les fetch côté serveur si disponible et configuré, sinon le fetch global de Node.js
// Assurez-vous qu'undici est listé dans vos dépendances si vous choisissez de l'utiliser explicitement.
// Pour cet exemple, nous utilisons le fetch global disponible dans les versions récentes de Node.js et Next.js.

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const googleNewsUrl = `https://news.google.com/rss/search?${searchParams.toString()}`;

  try {
    const res = await fetch(googleNewsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AchatNews/1.0; +https://achatnews.com/bot.html)' // Bonnes pratiques: identifier votre bot
      }
    });

    if (!res.ok) {
      // Transférer le statut d'erreur de Google News si la requête échoue
      const errorText = await res.text();
      console.error(`Erreur lors de l'appel à Google News API (${googleNewsUrl}): ${res.status} ${res.statusText}`, errorText);
      return new NextResponse(errorText || `Erreur ${res.status} lors de la récupération du flux Google News.`, {
        status: res.status,
        headers: { 'Content-Type': 'text/plain' },
      });
    }

    const xml = await res.text();
    return new NextResponse(xml, { 
      status: 200,
      headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } 
    });

  } catch (error) {
    console.error(`Erreur interne du serveur proxy pour Google News (${googleNewsUrl}):`, error);
    return new NextResponse('Erreur interne du serveur lors de la tentative de récupération du flux Google News.', {
      status: 500,
      headers: { 'Content-Type': 'text/plain' },
    });
  }
}