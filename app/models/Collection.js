
import mongoose from 'mongoose';

// Subdocument schemas for collaboration
const CommentSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: [2000, 'Le commentaire ne peut pas depasser 2000 caracteres'],
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
  },
  mentions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    position: {
      type: Number,
      required: true,
    },
    length: {
      type: Number,
      required: true,
    },
  }],
  editedAt: {
    type: Date,
  },
  resolvedAt: {
    type: Date,
  },
}, { timestamps: true });

const ActivitySchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['comment', 'share', 'permission-change', 'article', 'notification'],
    default: 'comment',
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  message: {
    type: String,
    trim: true,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
  },
}, { timestamps: true });

const CollectionSchema = new mongoose.Schema({
  // Multi-tenant support
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },

  // Informations de base
  name: {
    type: String,
    required: [true, 'Please provide a name for the collection.'],
    trim: true,
    maxlength: [100, 'Collection name cannot exceed 100 characters'],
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

  // Propriétaire et équipe
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  },

  // Category reference
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CollectionCategory',
    default: null,
  },

  // Parent collection for subfolders
  parentCollection: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collection',
    default: null,
  },

  // Articles de la collection
  articles: [{
    articleId: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    link: {
      type: String,
      trim: true,
    },
    sourceName: {
      type: String,
      trim: true,
    },
    sourceUrl: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    pubDate: {
      type: Date,
    },
    description: {
      type: String,
      trim: true,
    },
    content: {
      type: String,
      trim: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  }],

  // Système de partage
  sharing: {
    isPublic: {
      type: Boolean,
      default: false,
    },
    publicLink: {
      type: String,
      unique: true,
      sparse: true,
    },
    publicAccess: {
      type: String,
      enum: ['view', 'comment', 'edit'],
      default: 'view',
    },
    sharedWith: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
      },
      permission: {
        type: String,
        enum: ['view', 'comment', 'contributor', 'edit', 'admin'],
        default: 'view',
      },
      sharedAt: {
        type: Date,
        default: Date.now,
      },
      sharedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    }],
  },

  // Collaboration en equipe
  collaboration: {
    type: new mongoose.Schema({
      comments: { type: [CommentSchema], default: [] },
      activity: { type: [ActivitySchema], default: [] },
      lastCommentAt: { type: Date },
      lastActivityAt: { type: Date },
    }, { _id: false }),
    default: { comments: [], activity: [] }
  },
  // Paramètres de la collection
  settings: {
    allowComments: {
      type: Boolean,
      default: true,
    },
    allowAnnotations: {
      type: Boolean,
      default: true,
    },
    autoArchive: {
      type: Boolean,
      default: false,
    },
    archiveAfterDays: {
      type: Number,
      default: 90,
    },
    maxArticles: {
      type: Number,
      default: 1000,
    },
  },

  // Métadonnées et organisation
  tags: [{
    type: String,
    trim: true,
  }],
  category: {
    type: String,
    trim: true,
  },
  color: {
    type: String,
    trim: true,
    default: '#3B82F6',
  },
  icon: {
    type: String,
    trim: true,
    default: '📁',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },

  // Statistiques
  stats: {
    totalArticles: {
      type: Number,
      default: 0,
    },
    totalViews: {
      type: Number,
      default: 0,
    },
    totalShares: {
      type: Number,
      default: 0,
    },
    lastViewed: {
      type: Date,
    },
    lastModified: {
      type: Date,
      default: Date.now,
    },
  },

  // Newsletter et digest
  newsletter: {
    enabled: {
      type: Boolean,
      default: false,
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'weekly',
    },
    subscribers: [{
      email: {
        type: String,
        required: true,
        lowercase: true,
      },
      subscribedAt: {
        type: Date,
        default: Date.now,
      },
      status: {
        type: String,
        enum: ['active', 'unsubscribed', 'bounced'],
        default: 'active',
      },
    }],
    lastSent: {
      type: Date,
    },
  },

  // Statut et audit
  status: {
    type: String,
    enum: ['active', 'archived', 'deleted', 'draft'],
    default: 'active',
  },
  visibility: {
    type: String,
    enum: ['private', 'team', 'public'],
    default: 'private',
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

// Virtual pour le nombre d'articles
CollectionSchema.virtual('articlesCount').get(function() {
  if (Array.isArray(this.articles)) {
    return this.articles.length;
  }

  const articles = this.get('articles');
  return Array.isArray(articles) ? articles.length : 0;
});

// Virtual pour vérifier si la collection est partagée
CollectionSchema.virtual('isShared').get(function() {
  const sharing = this.sharing || {};
  const sharedWith = Array.isArray(sharing.sharedWith) ? sharing.sharedWith : [];
  return Boolean(sharing.isPublic) || sharedWith.length > 0;
});

// Virtual pour les permissions d'un utilisateur
CollectionSchema.virtual('userPermissions').get(function() {
  return function(userId) {
    // Propriétaire a tous les droits
    if (this.owner.toString() === userId.toString()) {
      return ['view', 'comment', 'edit', 'admin'];
    }

    // Vérifier les partages directs
    const directShare = this.sharing.sharedWith.find(s => 
      s.user && s.user.toString() === userId.toString()
    );
    if (directShare) {
      return [directShare.permission];
    }

    // Vérifier les partages par équipe
    const teamShare = this.sharing.sharedWith.find(s => s.team);
    if (teamShare && teamShare.team) {
      // Ici on devrait vérifier si l'utilisateur appartient à l'équipe
      // Cette logique sera implémentée dans le service
    }

    return [];
  };
});

// Méthode pour ajouter un article


function ensureStatsInitialized(collectionDoc) {
  if (!collectionDoc.stats || typeof collectionDoc.stats !== 'object') {
    collectionDoc.stats = {};
  }

  const stats = collectionDoc.stats;

  if (typeof stats.totalArticles !== 'number') {
    stats.totalArticles = Array.isArray(collectionDoc.articles) ? collectionDoc.articles.length : 0;
  }

  if (typeof stats.totalViews !== 'number') {
    stats.totalViews = 0;
  }

  if (typeof stats.totalShares !== 'number') {
    stats.totalShares = 0;
  }

  if (!stats.lastModified) {
    stats.lastModified = new Date();
  }

  return stats;
}

function ensureCollaborationInitialized(collectionDoc) {
  if (!collectionDoc.collaboration || typeof collectionDoc.collaboration !== 'object') {
    collectionDoc.collaboration = {};
  }

  const collab = collectionDoc.collaboration;

  if (!Array.isArray(collab.comments)) {
    collab.comments = [];
  }

  if (!Array.isArray(collab.activity)) {
    collab.activity = [];
  }

  return collab;
}

CollectionSchema.methods.addArticle = function(articleData) {
  if (!Array.isArray(this.articles)) {
    this.articles = [];
  }

  const stats = ensureStatsInitialized(this);

  // Check if article already exists by articleId
  const exists = this.articles.some(a => a.articleId === articleData.articleId);
  if (!exists) {
    this.articles.push({
      articleId: articleData.articleId || articleData.id,
      title: articleData.title || 'Titre non disponible',
      link: articleData.link || articleData.url || '',
      sourceName: articleData.sourceName || articleData.source || 'Source inconnue',
      sourceUrl: articleData.sourceUrl || '',
      imageUrl: articleData.imageUrl || articleData.image || '',
      pubDate: articleData.pubDate || articleData.publishedDate || articleData.isoDate || new Date(),
      description: articleData.description || articleData.contentSnippet || '',
      content: articleData.content || '',
      addedAt: new Date(),
    });
    stats.totalArticles = this.articles.length;
    stats.lastModified = new Date();
  }
  return this.save();
};


// Méthode pour retirer un article

CollectionSchema.methods.removeArticle = function(articleId) {
  if (!Array.isArray(this.articles)) {
    this.articles = [];
  }

  this.articles = this.articles.filter(a => a.articleId !== articleId);

  const stats = ensureStatsInitialized(this);
  stats.totalArticles = this.articles.length;
  stats.lastModified = new Date();
  return this.save();
};


// Méthode pour partager avec un utilisateur

CollectionSchema.methods.logCollaborationActivity = function(activity = {}) {
  const collab = ensureCollaborationInitialized(this);
  const entry = {
    _id: new mongoose.Types.ObjectId(),
    type: activity.type || 'comment',
    user: activity.user || null,
    message: activity.message || '',
    metadata: activity.metadata || {},
  };

  collab.activity.push(entry);
  collab.lastActivityAt = new Date();

  if (collab.activity.length > 500) {
    collab.activity = collab.activity.slice(-500);
  }

  return entry;
};

CollectionSchema.methods.addCollaborationComment = async function(authorId, message, metadata = {}) {
  console.log('[Collection.addCollaborationComment] Adding comment:', { 
    authorId, 
    messageLength: message?.length, 
    collectionId: this._id,
    messagePreview: message?.substring(0, 100)
  });

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    throw new Error('Le commentaire ne peut pas etre vide');
  }

  const collab = ensureCollaborationInitialized(this);
  const trimmedMessage = message.trim();
  
  console.log('[Collection.addCollaborationComment] Parsing mentions from message:', trimmedMessage);
  
  // Parse mentions from the message
  let mentions = [];
  try {
    const { parseMentions } = await import('../utils/mentionParser.js');
    console.log('[Collection.addCollaborationComment] Calling parseMentions with:', {
      message: trimmedMessage,
      collectionId: this._id.toString(),
      authorId: authorId
    });
    
    const mentionResult = await parseMentions(trimmedMessage, this._id.toString(), authorId);
    mentions = mentionResult.mentions;
    
    console.log('[Collection.addCollaborationComment] Parsed mentions result:', {
      mentionsCount: mentions.length,
      mentions: mentions.map(m => ({ userId: m.user, position: m.position, length: m.length })),
      fullResult: mentionResult
    });
  } catch (error) {
    console.error('[Collection.addCollaborationComment] Error parsing mentions:', error);
    // Continue without mentions if parsing fails
  }

  const comment = {
    _id: new mongoose.Types.ObjectId(),
    author: authorId,
    message: trimmedMessage,
    metadata,
    mentions,
  };

  console.log('[Collection.addCollaborationComment] Comment object created:', {
    commentId: comment._id,
    authorId: comment.author,
    messageLength: comment.message.length,
    mentionsCount: comment.mentions.length,
    mentions: comment.mentions.map(m => ({ userId: m.user, position: m.position, length: m.length }))
  });

  collab.comments.push(comment);
  const now = new Date();
  collab.lastCommentAt = now;
  collab.lastActivityAt = now;

  this.logCollaborationActivity({
    type: 'comment',
    user: authorId,
    message: trimmedMessage.slice(0, 240),
    metadata: Object.assign({ commentId: comment._id, mentions: mentions.length }, metadata || {}),
  });

  this.markModified('collaboration');
  await this.save();
  
  console.log('[Collection.addCollaborationComment] Comment saved with mentions:', {
    commentId: comment._id,
    mentionsCount: comment.mentions.length,
    mentions: comment.mentions.map(m => ({ userId: m.user, position: m.position, length: m.length }))
  });
  
  return comment;
};

