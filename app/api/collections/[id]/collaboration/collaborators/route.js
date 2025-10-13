import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { User } from '@/models/User';
import { Notification } from '@/models/Notification';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { getUserTeamContext, checkCollectionAccess } from '@/utils/collectionPermissions';
import { logSharingEvent, extractRequestInfo } from '@/services/auditService';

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

function buildCollaborators(collection) {
  const shared = collection?.sharing?.sharedWith;
  if (!Array.isArray(shared)) {
    return [];
  }

  return shared.map(entry => {
    const base = typeof entry.toObject === 'function' ? entry.toObject() : entry;
    const type = base.user ? 'user' : base.team ? 'team' : 'unknown';

    return {
      id: base._id ? base._id.toString() : null,
      type,
      permission: base.permission || 'view',
      sharedAt: base.sharedAt || null,
      sharedBy: base.sharedBy ? base.sharedBy.toString() : null,
      user: type === 'user' ? normalizeUser(base.user) : null,
      team: type === 'team' ? { id: base.team?._id?.toString() || null, name: base.team?.name || 'Equipe' } : null,
    };
  });
}

async function createShareNotification(collection, collaborator, inviterId, permission) {
  try {
    const inviter = await User.findById(inviterId).select('firstName lastName email');
    const inviterProfile = normalizeUser(inviter);

    // Ensure we have the collaborator's ID
    const collaboratorId = collaborator._id || collaborator;
    if (!collaboratorId) {
      console.error('[API collaboration collaborators] No collaborator ID for notification');
      return;
    }

    await Notification.create({
      user: collaboratorId,
      type: 'user_activity',
      category: 'invitation',
      priority: 'normal',
      content: {
        title: inviterProfile?.fullName
          ? `${inviterProfile.fullName} vous a partagé la collection "${collection.name}"`
          : `Nouvel accès à la collection "${collection.name}"`,
        message: `Vous disposez maintenant d'un accès ${permission} à la collection "${collection.name}".`,
        summary: `Accès ${permission} à la collection "${collection.name}"`,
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
    });
    
    console.log(`[API collaboration collaborators] Notification created for user ${collaboratorId} about collection ${collection._id}`);
  } catch (error) {
    console.error('[API collaboration collaborators] Notification error:', error);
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
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const permission = typeof body?.permission === 'string' ? body.permission : 'view';

    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Adresse email requise pour ajouter un collaborateur' },
        { status: 400 }
      );
    }

    const validPermissions = ['view', 'comment', 'edit', 'admin'];
    if (!validPermissions.includes(permission)) {
      return NextResponse.json(
        { success: false, error: 'Niveau de permission invalide' },
        { status: 400 }
      );
    }

    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) {
      return authError;
    }

    const userId = authResult.user.id;

    await dbConnect();

    const teamContext = await getUserTeamContext(userId);

    const collection = await Collection.findById(id)
      .populate([{ path: 'sharing.sharedWith.user', select: 'firstName lastName email avatar role' }]);

    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvee' },
        { status: 404 }
      );
    }

    const access = checkCollectionAccess(collection, userId, teamContext, authResult.user.role);
    const canManageSharing = access.isOwner || access.permission === 'admin';

    if (!canManageSharing) {
      return NextResponse.json(
        { success: false, error: 'Acces non autorise pour modifier le partage' },
        { status: 403 }
      );
    }

    const collaborator = await User.findOne({ email }).select('firstName lastName email avatar role tenantId');

    if (!collaborator) {
      return NextResponse.json(
        { success: false, error: 'Utilisateur introuvable pour cet email' },
        { status: 404 }
      );
    }

    // CRITICAL SECURITY: Prevent cross-tenant sharing
    if (collaborator.tenantId !== collection.tenantId) {
      console.warn(`[SECURITY] User ${userId} attempted to share collection ${id} with user ${collaborator._id} from different tenant (${collaborator.tenantId} vs ${collection.tenantId})`);
      return NextResponse.json(
        { success: false, error: 'Impossible de partager avec un utilisateur d\'une autre organisation' },
        { status: 403 }
      );
    }

    await collection.shareWithUser(collaborator._id, permission, userId);
    await collection.populate([{ path: 'sharing.sharedWith.user', select: 'firstName lastName email avatar role' }]);

    await createShareNotification(collection, collaborator, userId, permission);

    // Log audit event
    const requestInfo = extractRequestInfo(request);
    await logSharingEvent(
      userId,
      collection.tenantId,
      'collection',
      collection._id,
      'share',
      collaborator._id,
      {
        collectionName: collection.name,
        collaboratorEmail: collaborator.email,
        permission,
        operation: 'share_collection_with_user'
      },
      requestInfo
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          collaborators: buildCollaborators(collection),
          sharing: {
            isPublic: collection.sharing?.isPublic || false,
            publicAccess: collection.sharing?.publicAccess || 'view',
            publicLink: collection.sharing?.publicLink || null,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API /api/collections/[id]/collaboration/collaborators POST] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
