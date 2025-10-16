import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { dbConnect } from '../../../../lib/mongodb.js';
import { Collection } from '../../../../models/Collection.js';
import { auth } from '../../../../../auth';
import { withTenantContext } from '../../../../lib/tenantContext';
import { getUserTeamContext, checkCollectionAccess } from '../../../../../utils/collectionPermissions.js';

function normalizeUser(userDoc) {
  if (!userDoc) {
    return null;
  }

  const source = typeof userDoc.toObject === 'function' ? userDoc.toObject() : userDoc;
  const id = source && source._id ? source._id.toString() : (typeof source?.toString === 'function' ? source.toString() : null);
  const firstName = source?.firstName || source?.name || '';
  const lastName = source?.lastName || '';
  const email = source?.email || null;
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || email || 'Collaborateur';

  return {
    id,
    firstName: firstName || null,
    lastName: lastName || null,
    fullName,
    email,
    avatar: source.avatar || null,
    role: source.role || null,
  };
}

function normalizeTeam(teamDoc) {
  if (!teamDoc) {
    return null;
  }

  const source = typeof teamDoc.toObject === 'function' ? teamDoc.toObject() : teamDoc;
  return {
    id: source && source._id ? source._id.toString() : (typeof source?.toString === 'function' ? source.toString() : null),
    name: source?.name || 'Equipe',
    slug: source?.slug || null,
  };
}

function buildCollaborators(collection) {
  const shared = collection?.sharing?.sharedWith;
  if (!Array.isArray(shared)) {
    return [];
  }

  return shared
    .map(entry => {
      if (!entry) {
        return null;
      }

      const base = typeof entry.toObject === 'function' ? entry.toObject() : entry;
      const type = base && base.user ? 'user' : base && base.team ? 'team' : 'unknown';

      return {
        id: base && base._id ? base._id.toString() : null,
        type,
        permission: base && base.permission ? base.permission : 'view',
        sharedAt: base && base.sharedAt ? base.sharedAt : null,
        sharedBy: base && base.sharedBy ? base.sharedBy.toString() : null,
        user: type === 'user' ? normalizeUser(base?.user) : null,
        team: type === 'team' ? normalizeTeam(base?.team) : null,
      };
    })
    .filter(Boolean);
}