CollectionSchema.methods.removeCollaborationComment = async function(commentId, actorId) {
  const collab = ensureCollaborationInitialized(this);
  const initialLength = collab.comments.length;

  collab.comments = collab.comments.filter(comment => {
    if (!comment || !comment._id) {
      return true;
    }
    return comment._id.toString() !== commentId.toString();
  });

  if (collab.comments.length === initialLength) {
    return false;
  }

  const timestamp = new Date();
  this.logCollaborationActivity({
    type: 'comment',
    user: actorId || null,
    message: 'Commentaire retire',
    metadata: { commentId },
    createdAt: timestamp,
  });

  collab.lastActivityAt = timestamp;
  this.markModified('collaboration');
  await this.save();
  return true;
};

CollectionSchema.methods.updateCollaboratorPermission = async function(collaboratorId, permission, updatedBy) {
  if (!this.sharing || !Array.isArray(this.sharing.sharedWith)) {
    throw new Error('Aucun collaborateur a mettre a jour');
  }

  const entry = this.sharing.sharedWith.find(item => item && item._id && item._id.toString() === collaboratorId.toString());

  if (!entry) {
    throw new Error('Collaborateur introuvable');
  }

  const previousPermission = entry.permission;
  entry.permission = permission;
  entry.sharedAt = new Date();
  entry.sharedBy = updatedBy;

  this.logCollaborationActivity({
    type: 'permission-change',
    user: updatedBy || null,
    message: 'Mise a jour du niveau d\'acces (' + permission + ')',
    metadata: { collaboratorId, previous: previousPermission, permission },
    createdAt: entry.sharedAt,
  });

  this.markModified('sharing');
  this.markModified('collaboration');
  await this.save();
  return entry;
};

