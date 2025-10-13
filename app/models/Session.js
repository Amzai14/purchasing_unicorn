import mongoose from 'mongoose';
import crypto from 'crypto';

const SessionSchema = new mongoose.Schema({
  // Multi-tenant support
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },

  // Identifiant unique de la session
  sessionId: {
    type: String,
    required: true,
    unique: true,
  },

  // Utilisateur associé
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Équipe active (optionnel)
  activeTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  },

  // Token JWT
  token: {
    type: String,
    required: true,
    select: false, // Ne pas retourner le token par défaut
  },

  // Hash du token pour vérification
  tokenHash: {
    type: String,
    required: true,
  },

  // Informations de sécurité
  security: {
    ipAddress: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
      required: true,
    },
    device: {
      type: String,
      enum: ['desktop', 'mobile', 'tablet', 'unknown'],
      default: 'unknown',
    },
    location: {
      country: String,
      city: String,
      region: String,
      timezone: String,
    },
    fingerprint: {
      type: String, // Hash du fingerprint du navigateur
    },
  },

  // Permissions et rôles
  permissions: {
    roles: [{
      type: String,
      enum: ['user', 'admin', 'superadmin', 'dsi', 'manager'],
    }],
    teams: [{
      team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
      },
      role: {
        type: String,
        enum: ['owner', 'admin', 'member', 'viewer'],
      },
    }],
    collections: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collection',
    }],
  },

  // Paramètres de la session
  settings: {
    rememberMe: {
      type: Boolean,
      default: false,
    },
    maxIdleTime: {
      type: Number,
      default: 30 * 60 * 1000, // 30 minutes
    },
    maxSessionTime: {
      type: Number,
      default: 24 * 60 * 60 * 1000, // 24 heures
    },
  },

  // Activité de la session
  activity: {
    lastActivity: {
      type: Date,
      default: Date.now,
    },
    loginTime: {
      type: Date,
      default: Date.now,
    },
    logoutTime: {
      type: Date,
    },
    pageViews: {
      type: Number,
      default: 0,
    },
    apiCalls: {
      type: Number,
      default: 0,
    },
  },

  // Statut de la session
  status: {
    type: String,
    enum: ['active', 'expired', 'revoked', 'suspended'],
    default: 'active',
  },

  // Métadonnées
  metadata: {
    loginMethod: {
      type: String,
      enum: ['password', '2fa', 'sso', 'api'],
      default: 'password',
    },
    loginSource: {
      type: String,
      enum: ['web', 'mobile', 'api'],
      default: 'web',
    },
    rememberToken: {
      type: String,
      select: false,
    },
  },

  // Expiration
  expiresAt: {
    type: Date,
    required: true,
    index: true,
  },

  // Métadonnées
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

// Virtual pour vérifier si la session est expirée
SessionSchema.virtual('isExpired').get(function() {
  return new Date() > this.expiresAt;
});

// Virtual pour vérifier si la session est inactive
SessionSchema.virtual('isIdle').get(function() {
  const idleTime = Date.now() - this.activity.lastActivity.getTime();
  return idleTime > this.settings.maxIdleTime;
});

// Virtual pour l'âge de la session
SessionSchema.virtual('age').get(function() {
  return Date.now() - this.activity.loginTime.getTime();
});

// Virtual pour le temps d'inactivité
SessionSchema.virtual('idleTime').get(function() {
  return Date.now() - this.activity.lastActivity.getTime();
});

// Méthode pour créer une nouvelle session
SessionSchema.statics.createSession = function(userId, options = {}) {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const token = crypto.randomBytes(64).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  
  const session = new this({
    sessionId,
    user: userId,
    token,
    tokenHash,
    security: options.security,
    permissions: options.permissions,
    settings: options.settings,
    metadata: options.metadata,
    expiresAt: options.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h par défaut
  });
  
  return session.save();
};

// Méthode pour vérifier un token
SessionSchema.methods.verifyToken = function(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  return tokenHash === this.tokenHash;
};

// Méthode pour mettre à jour l'activité
SessionSchema.methods.updateActivity = function() {
  this.activity.lastActivity = new Date();
  this.activity.pageViews += 1;
  return this.save();
};

// Méthode pour incrémenter les appels API
SessionSchema.methods.incrementApiCalls = function() {
  this.activity.apiCalls += 1;
  this.activity.lastActivity = new Date();
  return this.save();
};

// Méthode pour changer d'équipe active
SessionSchema.methods.setActiveTeam = function(teamId) {
  this.activeTeam = teamId;
  return this.save();
};

// Méthode pour révoquer la session
SessionSchema.methods.revoke = function() {
  this.status = 'revoked';
  this.activity.logoutTime = new Date();
  return this.save();
};

// Méthode pour expirer la session
SessionSchema.methods.expire = function() {
  this.status = 'expired';
  this.activity.logoutTime = new Date();
  return this.save();
};

// Méthode pour suspendre la session
SessionSchema.methods.suspend = function() {
  this.status = 'suspended';
  return this.save();
};

// Méthode pour vérifier les permissions
SessionSchema.methods.hasPermission = function(permission, resourceId = null) {
  // Vérifier le statut
  if (this.status !== 'active' || this.isExpired) {
    return false;
  }

  // Vérifier les permissions générales
  if (this.permissions.roles.includes('superadmin')) {
    return true;
  }

  if (permission === 'admin' && this.permissions.roles.includes('admin')) {
    return true;
  }

  // Vérifier les permissions sur des ressources spécifiques
  if (resourceId) {
    // Vérifier les permissions sur les équipes
    const teamPermission = this.permissions.teams.find(t => 
      t.team.toString() === resourceId.toString()
    );
    if (teamPermission) {
      const roleHierarchy = {
        'owner': 4,
        'admin': 3,
        'member': 2,
        'viewer': 1
      };
      return roleHierarchy[teamPermission.role] >= roleHierarchy[permission];
    }

    // Vérifier les permissions sur les collections
    if (this.permissions.collections.includes(resourceId)) {
      return true;
    }
  }

  return false;
};

// Middleware pour hacher le token avant sauvegarde
SessionSchema.pre('save', function(next) {
  if (this.isModified('token') && this.token) {
    this.tokenHash = crypto.createHash('sha256').update(this.token).digest('hex');
  }
  next();
});

// Index pour les performances
SessionSchema.index({ sessionId: 1 });
SessionSchema.index({ user: 1 });
SessionSchema.index({ tokenHash: 1 });
SessionSchema.index({ status: 1 });
SessionSchema.index({ expiresAt: 1 });
SessionSchema.index({ 'activity.lastActivity': 1 });
SessionSchema.index({ 'security.ipAddress': 1 });

// Index composé pour les requêtes fréquentes
SessionSchema.index({ user: 1, status: 1 });
SessionSchema.index({ status: 1, expiresAt: 1 });

const Session = mongoose.models.Session || mongoose.model('Session', SessionSchema);
export { Session };
export default Session; 