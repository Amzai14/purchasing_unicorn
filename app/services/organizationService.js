import { dbConnect } from '@/lib/mongodb';
import Organization from '@/models/Organization';
import User from '@/models/User';
import Team from '@/models/Team';
import AuditLog from '@/models/AuditLog';

export class OrganizationNotFoundError extends Error {
  constructor(tenantId) {
    super('Organization not found');
    this.name = 'OrganizationNotFoundError';
    this.tenantId = tenantId ?? null;
  }
}

/**
 * Create a new organization
 */
export async function createOrganization(organizationData, ownerId) {
  try {
    await dbConnect();

    // Generate tenantId from subdomain if not provided
    if (!organizationData.tenantId && organizationData.subdomain) {
      organizationData.tenantId = organizationData.subdomain;
    }

    // If still no tenantId, generate one from name
    if (!organizationData.tenantId && organizationData.name) {
      organizationData.tenantId = organizationData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }

    // Check if tenantId already exists
    if (organizationData.tenantId) {
      const existingOrg = await Organization.findByTenantId(organizationData.tenantId);
      if (existingOrg) {
        throw new Error('Organization with this tenant ID already exists');
      }
    }

    // Create the organization
    const organization = new Organization({
      ...organizationData,
      owner: ownerId,
      admins: [ownerId], // Owner is also an admin
      status: 'active'
    });

    await organization.save();

    // Update user's tenantId and organizationRole
    await User.findByIdAndUpdate(ownerId, {
      tenantId: organization.tenantId,
      organizationRole: 'owner'
    });

    // Increment organization usage
    await organization.incrementUsage('usersCount');

    return organization;
  } catch (error) {
    console.error('[organizationService.createOrganization] Error:', error);
    throw new Error(`Failed to create organization: ${error.message}`);
  }
}

/**
 * Get organization by tenant ID
 */
export async function getOrganization(tenantId, options = {}) {
  const { strict = false } = options;

  try {
    await dbConnect();

    if (!tenantId) {
      if (strict) {
        throw new OrganizationNotFoundError(tenantId);
      }
      return null;
    }

    const organization = await Organization.findByTenantId(tenantId)
      .populate('owner', 'firstName lastName email')
      .populate('admins', 'firstName lastName email');
    
    if (!organization) {
      if (strict) {
        throw new OrganizationNotFoundError(tenantId);
      }
      return null;
    }

    return organization;
  } catch (error) {
    if (error instanceof OrganizationNotFoundError) {
      throw error;
    }
    console.error('[organizationService.getOrganization] Error:', error);
    throw new Error(`Failed to get organization: ${error.message}`);
  }
}

/**
 * Update organization
 */
export async function updateOrganization(tenantId, updateData, updatedBy) {
  try {
    await dbConnect();
    
    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to update
    const user = await User.findById(updatedBy);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    if (!organization.isAdmin(updatedBy)) {
      throw new Error('Admin permission required');
    }

    // Update organization
    Object.assign(organization, updateData);
    organization.lastActivity = new Date();
    await organization.save();

    return organization;
  } catch (error) {
    console.error('[organizationService.updateOrganization] Error:', error);
    throw new Error(`Failed to update organization: ${error.message}`);
  }
}

/**
 * Add member to organization
 */
export async function addMember(tenantId, userEmail, role = 'member', addedBy) {
  try {
    await dbConnect();

    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to add members
    const user = await User.findById(addedBy);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    if (!organization.isAdmin(addedBy)) {
      throw new Error('Admin permission required');
    }

    // Find user by email
    const newUser = await User.findOne({ email: userEmail.toLowerCase() });
    if (!newUser) {
      throw new Error('User not found');
    }

    // Check if user is already in an organization
    if (newUser.tenantId && newUser.tenantId !== tenantId) {
      throw new Error('User already belongs to another organization');
    }

    // Add user to organization
    await User.findByIdAndUpdate(newUser._id, {
      tenantId: tenantId,
      organizationRole: role
    });

    // Increment organization usage
    await organization.incrementUsage('usersCount');

    // Log activity: member added
    try {
      await AuditLog.create({
        tenantId: organization.tenantId,
        userId: addedBy,
        action: 'member_invited',
        resource: 'organization',
        resourceId: organization._id,
        metadata: {
          inviteeEmail: newUser.email,
          role,
          method: 'direct_add',
        },
        success: true
      });
    } catch (logError) {
      console.error('[organizationService.addMember] Activity log failed:', logError);
    }

    return newUser;
  } catch (error) {
    console.error('[organizationService.addMember] Error:', error);
    throw new Error(`Failed to add member: ${error.message}`);
  }
}