CollectionSchema.methods.removeCollaborator = async function(collaboratorId, removedBy) {
  if (!this.sharing || !Array.isArray(this.sharing.sharedWith)) {
    return false;
  }

  const initialLength = this.sharing.sharedWith.length;
  this.sharing.sharedWith = this.sharing.sharedWith.filter(item => {
    if (!item || !item._id) {
      return true;
    }
    return item._id.toString() !== collaboratorId.toString();
  });

  if (this.sharing.sharedWith.length === initialLength) {
    return false;
  }

  const timestamp = new Date();
  this.logCollaborationActivity({
    type: 'permission-change',
    user: removedBy || null,
    message: 'Collaborateur retire',
    metadata: { collaboratorId },
    createdAt: timestamp,
  });

  this.markModified('sharing');
  this.markModified('collaboration');
  await this.save();
  return true;
};

CollectionSchema.methods.getCollaboratorUserIds = function(includeOwner = true) {
  const ids = new Set();

  if (includeOwner && this.owner) {
    const ownerId = this.owner._id || this.owner;
    ids.add(ownerId.toString());
  }

  if (this.sharing && Array.isArray(this.sharing.sharedWith)) {
    this.sharing.sharedWith.forEach(entry => {
      if (entry && entry.user) {
        const userId = entry.user._id || entry.user;
        ids.add(userId.toString());
      }
    });
  }

  return Array.from(ids);
};

