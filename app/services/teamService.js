/**
 * Service de gestion des équipes
 * 
 * Gère :
 * - CRUD des équipes
 * - Gestion des membres
 * - Invitations
 * - Permissions
 * - Quotas
 * - Audit
 */

import { dbConnect } from '@/lib/mongodb';
import Team from '@/models/Team';
import User from '@/models/User';
import AuditLog from '@/models/AuditLog';
import emailService from './emailService';

/**
 * Créer une nouvelle équipe
 */
export async function createTeam(teamData, ownerId, requestInfo = {}) {
  try {
    await dbConnect();

    // Vérifier que l'utilisateur existe
    const owner = await User.findById(ownerId);
    if (!owner) {
      throw new Error('Utilisateur non trouvé');
    }

    // Créer l'équipe
    const team = new Team({
      ...teamData,
      owner: ownerId,
      members: [{
        user: ownerId,
        role: 'owner',
        status: 'active',
      }],
    });

    await team.save();

    // Mettre à jour l'utilisateur
    owner.ownedTeams.push(team._id);
    await owner.save();

    // Log d'audit
    await AuditLog.log({
      action: 'team_created',
      actor: ownerId,
      resource: {
        type: 'team',
        id: team._id,
        name: team.name,
      },
      details: {
        after: team.toObject(),
      },
      security: requestInfo,
    });

    return team;
  } catch (error) {
    console.error('Erreur lors de la création de l\'équipe:', error);
    throw error;
  }
}

/**
 * Récupérer une équipe par ID
 */
export async function getTeamById(teamId, userId) {
  try {
    await dbConnect();

    const team = await Team.findById(teamId)
      .populate('owner', 'firstName lastName email')
      .populate('members.user', 'firstName lastName email avatar')
      .populate('collections', 'name description');

    if (!team) {
      throw new Error('Équipe non trouvée');
    }

    // Vérifier les permissions
    const hasAccess = team.members.some(member => 
      member.user._id.toString() === userId.toString() && member.status === 'active'
    );

    if (!hasAccess) {
      throw new Error('Accès non autorisé');
    }

    return team;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'équipe:', error);
    throw error;
  }
}

/**
 * Récupérer les équipes d'un utilisateur
 */
export async function getUserTeams(userId) {
  try {
    await dbConnect();

    const teams = await Team.find({
      'members.user': userId,
      'members.status': 'active',
    })
    .populate('owner', 'firstName lastName email')
    .populate('members.user', 'firstName lastName email avatar')
    .sort({ lastActivity: -1 });

    return teams;
  } catch (error) {
    console.error('Erreur lors de la récupération des équipes:', error);
    throw error;
  }
}

/**
 * Mettre à jour une équipe
 */
export async function updateTeam(teamId, updateData, userId, requestInfo = {}) {
  try {
    await dbConnect();

    const team = await Team.findById(teamId);
    if (!team) {
      throw new Error('Équipe non trouvée');
    }

    // Vérifier les permissions (seul le propriétaire ou un admin peut modifier)
    const member = team.members.find(m => 
      m.user.toString() === userId.toString() && m.status === 'active'
    );

    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      throw new Error('Permissions insuffisantes');
    }

    const beforeUpdate = team.toObject();

    // Mettre à jour l'équipe
    Object.assign(team, updateData);
    await team.save();

    // Log d'audit
    await AuditLog.log({
      action: 'team_updated',
      actor: userId,
      resource: {
        type: 'team',
        id: team._id,
        name: team.name,
      },
      team: teamId,
      details: {
        before: beforeUpdate,
        after: team.toObject(),
        changes: updateData,
      },
      security: requestInfo,
    });

    return team;
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'équipe:', error);
    throw error;
  }
}

/**
 * Supprimer une équipe
 */
export async function deleteTeam(teamId, userId, requestInfo = {}) {
  try {
    await dbConnect();

    const team = await Team.findById(teamId);
    if (!team) {
      throw new Error('Équipe non trouvée');
    }

    // Seul le propriétaire peut supprimer l'équipe
    if (team.owner.toString() !== userId.toString()) {
      throw new Error('Seul le propriétaire peut supprimer l\'équipe');
    }

    // Log d'audit avant suppression
    await AuditLog.log({
      action: 'team_deleted',
      actor: userId,
      resource: {
        type: 'team',
        id: team._id,
        name: team.name,
      },
      team: teamId,
      details: {
        before: team.toObject(),
      },
      security: requestInfo,
    });

    // Supprimer l'équipe
    await Team.findByIdAndDelete(teamId);

    // Mettre à jour les utilisateurs
    await User.updateMany(
      { ownedTeams: teamId },
      { $pull: { ownedTeams: teamId } }
    );

    return { success: true };
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'équipe:', error);
    throw error;
  }
}

/**
 * Ajouter un membre à une équipe
 */
