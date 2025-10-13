import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { User } from '@/models/User';
import { Notification } from '@/models/Notification';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { getUserTeamContext, checkCollectionAccess } from '@/utils/collectionPermissions';

function normalizeUser(userDoc) {
  if (!userDoc) {
    return null;
  }

  const source = typeof userDoc.toObject === 'function' ? userDoc.toObject() : userDoc;
  const firstName = source.firstName || source.name || '';
  const lastName = source.lastName || '';
  const email = source.email || null;
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || email || 'Collaborateur';

  return {
    id: source._id ? source._id.toString() : null,
    firstName: firstName || null,
    lastName: lastName || null,
    fullName,
    email,
    avatar: source.avatar || null,
    role: source.role || null,
  };
}

function normalizeRefId(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed && trimmed !== '[object Object]' ? trimmed : null;
  }

  if (value instanceof mongoose.Types.ObjectId) {
    return value.toString();
  }

  if (typeof value === 'object') {
    if (value._id) {
      return normalizeRefId(value._id);
    }

    if (value.id) {
      return normalizeRefId(value.id);
    }

    if (typeof value.toString === 'function') {
      const str = value.toString();
      return str && str !== '[object Object]' ? str : null;
    }
  }

  if (mongoose.Types.ObjectId.isValid(value)) {
    return value.toString();
  }

  return null;
}

async function notifyCollaborators(collection, actor, message, mentions = []) {
  try {
    console.log('[API collaboration comments] Starting notifyCollaborators:', {
      collectionId: collection._id,
      actorId: actor?._id,
      messageLength: message?.length,
      mentionsCount: mentions?.length,
      mentions: mentions.map(m => ({ userId: m.user, position: m.position, length: m.length }))
    });

    const actorId = actor?._id ? actor._id.toString() : null;
    const allCollaborators = collection.getCollaboratorUserIds(true);
    const recipients = allCollaborators.filter(id => id && id !== actorId);

    console.log('[API collaboration comments] All collaborators from collection:', {
      allCollaborators,
      actorId,
      recipients,
      collectionId: collection._id,
      collectionName: collection.name,
      hasSharing: !!collection.sharing,
      sharedWithCount: collection.sharing?.sharedWith?.length || 0
    });

    if (recipients.length === 0) {
      console.log('[API collaboration comments] No recipients found, skipping notification creation');
      return;
    }

    const actorProfile = normalizeUser(actor);
    const title = actorProfile?.fullName
      ? `${actorProfile.fullName} a commenté la collection "${collection.name}"`
      : `Nouveau commentaire dans la collection "${collection.name}"`;

    const summary = message.length > 140 ? `${message.slice(0, 137)}...` : message;

    // Create notifications for all collaborators
    const notificationPayload = recipients.map(userId => {
      const isMentioned = mentions.some(mention => mention.user && mention.user.toString() === userId);
      const notificationTitle = isMentioned 
        ? `${actorProfile?.fullName || 'Quelqu\'un'} vous a mentionné dans un commentaire`
        : title;
      
      console.log('[API collaboration comments] Creating notification for user:', {
        userId,
        isMentioned,
        notificationTitle: notificationTitle.substring(0, 50) + '...'
      });
      
      return {
        user: userId,
        type: 'user_activity',
        category: isMentioned ? 'invitation' : 'update',
        priority: isMentioned ? 'high' : 'normal',
        content: {
          title: notificationTitle,
          message: isMentioned ? `Vous avez été mentionné: ${message}` : message,
          summary: isMentioned ? `Mention: ${summary}` : summary,
        },
        resource: {
          type: 'collection',
          id: collection._id,
          url: `/collections/${collection._id}`,
        },
        channels: {
          inApp: true,
          email: false,
          push: false,
          sms: false,
          webhook: false,
        },
      };
    });

    console.log('[API collaboration comments] Notification payload created:', {
      payloadCount: notificationPayload.length,
      mentionedUsers: notificationPayload.filter(n => n.category === 'invitation').length,
      regularUsers: notificationPayload.filter(n => n.category === 'update').length
    });

    if (notificationPayload.length > 0) {
      const result = await Notification.insertMany(notificationPayload);
      console.log('[API collaboration comments] Notifications created successfully:', {
        insertedCount: result.length,
        collectionId: collection._id,
        insertedIds: result.map(r => r._id)
      });
    }
  } catch (error) {
    console.error('[API collaboration comments] Failed to create notifications:', error);
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = params || {};

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID de collection requis' },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const metadata = body?.metadata && typeof body.metadata === 'object' ? body.metadata : {};

    console.log('[API collaboration comments] POST request received:', {
      collectionId: id,
      messageLength: message?.length,
      messagePreview: message?.substring(0, 100),
      hasMetadata: Object.keys(metadata).length > 0,
      message: message,
      hasMentions: message?.includes('@')
    });

    if (!message) {
      return NextResponse.json(
        { success: false, error: 'Le contenu du commentaire est requis' },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { success: false, error: 'Le commentaire ne peut pas depasser 2000 caracteres' },
        { status: 400 }
      );
    }

    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) {
      return authError;
    }

    const userId = authResult.user.id;
    console.log('[API collaboration comments] User authenticated:', { userId });

    await dbConnect();

    const teamContext = await getUserTeamContext(userId);

    const collection = await Collection.findById(id)
      .populate([
        { path: 'sharing.sharedWith.user', select: 'firstName lastName email avatar role' },
      ]);

    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvee' },
        { status: 404 }
      );
    }

    const access = checkCollectionAccess(collection, userId, teamContext, authResult.user.role, authResult.user.organizationRole);
    const canComment = access.isOwner || access.canEdit || access.canComment || access.permission === 'comment' || access.permission === 'contributor';
    if (!canComment) {
      return NextResponse.json(
        { success: false, error: 'Acces non autorise pour commenter cette collection' },
        { status: 403 }
      );
    }

    const actor = await User.findById(userId).select('firstName lastName email avatar role');

    console.log('[API collaboration comments] Creating comment via addCollaborationComment:', {
      userId,
      messageLength: message.length,
      collectionId: collection._id
    });

    const createdComment = await collection.addCollaborationComment(userId, message, metadata);

    console.log('[API collaboration comments] Comment created successfully:', {
      commentId: createdComment._id,
      messageLength: createdComment.message?.length,
      mentionsCount: createdComment.mentions?.length || 0,
      mentions: createdComment.mentions?.map(m => ({ userId: m.user, position: m.position, length: m.length })) || []
    });

    // Get mentions from the created comment
    const mentions = createdComment.mentions || [];
    
    try {
      await notifyCollaborators(collection, actor, message, mentions);
    } catch (notificationError) {
      console.error('[API collaboration comments] Notification creation failed, but comment was created:', notificationError);
      // Don't fail the entire request if notifications fail
    }

    const payload = {
      id: createdComment._id ? createdComment._id.toString() : null,
      message: createdComment.message,
      metadata: createdComment.metadata || {},
      createdAt: createdComment.createdAt || new Date(),
      updatedAt: createdComment.updatedAt || createdComment.createdAt || new Date(),
      author: normalizeUser(actor),
      collaboration: {
        lastCommentAt: collection.collaboration?.lastCommentAt || null,
        lastActivityAt: collection.collaboration?.lastActivityAt || null,
      },
    };

    return NextResponse.json({ success: true, data: payload }, { status: 201 });
  } catch (error) {
    console.error('[API /api/collections/[id]/collaboration/comments POST] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

