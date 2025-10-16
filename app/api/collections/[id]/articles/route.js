import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { auth } from '../../../../../auth';
import { withTenantContext } from '@/lib/tenantContext';
import { getUserTeamContext, checkCollectionAccess } from '@/utils/collectionPermissions';
import mongoose from 'mongoose';

/**
 * API Route pour gérer les articles dans une collection
 * GET /api/collections/:id/articles - Récupérer les articles d'une collection
 * POST /api/collections/:id/articles - Ajouter un article à une collection
 */

/**
 * Récupérer les articles d'une collection
 * @param {string} id - ID de la collection
 */
export const GET = withTenantContext(async function(request, { params }) {
  try {
    const { id } = await params;
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID de collection requis' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }
    
    // Verify authentication
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    const userId = session.user.id;
    
    await dbConnect();
    
    // Get user's team context for sharing permissions
    const teamContext = await getUserTeamContext(userId);
    
    const collection = await Collection.findOne({ 
      _id: id, 
      tenantId: tenantContext.tenantId 
    });
    
    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvée' },
        { status: 404 }
      );
    }
    
    // Check authorization - user needs view permission
    const access = checkCollectionAccess(collection, userId, teamContext, session.user.role);
    if (!access.canView) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé' },
        { status: 403 }
      );
    }
    
    return NextResponse.json({
      success: true,
      articles: collection.articles
    }, { status: 200 });
  } catch (error) {
    console.error('Erreur API collections articles GET:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});

/**
 * Ajouter un article à une collection
 * @param {string} id - ID de la collection
 */
export const POST = withTenantContext(async function(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID de collection requis' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }
    
    // Verify authentication
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    const userId = session.user.id;
    
    await dbConnect();
    
    // Get user's team context for sharing permissions
    const teamContext = await getUserTeamContext(userId);
    
    // Validate request body
    if (!body.article && !body.articleId) {
      return NextResponse.json(
        { success: false, error: 'Article invalide - données manquantes' },
        { status: 400 }
      );
    }
    
    // If full article object provided, validate required fields
    if (body.article && ((!body.article.id && !body.article.articleId) || !body.article.title)) {
      return NextResponse.json(
        { success: false, error: 'Article invalide - données manquantes' },
        { status: 400 }
      );
    }
    
    const collection = await Collection.findOne({ 
      _id: id, 
      tenantId: tenantContext.tenantId 
    });
    
    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvée' },
        { status: 404 }
      );
    }
    
    // Check authorization - user needs edit or contributor permission to add articles
    const access = checkCollectionAccess(collection, userId, teamContext, session.user.role);
    if (!access.canEdit && !access.canAdd) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé - permission d\'ajout requise' },
        { status: 403 }
      );
    }
    
    // Extract article data
    let articleData;
    if (body.article) {
      articleData = {
        articleId: body.article.id || body.article.articleId,
        title: body.article.title,
        link: body.article.link || body.article.url,
        sourceName: body.article.sourceName || body.article.source,
        sourceUrl: body.article.sourceUrl || '',
        imageUrl: body.article.imageUrl || body.article.image,
        pubDate: body.article.pubDate || body.article.publishedDate || body.article.isoDate,
        description: body.article.description || body.article.contentSnippet,
        content: body.article.content
      };
    } else {
      // If only articleId provided, create minimal article object
      articleData = {
        articleId: body.articleId,
        title: 'Titre non disponible'
      };
    }
    
    // Check if article already exists
    const exists = collection.articles.some(a => a.articleId === articleData.articleId);
    if (exists) {
      return NextResponse.json(
        { success: false, error: 'Cet article est déjà dans la collection' },
        { status: 409 }
      );
    }
    
    // Use the collection's addArticle method
    await collection.addArticle(articleData);
    
    return NextResponse.json({
      success: true,
      message: 'Article ajouté à la collection',
      collection
    }, { status: 201 });
  } catch (error) {
    console.error('Erreur API collections articles POST:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return NextResponse.json(
        { success: false, error: 'Données d\'article invalides', details: error.message },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});

/**
 * Méthodes non autorisées
 */
export async function PUT() {
  return NextResponse.json(
    { success: false, error: 'Méthode non autorisée' },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { success: false, error: 'Méthode non autorisée' },
    { status: 405 }
  );
}