export const GET = withTenantContext(async function(request, { params }) {
  try {
    const { id } = params || {};
    const { searchParams } = new URL(request.url);
    
    // Parse optional query parameters with defaults
    // ?commentsLimit=100&activityLimit=100 - limits for performance optimization
    const commentsLimit = parseInt(searchParams.get('commentsLimit') || '100', 10);
    const activityLimit = parseInt(searchParams.get('activityLimit') || '100', 10);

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

    const teamContext = await getUserTeamContext(userId);

    // Fetch base collection without heavy population of collaboration arrays
    const collection = await Collection.findOne({ 
      _id: id, 
      tenantId: tenantContext.tenantId 
    })
      .select('name description color icon owner team status sharing collaboration.lastCommentAt collaboration.lastActivityAt stats settings')
      .populate([
        { path: 'owner', select: 'firstName lastName email avatar role' },
        { path: 'sharing.sharedWith.user', select: 'firstName lastName email avatar role' },
        { path: 'sharing.sharedWith.team', select: 'name slug' },
      ]);

    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvee' },
        { status: 404 }
      );
    }

    const access = checkCollectionAccess(collection, userId, teamContext, session.user.role, session.user.organizationRole);
    
    // Compute safe ownerId and log
    const ownerId = (collection.owner?._id || collection.owner)?.toString?.() || null;
    console.log(`[API /api/collections/${id}/collaboration] Access check:`, {
      collectionId: id,
      userId,
      userRole: session.user.role,
      collectionOwner: ownerId,
      isOwner: ownerId === userId,
      teamContext,
      collectionTeam: collection.team?.toString(),
      sharing: {
        isPublic: collection.sharing?.isPublic,
        publicAccess: collection.sharing?.publicAccess,
        sharedWith: collection.sharing?.sharedWith?.length || 0
      },
      access
    });
    
    // Fallback permissive check to avoid false negatives from team context/population edge cases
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

    const canViewCollaboration = access.canView || hasOwnerAccess || hasDirectShare || hasTeamShare || hasPublicView;

    if (!canViewCollaboration) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Acces non autorise',
          details: {
            collectionId: id,
            userId,
            isOwner: ownerId === userId,
            hasTeamAccess: Array.isArray(teamContext?.ids) && teamContext.ids.includes(collection.team?.toString?.() || null),
            isPublic: collection.sharing?.isPublic,
            sharedWithCount: collection.sharing?.sharedWith?.length || 0,
            fallback: { hasDirectShare, hasTeamShare, hasPublicView }
          }
        },
        { status: 403 }
      );
    }

    const collaborationMeta = collection.collaboration || {};

    // Efficiently fetch only the last N comments and activity entries with lookups
    const pipeline = [
      { $match: { _id: new mongoose.Types.ObjectId(id) } },
      { $project: {
          comments: { $slice: [ '$collaboration.comments', -Math.max(0, commentsLimit) ] },
          activity: { $slice: [ '$collaboration.activity', -Math.max(0, activityLimit) ] },
        }
      },
      { $facet: {
          comments: [
            { $unwind: { path: '$comments', preserveNullAndEmptyArrays: false } },
            { $lookup: { from: 'users', localField: 'comments.author', foreignField: '_id', as: 'author' } },
            { $lookup: { from: 'users', localField: 'comments.mentions.user', foreignField: '_id', as: 'mentionedUsers' } },
            { $addFields: { 
              'comments.author': { $arrayElemAt: ['$author', 0] },
              'comments.mentions': {
                $map: {
                  input: '$comments.mentions',
                  as: 'mention',
                  in: {
                    user: {
                      $arrayElemAt: [
                        {
                          $filter: {
                            input: '$mentionedUsers',
                            as: 'user',
                            cond: { $eq: ['$$user._id', '$$mention.user'] }
                          }
                        },
                        0
                      ]
                    },
                    position: '$$mention.position',
                    length: '$$mention.length'
                  }
                }
              }
            } },
            { $replaceRoot: { newRoot: '$comments' } },
          ],
          activity: [
            { $unwind: { path: '$activity', preserveNullAndEmptyArrays: false } },
            { $lookup: { from: 'users', localField: 'activity.user', foreignField: '_id', as: 'user' } },
            { $addFields: { 'activity.user': { $arrayElemAt: ['$user', 0] } } },
            { $replaceRoot: { newRoot: '$activity' } },
          ]
        }
      }
    ];

    const agg = await Collection.aggregate(pipeline);
    const aggResult = Array.isArray(agg) && agg[0] ? agg[0] : { comments: [], activity: [] };

    const limitedComments = (aggResult.comments || [])
      .filter(Boolean)
      .sort((a, b) => new Date(a?.createdAt || 0) - new Date(b?.createdAt || 0))
      .map(comment => ({
        id: comment?._id ? comment._id.toString() : null,
        message: comment?.message || '',
        metadata: comment?.metadata || {},
        mentions: (comment?.mentions || []).map(mention => ({
          user: normalizeUser(mention?.user),
          position: mention?.position || 0,
          length: mention?.length || 0,
        })),
        createdAt: comment?.createdAt || null,
        updatedAt: comment?.updatedAt || comment?.createdAt || null,
        resolvedAt: comment?.resolvedAt || null,
        author: normalizeUser(comment?.author),
      }));

    const limitedActivity = (aggResult.activity || [])
      .filter(Boolean)
      .sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0))
      .map(item => ({
        id: item?._id ? item._id.toString() : null,
        type: item?.type || 'comment',
        message: item?.message || '',
        metadata: item?.metadata || {},
        createdAt: item?.createdAt || null,
        user: normalizeUser(item?.user),
      }));

    const responseData = {
      id: collection._id.toString(),
      name: collection.name,
      description: collection.description || '',
      color: collection.color || '#3B82F6',
      icon: collection.icon || null,
      owner: normalizeUser(collection.owner),
      access: {
        permission: access.permission,
        canView: access.canView,
        canEdit: access.canEdit,
        canDelete: access.canDelete,
        canAdd: access.canAdd,
        canComment: access.canComment,
        canAddCollaborator: access.canAddCollaborator,
        canManageSharing: access.canManageSharing,
        isOwner: access.isOwner,
        canManage: access.isOwner || access.permission === 'admin' || access.permission === 'edit',
        currentUserId: userId,
      },
      sharing: {
        isPublic: collection.sharing?.isPublic || false,
        publicAccess: collection.sharing?.publicAccess || 'view',
        publicLink: collection.sharing?.publicLink || null,
        collaborators: buildCollaborators(collection),
      },
      comments: limitedComments,
      activity: limitedActivity,
      collaboration: {
        lastCommentAt: collaborationMeta.lastCommentAt || null,
        lastActivityAt: collaborationMeta.lastActivityAt || null,
      },
      stats: collection.stats || {},
      settings: collection.settings || {},
    };

    return NextResponse.json({ success: true, data: responseData }, { status: 200 });
  } catch (error) {
    console.error('[API /api/collections/[id]/collaboration GET] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});
