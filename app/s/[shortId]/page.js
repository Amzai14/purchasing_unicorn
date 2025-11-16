import { redirect } from 'next/navigation';
import connectDB from '@/lib/mongodb';
import { ShortLink } from '@/models/ShortLink';

export default async function ShortLinkRedirect({ params }) {
  try {
    console.log('[ShortLink] Starting redirect for shortId:', params.shortId);
    
    await connectDB();
    console.log('[ShortLink] Database connected');
    
    const { shortId } = params;
    
    if (!shortId) {
      console.log('[ShortLink] No shortId provided, redirecting to home');
      redirect('/');
    }

    console.log('[ShortLink] Looking for shortId:', shortId);
    const shortLink = await ShortLink.findOne({ shortId });
    console.log('[ShortLink] Found shortLink:', shortLink ? 'Yes' : 'No');
    
    if (!shortLink) {
      console.log('[ShortLink] ShortLink not found, redirecting to home');
      redirect('/');
    }

    console.log('[ShortLink] Original URL:', shortLink.originalUrl);
    
    // Incrémenter le compteur de clics
    await ShortLink.findByIdAndUpdate(shortLink._id, {
      $inc: { clickCount: 1 }
    });
    console.log('[ShortLink] Click count incremented');

    // Rediriger vers l'URL originale
    console.log('[ShortLink] Redirecting to:', shortLink.originalUrl);
    redirect(shortLink.originalUrl);

  } catch (error) {
    console.error('[ShortLink] Error in short link redirect:', error);
    redirect('/');
  }
}
