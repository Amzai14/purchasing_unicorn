import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { getUserTeamContext, checkCollectionAccess } from '@/utils/collectionPermissions';

export async function DELETE(request, { params }) {
  try {
    const { id, commentId } = params || {};

    if (!id || !commentId) {
      return NextResponse.json(
        { success: false, error: 'Identifiants de collection et commentaire requis' },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }

    const decodedCommentId = decodeURIComponent(commentId);

    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) {
      return authError;
    }

    const userId = authResult.user.id;

    await dbConnect();

    const teamContext = await getUserTeamContext(userId);

    const collection = await Collection.findById(id);

    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvee' },
        { status: 404 }
      );
    }

    const access = checkCollectionAccess(collection, userId, teamContext, authResult.user.role);
    const comments = collection.collaboration?.comments || [];
    const targetComment = comments.find(comment => comment && comment._id && comment._id.toString() === decodedCommentId);

    if (!targetComment) {
      return NextResponse.json(
        { success: false, error: 'Commentaire introuvable' },
        { status: 404 }
      );
    }

    const isAuthor = targetComment.author && targetComment.author.toString() === userId;
    const canModerate = access.isOwner || access.canEdit || access.permission === 'admin';

    if (!isAuthor && !canModerate) {
      return NextResponse.json(
        { success: false, error: 'Acces non autorise pour supprimer ce commentaire' },
        { status: 403 }
      );
    }

    const removed = await collection.removeCollaborationComment(decodedCommentId, userId);

    if (!removed) {
      return NextResponse.json(
        { success: false, error: 'Impossible de supprimer le commentaire' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          removed: true,
          commentId: decodedCommentId,
          collaboration: {
            lastCommentAt: collection.collaboration?.lastCommentAt || null,
            lastActivityAt: collection.collaboration?.lastActivityAt || null,
          },
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[API /api/collections/[id]/collaboration/comments/[commentId] DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