export async function addTeamMember(teamId, userEmail, role, invitedBy, requestInfo = {}) {
  try {
    await dbConnect();

    const team = await Team.findById(teamId);
    if (!team) {
      throw new Error('Équipe non trouvée');
    }

    // Vérifier les permissions
    const inviter = team.members.find(m => 
      m.user.toString() === invitedBy.toString() && m.status === 'active'
    );

    if (!inviter || (inviter.role !== 'owner' && inviter.role !== 'admin')) {
      throw new Error('Permissions insuffisantes');
    }

    // Vérifier les quotas
    if (team.hasReachedQuotas) {
      throw new Error('Quota de membres atteint');
    }

    // Trouver l'utilisateur
    const user = await User.findOne({ email: userEmail.toLowerCase() });
    if (!user) {
      // Créer une invitation
      return await createTeamInvitation(teamId, userEmail, role, invitedBy, requestInfo);
    }

    // Vérifier si l'utilisateur est déjà membre
    const existingMember = team.members.find(m => 
      m.user.toString() === user._id.toString()
    );

    if (existingMember) {
      if (existingMember.status === 'active') {
        throw new Error('Utilisateur déjà membre de l\'équipe');
      } else {
        // Réactiver le membre
        existingMember.status = 'active';
        existingMember.role = role;
        existingMember.invitedBy = invitedBy;
        await team.save();
      }
    } else {
      // Ajouter le nouveau membre
      team.members.push({
        user: user._id,
        role,
        invitedBy,
        status: 'active',
      });
      await team.save();
    }

    // Log d'audit
    await AuditLog.log({
      action: 'member_added',
      actor: invitedBy,
      resource: {
        type: 'user',
        id: user._id,
        name: user.fullName,
      },
      team: teamId,
      details: {
        after: { role, status: 'active' },
      },
      security: requestInfo,
    });

    return team;
  } catch (error) {
    console.error('Erreur lors de l\'ajout du membre:', error);
    throw error;
  }
}

/**
 * Retirer un membre d'une équipe
 */
export async function removeTeamMember(teamId, memberId, removedBy, requestInfo = {}) {
  try {
    await dbConnect();

    const team = await Team.findById(teamId);
    if (!team) {
      throw new Error('Équipe non trouvée');
    }

    // Vérifier les permissions
    const remover = team.members.find(m => 
      m.user.toString() === removedBy.toString() && m.status === 'active'
    );

    if (!remover || (remover.role !== 'owner' && remover.role !== 'admin')) {
      throw new Error('Permissions insuffisantes');
    }

    // Ne pas permettre de retirer le propriétaire
    if (team.owner.toString() === memberId.toString()) {
      throw new Error('Impossible de retirer le propriétaire de l\'équipe');
    }

    const member = team.members.find(m => m.user.toString() === memberId.toString());
    if (!member) {
      throw new Error('Membre non trouvé');
    }

    // Log d'audit
    await AuditLog.log({
      action: 'member_removed',
      actor: removedBy,
      resource: {
        type: 'user',
        id: member.user,
        name: member.user.toString(),
      },
      team: teamId,
      details: {
        before: member.toObject(),
      },
      security: requestInfo,
    });

    // Retirer le membre
    team.members = team.members.filter(m => m.user.toString() !== memberId.toString());
    await team.save();

    return team;
  } catch (error) {
    console.error('Erreur lors du retrait du membre:', error);
    throw error;
  }
}

/**
 * Créer une invitation d'équipe
 */
export async function createTeamInvitation(teamId, email, role, invitedBy, requestInfo = {}) {
  try {
    await dbConnect();

    const team = await Team.findById(teamId);
    if (!team) {
      throw new Error('Équipe non trouvée');
    }

    // Vérifier les permissions
    const inviter = team.members.find(m => 
      m.user.toString() === invitedBy.toString() && m.status === 'active'
    );

    if (!inviter || (inviter.role !== 'owner' && inviter.role !== 'admin')) {
      throw new Error('Permissions insuffisantes');
    }

    // Vérifier si une invitation existe déjà
    const existingInvitation = team.invitations.find(inv => 
      inv.email === email.toLowerCase() && inv.status === 'pending'
    );

    if (existingInvitation) {
      throw new Error('Une invitation est déjà en attente pour cet email');
    }

    // Créer l'invitation
    const token = require('crypto').randomBytes(32).toString('hex');
    team.invitations.push({
      email: email.toLowerCase(),
      role,
      invitedBy,
      token,
    });

    await team.save();

    // Envoyer l'email d'invitation
    await emailService.sendEmail({
      to: email,
      subject: `Invitation à rejoindre l'équipe ${team.name}`,
      template: 'team-invitation',
      data: {
        teamName: team.name,
        inviterName: inviter.user.firstName + ' ' + inviter.user.lastName,
        role,
        invitationLink: `${process.env.NEXT_PUBLIC_APP_URL}/teams/join?token=${token}`,
      },
    });

    // Log d'audit
    await AuditLog.log({
      action: 'invitation_sent',
      actor: invitedBy,
      resource: {
        type: 'team',
        id: team._id,
        name: team.name,
      },
      team: teamId,
      details: {
        after: { email, role },
      },
      security: requestInfo,
    });

    return team;
  } catch (error) {
    console.error('Erreur lors de la création de l\'invitation:', error);
    throw error;
  }
}

