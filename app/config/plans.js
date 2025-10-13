/**
 * Subscription Plans Configuration
 * 
 * Defines the available subscription plans with their features, quotas, and pricing
 */

export const PLANS = {
  FREE: {
    id: 'free',
    name: 'Free',
    description: 'Perfect for individuals and small teams getting started',
    price: {
      monthly: 0,
      annual: 0,
    },
    features: [
      'Up to 5 team members',
      'Up to 10 feeds',
      'Up to 50 collections',
      '1,000 articles per day',
      'Basic support',
      'Standard integrations'
    ],
    quotas: {
      maxUsers: 5,
      maxFeeds: 10,
      maxCollections: 50,
      articlesPerDay: 1000,
      storageGB: 5,
      apiCallsPerDay: 10000,
    },
    stripePriceId: {
      monthly: null, // Free plan
      annual: null,
    }
  },
  
  PRO: {
    id: 'pro',
    name: 'Pro',
    description: 'Ideal for growing teams that need more power and features',
    price: {
      monthly: 29,
      annual: 290, // 2 months free (17% discount)
    },
    features: [
      'Up to 25 team members',
      'Unlimited feeds',
      'Unlimited collections',
      '10,000 articles per day',
      'Priority support',
      'Advanced integrations',
      'Custom branding',
      'API access',
      '14-day free trial'
    ],
    quotas: {
      maxUsers: 25,
      maxFeeds: -1, // Unlimited
      maxCollections: -1, // Unlimited
      articlesPerDay: 10000,
      storageGB: 100,
      apiCallsPerDay: 100000,
    },
    stripePriceId: {
      monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
      annual: process.env.STRIPE_PRO_ANNUAL_PRICE_ID,
    },
    trialDays: 14
  },
  
  BUSINESS: {
    id: 'business',
    name: 'Business',
    description: 'For large organizations with advanced needs',
    price: {
      monthly: 99,
      annual: 990, // 2 months free (17% discount)
    },
    features: [
      'Unlimited team members',
      'Unlimited feeds',
      'Unlimited collections',
      'Unlimited articles',
      'Dedicated support',
      'All integrations',
      'White-label solution',
      'Advanced API access',
      'SSO/SAML support',
      'Audit logs',
      'Custom data retention',
      'SLA guarantee'
    ],
    quotas: {
      maxUsers: -1, // Unlimited
      maxFeeds: -1, // Unlimited
      maxCollections: -1, // Unlimited
      articlesPerDay: -1, // Unlimited
      storageGB: 1000,
      apiCallsPerDay: 1000000,
    },
    stripePriceId: {
      monthly: process.env.STRIPE_BUSINESS_MONTHLY_PRICE_ID,
      annual: process.env.STRIPE_BUSINESS_ANNUAL_PRICE_ID,
    }
  }
};

/**
 * Get plan by ID
 */
export function getPlan(planId) {
  return Object.values(PLANS).find(plan => plan.id === planId) || PLANS.FREE;
}

/**
 * Get all available plans
 */
export function getAllPlans() {
  return Object.values(PLANS);
}

/**
 * Get plan features for display
 */
export function getPlanFeatures(planId) {
  const plan = getPlan(planId);
  return plan.features;
}

/**
 * Get plan quotas
 */
export function getPlanQuotas(planId) {
  const plan = getPlan(planId);
  return plan.quotas;
}

/**
 * Check if a plan has a specific feature
 */
export function hasFeature(planId, feature) {
  const plan = getPlan(planId);
  return plan.features.includes(feature);
}

/**
 * Get upgrade options for a current plan
 */
export function getUpgradeOptions(currentPlanId) {
  const currentPlan = getPlan(currentPlanId);
  const allPlans = getAllPlans();
  
  return allPlans.filter(plan => {
    // Only show plans that are higher tier than current
    const planOrder = ['free', 'pro', 'business'];
    const currentIndex = planOrder.indexOf(currentPlanId);
    const planIndex = planOrder.indexOf(plan.id);
    
    return planIndex > currentIndex;
  });
}

/**
 * Calculate annual discount percentage
 */
export function getAnnualDiscount(planId) {
  const plan = getPlan(planId);
  if (plan.price.monthly === 0) return 0;
  
  const monthlyTotal = plan.price.monthly * 12;
  const annualPrice = plan.price.annual;
  const discount = ((monthlyTotal - annualPrice) / monthlyTotal) * 100;
  
  return Math.round(discount);
}

/**
 * Format price for display
 */
export function formatPrice(amount, currency = 'EUR') {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency,
  }).format(amount / 100);
}

/**
 * Get plan comparison data for pricing page
 */
export function getPlanComparison() {
  return getAllPlans().map(plan => ({
    ...plan,
    annualDiscount: getAnnualDiscount(plan.id),
    formattedPrice: {
      monthly: formatPrice(plan.price.monthly),
      annual: formatPrice(plan.price.annual),
    }
  }));
}
