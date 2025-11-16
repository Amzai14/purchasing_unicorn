// Pricing plans configuration
export const PLANS = {
  free: {
    id: 'free',
    name: 'Gratuit',
    description: 'Parfait pour commencer',
    price: {
      monthly: 0,
      yearly: 0,
    },
    features: [
      'Jusqu\'à 5 flux RSS',
      'Jusqu\'à 50 articles par mois',
      'Recherche basique',
      'Support email',
    ],
    limits: {
      feeds: 5,
      articlesPerMonth: 50,
      users: 1,
      collections: 10,
    },
    stripePriceId: {
      monthly: null,
      yearly: null,
    },
  },
  basic: {
    id: 'basic',
    name: 'Basique',
    description: 'Pour les petites équipes',
    price: {
      monthly: 29,
      yearly: 290,
    },
    features: [
      'Jusqu\'à 25 flux RSS',
      'Jusqu\'à 500 articles par mois',
      'Recherche avancée',
      'Collections illimitées',
      'Support prioritaire',
      'Export PDF',
    ],
    limits: {
      feeds: 25,
      articlesPerMonth: 500,
      users: 5,
      collections: -1, // unlimited
    },
    stripePriceId: {
      monthly: process.env.STRIPE_BASIC_MONTHLY_PRICE_ID,
      yearly: process.env.STRIPE_BASIC_YEARLY_PRICE_ID,
    },
  },
  professional: {
    id: 'professional',
    name: 'Professionnel',
    description: 'Pour les équipes en croissance',
    price: {
      monthly: 79,
      yearly: 790,
    },
    features: [
      'Jusqu\'à 100 flux RSS',
      'Jusqu\'à 2000 articles par mois',
      'Recherche avancée + IA',
      'Analytics détaillés',
      'Intégrations API',
      'Support dédié',
      'Formation incluse',
    ],
    limits: {
      feeds: 100,
      articlesPerMonth: 2000,
      users: 25,
      collections: -1, // unlimited
    },
    stripePriceId: {
      monthly: process.env.STRIPE_PROFESSIONAL_MONTHLY_PRICE_ID,
      yearly: process.env.STRIPE_PROFESSIONAL_YEARLY_PRICE_ID,
    },
  },
  enterprise: {
    id: 'enterprise',
    name: 'Entreprise',
    description: 'Pour les grandes organisations',
    price: {
      monthly: 199,
      yearly: 1990,
    },
    features: [
      'Flux RSS illimités',
      'Articles illimités',
      'IA et machine learning',
      'Analytics avancés',
      'SSO et LDAP',
      'Support 24/7',
      'Formation personnalisée',
      'SLA garantie',
    ],
    limits: {
      feeds: -1, // unlimited
      articlesPerMonth: -1, // unlimited
      users: -1, // unlimited
      collections: -1, // unlimited
    },
    stripePriceId: {
      monthly: process.env.STRIPE_ENTERPRISE_MONTHLY_PRICE_ID,
      yearly: process.env.STRIPE_ENTERPRISE_YEARLY_PRICE_ID,
    },
  },
};

// Get a specific plan by ID
export function getPlan(planId) {
  return PLANS[planId] || null;
}

// Get all plans for comparison
export function getPlanComparison() {
  return Object.values(PLANS);
}

// Format price for display
export function formatPrice(price, currency = 'EUR') {
  if (price === 0) return 'Gratuit';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency,
  }).format(price);
}

// Get plan limits
export function getPlanLimits(planId) {
  const plan = getPlan(planId);
  return plan ? plan.limits : null;
}

// Check if a plan has a specific feature
export function hasFeature(planId, feature) {
  const plan = getPlan(planId);
  return plan ? plan.features.includes(feature) : false;
}

// Get upgrade recommendations
export function getUpgradeRecommendations(currentPlanId, usage) {
  const currentPlan = getPlan(currentPlanId);
  if (!currentPlan) return [];

  const recommendations = [];
  
  // Check if user is approaching limits
  if (usage.feeds >= currentPlan.limits.feeds * 0.8) {
    recommendations.push('Considérez un plan avec plus de flux RSS');
  }
  
  if (usage.articles >= currentPlan.limits.articlesPerMonth * 0.8) {
    recommendations.push('Considérez un plan avec plus d\'articles');
  }
  
  if (usage.users >= currentPlan.limits.users * 0.8) {
    recommendations.push('Considérez un plan avec plus d\'utilisateurs');
  }

  return recommendations;
}