/**
 * Accepter une invitation d'équipe
 */
export async function acceptTeamInvitation(token, userId, requestInfo = {}) {
  try {
    await dbConnect();

    const team = await Team.findOne({
      'invitations.token': token,
      'invitations.status': 'pending',
      'invitations.expiresAt': { $gt: new Date() },
    });

    if (!team) {
      throw new Error('Invitation invalide ou expirée');
    }

    const invitation = team.invitations.find(inv => inv.token === token);
    if (!invitation) {
      throw new Error('Invitation non trouvée');
    }

    // Vérifier que l'utilisateur correspond à l'email
    const user = await User.findById(userId);
    if (!user || user.email.toLowerCase() !== invitation.email) {
      throw new Error('Email ne correspond pas à l\'invitation');
    }

    // Ajouter l'utilisateur à l'équipe
    const existingMember = team.members.find(m => 
      m.user.toString() === userId.toString()
    );

    if (existingMember) {
      existingMember.status = 'active';
      existingMember.role = invitation.role;
    } else {
      team.members.push({
        user: userId,
        role: invitation.role,
        invitedBy: invitation.invitedBy,
        status: 'active',
      });
    }

    // Marquer l'invitation comme acceptée
    invitation.status = 'accepted';

    await team.save();

    // Log d'audit
    await AuditLog.log({
      action: 'invitation_accepted',
      actor: userId,
      resource: {
        type: 'team',
        id: team._id,
        name: team.name,
      },
      team: team._id,
      details: {
        after: { role: invitation.role, status: 'active' },
      },
      security: requestInfo,
    });

    return team;
  } catch (error) {
    console.error('Erreur lors de l\'acceptation de l\'invitation:', error);
    throw error;
  }
}

/**
 * Refuser une invitation d'équipe
 */
export async function declineTeamInvitation(token, userId, requestInfo = {}) {
  try {
    await dbConnect();

    const team = await Team.findOne({
      'invitations.token': token,
      'invitations.status': 'pending',
    });

    if (!team) {
      throw new Error('Invitation non trouvée');
    }

    const invitation = team.invitations.find(inv => inv.token === token);
    if (!invitation) {
      throw new Error('Invitation non trouvée');
    }

    // Marquer l'invitation comme refusée
    invitation.status = 'declined';

    await team.save();

    // Log d'audit
    await AuditLog.log({
      action: 'invitation_declined',
      actor: userId,
      resource: {
        type: 'team',
        id: team._id,
        name: team.name,
      },
      team: team._id,
      details: {
        after: { status: 'declined' },
      },
      security: requestInfo,
    });

    return { success: true };
  } catch (error) {
    console.error('Erreur lors du refus de l\'invitation:', error);
    throw error;
  }
}

/**
 * Récupérer les statistiques d'une équipe
 */
export async function getTeamStats(teamId, userId) {
  try {
    await dbConnect();

    const team = await Team.findById(teamId);
    if (!team) {
      throw new Error('Équipe non trouvée');
    }

    // Vérifier les permissions
    const hasAccess = team.members.some(member => 
      member.user.toString() === userId.toString() && member.status === 'active'
    );

    if (!hasAccess) {
      throw new Error('Accès non autorisé');
    }

    // Calculer les statistiques
    const stats = {
      totalMembers: team.members.filter(m => m.status === 'active').length,
      pendingInvitations: team.invitations.filter(inv => inv.status === 'pending').length,
      totalCollections: team.collections.length,
      usage: team.usage,
      quotas: team.quotas,
      hasReachedQuotas: team.hasReachedQuotas,
    };

    return stats;
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    throw error;
  }
}

/**
 * Nettoyer les invitations expirées
 */
export async function cleanupExpiredInvitations() {
  try {
    await dbConnect();

    const result = await Team.updateMany(
      {
        'invitations.expiresAt': { $lt: new Date() },
        'invitations.status': 'pending',
      },
      {
        $set: { 'invitations.$.status': 'expired' },
      }
    );

    return result;
  } catch (error) {
    console.error('Erreur lors du nettoyage des invitations:', error);
    throw error;
  }
}

export default {
  createTeam,
  getTeamById,
  getUserTeams,
  updateTeam,
  deleteTeam,
  addTeamMember,
  removeTeamMember,
  createTeamInvitation,
  acceptTeamInvitation,
  declineTeamInvitation,
  getTeamStats,
  cleanupExpiredInvitations,
}; 