/**
 * Remove member from organization
 */
export async function removeMember(tenantId, userId, removedBy) {
  try {
    await dbConnect();

    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to remove members
    const user = await User.findById(removedBy);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    if (!organization.isAdmin(removedBy)) {
      throw new Error('Admin permission required');
    }

    // Cannot remove the owner
    if (organization.owner.toString() === userId) {
      throw new Error('Cannot remove organization owner');
    }

    // Get user details before removal for activity log
    const removedUser = await User.findById(userId).select('email organizationRole');
    if (!removedUser) {
      throw new Error('User to remove not found');
    }

    // Remove user from organization
    await User.findByIdAndUpdate(userId, {
      $unset: { tenantId: 1, organizationRole: 1 }
    });

    // Remove user from admin list if they were an admin
    await organization.removeAdmin(userId);

    // Decrement organization usage
    await organization.decrementUsage('usersCount');

    // Log activity: member removed
    try {
      await AuditLog.create({
        tenantId: organization.tenantId,
        userId: removedBy,
        action: 'member_removed',
        resource: 'organization',
        resourceId: organization._id,
        metadata: {
          removedUserEmail: removedUser.email,
          removedUserRole: removedUser.organizationRole,
        },
        success: true
      });
    } catch (logError) {
      console.error('[organizationService.removeMember] Activity log failed:', logError);
    }

    return true;
  } catch (error) {
    console.error('[organizationService.removeMember] Error:', error);
    throw new Error(`Failed to remove member: ${error.message}`);
  }
}

/**
 * Get user's organizations
 */
export async function getUserOrganizations(userId) {
  try {
    await dbConnect();

    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // If user has tenantId, get their organization
    if (user.tenantId) {
      const organization = await Organization.findByTenantId(user.tenantId)
        .populate('owner', 'firstName lastName email')
        .populate('admins', 'firstName lastName email');
      
      return organization ? [organization] : [];
    }

    return [];
  } catch (error) {
    console.error('[organizationService.getUserOrganizations] Error:', error);
    throw new Error(`Failed to get user organizations: ${error.message}`);
  }
}

/**
 * Get organization members
 */
export async function getOrganizationMembers(tenantId, requesterId) {
  try {
    await dbConnect();

    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to view members
    const user = await User.findById(requesterId);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    // Get all users in the organization
    const members = await User.find({ tenantId })
      .select('firstName lastName email organizationRole status lastActivity')
      .sort({ organizationRole: -1, lastName: 1 });

    return members;
  } catch (error) {
    console.error('[organizationService.getOrganizationMembers] Error:', error);
    throw new Error(`Failed to get organization members: ${error.message}`);
  }
}

/**
 * Update member role
 */
export async function updateMemberRole(tenantId, userId, newRole, updatedBy) {
  try {
    await dbConnect();

    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to update roles
    const user = await User.findById(updatedBy);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    if (!organization.isAdmin(updatedBy)) {
      throw new Error('Admin permission required');
    }

    // Cannot change owner role
    if (organization.owner.toString() === userId) {
      throw new Error('Cannot change owner role');
    }

    // Update user role
    await User.findByIdAndUpdate(userId, {
      organizationRole: newRole
    });

    // If promoting to admin, add to admin list
    if (newRole === 'admin') {
      await organization.addAdmin(userId);
    } else {
      // If demoting from admin, remove from admin list
      await organization.removeAdmin(userId);
    }

    return true;
  } catch (error) {
    console.error('[organizationService.updateMemberRole] Error:', error);
    throw new Error(`Failed to update member role: ${error.message}`);
  }
}

/**
 * Get organization statistics
 */
export async function getOrganizationStats(tenantId, requesterId) {
  try {
    await dbConnect();

    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to view stats
    const user = await User.findById(requesterId);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    if (!organization.isAdmin(requesterId)) {
      throw new Error('Admin permission required');
    }

    // Get additional stats
    const userCount = await User.countDocuments({ tenantId });
    const teamCount = await Team.countDocuments({ tenantId });

    return {
      ...organization.usage,
      userCount,
      teamCount,
      quotas: organization.quotas,
      subscription: {
        status: organization.subscriptionStatus,
        plan: organization.subscriptionPlan
      }
    };
  } catch (error) {
    console.error('[organizationService.getOrganizationStats] Error:', error);
    throw new Error(`Failed to get organization stats: ${error.message}`);
  }
}

