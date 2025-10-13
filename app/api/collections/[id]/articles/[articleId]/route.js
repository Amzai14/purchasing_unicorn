import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { getUserTeamContext, checkCollectionAccess } from '@/utils/collectionPermissions';
import mongoose from 'mongoose';

/**
 * API Route pour supprimer un article d'une collection
 * DELETE /api/collections/:id/articles/:articleId - Retirer un article d'une collection
 */

/**
 * Retirer un article d'une collection
 * @param {string} id - ID de la collection
 * @param {string} articleId - ID de l'article à retirer
 */
export async function DELETE(request, { params }) {
  try {
    const { id, articleId: rawArticleId } = await params;
    
    // Decode the articleId in case it was URL-encoded (e.g., for URLs as IDs)
    const articleId = decodeURIComponent(rawArticleId);
    
    if (!id || !articleId) {
      return NextResponse.json(
        { success: false, error: 'ID de collection et ID d\'article requis' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId for collection
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }
    
    // Verify authentication
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;
    
    const userId = authResult.user.id;
    
    await dbConnect();
    
    // Get user's team context for sharing permissions
    const teamContext = await getUserTeamContext(userId);
    
    const collection = await Collection.findById(id);
    
    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvée' },
        { status: 404 }
      );
    }
    
    // Check authorization - user needs edit permission to remove articles
    const access = checkCollectionAccess(collection, userId, teamContext, authResult.user.role);
    if (!access.canEdit) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé - permission d\'édition requise' },
        { status: 403 }
      );
    }
    
    // Remove the article using the model method
    await collection.removeArticle(articleId);
    
    return NextResponse.json({
      success: true,
      message: 'Article retiré de la collection',
      collection
    }, { status: 200 });
  } catch (error) {
    console.error('Erreur API collections DELETE article:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}