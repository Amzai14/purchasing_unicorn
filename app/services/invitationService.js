import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Organization from '@/models/Organization';
import { sendInvitationEmail } from '@/lib/emailTemplates';
import AuditLog from '@/models/AuditLog';
import crypto from 'crypto';

/**
 * Create a team invitation
 */
export async function createInvitation(email, role, organizationId, invitedBy) {
  try {
    await dbConnect();

    // Validate organization exists and user has permission
    const organization = await Organization.findById(organizationId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if inviter has permission
    const inviter = await User.findById(invitedBy);
    if (!inviter || !organization.isAdmin(invitedBy)) {
      throw new Error('Permission denied');
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser && existingUser.tenantId) {
      throw new Error('User already belongs to an organization');
    }

    // Check if invitation already exists and is pending
    const existingInvitation = await Invitation.findOne({
      email: email.toLowerCase(),
      organizationId,
      status: 'pending'
    });
    if (existingInvitation) {
      throw new Error('Invitation already sent to this email');
    }

    // Generate unique invitation token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Create invitation
    const invitation = new Invitation({
      email: email.toLowerCase(),
      role,
      organizationId,
      invitedBy,
      token,
      expiresAt,
      status: 'pending'
    });

    await invitation.save();

    // Log activity: invitation sent
    try {
      await AuditLog.create({
        tenantId: organization.tenantId,
        userId: invitedBy,
        action: 'invite_sent',
        resource: 'organization',
        resourceId: organization._id,
        metadata: {
          inviteeEmail: email.toLowerCase(),
          role,
          invitationId: invitation._id?.toString(),
        },
        success: true
      });
    } catch (logError) {
      console.error('[invitationService.createInvitation] Activity log failed:', logError);
    }

    // Send invitation email
    await sendInvitationEmail({
      email: email.toLowerCase(),
      organizationName: organization.name,
      inviterName: `${inviter.firstName} ${inviter.lastName}`,
      role,
      acceptUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/accept-invitation/${token}`
    });

    return invitation;
  } catch (error) {
    console.error('[invitationService.createInvitation] Error:', error);
    throw new Error(`Failed to create invitation: ${error.message}`);
  }
}

/**
 * Accept an invitation
 */
export async function acceptInvitation(token) {
  try {
    await dbConnect();

    // Find invitation
    const invitation = await Invitation.findOne({
      token,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    });

    if (!invitation) {
      throw new Error('Invalid or expired invitation');
    }

    // Get organization
    const organization = await Organization.findById(invitation.organizationId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user exists
    let user = await User.findOne({ email: invitation.email });
    
    if (!user) {
      throw new Error('User account not found. Please sign up first.');
    }

    // Check if user already belongs to an organization
    if (user.tenantId) {
      throw new Error('User already belongs to an organization');
    }

    // Add user to organization
    await User.findByIdAndUpdate(user._id, {
      tenantId: organization.tenantId,
      organizationRole: invitation.role
    });

    // Update organization usage
    await organization.incrementUsage('usersCount');

    // Mark invitation as accepted
    invitation.status = 'accepted';
    invitation.acceptedAt = new Date();
    await invitation.save();

    return {
      user,
      organization,
      invitation
    };
  } catch (error) {
    console.error('[invitationService.acceptInvitation] Error:', error);
    throw new Error(`Failed to accept invitation: ${error.message}`);
  }
}

/**
 * Resend an invitation
 */
export async function resendInvitation(invitationId, invitedBy) {
  try {
    await dbConnect();

    const invitation = await Invitation.findById(invitationId);
    if (!invitation) {
      throw new Error('Invitation not found');
    }

    // Check if user has permission
    const organization = await Organization.findById(invitation.organizationId);
    const inviter = await User.findById(invitedBy);
    
    if (!organization || !inviter || !organization.isAdmin(invitedBy)) {
      throw new Error('Permission denied');
    }

    if (invitation.status !== 'pending') {
      throw new Error('Can only resend pending invitations');
    }

    // Generate new token and extend expiration
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    invitation.token = token;
    invitation.expiresAt = expiresAt;
    invitation.resendCount = (invitation.resendCount || 0) + 1;
    await invitation.save();

    // Send invitation email
    await sendInvitationEmail({
      email: invitation.email,
      organizationName: organization.name,
      inviterName: `${inviter.firstName} ${inviter.lastName}`,
      role: invitation.role,
      acceptUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/accept-invitation/${token}`
    });

    return invitation;
  } catch (error) {
    console.error('[invitationService.resendInvitation] Error:', error);
    throw new Error(`Failed to resend invitation: ${error.message}`);
  }
}

/**
 * Cancel an invitation
 */
export async function cancelInvitation(invitationId, cancelledBy) {
  try {
    await dbConnect();

    const invitation = await Invitation.findById(invitationId);
    if (!invitation) {
      throw new Error('Invitation not found');
    }

    // Check if user has permission
    const organization = await Organization.findById(invitation.organizationId);
    const user = await User.findById(cancelledBy);
    
    if (!organization || !user || !organization.isAdmin(cancelledBy)) {
      throw new Error('Permission denied');
    }

    if (invitation.status !== 'pending') {
      throw new Error('Can only cancel pending invitations');
    }

    // Mark invitation as cancelled
    invitation.status = 'cancelled';
    invitation.cancelledAt = new Date();
    invitation.cancelledBy = cancelledBy;
    await invitation.save();

    // Log activity: invitation canceled
    try {
      await AuditLog.create({
        tenantId: organization.tenantId,
        userId: cancelledBy,
        action: 'invite_canceled',
        resource: 'organization',
        resourceId: organization._id,
        metadata: {
          inviteeEmail: invitation.email,
          role: invitation.role,
          invitationId: invitation._id?.toString(),
        },
        success: true
      });
    } catch (logError) {
      console.error('[invitationService.cancelInvitation] Activity log failed:', logError);
    }

    return invitation;
  } catch (error) {
    console.error('[invitationService.cancelInvitation] Error:', error);
    throw new Error(`Failed to cancel invitation: ${error.message}`);
  }
}

/**
 * Get organization invitations
 */
export async function getOrganizationInvitations(organizationId, requesterId) {
  try {
    await dbConnect();

    // Check if user has permission
    const organization = await Organization.findById(organizationId);
    const user = await User.findById(requesterId);
    
    if (!organization || !user || !organization.isAdmin(requesterId)) {
      throw new Error('Permission denied');
    }

    const invitations = await Invitation.find({ organizationId })
      .populate('invitedBy', 'firstName lastName email')
      .populate('cancelledBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    return invitations;
  } catch (error) {
    console.error('[invitationService.getOrganizationInvitations] Error:', error);
    throw new Error(`Failed to get invitations: ${error.message}`);
  }
}

/**
 * Get invitation by token
 */
export async function getInvitationByToken(token) {
  try {
    await dbConnect();

    const invitation = await Invitation.findOne({
      token,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    }).populate('organizationId', 'name tenantId');

    return invitation;
  } catch (error) {
    console.error('[invitationService.getInvitationByToken] Error:', error);
    throw new Error(`Failed to get invitation: ${error.message}`);
  }
}

// Invitation model (inline for simplicity)
import mongoose from 'mongoose';

const InvitationSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['admin', 'member', 'viewer'],
    required: true
  },
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'cancelled', 'expired'],
    default: 'pending'
  },
  acceptedAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  resendCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const Invitation = mongoose.models.Invitation || mongoose.model('Invitation', InvitationSchema);
export { Invitation };
