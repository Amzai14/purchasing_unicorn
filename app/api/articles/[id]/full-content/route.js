import { NextResponse } from 'next/server';
import { scrapeArticleContent } from '@/services/articleScrapingService';

export async function GET(request, { params }) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Article ID is required' },
        { status: 400 }
      );
    }
    
    // Décoder l'ID qui peut être une URL encodée
    const articleUrl = decodeURIComponent(id);
    
    // Vérifier que c'est une URL valide
    try {
      new URL(articleUrl);
    } catch {
      return NextResponse.json(
        { error: 'Invalid article URL' },
        { status: 400 }
      );
    }
    
    const searchParams = request.nextUrl?.searchParams;
    const fallbackData = searchParams
      ? {
          title: searchParams.get('title') || undefined,
          excerpt: searchParams.get('excerpt') || undefined,
          sourceName: searchParams.get('sourceName') || undefined,
          sourceUrl: searchParams.get('sourceUrl') || undefined,
          image: searchParams.get('image') || undefined,
        }
      : undefined;

    console.log(`[API] Fetching full content for article: ${articleUrl}`);
    
    const content = await scrapeArticleContent(articleUrl, fallbackData);
    
    console.log(`[API] Scraped content result:`, {
      hasTitle: !!content?.title,
      hasContent: !!content?.content,
      contentLength: content?.content?.length || 0,
      hasImage: !!content?.image,
      contentKeys: content ? Object.keys(content) : []
    });
    
    return NextResponse.json({
      success: true,
      data: content
    });
    
  } catch (error) {
    console.error('[API] Error fetching full content:', error);
    
    // Si c'est une erreur du scraping service, retourner un message plus précis
    const errorMessage = error.message || 'Failed to fetch article content';
    const statusCode = errorMessage.includes('HTTP') ? 502 : 500;
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch article content',
        message: errorMessage 
      },
      { status: statusCode }
    );
  }
}

