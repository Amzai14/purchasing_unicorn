import Team from '../app/models/Team.js';
import mongoose from 'mongoose';

const TEAM_ROLE_PERMISSION_MAP = {
  owner: 'team-owner',
  admin: 'team-admin',
  member: 'team-member',
  viewer: 'team-viewer'
};

const PERMISSION_DETAILS = {
  owner: { level: 6, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true, canAddCollaborator: true, canManageSharing: true, isOwner: true },
  'team-owner': { level: 5, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true, canAddCollaborator: true, canManageSharing: true },
  admin: { level: 5, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true, canAddCollaborator: true, canManageSharing: true }, // System admin only
  'team-admin': { level: 4, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true, canAddCollaborator: true, canManageSharing: true },
  edit: { level: 3, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true, canAddCollaborator: false, canManageSharing: false },
  'team-member': { level: 3, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true, canAddCollaborator: false, canManageSharing: false },
  contributor: { level: 2.5, canView: true, canEdit: false, canDelete: false, canAdd: true, canComment: true, canAddCollaborator: false, canManageSharing: false }, // New level
  comment: { level: 2, canView: true, canEdit: false, canDelete: false, canAdd: false, canComment: true, canAddCollaborator: false, canManageSharing: false },
  'team-viewer': { level: 2, canView: true, canEdit: false, canDelete: false, canAdd: false, canComment: false, canAddCollaborator: false, canManageSharing: false },
  view: { level: 1, canView: true, canEdit: false, canDelete: false, canAdd: false, canComment: false, canAddCollaborator: false, canManageSharing: false }
};

function normalizeId(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (mongoose.Types.ObjectId.isValid(value)) {
    return value.toString();
  }

  if (typeof value === 'object') {
    if (value._id) {
      return normalizeId(value._id);
    }

    if (value.id) {
      return normalizeId(value.id);
    }

    if (typeof value.toString === 'function') {
      const stringValue = value.toString();
      if (stringValue && stringValue !== '[object Object]') {
        return stringValue;
      }
    }
  }

  return null;
}



function normalizeTeamContext(teamInput) {
  if (!teamInput) {
    return { ids: [], rolesById: {} };
  }

  if (Array.isArray(teamInput)) {
    const ids = Array.from(new Set(teamInput
      .map(id => normalizeId(id))
      .filter(Boolean)
    ));
    return { ids, rolesById: {} };
  }

  const ids = Array.isArray(teamInput.ids)
    ? Array.from(new Set(teamInput.ids
        .map(id => normalizeId(id))
        .filter(Boolean)
      ))
    : [];

  const rolesById = {};

  if (Array.isArray(teamInput.memberships)) {
    teamInput.memberships.forEach(entry => {
      const normalizedId = normalizeId(entry?.teamId);
      if (!normalizedId) return;
      rolesById[normalizedId] = entry.role || 'member';
      if (!ids.includes(normalizedId)) {
        ids.push(normalizedId);
      }
    });
  }

  if (teamInput.rolesById && typeof teamInput.rolesById === 'object') {
    for (const [key, role] of Object.entries(teamInput.rolesById)) {
      const normalizedId = normalizeId(key);
      if (!normalizedId) continue;
      rolesById[normalizedId] = role || rolesById[normalizedId] || 'member';
      if (!ids.includes(normalizedId)) {
        ids.push(normalizedId);
      }
    }
  }

  return { ids, rolesById };
}


function applyPermission(access, key) {
  const permission = PERMISSION_DETAILS[key];
  if (!permission) {
    return;
  }

  access.canView = access.canView || permission.canView;
  access.canEdit = access.canEdit || permission.canEdit;
  access.canDelete = access.canDelete || permission.canDelete;
  access.canAdd = access.canAdd || permission.canAdd;
  access.canComment = access.canComment || permission.canComment;
  access.canAddCollaborator = access.canAddCollaborator || permission.canAddCollaborator;
  access.canManageSharing = access.canManageSharing || permission.canManageSharing;

  if (permission.isOwner) {
    access.isOwner = true;
  }

  if (permission.level > access.level) {
    access.permission = key;
    access.level = permission.level;
  }
}

function finalizeAccess(access) {
  const { level, ...result } = access;
  return result;
}

function mapTeamRoleToPermission(role) {
  return TEAM_ROLE_PERMISSION_MAP[role] || TEAM_ROLE_PERMISSION_MAP.member;
}




export async function getUserTeamContext(userId) {
  try {
    const normalizedUserId = normalizeId(userId);
    if (!normalizedUserId) {
      return { ids: [], rolesById: {} };
    }

    const membershipCandidates = [];
    if (mongoose.Types.ObjectId.isValid(normalizedUserId)) {
      membershipCandidates.push(new mongoose.Types.ObjectId(normalizedUserId));
    }
    membershipCandidates.push(normalizedUserId);

    const memberFilter = membershipCandidates.length > 1
      ? { $in: membershipCandidates }
      : membershipCandidates[0];

    const teams = await Team.find({
      'members.user': memberFilter,
      'members.status': 'active'
    }).select('_id members').lean();

    const ids = [];
    const rolesById = {};

    teams.forEach(team => {
      const teamId = normalizeId(team?._id);
      if (!teamId) return;

      ids.push(teamId);

      if (Array.isArray(team.members)) {
        const membership = team.members.find(member => normalizeId(member?.user) === normalizedUserId);
        if (membership) {
          rolesById[teamId] = membership.role || 'member';
        }
      }
    });

    return { ids: Array.from(new Set(ids)), rolesById };
  } catch (error) {
    console.error('[collectionPermissions.getUserTeamContext] Error:', error);
    return { ids: [], rolesById: {} };
  }
}

