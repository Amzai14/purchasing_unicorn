import mongoose from 'mongoose';

const TeamSchema = new mongoose.Schema({
  // Informations de base
  name: {
    type: String,
    required: [true, 'Please provide a team name.'],
    trim: true,
    maxlength: [100, 'Team name cannot exceed 100 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
  },

  // Multi-tenant support
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },

  // Propriétaire de l'équipe
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Membres de l'équipe avec leurs rôles
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member', 'viewer'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'suspended'],
      default: 'active',
    },
  }],

  // Collections de l'équipe
  collections: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collection',
  }],

  // Invitations en cours
  invitations: [{
    email: {
      type: String,
      required: true,
      lowercase: true,
    },
    role: {
      type: String,
      enum: ['admin', 'member', 'viewer'],
      default: 'member',
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    invitedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: function() {
        return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 jours
      },
    },
    token: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'expired'],
      default: 'pending',
    },
  }],

  // Paramètres de l'équipe
  settings: {
    allowMemberInvites: {
      type: Boolean,
      default: false,
    },
    requireApproval: {
      type: Boolean,
      default: true,
    },
    defaultRole: {
      type: String,
      enum: ['member', 'viewer'],
      default: 'member',
    },
    maxMembers: {
      type: Number,
      default: 50,
    },
    allowPublicCollections: {
      type: Boolean,
      default: false,
    },
  },

  // Quotas de l'équipe
  quotas: {
    articlesPerDay: {
      type: Number,
      default: 5000,
    },
    collectionsPerTeam: {
      type: Number,
      default: 100,
    },
    storageGB: {
      type: Number,
      default: 50,
    },
    apiCallsPerDay: {
      type: Number,
      default: 50000,
    },
  },

  // Utilisation actuelle
  usage: {
    articlesToday: {
      type: Number,
      default: 0,
    },
    collectionsCount: {
      type: Number,
      default: 0,
    },
    storageUsedMB: {
      type: Number,
      default: 0,
    },
    apiCallsToday: {
      type: Number,
      default: 0,
    },
  },

  // Intégration avec l'entreprise
  company: {
    name: {
      type: String,
      trim: true,
    },
    domain: {
      type: String,
      trim: true,
    },
    industry: {
      type: String,
      trim: true,
    },
    size: {
      type: String,
      enum: ['startup', 'sme', 'enterprise', 'government'],
    },
  },

  // Abonnement et facturation
  subscriptionId: {
    type: String,
  },
  stripeCustomerId: {
    type: String,
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'canceled', 'inactive', 'past_due', 'trialing'],
    default: 'inactive',
  },
  subscriptionPlan: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free',
  },

  // Statut et audit
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending'],
    default: 'active',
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

// Virtual pour le nombre de membres actifs
TeamSchema.virtual('activeMembersCount').get(function() {
  return this.members.filter(member => member.status === 'active').length;
});

// Virtual pour vérifier si l'équipe a atteint ses quotas
TeamSchema.virtual('hasReachedQuotas').get(function() {
  return (
    this.usage.articlesToday >= this.quotas.articlesPerDay ||
    this.usage.collectionsCount >= this.quotas.collectionsPerTeam ||
    this.usage.apiCallsToday >= this.quotas.apiCallsPerDay ||
    this.activeMembersCount >= this.settings.maxMembers
  );
});

// Virtual pour les invitations en attente
TeamSchema.virtual('pendingInvitations').get(function() {
  return this.invitations.filter(inv => inv.status === 'pending' && inv.expiresAt > new Date());
});

// Méthode pour ajouter un membre
TeamSchema.methods.addMember = function(userId, role = 'member', invitedBy = null) {
  const existingMember = this.members.find(m => m.user.toString() === userId.toString());
  
  if (existingMember) {
    existingMember.role = role;
    existingMember.status = 'active';
    if (invitedBy) existingMember.invitedBy = invitedBy;
  } else {
    this.members.push({
      user: userId,
      role,
      invitedBy,
      status: 'active',
    });
  }
  
  return this.save();
};

// Méthode pour retirer un membre
TeamSchema.methods.removeMember = function(userId) {
  this.members = this.members.filter(m => m.user.toString() !== userId.toString());
  return this.save();
};

// Méthode pour vérifier les permissions d'un utilisateur
TeamSchema.methods.hasPermission = function(userId, requiredRole) {
  const member = this.members.find(m => m.user.toString() === userId.toString());
  if (!member || member.status !== 'active') return false;
  
  const roleHierarchy = {
    'owner': 4,
    'admin': 3,
    'member': 2,
    'viewer': 1
  };
  
  return roleHierarchy[member.role] >= roleHierarchy[requiredRole];
};

// Méthode pour créer une invitation
TeamSchema.methods.createInvitation = function(email, role, invitedBy) {
  const token = require('crypto').randomBytes(32).toString('hex');
  
  this.invitations.push({
    email,
    role,
    invitedBy,
    token,
  });
  
  return this.save();
};

// Middleware pour générer le slug
TeamSchema.pre('save', function(next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// Index pour les performances
TeamSchema.index({ owner: 1 });
TeamSchema.index({ 'members.user': 1 });
TeamSchema.index({ status: 1 });
TeamSchema.index({ lastActivity: 1 });

const Team = mongoose.models.Team || mongoose.model('Team', TeamSchema);
export { Team };
export default Team; 