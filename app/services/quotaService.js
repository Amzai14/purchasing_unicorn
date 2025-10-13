import { dbConnect } from '@/lib/mongodb';
import Organization from '@/models/Organization';
import { sendQuotaWarningEmail } from '@/lib/emailTemplates';

const RESOURCE_FIELD_MAP = {
  users: 'usersCount',
  feeds: 'feedsCount',
  collections: 'collectionsCount',
  articles: 'articlesToday',
  apiCalls: 'apiCallsToday',
};

const RESOURCE_LIMIT_MAP = {
  users: { field: 'maxUsers', label: 'team members' },
  feeds: { field: 'maxFeeds', label: 'feeds' },
  collections: { field: 'maxCollections', label: 'collections' },
  articles: { field: 'articlesPerDay', label: 'articles per day' },
  apiCalls: { field: 'apiCallsPerDay', label: 'API calls per day' },
};

// Resolve organization when tenant reference may be a tenantId string or ObjectId
async function findOrganizationByTenantRef(tenantRef) {
  if (!tenantRef) {
    return null;
  }

  const rawValue = typeof tenantRef === 'string'
    ? tenantRef
    : tenantRef?.toString?.();

  if (!rawValue) {
    return null;
  }

  const orgByTenantId = await Organization.findByTenantId(rawValue);
  if (orgByTenantId) {
    return orgByTenantId;
  }

  if (rawValue.length === 24) {
    try {
      return await Organization.findById(rawValue);
    } catch (error) {
      console.error('[quotaService.findOrganizationByTenantRef] findById error:', error);
    }
  }

  return null;
}