export async function getUserTeamIds(userId) {
  const context = await getUserTeamContext(userId);
  return context.ids;
}


export function checkCollectionAccess(collection, userId, teamInput, userRole = null, userOrganizationRole = null) {
  try {
    const normalizedUserId = normalizeId(userId);
    const teamContext = normalizeTeamContext(teamInput);
    const teamIdSet = new Set(teamContext.ids);

    const access = {
      canView: false,
      canEdit: false,
      canDelete: false,
      canAdd: false,
      canComment: false,
      canAddCollaborator: false,
      canManageSharing: false,
      permission: null,
      isOwner: false,
      level: 0
    };

    // Admin users have full access to all collections
    const normalizedRole = (userRole || '').toString().toLowerCase();
    const isAdminRole = normalizedRole === 'admin' || normalizedRole === 'superadmin';
    if (isAdminRole) {
      applyPermission(access, 'admin');
      return finalizeAccess(access);
    }

    // Organization owners and admins have full access to all collections in their organization
    const normalizedOrgRole = (userOrganizationRole || '').toString().toLowerCase();
    const isOrgOwnerOrAdmin = normalizedOrgRole === 'owner' || normalizedOrgRole === 'admin';
    if (isOrgOwnerOrAdmin) {
      applyPermission(access, 'admin'); // Give them admin-level permissions
      return finalizeAccess(access);
    }

    const ownerId = normalizeId(collection?.owner);
    if (normalizedUserId && ownerId && ownerId === normalizedUserId) {
      applyPermission(access, 'owner');
      return finalizeAccess(access);
    }

    const collectionTeamId = normalizeId(collection?.team);
    if (collectionTeamId && teamIdSet.has(collectionTeamId)) {
      const role = teamContext.rolesById[collectionTeamId] || 'member';
      applyPermission(access, mapTeamRoleToPermission(role));
    }

    if (collection?.sharing) {
      const sharing = collection.sharing;
      const publicAccess = sharing.isPublic ? (sharing.publicAccess || 'view') : null;
      if (publicAccess) {
        applyPermission(access, publicAccess);
      }

      if (Array.isArray(sharing.sharedWith)) {
        for (const share of sharing.sharedWith) {
          if (!share) continue;
          const sharePermission = share.permission || 'view';

          const sharedUserId = normalizeId(share.user);
          if (normalizedUserId && sharedUserId && sharedUserId === normalizedUserId) {
            applyPermission(access, sharePermission);
          }

          const sharedTeamId = normalizeId(share.team);
          if (sharedTeamId && teamIdSet.has(sharedTeamId)) {
            applyPermission(access, sharePermission);
          }
        }
      }
    }

    return finalizeAccess(access);
  } catch (error) {
    console.error('[collectionPermissions.checkCollectionAccess] Error:', error);
    return {
      canView: false,
      canEdit: false,
      canDelete: false,
      canAdd: false,
      canComment: false,
      canAddCollaborator: false,
      canManageSharing: false,
      permission: null,
      isOwner: false
    };
  }
}




export function buildAccessibleCollectionsQuery(userId, teamInput, userRole = null, userOrganizationRole = null) {
  const normalizedUserId = normalizeId(userId);
  const teamContext = normalizeTeamContext(teamInput);

  const statusCondition = { status: { $ne: 'deleted' } };
  
  // Admin users can access all collections
  const normalizedRole = (userRole || '').toString().toLowerCase();
  const isAdminRole = normalizedRole === 'admin' || normalizedRole === 'superadmin';
  if (isAdminRole) {
    return statusCondition;
  }
  
  // Organization owners and admins can access all collections in their organization
  const normalizedOrgRole = (userOrganizationRole || '').toString().toLowerCase();
  const isOrgOwnerOrAdmin = normalizedOrgRole === 'owner' || normalizedOrgRole === 'admin';
  if (isOrgOwnerOrAdmin) {
    return statusCondition;
  }
  
  const accessOrConditions = [];

  const userObjectId = normalizedUserId && mongoose.Types.ObjectId.isValid(normalizedUserId)
    ? new mongoose.Types.ObjectId(normalizedUserId)
    : null;

  if (userObjectId) {
    accessOrConditions.push({ owner: userObjectId });
    accessOrConditions.push({ 'sharing.sharedWith.user': userObjectId });
  }

  if (normalizedUserId) {
    accessOrConditions.push({ 'sharing.sharedWith.user': normalizedUserId });
  }

  const teamObjectIds = [];
  const teamStringIds = [];

  teamContext.ids.forEach(id => {
    const normalized = normalizeId(id);
    if (!normalized) {
      return;
    }

    teamStringIds.push(normalized);

    if (mongoose.Types.ObjectId.isValid(normalized)) {
      teamObjectIds.push(new mongoose.Types.ObjectId(normalized));
    }
  });

  if (teamObjectIds.length > 0) {
    accessOrConditions.push({ team: { $in: teamObjectIds } });
    accessOrConditions.push({ 'sharing.sharedWith.team': { $in: teamObjectIds } });
  }

  if (teamStringIds.length > 0) {
    accessOrConditions.push({ 'sharing.sharedWith.team': { $in: teamStringIds } });
  }

  if (accessOrConditions.length === 0) {
    return { ...statusCondition, _id: { $in: [] } };
  }

  return {
    $and: [statusCondition, { $or: accessOrConditions }]
  };
}

