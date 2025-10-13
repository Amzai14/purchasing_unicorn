import mongoose from 'mongoose';

const EnterpriseSchema = new mongoose.Schema({
  // Informations de base
  name: {
    type: String,
    required: [true, 'Please provide an enterprise name.'],
    trim: true,
    maxlength: [200, 'Enterprise name cannot exceed 200 characters'],
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },

  // Informations entreprise
  company: {
    legalName: {
      type: String,
      required: true,
      trim: true,
    },
    siret: {
      type: String,
      trim: true,
    },
    vatNumber: {
      type: String,
      trim: true,
    },
    address: {
      street: String,
      city: String,
      postalCode: String,
      country: {
        type: String,
        default: 'France',
      },
    },
    phone: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },
    industry: {
      type: String,
      enum: ['telecom', 'insurance', 'construction', 'energy', 'transport', 'healthcare', 'finance', 'retail', 'manufacturing', 'other'],
    },
    size: {
      type: String,
      enum: ['startup', 'sme', 'enterprise', 'government'],
      default: 'enterprise',
    },
    foundedYear: {
      type: Number,
    },
  },

  // Configuration multi-tenant
  tenant: {
    domain: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
    },
    subdomain: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
    },
    customDomain: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    plan: {
      type: String,
      enum: ['basic', 'professional', 'enterprise', 'custom'],
      default: 'enterprise',
    },
  },

  // White-labeling
  branding: {
    logo: {
      type: String,
    },
    favicon: {
      type: String,
    },
    primaryColor: {
      type: String,
      default: '#2563eb',
    },
    secondaryColor: {
      type: String,
      default: '#64748b',
    },
    customCSS: {
      type: String,
    },
    customJS: {
      type: String,
    },
    companyName: {
      type: String,
    },
    supportEmail: {
      type: String,
    },
    supportPhone: {
      type: String,
    },
  },

  // Configuration SSO/SAML
  sso: {
    enabled: {
      type: Boolean,
      default: false,
    },
    provider: {
      type: String,
      enum: ['saml', 'oauth', 'scim', 'ldap'],
    },
    config: {
      entityId: String,
      ssoUrl: String,
      sloUrl: String,
      certificate: String,
      privateKey: String,
      nameIdFormat: String,
    },
    attributes: {
      email: String,
      firstName: String,
      lastName: String,
      groups: String,
    },
    autoProvisioning: {
      type: Boolean,
      default: false,
    },
  },

  // Configuration de sécurité
  security: {
    passwordPolicy: {
      minLength: {
        type: Number,
        default: 12,
      },
      requireUppercase: {
        type: Boolean,
        default: true,
      },
      requireLowercase: {
        type: Boolean,
        default: true,
      },
      requireNumbers: {
        type: Boolean,
        default: true,
      },
      requireSpecialChars: {
        type: Boolean,
        default: true,
      },
      maxAge: {
        type: Number,
        default: 90, // jours
      },
    },
    sessionPolicy: {
      maxSessionDuration: {
        type: Number,
        default: 24 * 60 * 60 * 1000, // 24h
      },
      maxIdleTime: {
        type: Number,
        default: 30 * 60 * 1000, // 30min
      },
      maxConcurrentSessions: {
        type: Number,
        default: 5,
      },
    },
    mfaPolicy: {
      required: {
        type: Boolean,
        default: true,
      },
      methods: [{
        type: String,
        enum: ['totp', 'sms', 'email', 'hardware'],
      }],
    },
    ipWhitelist: [{
      type: String,
      trim: true,
    }],
    geoRestrictions: [{
      type: String,
      trim: true,
    }],
  },

  // Quotas et limitations
  quotas: {
    maxUsers: {
      type: Number,
      default: 1000,
    },
    maxTeams: {
      type: Number,
      default: 100,
    },
    maxCollections: {
      type: Number,
      default: 10000,
    },
    maxArticles: {
      type: Number,
      default: 1000000,
    },
    storageGB: {
      type: Number,
      default: 1000,
    },
    apiCallsPerDay: {
      type: Number,
      default: 1000000,
    },
    retentionDays: {
      type: Number,
      default: 2555, // 7 ans
    },
  },

  // Utilisation actuelle
  usage: {
    activeUsers: {
      type: Number,
      default: 0,
    },
    activeTeams: {
      type: Number,
      default: 0,
    },
    totalCollections: {
      type: Number,
      default: 0,
    },
    totalArticles: {
      type: Number,
      default: 0,
    },
    storageUsedGB: {
      type: Number,
      default: 0,
    },
    apiCallsToday: {
      type: Number,
      default: 0,
    },
  },

  // Abonnement et facturation
  subscription: {
    stripeCustomerId: {
      type: String,
    },
    subscriptionId: {
      type: String,
    },
    status: {
      type: String,
      enum: ['active', 'canceled', 'inactive', 'past_due', 'trialing'],
      default: 'inactive',
    },
    plan: {
      type: String,
      enum: ['basic', 'professional', 'enterprise', 'custom'],
      default: 'enterprise',
    },
    billingCycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      default: 'yearly',
    },
    amount: {
      type: Number,
    },
    currency: {
      type: String,
      default: 'EUR',
    },
    nextBillingDate: {
      type: Date,
    },
    trialEndsAt: {
      type: Date,
    },
  },

  // Configuration des fonctionnalités
  features: {
    advancedAnalytics: {
      type: Boolean,
      default: true,
    },
    apiAccess: {
      type: Boolean,
      default: true,
    },
    customIntegrations: {
      type: Boolean,
      default: true,
    },
    whiteLabeling: {
      type: Boolean,
      default: true,
    },
    sso: {
      type: Boolean,
      default: true,
    },
    auditLogs: {
      type: Boolean,
      default: true,
    },
    compliance: {
      type: Boolean,
      default: true,
    },
    prioritySupport: {
      type: Boolean,
      default: true,
    },
  },

  // Contacts et support
  contacts: {
    primary: {
      name: String,
      email: String,
      phone: String,
      role: String,
    },
    technical: {
      name: String,
      email: String,
      phone: String,
      role: String,
    },
    billing: {
      name: String,
      email: String,
      phone: String,
      role: String,
    },
  },

  // Statut et audit
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending', 'trial'],
    default: 'pending',
  },
  lastActivity: {
    type: Date,
    default: Date.now,
  },

  // Métadonnées
  tags: [{
    type: String,
    trim: true,
  }],
  notes: {
    type: String,
    trim: true,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual pour vérifier si l'entreprise a atteint ses quotas
EnterpriseSchema.virtual('hasReachedQuotas').get(function() {
  return (
    this.usage.activeUsers >= this.quotas.maxUsers ||
    this.usage.activeTeams >= this.quotas.maxTeams ||
    this.usage.totalCollections >= this.quotas.maxCollections ||
    this.usage.totalArticles >= this.quotas.maxArticles ||
    this.usage.storageUsedGB >= this.quotas.storageGB ||
    this.usage.apiCallsToday >= this.quotas.apiCallsPerDay
  );
});

// Virtual pour vérifier si l'entreprise est en période d'essai
EnterpriseSchema.virtual('isInTrial').get(function() {
  return this.subscription.trialEndsAt && this.subscription.trialEndsAt > new Date();
});

// Virtual pour le taux d'utilisation
EnterpriseSchema.virtual('usageRate').get(function() {
  return {
    users: (this.usage.activeUsers / this.quotas.maxUsers) * 100,
    teams: (this.usage.activeTeams / this.quotas.maxTeams) * 100,
    collections: (this.usage.totalCollections / this.quotas.maxCollections) * 100,
    storage: (this.usage.storageUsedGB / this.quotas.storageGB) * 100,
  };
});

// Méthode pour vérifier les permissions d'une fonctionnalité
EnterpriseSchema.methods.hasFeature = function(feature) {
  return this.features[feature] === true;
};

// Méthode pour mettre à jour l'utilisation
EnterpriseSchema.methods.updateUsage = function(updates) {
  Object.assign(this.usage, updates);
  this.lastActivity = new Date();
  return this.save();
};

// Méthode pour vérifier les quotas
EnterpriseSchema.methods.checkQuotas = function() {
  const warnings = [];
  
  if (this.usage.activeUsers >= this.quotas.maxUsers * 0.9) {
    warnings.push('users');
  }
  if (this.usage.storageUsedGB >= this.quotas.storageGB * 0.9) {
    warnings.push('storage');
  }
  if (this.usage.apiCallsToday >= this.quotas.apiCallsPerDay * 0.9) {
    warnings.push('api');
  }
  
  return warnings;
};

// Middleware pour générer le slug
EnterpriseSchema.pre('save', function(next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// Index pour les performances
EnterpriseSchema.index({ 'tenant.domain': 1 });
EnterpriseSchema.index({ 'tenant.subdomain': 1 });
EnterpriseSchema.index({ status: 1 });
EnterpriseSchema.index({ lastActivity: 1 });
EnterpriseSchema.index({ 'company.industry': 1 });

const Enterprise = mongoose.models.Enterprise || mongoose.model('Enterprise', EnterpriseSchema);
export { Enterprise };
export default Enterprise; 