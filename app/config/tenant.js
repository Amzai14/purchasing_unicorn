/**
 * Tenant configuration for multi-tenant architecture
 * Centralized configuration for tenant resolution, quotas, and settings
 */

export const tenantConfig = {
  // Tenant resolution settings
  defaultTenantId: process.env.DEFAULT_TENANT_ID || 'default',
  subdomainEnabled: process.env.TENANT_SUBDOMAIN_ENABLED === 'true',
  mode: process.env.TENANT_MODE || 'subdomain', // 'subdomain', 'jwt', or 'both'
  
  // Organization settings
  maxUsers: parseInt(process.env.ORG_MAX_USERS) || 100,
  maxTeams: parseInt(process.env.ORG_MAX_TEAMS) || 20,
  maxCollections: parseInt(process.env.ORG_MAX_COLLECTIONS) || 500,
  maxFeeds: parseInt(process.env.ORG_MAX_FEEDS) || 100,
  
  // Usage quotas
  articlesPerDay: parseInt(process.env.ORG_ARTICLES_PER_DAY) || 10000,
  storageGB: parseInt(process.env.ORG_STORAGE_GB) || 50,
  apiCallsPerDay: parseInt(process.env.ORG_API_CALLS_PER_DAY) || 100000,
  
  // Feature flags
  allowPublicCollections: process.env.ALLOW_PUBLIC_COLLECTIONS === 'true',
  allowTeamCreation: process.env.ALLOW_TEAM_CREATION === 'true',
  requireApproval: process.env.REQUIRE_APPROVAL === 'true',
  
  // Security settings
  maxFailedLogins: parseInt(process.env.MAX_FAILED_LOGINS) || 5,
  lockoutDuration: parseInt(process.env.LOCKOUT_DURATION) || 30, // minutes
  
  // Session settings
  sessionTimeout: parseInt(process.env.SESSION_TIMEOUT) || 24, // hours
  refreshTokenExpiry: parseInt(process.env.REFRESH_TOKEN_EXPIRY) || 7, // days
};

/**
 * Default quotas for new organizations
 */
export const defaultQuotas = {
  maxUsers: tenantConfig.maxUsers,
  maxTeams: tenantConfig.maxTeams,
  maxCollections: tenantConfig.maxCollections,
  maxFeeds: tenantConfig.maxFeeds,
  articlesPerDay: tenantConfig.articlesPerDay,
  storageGB: tenantConfig.storageGB,
  apiCallsPerDay: tenantConfig.apiCallsPerDay
};

/**
 * Default settings for new organizations
 */
export const defaultSettings = {
  allowMemberInvites: true,
  requireApproval: tenantConfig.requireApproval,
  allowPublicCollections: tenantConfig.allowPublicCollections,
  allowTeamCreation: tenantConfig.allowTeamCreation,
  defaultRole: 'member',
  maxMembers: tenantConfig.maxUsers,
  branding: {
    primaryColor: '#3B82F6',
    secondaryColor: '#1E40AF'
  }
};

/**
 * Subscription plans and their quotas
 */
export const subscriptionPlans = {
  free: {
    maxUsers: 5,
    maxTeams: 2,
    maxCollections: 10,
    maxFeeds: 5,
    articlesPerDay: 1000,
    storageGB: 1,
    apiCallsPerDay: 10000,
    features: ['basic_collaboration', 'email_notifications']
  },
  pro: {
    maxUsers: 50,
    maxTeams: 10,
    maxCollections: 100,
    maxFeeds: 25,
    articlesPerDay: 10000,
    storageGB: 10,
    apiCallsPerDay: 100000,
    features: ['advanced_collaboration', 'email_notifications', 'api_access', 'custom_branding']
  },
  enterprise: {
    maxUsers: tenantConfig.maxUsers,
    maxTeams: tenantConfig.maxTeams,
    maxCollections: tenantConfig.maxCollections,
    maxFeeds: tenantConfig.maxFeeds,
    articlesPerDay: tenantConfig.articlesPerDay,
    storageGB: tenantConfig.storageGB,
    apiCallsPerDay: tenantConfig.apiCallsPerDay,
    features: ['unlimited_collaboration', 'email_notifications', 'api_access', 'custom_branding', 'sso', 'audit_logs', 'priority_support']
  }
};

/**
 * Get quotas for a subscription plan
 */
export function getQuotasForPlan(plan) {
  return subscriptionPlans[plan] || subscriptionPlans.free;
}

/**
 * Check if a feature is available for a plan
 */
export function hasFeature(plan, feature) {
  const planFeatures = subscriptionPlans[plan]?.features || [];
  return planFeatures.includes(feature);
}

/**
 * Validate tenant configuration
 */
export function validateTenantConfig() {
  const errors = [];
  
  if (!tenantConfig.defaultTenantId) {
    errors.push('DEFAULT_TENANT_ID is required');
  }
  
  if (tenantConfig.maxUsers < 1) {
    errors.push('ORG_MAX_USERS must be at least 1');
  }
  
  if (tenantConfig.maxCollections < 1) {
    errors.push('ORG_MAX_COLLECTIONS must be at least 1');
  }
  
  if (tenantConfig.articlesPerDay < 1) {
    errors.push('ORG_ARTICLES_PER_DAY must be at least 1');
  }
  
  if (errors.length > 0) {
    throw new Error(`Tenant configuration errors: ${errors.join(', ')}`);
  }
  
  return true;
}

/**
 * Get tenant resolution strategy
 */
export function getTenantResolutionStrategy() {
  return {
    primary: tenantConfig.mode === 'subdomain' ? 'subdomain' : 'jwt',
    fallback: tenantConfig.mode === 'subdomain' ? 'jwt' : 'subdomain',
    default: tenantConfig.defaultTenantId
  };
}

/**
 * Check if tenant feature is enabled
 */
export function isTenantFeatureEnabled(feature) {
  switch (feature) {
    case 'subdomain':
      return tenantConfig.subdomainEnabled;
    case 'public_collections':
      return tenantConfig.allowPublicCollections;
    case 'team_creation':
      return tenantConfig.allowTeamCreation;
    default:
      return false;
  }
}

// Validate configuration on import
if (process.env.NODE_ENV !== 'test') {
  try {
    validateTenantConfig();
  } catch (error) {
    console.error('Tenant configuration validation failed:', error.message);
  }
}
