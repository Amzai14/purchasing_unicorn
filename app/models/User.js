import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  // Champs obligatoires
  email: {
    type: String,
    required: [true, 'Please provide an email.'],
    unique: true,
    match: [/.+\@.+\..+/, 'Please fill a valid email address'],
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: function() {
      // Password is required unless user has an invitation token (CSV import) or is OAuth user
      return !this.invitationToken && !this.emailVerified;
    },
    select: false, // Do not return password by default
    minlength: [8, 'Password must be at least 8 characters long'],
  },
  firstName: {
    type: String,
    required: [true, 'Please provide a first name.'],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, 'Please provide a last name.'],
    trim: true,
  },

  // Champs optionnels
  company: {
    type: String,
    default: '',
    trim: true,
  },
  jobTitle: {
    type: String,
    trim: true,
  },
  phone: {
    type: String,
    trim: true,
  },
  avatar: {
    type: String,
  },
  
  // NextAuth.js compatibility fields
  emailVerifiedDate: {
    type: Date,
    default: null,
  },
  image: {
    type: String,
    default: null,
  },

  // Rôles et permissions
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin', 'dsi', 'manager'],
    default: 'user',
  },

  // Multi-tenant support
  tenantId: {
    type: String,
    required: false, // Allow pending users without organization
    lowercase: true,
    trim: true,
    index: true
  },
  organizationRole: {
    type: String,
    enum: ['owner', 'admin', 'member', 'viewer'],
    default: 'member'
  },

  // Professional Information
  jobTitle: { 
    type: String, 
    trim: true 
  },
  department: { 
    type: String, 
    enum: ['Purchasing', 'IT & Telecom', 'Logistics & Transport', 'Marketing & Communication', 
           'HR & Training', 'General Services', 'Finance', 'Legal', 'Operations', 'Executive', 'Other'],
    default: 'Other'
  },
  phone: { 
    type: String, 
    trim: true 
  },
  mobilePhone: { 
    type: String, 
    trim: true 
  },
  officeLocation: { 
    type: String, 
    trim: true 
  },

  // Team & Hierarchy
  teamId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Team' 
  },
  managerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },

  // Professional Preferences
  languagePreference: { 
    type: String, 
    enum: ['fr', 'en'], 
    default: 'fr' 
  },
  timezone: { 
    type: String, 
    default: 'Europe/Paris' 
  },

  // Permissions & Access
  canCreateCollections: { 
    type: Boolean, 
    default: true 
  },
  canShareCollections: { 
    type: Boolean, 
    default: true 
  },
  canInviteUsers: { 
    type: Boolean, 
    default: false 
  },
  canManageFeeds: { 
    type: Boolean, 
    default: true 
  },

  // Notification Preferences (user-managed)
  emailNotifications: { 
    type: Boolean, 
    default: true 
  },
  notificationFrequency: { 
    type: String, 
    enum: ['realtime', 'daily', 'weekly', 'never'], 
    default: 'daily' 
  },
  notificationCategories: [String], // Array of subscribed categories

  // Activity & Status
  lastLoginAt: { 
    type: Date 
  },
  invitedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  invitedAt: { 
    type: Date 
  },
  activatedAt: { 
    type: Date 
  },
  deactivatedAt: { 
    type: Date 
  },
  deactivatedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },

  // Invitation fields
  invitationToken: {
    type: String,
    select: false // Don't return in queries by default
  },
  invitationExpires: {
    type: Date
  },
  
  // Rôles par équipe (pour multi-tenancy)
  teamRoles: [{
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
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
  }],

  // Préférences et paramètres
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'auto',
    },
    language: {
      type: String,
      default: 'fr',
    },
    timezone: {
      type: String,
      default: 'Europe/Paris',
    },
    notifications: {
      email: {
        type: Boolean,
        default: true,
      },
      push: {
        type: Boolean,
        default: false,
      },
      digest: {
        type: String,
        enum: ['daily', 'weekly', 'never'],
        default: 'weekly',
      },
    },
  },

  // Paramètres de sécurité
  twoFactorEnabled: {
    type: Boolean,
    default: false,
  },
  twoFactorSecret: {
    type: String,
    select: false,
  },
  backupCodes: [{
    type: String,
    select: false,
  }],

  // Quotas et limitations
  quotas: {
    articlesPerDay: {
      type: Number,
      default: 1000,
    },
    collectionsPerUser: {
      type: Number,
      default: 50,
    },
    teamMembers: {
      type: Number,
      default: 10,
    },
    apiCallsPerDay: {
      type: Number,
      default: 10000,
    },
    storageGB: {
      type: Number,
      default: 10,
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
    apiCallsToday: {
      type: Number,
      default: 0,
    },
    storageUsedMB: {
      type: Number,
      default: 0,
    },
  },

  // Intégration Stripe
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

  // SSO/SAML (préparation pour l'évolutivité)
  ssoProvider: {
    type: String,
    enum: ['none', 'saml', 'oauth', 'scim'],
    default: 'none',
  },
  externalId: {
    type: String, // ID externe pour SSO
  },

  // Champs d'audit
  lastLogin: {
    type: Date,
  },
  lastActivity: {
    type: Date,
    default: Date.now,
  },
  loginCount: {
    type: Number,
    default: 0,
  },
  failedLoginAttempts: {
    type: Number,
    default: 0,
  },
  lockedUntil: {
    type: Date,
  },
  emailVerified: {
    type: Boolean,
    default: false,
  },
  emailVerificationToken: {
    type: String,
    select: false,
  },
  passwordResetToken: {
    type: String,
    select: false,
  },
  passwordResetExpires: {
    type: Date,
  },

  // Collections et équipes
  collections: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collection',
  }],
  ownedTeams: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  }],

  // Statut
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending'],
    default: 'pending',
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

// Virtual pour le nom complet
UserSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual pour vérifier si l'utilisateur est actif
UserSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Virtual pour vérifier si l'utilisateur a atteint ses quotas
UserSchema.virtual('hasReachedQuotas').get(function() {
  return (
    this.usage.articlesToday >= this.quotas.articlesPerDay ||
    this.usage.collectionsCount >= this.quotas.collectionsPerUser ||
    this.usage.apiCallsToday >= this.quotas.apiCallsPerDay
  );
});

// Middleware pour hacher le mot de passe
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    this.password = await bcrypt.hash(this.password, 12);
    next();
  } catch (error) {
    next(error);
  }
});

// Méthode pour vérifier le mot de passe
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Méthode pour incrémenter les tentatives de connexion échouées
UserSchema.methods.incrementFailedLogins = function() {
  this.failedLoginAttempts += 1;
  if (this.failedLoginAttempts >= 5) {
    this.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
  }
  return this.save();
};

// Méthode pour réinitialiser les tentatives de connexion échouées
UserSchema.methods.resetFailedLogins = function() {
  this.failedLoginAttempts = 0;
  this.lockedUntil = undefined;
  return this.save();
};

// Méthode pour vérifier si le compte est verrouillé
UserSchema.methods.isLocked = function() {
  return this.lockedUntil && this.lockedUntil > new Date();
};

// Index pour les performances
UserSchema.index({ 'teamRoles.team': 1 });
UserSchema.index({ status: 1 });
UserSchema.index({ lastActivity: 1 });

const User = mongoose.models.User || mongoose.model('User', UserSchema);
export { User };
export default User;

