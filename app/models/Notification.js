import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  // Multi-tenant support
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },

  // Utilisateur destinataire
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },

  // Type de notification
  type: {
    type: String,
    enum: ['user_activity', 'system', 'invitation', 'reminder', 'alert'],
    default: 'user_activity',
    required: true,
  },

  // Catégorie pour le filtrage
  category: {
    type: String,
    enum: ['invitation', 'update', 'comment', 'share', 'permission', 'system'],
    default: 'update',
  },

  // Priorité
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal',
  },

  // Contenu de la notification
  content: {
    title: {
      type: String,
      required: true,
      maxlength: [200, 'Le titre ne peut pas dépasser 200 caractères'],
    },
    message: {
      type: String,
      required: true,
      maxlength: [1000, 'Le message ne peut pas dépasser 1000 caractères'],
    },
    summary: {
      type: String,
      maxlength: [500, 'Le résumé ne peut pas dépasser 500 caractères'],
    },
  },

  // Ressource liée (collection, article, etc.)
  resource: {
    type: {
      type: String,
      enum: ['collection', 'article', 'team', 'user', 'system'],
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'resource.type',
    },
    url: {
      type: String,
    },
    name: {
      type: String,
    },
  },

  // Canaux de notification
  channels: {
    inApp: {
      type: Boolean,
      default: true,
    },
    email: {
      type: Boolean,
      default: false,
    },
    push: {
      type: Boolean,
      default: false,
    },
    sms: {
      type: Boolean,
      default: false,
    },
    webhook: {
      type: Boolean,
      default: false,
    },
  },

  // État de la notification
      read: {
        type: Boolean,
        default: false,
    index: true,
  },
  readAt: {
      type: Date,
  },

  // Métadonnées supplémentaires
  metadata: {
      type: mongoose.Schema.Types.Mixed,
    default: {},
  },

  // Expiration (optionnel)
  expiresAt: {
    type: Date,
    index: { expireAfterSeconds: 0 }, // TTL index
  },

  // Source de la notification
    source: {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    system: {
      type: String,
    },
  },

}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index composé pour les requêtes fréquentes
NotificationSchema.index({ user: 1, read: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, type: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, priority: 1, read: 1 });

// Virtual pour vérifier si la notification est expirée
NotificationSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Virtual pour l'âge de la notification
NotificationSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt.getTime();
});

// Méthode pour marquer comme lue
NotificationSchema.methods.markAsRead = function() {
  this.read = true;
  this.readAt = new Date();
  return this.save();
};

// Méthode statique pour créer une notification
NotificationSchema.statics.createNotification = async function(data) {
  const notification = new this({
    user: data.user,
    type: data.type || 'user_activity',
    category: data.category || 'update',
    priority: data.priority || 'normal',
    content: {
      title: data.title,
      message: data.message,
      summary: data.summary || data.message?.slice(0, 100),
    },
    resource: data.resource || {},
    channels: data.channels || { inApp: true },
    metadata: data.metadata || {},
    expiresAt: data.expiresAt,
    source: data.source || {},
  });

  return await notification.save();
};

// Méthode statique pour obtenir les notifications non lues d'un utilisateur
NotificationSchema.statics.getUnreadForUser = async function(userId, limit = 50) {
  return await this.find({
    user: userId,
    read: { $ne: true },
    $or: [
      { expiresAt: { $exists: false } },
      { expiresAt: { $gt: new Date() } }
    ]
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('resource.id', 'name title')
  .populate('source.user', 'firstName lastName email avatar');
};

// Méthode statique pour marquer toutes les notifications comme lues
NotificationSchema.statics.markAllAsReadForUser = async function(userId) {
  return await this.updateMany(
    { 
      user: userId, 
      read: { $ne: true } 
    },
    { 
      read: true, 
      readAt: new Date() 
    }
  );
};

// Middleware pre-save pour valider les données
NotificationSchema.pre('save', function(next) {
  // S'assurer que readAt est défini si read est true
  if (this.read && !this.readAt) {
    this.readAt = new Date();
  }
  
  // S'assurer que readAt est null si read est false
  if (!this.read && this.readAt) {
    this.readAt = undefined;
  }
  
  next();
});

const Notification = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);

export { Notification };
export default Notification; 