export async function checkQuotaLimit(tenantId, resourceType, amount = 1) {
  try {
    await dbConnect();

    const organization = await findOrganizationByTenantRef(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    const usageField = getUsageField(resourceType);
    const limitMeta = RESOURCE_LIMIT_MAP[resourceType];
    if (!usageField || !limitMeta) {
      throw new Error('Unknown resource type');
    }

    const current = organization.usage?.[usageField] ?? 0;
    const limit = organization.quotas?.[limitMeta.field] ?? -1;

    if (limit !== -1 && current + amount > limit) {
      return {
        limitReached: true,
        current,
        limit,
        resource: limitMeta.label,
      };
    }

    return { limitReached: false };
  } catch (error) {
    console.error('[quotaService.checkQuotaLimit] Error:', error);
    throw new Error(`Failed to check quota limit: ${error.message}`);
  }
}

export async function incrementUsage(tenantId, resourceType, amount = 1) {
  try {
    await dbConnect();

    const organization = await findOrganizationByTenantRef(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    const usageField = getUsageField(resourceType);
    if (!usageField) {
      throw new Error('Unknown resource type');
    }

    const increment = Math.max(1, Number.isFinite(amount) ? amount : 1);

    await Organization.updateOne(
      { _id: organization._id },
      {
        $inc: { [`usage.${usageField}`]: increment },
        $set: { lastActivity: new Date() },
      }
    );

    await checkAndSendQuotaWarnings(organization._id);
    return true;
  } catch (error) {
    console.error('[quotaService.incrementUsage] Error:', error);
    throw new Error(`Failed to increment usage: ${error.message}`);
  }
}

export async function decrementUsage(tenantId, resourceType, amount = 1) {
  try {
    await dbConnect();

    const organization = await findOrganizationByTenantRef(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    const usageField = getUsageField(resourceType);
    if (!usageField) {
      throw new Error('Unknown resource type');
    }

    const decrement = Math.max(1, Number.isFinite(amount) ? amount : 1);
    const current = organization.usage?.[usageField] ?? 0;
    const nextValue = Math.max(0, current - decrement);

    await Organization.updateOne(
      { _id: organization._id },
      {
        $set: {
          [`usage.${usageField}`]: nextValue,
          lastActivity: new Date(),
        },
      }
    );

    await checkAndSendQuotaWarnings(organization._id);
    return true;
  } catch (error) {
    console.error('[quotaService.decrementUsage] Error:', error);
    throw new Error(`Failed to decrement usage: ${error.message}`);
  }
}

export async function setUsage(tenantId, resourceType, value) {
  try {
    await dbConnect();

    const organization = await findOrganizationByTenantRef(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    const usageField = getUsageField(resourceType);
    if (!usageField) {
      throw new Error('Unknown resource type');
    }

    const normalizedValue = Math.max(0, Number.isFinite(value) ? value : 0);

    await Organization.updateOne(
      { _id: organization._id },
      {
        $set: {
          [`usage.${usageField}`]: normalizedValue,
          lastActivity: new Date(),
        },
      }
    );

    await checkAndSendQuotaWarnings(organization._id);
    return true;
  } catch (error) {
    console.error('[quotaService.setUsage] Error:', error);
    throw new Error(`Failed to set usage: ${error.message}`);
  }
}

export async function resetDailyCounters() {
  try {
    await dbConnect();

    await Organization.updateMany(
      {},
      {
        $set: {
          'usage.articlesToday': 0,
          'usage.apiCallsToday': 0,
        },
      }
    );

    return true;
  } catch (error) {
    console.error('[quotaService.resetDailyCounters] Error:', error);
    throw new Error(`Failed to reset daily counters: ${error.message}`);
  }
}

export async function getUsageStats(tenantId) {
  try {
    await dbConnect();

    const organization = await findOrganizationByTenantRef(tenantId);
    if (!organization) {
      throw new Error('Organization not found');
    }

    const usage = organization.usage || {};
    const quotas = organization.quotas || {};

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
      },
    };
  } catch (error) {
    console.error('[quotaService.getUsageStats] Error:', error);
    throw new Error(`Failed to get usage stats: ${error.message}`);
  }
}

async function checkAndSendQuotaWarnings(organizationRef) {
  try {
    const organization = typeof organizationRef === 'object' && organizationRef?.quotas
      ? organizationRef
      : await Organization.findById(organizationRef).populate('owner', 'email firstName lastName name');

    if (!organization) {
      return [];
    }

    const quotas = organization.quotas || {};
    const usage = organization.usage || {};
    const warnings = [];

    const quotaChecks = [
      { type: 'users', current: usage.usersCount ?? 0, limit: quotas.maxUsers, label: 'team members' },
      { type: 'feeds', current: usage.feedsCount ?? 0, limit: quotas.maxFeeds, label: 'feeds' },
      { type: 'collections', current: usage.collectionsCount ?? 0, limit: quotas.maxCollections, label: 'collections' },
      { type: 'articles', current: usage.articlesToday ?? 0, limit: quotas.articlesPerDay, label: 'articles per day' },
      { type: 'apiCalls', current: usage.apiCallsToday ?? 0, limit: quotas.apiCallsPerDay, label: 'API calls per day' },
    ];

    for (const check of quotaChecks) {
      if (check.limit === undefined || check.limit === null || check.limit === -1) {
        continue;
      }

      const percentage = check.limit === 0 ? 100 : (check.current / check.limit) * 100;

      if (percentage >= 80 && percentage < 100) {
        warnings.push({
          type: check.type,
          current: check.current,
          limit: check.limit,
          percentage: Math.round(percentage),
          level: 'warning',
          label: check.label,
        });
      } else if (percentage >= 100) {
        warnings.push({
          type: check.type,
          current: check.current,
          limit: check.limit,
          percentage: Math.round(percentage),
          level: 'critical',
          label: check.label,
        });
      }
    }

    if (warnings.some((warning) => warning.level === 'critical') && organization.owner?.email) {
      for (const warning of warnings.filter((item) => item.level === 'critical')) {
        try {
          await sendQuotaWarningEmail({
            email: organization.owner.email,
            organizationName: organization.name,
            resource: warning.label,
            currentUsage: warning.current,
            limit: warning.limit,
            percentage: warning.percentage,
          });
        } catch (emailError) {
          console.error('[quotaService.checkAndSendQuotaWarnings] Email error:', emailError);
        }
      }
    }

    return warnings;
  } catch (error) {
    console.error('[quotaService.checkAndSendQuotaWarnings] Error:', error);
    return [];
  }
}

function getUsageField(resourceType) {
  return RESOURCE_FIELD_MAP[resourceType] || null;
}