CollectionSchema.methods.shareWithUser = function(userId, permission, sharedBy) {
  if (!this.sharing || typeof this.sharing !== 'object') {
    this.sharing = { isPublic: false, publicAccess: 'view', sharedWith: [] };
  }

  if (!Array.isArray(this.sharing.sharedWith)) {
    this.sharing.sharedWith = [];
  }

  const normalizedUserId = userId && typeof userId.toString === 'function' ? userId.toString() : String(userId);
  const now = new Date();
  const existingShare = this.sharing.sharedWith.find(entry => entry.user && entry.user.toString() === normalizedUserId);

  let shareEntry;
  let isNewShare = false;
  if (existingShare) {
    existingShare.permission = permission;
    existingShare.sharedAt = now;
    existingShare.sharedBy = sharedBy;
    shareEntry = existingShare;
  } else {
    isNewShare = true;
    shareEntry = {
      user: userId,
      permission,
      sharedBy,
      sharedAt: now,
    };
    this.sharing.sharedWith.push(shareEntry);
  }

  this.markModified('sharing');

  const stats = ensureStatsInitialized(this);
  if (isNewShare) {
    stats.totalShares += 1;
  }
  stats.lastModified = now;

  const collaboratorId = shareEntry && shareEntry._id ? shareEntry._id : (this.sharing.sharedWith[this.sharing.sharedWith.length - 1] && this.sharing.sharedWith[this.sharing.sharedWith.length - 1]._id) || null;

  this.logCollaborationActivity({
    type: 'share',
    user: sharedBy || userId,
    message: (isNewShare ? 'Nouveau partage' : 'Mise a jour du partage') + ' (' + permission + ')',
    metadata: {
      collaboratorId,
      permission,
      userId: normalizedUserId,
    },
    createdAt: now,
  });

  this.markModified('collaboration');
  return this.save();
};


