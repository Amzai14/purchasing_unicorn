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

async function notifyPermissionChange({ collection, collaboratorId, permission, actorId, action, entry }) {
  try {
    const collaboratorEntry = entry || collection.sharing?.sharedWith?.find(item => item && item._id && item._id.toString() === collaboratorId);
    if (!collaboratorEntry || !collaboratorEntry.user) {
      return;
    }

    const collaborator = await User.findById(collaboratorEntry.user).select('firstName lastName email');
    if (!collaborator) {
      return;
    }

    const actor = await User.findById(actorId).select('firstName lastName email');
    const actorProfile = normalizeUser(actor);

    const messages = {
      updated: {
        title: actorProfile?.fullName
          ? `${actorProfile.fullName} a mis à jour vos accès à la collection`
          : `Mise à jour des accès à la collection`,
        message: `Votre niveau d'accès est maintenant ${permission}.`,
      },
      removed: {
        title: actorProfile?.fullName
          ? `${actorProfile.fullName} a retiré votre accès à la collection`
          : `Accès retiré de la collection`,
        message: `Vous n'avez plus accès à la collection.`,
      },
    };

    const payload = messages[action];
    if (!payload) {
      return;
    }

    await Notification.create({
      user: collaborator._id,
      type: 'user_activity',
      category: 'update',
      priority: 'normal',
      content: {
        title: payload.title,
        message: payload.message,
        summary: payload.message,
      },
      resource: {
        type: 'collection',
        id: collection._id,
        url: /collections/,
      },
      channels: {
        inApp: true,
        email: false,
        push: false,
        sms: false,
        webhook: false,
      },
    });
  } catch (error) {
    console.error('[API collaboration collaborators update] Notification error:', error);
  }
}

async function loadCollectionWithSharing(id) {
  return Collection.findById(id)
    .populate([
      { path: 'sharing.sharedWith.user', select: 'firstName lastName email avatar role' },
    ]);
}

async function ensurePermissions(request, params) {
  const { id } = params || {};

  if (!id) {
    return { error: NextResponse.json({ success: false, error: 'ID de collection requis' }, { status: 400 }) };
  }

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { error: NextResponse.json({ success: false, error: 'ID de collection invalide' }, { status: 400 }) };
  }

  const authResult = await verifyAuth(request);
  const authError = createAuthResponse(authResult);
  if (authError) {
    return { error: authError };
  }

  const userId = authResult.user.id;

  await dbConnect();

  const teamContext = await getUserTeamContext(userId);
  const collection = await loadCollectionWithSharing(id);

  if (!collection || collection.status === 'deleted') {
    return { error: NextResponse.json({ success: false, error: 'Collection non trouvee' }, { status: 404 }) };
  }

  const access = checkCollectionAccess(collection, userId, teamContext, authResult.user.role);
  const canManageSharing = access.isOwner || access.permission === 'admin';

  if (!canManageSharing) {
    return { error: NextResponse.json({ success: false, error: 'Acces non autorise pour modifier le partage' }, { status: 403 }) };
  }

  return { collection, userId };
}

export async function PATCH(request, { params }) {
  try {
    const { collaboratorId } = params || {};

    if (!collaboratorId) {
      return NextResponse.json(
        { success: false, error: 'ID de collaborateur requis' },
        { status: 400 }
      );
    }

    const { error, collection, userId } = await ensurePermissions(request, params);
    if (error) {
      return error;
    }

    const body = await request.json().catch(() => null);
    const permission = typeof body?.permission === 'string' ? body.permission : '';

    const validPermissions = ['view', 'comment', 'edit', 'admin'];
    if (!validPermissions.includes(permission)) {
      return NextResponse.json(
        { success: false, error: 'Niveau de permission invalide' },
        { status: 400 }
      );
    }

    await collection.updateCollaboratorPermission(collaboratorId, permission, userId);
    await collection.populate([{ path: 'sharing.sharedWith.user', select: 'firstName lastName email avatar role' }]);

    await notifyPermissionChange({
      collection,
      collaboratorId,
      permission,
      actorId: userId,
      action: 'updated',
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          collaborators: buildCollaborators(collection),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[API /api/collections/[id]/collaboration/collaborators/[collaboratorId] PATCH] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { collaboratorId } = params || {};

    if (!collaboratorId) {
      return NextResponse.json(
        { success: false, error: 'ID de collaborateur requis' },
        { status: 400 }
      );
    }

    const { error, collection, userId } = await ensurePermissions(request, params);
    if (error) {
      return error;
    }

    const collaboratorEntry = collection.sharing?.sharedWith?.find(item => item && item._id && item._id.toString() === collaboratorId);
    const permission = collaboratorEntry?.permission || 'view';

    const removed = await collection.removeCollaborator(collaboratorId, userId);

    if (!removed) {
      return NextResponse.json(
        { success: false, error: 'Impossible de retirer ce collaborateur' },
        { status: 404 }
      );
    }

    await notifyPermissionChange({
      collection,
      collaboratorId,
      permission,
      actorId: userId,
      action: 'removed',
      entry: collaboratorEntry,
    });

    await collection.populate([{ path: 'sharing.sharedWith.user', select: 'firstName lastName email avatar role' }]);

    return NextResponse.json(
      {
        success: true,
        data: {
          collaborators: buildCollaborators(collection),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[API /api/collections/[id]/collaboration/collaborators/[collaboratorId] DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
