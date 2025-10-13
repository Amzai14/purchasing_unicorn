import mongoose from 'mongoose';

const OrganizationSchema = new mongoose.Schema({
  // Tenant identification
  tenantId: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9-]+$/, 'Tenant ID can only contain lowercase letters, numbers, and hyphens']
  },

  // Basic information
  name: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
    maxlength: [100, 'Organization name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },

  // Domain and subdomain configuration
  subdomain: {
    type: String,
    unique: true,
    sparse: true, // Allow null values
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9-]+$/, 'Subdomain can only contain lowercase letters, numbers, and hyphens']
  },
  domain: {
    type: String,
    unique: true,
    sparse: true, // Allow null values
    lowercase: true,
    trim: true
  },
  customDomain: {
    type: String,
    lowercase: true,
    trim: true
  },

  // Organization owner and admins
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  // Organization settings
  settings: {
    allowMemberInvites: {
      type: Boolean,
      default: true
    },
    requireApproval: {
      type: Boolean,
      default: false
    },
    allowPublicCollections: {
      type: Boolean,
      default: false
    },
    allowTeamCreation: {
      type: Boolean,
      default: true
    },
    defaultRole: {
      type: String,
      enum: ['member', 'viewer'],
      default: 'member'
    },
    maxMembers: {
      type: Number,
      default: 100
    },
    branding: {
      logo: String,
      primaryColor: {
        type: String,
        default: '#3B82F6'
      },
      secondaryColor: {
        type: String,
        default: '#1E40AF'
      }
    }
  },

  // Quotas and limitations
  quotas: {
    maxUsers: {
      type: Number,
      default: 100
    },
    maxTeams: {
      type: Number,
      default: 20
    },
    maxCollections: {
      type: Number,
      default: 500
    },
    maxFeeds: {
      type: Number,
      default: 100
    },
    articlesPerDay: {
      type: Number,
      default: 10000
    },
    storageGB: {
      type: Number,
      default: 50
    },
    apiCallsPerDay: {
      type: Number,
      default: 100000
    }
  },

  // Current usage tracking
  usage: {
    usersCount: {
      type: Number,
      default: 0
    },
    teamsCount: {
      type: Number,
      default: 0
    },
    collectionsCount: {
      type: Number,
      default: 0
    },
    feedsCount: {
      type: Number,
      default: 0
    },
    articlesToday: {
      type: Number,
      default: 0
    },
    storageUsedMB: {
      type: Number,
      default: 0
    },
    apiCallsToday: {
      type: Number,
      default: 0
    }
  },

  // Subscription and billing
  subscriptionId: {
    type: String
  },
  stripeCustomerId: {
    type: String
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'canceled', 'inactive', 'past_due', 'trialing'],
    default: 'inactive'
  },
  subscriptionPlan: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free'
  },
  billingEmail: {
    type: String,
    lowercase: true,
    trim: true
  },

  // Company information
  company: {
    name: {
      type: String,
      trim: true
    },
    industry: {
      type: String,
      trim: true
    },
    size: {
      type: String,
      enum: ['startup', 'sme', 'enterprise', 'government']
    },
    website: {
      type: String,
      trim: true
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },

  // Status and audit
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending'],
    default: 'pending'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },

  // Metadata
  tags: [{
    type: String,
    trim: true
  }],

  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for checking if organization has reached quotas
OrganizationSchema.virtual('hasReachedQuotas').get(function() {
  return (
    this.usage.usersCount >= this.quotas.maxUsers ||
    this.usage.teamsCount >= this.quotas.maxTeams ||
    this.usage.collectionsCount >= this.quotas.maxCollections ||
    this.usage.feedsCount >= this.quotas.maxFeeds ||
    this.usage.articlesToday >= this.quotas.articlesPerDay ||
    this.usage.storageUsedMB >= (this.quotas.storageGB * 1024) ||
    this.usage.apiCallsToday >= this.quotas.apiCallsPerDay
  );
});

// Virtual for checking if organization is active
OrganizationSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Method to add an admin
OrganizationSchema.methods.addAdmin = function(userId) {
  if (!this.admins.includes(userId)) {
    this.admins.push(userId);
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to remove an admin
OrganizationSchema.methods.removeAdmin = function(userId) {
  this.admins = this.admins.filter(adminId => !adminId.equals(userId));
  return this.save();
};

// Method to check if user is admin
OrganizationSchema.methods.isAdmin = function(userId) {
  return this.owner.equals(userId) || this.admins.some(adminId => adminId.equals(userId));
};

// Method to increment usage counters
OrganizationSchema.methods.incrementUsage = function(field, amount = 1) {
  if (this.usage[field] !== undefined) {
    this.usage[field] += amount;
    this.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to decrement usage counters
OrganizationSchema.methods.decrementUsage = function(field, amount = 1) {
  if (this.usage[field] !== undefined) {
    this.usage[field] = Math.max(0, this.usage[field] - amount);
    this.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Note: Static methods are defined later in the file to avoid duplicates

// Middleware to generate tenantId from name if not provided
OrganizationSchema.pre('save', function(next) {
  if (this.isNew && !this.tenantId) {
    // Generate tenantId from organization name
    this.tenantId = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 50);
  }
  next();
});

// Indexes for performance (tenantId, subdomain, domain already have unique: true)
OrganizationSchema.index({ owner: 1 });
OrganizationSchema.index({ status: 1 });
OrganizationSchema.index({ subscriptionStatus: 1 });
OrganizationSchema.index({ lastActivity: 1 });

// Static methods
OrganizationSchema.statics.findByTenantId = function(tenantId) {
  return this.findOne({ tenantId });
};

OrganizationSchema.statics.findBySubdomain = function(subdomain) {
  return this.findOne({ subdomain });
};

OrganizationSchema.statics.findByDomain = function(domain) {
  return this.findOne({ domain });
};

const Organization = mongoose.models.Organization || mongoose.model('Organization', OrganizationSchema);
export { Organization };
export default Organization;
