import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { dbConnect } from '../../../../lib/mongodb.js';
import { Collection } from '../../../../models/Collection.js';
import { User } from '../../../../models/User.js';
import { Notification } from '../../../../models/Notification.js';
import { verifyAuth, createAuthResponse } from '../../../../lib/auth.js';
import { getUserTeamContext, checkCollectionAccess } from '../../../../../utils/collectionPermissions.js';

function normalizeUser(userDoc) {
  if (!userDoc) return null;
  return {
    _id: userDoc._id,
    id: userDoc._id?.toString(),
    firstName: userDoc.firstName || '',
    lastName: userDoc.lastName || '',
    fullName: `${userDoc.firstName || ''} ${userDoc.lastName || ''}`.trim() || userDoc.email || 'Utilisateur',
    email: userDoc.email || '',
    avatar: userDoc.avatar || null,
    role: userDoc.role || 'user',
  };
}

async function notifyCollaborators(collection, actor, message, mentions = []) {
  try {
    console.log('[API comments] Starting notifyCollaborators:', {
      collectionId: collection._id,
      actorId: actor?._id,
      messageLength: message?.length,
      mentionsCount: mentions?.length,
      mentions: mentions.map(m => ({ userId: m.user, position: m.position, length: m.length }))
    });

    const actorId = actor?._id ? actor._id.toString() : null;
    const allCollaborators = collection.getCollaboratorUserIds(true);
    const recipients = allCollaborators.filter(id => id && id !== actorId);

    console.log('[API comments] All collaborators from collection:', {
      allCollaborators,
      actorId,
      recipients,
      collectionId: collection._id,
      collectionName: collection.name,
      hasSharing: !!collection.sharing,
      sharedWithCount: collection.sharing?.sharedWith?.length || 0
    });

    if (recipients.length === 0) {
      console.log('[API comments] No recipients found, skipping notification creation');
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
      
      console.log('[API comments] Creating notification for user:', {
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

    console.log('[API comments] Notification payload created:', {
      payloadCount: notificationPayload.length,
      mentionedUsers: notificationPayload.filter(n => n.category === 'invitation').length,
      regularUsers: notificationPayload.filter(n => n.category === 'update').length
    });

    if (notificationPayload.length > 0) {
      const result = await Notification.insertMany(notificationPayload);
      console.log('[API comments] Notifications created successfully:', {
        insertedCount: result.length,
        collectionId: collection._id,
        insertedIds: result.map(r => r._id)
      });
    }
  } catch (error) {
    console.error('[API comments] Failed to create notifications:', error);
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = params || {};
    const body = await request.json();
    const { message, metadata = {} } = body;

    console.log('[API comments] POST request received:', {
      collectionId: id,
      messageLength: message?.length,
      messagePreview: message?.substring(0, 100),
      hasMetadata: Object.keys(metadata).length > 0,
      message: message,
      hasMentions: message?.includes('@')
    });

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

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Le message ne peut pas etre vide' },
        { status: 400 }
      );
    }

    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) {
      return authError;
    }

    const userId = authResult.user.id;
    console.log('[API comments] User authenticated:', { userId });

    await dbConnect();

    const teamContext = await getUserTeamContext(userId);

    // Fetch collection to check access
    const collection = await Collection.findById(id)
      .select('name owner team sharing status collaboration')
      .populate([
        { path: 'owner', select: 'firstName lastName email' },
        { path: 'sharing.sharedWith.user', select: 'firstName lastName email' },
        { path: 'sharing.sharedWith.team', select: 'name slug' },
      ]);

    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvee' },
        { status: 404 }
      );
    }

    const access = checkCollectionAccess(collection, userId, teamContext, authResult.user.role);
    
    // Check if user has permission to comment
    const ownerId = (collection.owner?._id || collection.owner)?.toString?.() || null;
    const sharedWith = Array.isArray(collection?.sharing?.sharedWith) ? collection.sharing.sharedWith : [];
    const hasDirectShare = sharedWith.some(entry => {
      const shareUser = entry?.user;
      const shareUserId = (shareUser?._id || shareUser)?.toString?.();
      return shareUserId && shareUserId === userId;
    });
    const hasTeamShare = sharedWith.some(entry => {
      const shareTeam = entry?.team;
      const shareTeamId = (shareTeam?._id || shareTeam)?.toString?.();
      return shareTeamId && Array.isArray(teamContext?.ids) && teamContext.ids.includes(shareTeamId);
    });
    const hasPublicView = Boolean(collection?.sharing?.isPublic);
    const hasOwnerAccess = ownerId && ownerId === userId;

    // Organization owners and admins can always comment
    const isOrgOwner = authResult.user.organizationRole === 'owner';
    const isOrgAdmin = authResult.user.organizationRole === 'admin';
    
    // Prioritize owner access and organization roles
    const canComment = hasOwnerAccess || isOrgOwner || isOrgAdmin || access.canComment || hasDirectShare || hasTeamShare || (hasPublicView && collection.sharing?.publicAccess === 'comment');

    // Debug logging for permission issues
    console.log('[API comments] Permission check:', {
      userId,
      ownerId,
      hasOwnerAccess,
      isOrgOwner,
      isOrgAdmin,
      accessCanComment: access.canComment,
      hasDirectShare,
      hasTeamShare,
      canComment,
      collectionId: collection._id
    });

    if (!canComment) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Permission insuffisante pour commenter' 
        },
        { status: 403 }
      );
    }

    // Add the comment with mentions
    console.log('[API comments] Creating comment via addCollaborationComment:', {
      userId,
      messageLength: message.length,
      collectionId: collection._id
    });

    const comment = await collection.addCollaborationComment(userId, message, metadata);

    // Fetch the created comment with populated data
    const createdComment = await Collection.findById(id)
      .select('collaboration.comments')
      .populate('collaboration.comments.author', 'firstName lastName email avatar role')
      .populate('collaboration.comments.mentions.user', 'firstName lastName email avatar role')
      .then(col => col.collaboration.comments.find(c => c._id.toString() === comment._id.toString()));

    if (!createdComment) {
      console.error('[API comments] Failed to fetch created comment');
      return NextResponse.json(
        { success: false, error: 'Erreur lors de la creation du commentaire' },
        { status: 500 }
      );
    }

    console.log('[API comments] Comment created successfully:', {
      commentId: createdComment._id,
      messageLength: createdComment.message?.length,
      mentionsCount: createdComment.mentions?.length || 0,
      mentions: createdComment.mentions?.map(m => ({ userId: m.user?._id || m.user, position: m.position, length: m.length })) || []
    });

    // Get the actor (comment author) for notifications
    const actor = await User.findById(userId).select('firstName lastName email avatar role');
    
    // Get mentions from the created comment
    const mentions = (createdComment.mentions || [])
      .filter(m => m && m.user)
      .map(mention => ({
        user: (mention.user._id || mention.user).toString(),
        position: mention.position,
        length: mention.length
      }));
    
    console.log('[API comments] Created comment with mentions:', {
      commentId: createdComment._id,
      mentionsCount: mentions.length,
      mentions: mentions.map(m => m.user),
      originalMentions: createdComment.mentions?.map(m => ({
        user: m.user?._id || m.user,
        position: m.position,
        length: m.length
      }))
    });
    
    // Send notifications to collaborators
    try {
      await notifyCollaborators(collection, actor, message, mentions);
    } catch (notificationError) {
      console.error('[API comments] Notification creation failed, but comment was created:', notificationError);
      // Don't fail the entire request if notifications fail
    }

    // Format the response
    const responseComment = {
      id: createdComment._id.toString(),
      message: createdComment.message,
      metadata: createdComment.metadata || {},
      mentions: (createdComment.mentions || []).map(mention => ({
        user: {
          id: mention.user._id.toString(),
          firstName: mention.user.firstName,
          lastName: mention.user.lastName,
          fullName: `${mention.user.firstName} ${mention.user.lastName}`.trim(),
          email: mention.user.email,
          avatar: mention.user.avatar,
          role: mention.user.role,
        },
        position: mention.position,
        length: mention.length,
      })),
      createdAt: createdComment.createdAt,
      updatedAt: createdComment.updatedAt,
      resolvedAt: createdComment.resolvedAt,
      author: {
        id: createdComment.author._id.toString(),
        firstName: createdComment.author.firstName,
        lastName: createdComment.author.lastName,
        fullName: `${createdComment.author.firstName} ${createdComment.author.lastName}`.trim(),
        email: createdComment.author.email,
        avatar: createdComment.author.avatar,
        role: createdComment.author.role,
      },
    };

    return NextResponse.json({ 
      success: true, 
      data: responseComment
    }, { status: 201 });

  } catch (error) {
    console.error('[API /api/collections/[id]/comments POST] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