// Méthode pour partager avec une équipe

CollectionSchema.methods.shareWithTeam = function(teamId, permission, sharedBy) {
  if (!this.sharing || typeof this.sharing !== 'object') {
    this.sharing = { isPublic: false, publicAccess: 'view', sharedWith: [] };
  }

  if (!Array.isArray(this.sharing.sharedWith)) {
    this.sharing.sharedWith = [];
  }

  const normalizedTeamId = teamId && typeof teamId.toString === 'function' ? teamId.toString() : String(teamId);
  const now = new Date();
  const existingShare = this.sharing.sharedWith.find(entry => entry.team && entry.team.toString() === normalizedTeamId);

  let shareEntry;
  let isNewShare = false;
  if (existingShare) {
    existingShare.permission = permission;
    existingShare.sharedAt = now;
    existingShare.sharedBy = sharedBy;
    shareEntry = existingShare;
  } else {
    isNewShare = true;
    shareEntry = {
      team: teamId,
      permission,
      sharedBy,
      sharedAt: now,
    };
    this.sharing.sharedWith.push(shareEntry);
  }

  this.markModified('sharing');

  const stats = ensureStatsInitialized(this);
  if (isNewShare) {
    stats.totalShares += 1;
  }
  stats.lastModified = now;

  const collaboratorId = shareEntry && shareEntry._id ? shareEntry._id : (this.sharing.sharedWith[this.sharing.sharedWith.length - 1] && this.sharing.sharedWith[this.sharing.sharedWith.length - 1]._id) || null;

  this.logCollaborationActivity({
    type: 'share',
    user: sharedBy || null,
    message: (isNewShare ? 'Partage avec une equipe' : 'Mise a jour du partage equipe') + ' (' + permission + ')',
    metadata: {
      collaboratorId,
      permission,
      teamId: normalizedTeamId,
    },
    createdAt: now,
  });

  this.markModified('collaboration');
  return this.save();
};


// Méthode pour rendre publique
CollectionSchema.methods.makePublic = function(access = 'view') {
  this.sharing.isPublic = true;
  this.sharing.publicAccess = access;
  this.sharing.publicLink = require('crypto').randomBytes(16).toString('hex');
  this.visibility = 'public';
  return this.save();
};

// Méthode pour rendre privée
CollectionSchema.methods.makePrivate = function() {
  this.sharing.isPublic = false;
  this.sharing.publicLink = undefined;
  this.visibility = 'private';
  return this.save();
};

// Méthode pour archiver
CollectionSchema.methods.archive = function() {
  this.status = 'archived';
  return this.save();
};

// Méthode pour restaurer
CollectionSchema.methods.restore = function() {
  this.status = 'active';
  return this.save();
};

// Middleware pour générer le slug
CollectionSchema.pre('save', function(next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// Index pour les performances
CollectionSchema.index({ owner: 1 });
CollectionSchema.index({ team: 1 });
CollectionSchema.index({ status: 1 });
CollectionSchema.index({ parentCollection: 1 });
CollectionSchema.index({ 'sharing.sharedWith.user': 1 });
CollectionSchema.index({ 'sharing.sharedWith.team': 1 });
CollectionSchema.index({ 'collaboration.comments.author': 1 });
CollectionSchema.index({ 'collaboration.activity.user': 1 });
CollectionSchema.index({ 'collaboration.lastActivityAt': -1 });

const Collection = mongoose.models.Collection || mongoose.model('Collection', CollectionSchema);
export { Collection };
export default Collection;





