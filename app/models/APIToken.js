import mongoose from 'mongoose';
import crypto from 'crypto';

const APITokenSchema = new mongoose.Schema({
  // Informations de base
  name: {
    type: String,
    required: [true, 'Please provide a token name.'],
    trim: true,
    maxlength: [100, 'Token name cannot exceed 100 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },

  // Propriétaire du token
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Équipe associée (optionnel)
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  },

  // Token et sécurité
  token: {
    type: String,
    required: true,
    unique: true,
    select: false, // Ne pas retourner le token par défaut
  },
  tokenHash: {
    type: String,
    required: true,
  },
  tokenPrefix: {
    type: String,
    required: true,
    maxlength: 8,
  },

  // Permissions du token
  permissions: {
    read: {
      type: Boolean,
      default: true,
    },
    write: {
      type: Boolean,
      default: false,
    },
    admin: {
      type: Boolean,
      default: false,
    },
    collections: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Collection',
      default: [],
    },
    teams: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Team',
      default: [],
    },
  },

  // Limitations d'usage
  limits: {
    rateLimit: {
      type: Number,
      default: 1000, // Requêtes par heure
    },
    dailyLimit: {
      type: Number,
      default: 10000, // Requêtes par jour
    },
    expiresAt: {
      type: Date,
    },
  },

  // Utilisation actuelle
  usage: {
    requestsToday: {
      type: Number,
      default: 0,
    },
    requestsThisHour: {
      type: Number,
      default: 0,
    },
    lastUsed: {
      type: Date,
    },
    totalRequests: {
      type: Number,
      default: 0,
    },
  },

  // Statut et audit
  status: {
    type: String,
    enum: ['active', 'inactive', 'expired', 'revoked'],
    default: 'active',
  },
  lastActivity: {
    type: Date,
    default: Date.now,
  },

  // Métadonnées
  ipWhitelist: [{
    type: String,
    trim: true,
  }],
  userAgent: {
    type: String,
    trim: true,
  },
  createdFrom: {
    ip: {
      type: String,
    },
    userAgent: {
      type: String,
    },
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

// Virtual pour vérifier si le token est expiré
APITokenSchema.virtual('isExpired').get(function() {
  if (!this.limits.expiresAt) return false;
  return new Date() > this.limits.expiresAt;
});

// Virtual pour vérifier si le token a atteint ses limites
APITokenSchema.virtual('hasReachedLimits').get(function() {
  return (
    this.usage.requestsToday >= this.limits.dailyLimit ||
    this.usage.requestsThisHour >= this.limits.rateLimit ||
    this.isExpired
  );
});

// Virtual pour le token masqué (pour l'affichage)
APITokenSchema.virtual('maskedToken').get(function() {
  return `${this.tokenPrefix}...${this.token.slice(-4)}`;
});

// Méthode pour générer un nouveau token
APITokenSchema.methods.generateToken = function() {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const tokenPrefix = token.substring(0, 8);
  
  this.token = token;
  this.tokenHash = tokenHash;
  this.tokenPrefix = tokenPrefix;
  
  return this.save();
};

// Méthode pour vérifier un token
APITokenSchema.methods.verifyToken = function(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  return tokenHash === this.tokenHash;
};

// Méthode pour incrémenter l'usage
APITokenSchema.methods.incrementUsage = function() {
  this.usage.totalRequests += 1;
  this.usage.requestsToday += 1;
  this.usage.requestsThisHour += 1;
  this.usage.lastUsed = new Date();
  this.lastActivity = new Date();
  
  return this.save();
};

// Méthode pour réinitialiser les compteurs horaires
APITokenSchema.methods.resetHourlyCounters = function() {
  this.usage.requestsThisHour = 0;
  return this.save();
};

// Méthode pour réinitialiser les compteurs quotidiens
APITokenSchema.methods.resetDailyCounters = function() {
  this.usage.requestsToday = 0;
  return this.save();
};

// Méthode pour révoquer le token
APITokenSchema.methods.revoke = function() {
  this.status = 'revoked';
  return this.save();
};

// Méthode pour vérifier les permissions
APITokenSchema.methods.hasPermission = function(permission, resourceId = null) {
  // Vérifier le statut
  if (this.status !== 'active' || this.isExpired) {
    return false;
  }

  // Vérifier les permissions générales
  if (this.permissions[permission]) {
    return true;
  }

  // Vérifier les permissions sur des ressources spécifiques
  if (resourceId) {
    if (permission === 'read' && this.permissions.collections.includes(resourceId)) {
      return true;
    }
    if (permission === 'write' && this.permissions.collections.includes(resourceId)) {
      return true;
    }
  }

  return false;
};

// Middleware pour hacher le token avant sauvegarde
APITokenSchema.pre('save', function(next) {
  if (this.isModified('token') && this.token) {
    this.tokenHash = crypto.createHash('sha256').update(this.token).digest('hex');
    this.tokenPrefix = this.token.substring(0, 8);
  }
  next();
});

// Index pour les performances
APITokenSchema.index({ owner: 1 });
APITokenSchema.index({ team: 1 });
APITokenSchema.index({ tokenHash: 1 });
APITokenSchema.index({ status: 1 });
APITokenSchema.index({ lastActivity: 1 });

const APIToken = mongoose.models.APIToken || mongoose.model('APIToken', APITokenSchema);
export { APIToken };
export default APIToken; 