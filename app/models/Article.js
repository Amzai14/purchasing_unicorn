
import mongoose from 'mongoose';

const ArticleSchema = new mongoose.Schema({
  // Informations de base
  title: {
    type: String,
    required: [true, 'Please provide a title for the article.'],
    trim: true,
    maxlength: [500, 'Title cannot exceed 500 characters'],
  },
  url: {
    type: String,
    required: [true, 'Please provide a URL for the article.'],
    unique: true,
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
  author: {
    type: String,
    trim: true,
  },
  contentSnippet: {
    type: String,
    trim: true,
    maxlength: [1000, 'Content snippet cannot exceed 1000 characters'],
  },
  content: {
    type: String,
    trim: true,
  },
  imageUrl: {
    type: String,
    trim: true,
  },
  publishedDate: {
    type: Date,
  },
  lastModified: {
    type: Date,
  },

  // Métadonnées enrichies
  metadata: {
    language: {
      type: String,
      default: 'fr',
    },
    readingTime: {
      type: Number, // en minutes
    },
    wordCount: {
      type: Number,
    },
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral', 'mixed'],
    },
    sentimentScore: {
      type: Number,
      min: -1,
      max: 1,
    },
    category: {
      type: String,
      trim: true,
    },
    tags: [{
      type: String,
      trim: true,
    }],
    keywords: [{
      type: String,
      trim: true,
    }],
    entities: [{
      name: String,
      type: String, // person, organization, location, etc.
      confidence: Number,
    }],
  },

  // Classification automatique
  classification: {
    primaryCategory: {
      type: String,
      trim: true,
    },
    secondaryCategories: [{
      type: String,
      trim: true,
    }],
    industry: {
      type: String,
      trim: true,
    },
    relevance: {
      type: Number,
      min: 0,
      max: 100,
      default: 50,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100,
    },
  },

  // Relations et contexte
  feed: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Feed',
    required: true,
  },
  enterprise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Enterprise',
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  },
  collections: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collection',
  }],

  // Engagement et interactions
  engagement: {
    readBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      readAt: {
        type: Date,
        default: Date.now,
      },
      timeSpent: {
        type: Number, // en secondes
      },
    }],
    bookmarkedBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      bookmarkedAt: {
        type: Date,
        default: Date.now,
      },
    }],
    sharedBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      sharedAt: {
        type: Date,
        default: Date.now,
      },
      method: {
        type: String,
        enum: ['email', 'link', 'social', 'internal'],
      },
    }],
    commentedBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      comment: String,
      commentedAt: {
        type: Date,
        default: Date.now,
      },
    }],
  },

  // Statistiques
  stats: {
    views: {
      type: Number,
      default: 0,
    },
    uniqueViews: {
      type: Number,
      default: 0,
    },
    shares: {
      type: Number,
      default: 0,
    },
    bookmarks: {
      type: Number,
      default: 0,
    },
    comments: {
      type: Number,
      default: 0,
    },
    averageTimeSpent: {
      type: Number,
      default: 0,
    },
    bounceRate: {
      type: Number,
      default: 0,
    },
  },

  // Qualité et validation
  quality: {
    score: {
      type: Number,
      min: 0,
      max: 100,
    },
    factors: [{
      factor: String,
      score: Number,
      weight: Number,
    }],
    validated: {
      type: Boolean,
      default: false,
    },
    validatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    validatedAt: {
      type: Date,
    },
    validationNotes: {
      type: String,
      trim: true,
    },
  },

  // Sécurité et conformité
  security: {
    isSensitive: {
      type: Boolean,
      default: false,
    },
    classification: {
      type: String,
      enum: ['public', 'internal', 'confidential', 'restricted'],
      default: 'public',
    },
    dataRetention: {
      type: String,
      enum: ['30_days', '90_days', '1_year', '3_years', '7_years', 'permanent'],
      default: '1_year',
    },
    gdprCompliant: {
      type: Boolean,
      default: true,
    },
  },

  // Historique des modifications
  history: [{
    field: {
      type: String,
      required: true,
    },
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    reason: {
      type: String,
      trim: true,
    },
  }],

  // Statut et workflow
  status: {
    type: String,
    enum: ['draft', 'published', 'archived', 'deleted', 'pending_review'],
    default: 'published',
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'team', 'enterprise'],
    default: 'public',
  },

  // Métadonnées système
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

