import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import connectDB from '@/lib/mongodb';
import { ShortLink } from '@/models/ShortLink';

export async function POST(request) {
  try {
    await connectDB();
    
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // Vérifier si l'URL est déjà raccourcie
    const existingLink = await ShortLink.findOne({ originalUrl: url });
    if (existingLink) {
      return NextResponse.json({ 
        shortUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/s/${existingLink.shortId}`,
        originalUrl: existingLink.originalUrl
      });
    }

    // Créer un nouveau lien court
    const shortId = uuidv4().substring(0, 8);
    const shortLink = new ShortLink({
      shortId,
      originalUrl: url,
      createdAt: new Date()
    });

    await shortLink.save();

    const shortUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/s/${shortId}`;

    return NextResponse.json({ 
      shortUrl,
      originalUrl: url
    });

  } catch (error) {
    console.error('Error creating short link:', error);
    return NextResponse.json({ error: 'Failed to create short link' }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    await connectDB();
    
    const { searchParams } = new URL(request.url);
    const shortId = searchParams.get('id');
    
    if (!shortId) {
      return NextResponse.json({ error: 'Short ID is required' }, { status: 400 });
    }

    const shortLink = await ShortLink.findOne({ shortId });
    
    if (!shortLink) {
      return NextResponse.json({ error: 'Short link not found' }, { status: 404 });
    }

    // Rediriger vers l'URL originale
    return NextResponse.redirect(shortLink.originalUrl);

  } catch (error) {
    console.error('Error retrieving short link:', error);
    return NextResponse.json({ error: 'Failed to retrieve short link' }, { status: 500 });
  }
}