/**
 * Update organization subscription
 */
export async function updateSubscription(tenantId, subscriptionData, updatedBy) {
  try {
    await dbConnect();
    
    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to update subscription
    const user = await User.findById(updatedBy);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    if (!organization.isAdmin(updatedBy)) {
      throw new Error('Admin permission required');
    }

    // Update subscription fields
    Object.assign(organization, subscriptionData);
    organization.lastActivity = new Date();
    await organization.save();

    return organization;
  } catch (error) {
    console.error('[organizationService.updateSubscription] Error:', error);
    throw new Error(`Failed to update subscription: ${error.message}`);
  }
}

/**
 * Check if organization has reached quota limit
 */
export async function checkQuotaLimit(tenantId, resourceType, amount = 1) {
  try {
    await dbConnect();
    
    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    const quotas = organization.quotas;
    const usage = organization.usage;
    
    // Check specific quota
    switch (resourceType) {
      case 'users':
        if (quotas.maxUsers !== -1 && (usage.usersCount + amount) > quotas.maxUsers) {
          return {
            limitReached: true,
            current: usage.usersCount,
            limit: quotas.maxUsers,
            resource: 'team members'
          };
        }
        break;
      case 'feeds':
        if (quotas.maxFeeds !== -1 && (usage.feedsCount + amount) > quotas.maxFeeds) {
          return {
            limitReached: true,
            current: usage.feedsCount,
            limit: quotas.maxFeeds,
            resource: 'feeds'
          };
        }
        break;
      case 'collections':
        if (quotas.maxCollections !== -1 && (usage.collectionsCount + amount) > quotas.maxCollections) {
          return {
            limitReached: true,
            current: usage.collectionsCount,
            limit: quotas.maxCollections,
            resource: 'collections'
          };
        }
        break;
      case 'articles':
        if (quotas.articlesPerDay !== -1 && (usage.articlesToday + amount) > quotas.articlesPerDay) {
          return {
            limitReached: true,
            current: usage.articlesToday,
            limit: quotas.articlesPerDay,
            resource: 'articles per day'
          };
        }
        break;
      case 'apiCalls':
        if (quotas.apiCallsPerDay !== -1 && (usage.apiCallsToday + amount) > quotas.apiCallsPerDay) {
          return {
            limitReached: true,
            current: usage.apiCallsToday,
            limit: quotas.apiCallsPerDay,
            resource: 'API calls per day'
          };
        }
        break;
      default:
        throw new Error('Unknown resource type');
    }

    return { limitReached: false };
  } catch (error) {
    console.error('[organizationService.checkQuotaLimit] Error:', error);
    throw new Error(`Failed to check quota limit: ${error.message}`);
  }
}

/**
 * Get usage statistics for billing page
 */
export async function getUsageStats(tenantId, requesterId) {
  try {
    await dbConnect();
    
    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user has permission to view usage
    const user = await User.findById(requesterId);
    if (!user || user.tenantId !== tenantId) {
      throw new Error('Access denied');
    }

    // Get current usage and quotas
    const usage = organization.usage;
    const quotas = organization.quotas;

    return {
      usage: {
        users: usage.usersCount || 0,
        feeds: usage.feedsCount || 0,
        collections: usage.collectionsCount || 0,
        articlesToday: usage.articlesToday || 0,
        apiCallsToday: usage.apiCallsToday || 0,
        storageUsedMB: usage.storageUsedMB || 0,
      },
      quotas: {
        maxUsers: quotas.maxUsers,
        maxFeeds: quotas.maxFeeds,
        maxCollections: quotas.maxCollections,
        articlesPerDay: quotas.articlesPerDay,
        apiCallsPerDay: quotas.apiCallsPerDay,
        storageGB: quotas.storageGB,
      },
      subscription: {
        status: organization.subscriptionStatus,
        plan: organization.subscriptionPlan,
        stripeCustomerId: organization.stripeCustomerId,
        subscriptionId: organization.subscriptionId,
      }
    };
  } catch (error) {
    console.error('[organizationService.getUsageStats] Error:', error);
    throw new Error(`Failed to get usage stats: ${error.message}`);
  }
}