// Virtual pour le nombre de lectures
ArticleSchema.virtual('readCount').get(function() {
  return this.engagement.readBy.length;
});

// Virtual pour le nombre de bookmarks
ArticleSchema.virtual('bookmarkCount').get(function() {
  return this.engagement.bookmarkedBy.length;
});

// Virtual pour le nombre de partages
ArticleSchema.virtual('shareCount').get(function() {
  return this.engagement.sharedBy.length;
});

// Virtual pour vérifier si l'article est populaire
ArticleSchema.virtual('isPopular').get(function() {
  return this.stats.views > 100 || this.stats.shares > 10;
});

// Virtual pour l'âge de l'article
ArticleSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt.getTime();
});

// Méthode pour marquer comme lu
ArticleSchema.methods.markAsRead = function(userId, timeSpent = 0) {
  const existingRead = this.engagement.readBy.find(r => r.user.toString() === userId.toString());
  
  if (existingRead) {
    existingRead.readAt = new Date();
    if (timeSpent > 0) {
      existingRead.timeSpent = timeSpent;
    }
  } else {
    this.engagement.readBy.push({
      user: userId,
      readAt: new Date(),
      timeSpent,
    });
    this.stats.uniqueViews += 1;
  }
  
  this.stats.views += 1;
  return this.save();
};

// Méthode pour ajouter un bookmark
ArticleSchema.methods.addBookmark = function(userId) {
  const existingBookmark = this.engagement.bookmarkedBy.find(b => b.user.toString() === userId.toString());
  
  if (!existingBookmark) {
    this.engagement.bookmarkedBy.push({
      user: userId,
      bookmarkedAt: new Date(),
    });
    this.stats.bookmarks += 1;
    return this.save();
  }
  
  return this;
};

// Méthode pour partager l'article
ArticleSchema.methods.share = function(userId, method = 'internal') {
  this.engagement.sharedBy.push({
    user: userId,
    sharedAt: new Date(),
    method,
  });
  this.stats.shares += 1;
  return this.save();
};

// Méthode pour ajouter un commentaire
ArticleSchema.methods.addComment = function(userId, comment) {
  this.engagement.commentedBy.push({
    user: userId,
    comment,
    commentedAt: new Date(),
  });
  this.stats.comments += 1;
  return this.save();
};

// Méthode pour mettre à jour les statistiques
ArticleSchema.methods.updateStats = function() {
  const reads = this.engagement.readBy;
  const totalTime = reads.reduce((sum, read) => sum + (read.timeSpent || 0), 0);
  
  this.stats.averageTimeSpent = reads.length > 0 ? totalTime / reads.length : 0;
  this.stats.uniqueViews = new Set(reads.map(r => r.user.toString())).size;
  
  return this.save();
};

// Méthode pour ajouter à l'historique
ArticleSchema.methods.addToHistory = function(field, oldValue, newValue, changedBy, reason = null) {
  this.history.push({
    field,
    oldValue,
    newValue,
    changedBy,
    changedAt: new Date(),
    reason,
  });
  
  // Garder seulement les 100 dernières modifications
  if (this.history.length > 100) {
    this.history = this.history.slice(-100);
  }
  
  return this.save();
};

// Index pour les performances
// URL index is automatically created by unique: true constraint
ArticleSchema.index({ feed: 1 });
ArticleSchema.index({ enterprise: 1 });
ArticleSchema.index({ team: 1 });
ArticleSchema.index({ status: 1 });
ArticleSchema.index({ publishedDate: -1 });
ArticleSchema.index({ 'metadata.language': 1 });
ArticleSchema.index({ 'classification.primaryCategory': 1 });
ArticleSchema.index({ 'security.classification': 1 });
ArticleSchema.index({ 'engagement.readBy.user': 1 });
ArticleSchema.index({ 'engagement.bookmarkedBy.user': 1 });

const Article = mongoose.models.Article || mongoose.model('Article', ArticleSchema);
export { Article };
export default Article;
