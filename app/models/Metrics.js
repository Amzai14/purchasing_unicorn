import mongoose from 'mongoose';

const MetricsSchema = new mongoose.Schema({
  // Informations de base
  enterprise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Enterprise',
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

  // Type de métrique
  type: {
    type: String,
    enum: [
      'performance', 'usage', 'business', 'security', 'compliance',
      'user_engagement', 'system_health', 'api_metrics', 'error_rates'
    ],
    required: true,
  },

  // Catégorie spécifique
  category: {
    type: String,
    enum: [
      'response_time', 'throughput', 'availability', 'error_rate',
      'user_activity', 'content_consumption', 'feature_usage',
      'security_incidents', 'compliance_violations', 'revenue',
      'subscription_metrics', 'support_tickets', 'system_resources'
    ],
    required: true,
  },

  // Nom de la métrique
  name: {
    type: String,
    required: true,
    trim: true,
  },

  // Valeur de la métrique
  value: {
    current: {
      type: Number,
      required: true,
    },
    previous: {
      type: Number,
    },
    change: {
      type: Number,
    },
    changePercent: {
      type: Number,
    },
    min: {
      type: Number,
    },
    max: {
      type: Number,
    },
    average: {
      type: Number,
    },
    median: {
      type: Number,
    },
    percentile95: {
      type: Number,
    },
    percentile99: {
      type: Number,
    },
  },

  // Unité de mesure
  unit: {
    type: String,
    enum: [
      'count', 'percentage', 'milliseconds', 'seconds', 'minutes',
      'bytes', 'kilobytes', 'megabytes', 'gigabytes',
      'requests_per_second', 'users_per_day', 'euros', 'dollars',
      'score', 'rating', 'boolean'
    ],
    default: 'count',
  },

  // Période de mesure
  period: {
    type: String,
    enum: ['minute', 'hour', 'day', 'week', 'month', 'quarter', 'year'],
    default: 'hour',
  },

  // Métadonnées de la métrique
  metadata: {
    source: {
      type: String,
      enum: ['application', 'database', 'external_api', 'user_activity', 'system_monitor'],
    },
    location: {
      type: String,
      enum: ['frontend', 'backend', 'database', 'external', 'infrastructure'],
    },
    environment: {
      type: String,
      enum: ['development', 'staging', 'production'],
      default: 'production',
    },
    version: {
      type: String,
    },
    tags: [{
      type: String,
      trim: true,
    }],
    description: {
      type: String,
      trim: true,
    },
  },

  // Seuils et alertes
  thresholds: {
    warning: {
      type: Number,
    },
    critical: {
      type: Number,
    },
    target: {
      type: Number,
    },
    minAcceptable: {
      type: Number,
    },
    maxAcceptable: {
      type: Number,
    },
  },

  // État de la métrique
  status: {
    type: String,
    enum: ['normal', 'warning', 'critical', 'unknown'],
    default: 'normal',
  },

  // Historique des valeurs
  history: [{
    timestamp: {
      type: Date,
      required: true,
    },
    value: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['normal', 'warning', 'critical'],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  }],

  // Alertes déclenchées
  alerts: [{
    type: {
      type: String,
      enum: ['warning', 'critical', 'recovery'],
    },
    triggeredAt: {
      type: Date,
      required: true,
    },
    resolvedAt: {
      type: Date,
    },
    threshold: {
      type: Number,
    },
    actualValue: {
      type: Number,
    },
    message: {
      type: String,
    },
    notified: [{
      type: String,
      enum: ['email', 'sms', 'slack', 'webhook'],
      recipient: String,
      sentAt: Date,
    }],
  }],

  // Corrélations avec d'autres métriques
  correlations: [{
    metricId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Metrics',
    },
    correlation: {
      type: Number,
      min: -1,
      max: 1,
    },
    strength: {
      type: String,
      enum: ['weak', 'moderate', 'strong'],
    },
  }],

  // Métriques de performance spécifiques
  performance: {
    responseTime: {
      p50: Number,
      p95: Number,
      p99: Number,
      average: Number,
    },
    throughput: {
      requestsPerSecond: Number,
      transactionsPerSecond: Number,
    },
    availability: {
      uptime: Number,
      downtime: Number,
      sla: Number,
    },
    errors: {
      rate: Number,
      count: Number,
      types: [{
        type: String,
        count: Number,
      }],
    },
  },

  // Métriques d'usage spécifiques
  usage: {
    activeUsers: {
      daily: Number,
      weekly: Number,
      monthly: Number,
    },
    sessions: {
      total: Number,
      average: Number,
      duration: Number,
    },
    features: [{
      name: String,
      usage: Number,
      adoption: Number,
    }],
    content: {
      articlesViewed: Number,
      collectionsCreated: Number,
      shares: Number,
    },
  },

  // Métriques business spécifiques
  business: {
    revenue: {
      mrr: Number, // Monthly Recurring Revenue
      arr: Number, // Annual Recurring Revenue
      growth: Number,
    },
    subscriptions: {
      active: Number,
      churned: Number,
      converted: Number,
    },
    customers: {
      total: Number,
      new: Number,
      churned: Number,
      ltv: Number, // Lifetime Value
    },
    support: {
      tickets: Number,
      satisfaction: Number,
      responseTime: Number,
    },
  },

  // Métriques de sécurité
  security: {
    incidents: {
      total: Number,
      resolved: Number,
      open: Number,
    },
    threats: {
      blocked: Number,
      detected: Number,
      falsePositives: Number,
    },
    compliance: {
      violations: Number,
      audits: Number,
      certifications: Number,
    },
  },

  // Timestamps
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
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

// Virtual pour calculer le changement
MetricsSchema.virtual('changeValue').get(function() {
  if (this.value.previous !== undefined) {
    return this.value.current - this.value.previous;
  }
  return null;
});

// Virtual pour calculer le pourcentage de changement
MetricsSchema.virtual('changePercentValue').get(function() {
  if (this.value.previous !== undefined && this.value.previous !== 0) {
    return ((this.value.current - this.value.previous) / this.value.previous) * 100;
  }
  return null;
});

// Virtual pour vérifier si la métrique est en alerte
MetricsSchema.virtual('isAlerting').get(function() {
  return this.status === 'warning' || this.status === 'critical';
});

// Virtual pour la tendance
MetricsSchema.virtual('trend').get(function() {
  if (this.value.changePercent === undefined) return 'stable';
  if (this.value.changePercent > 5) return 'increasing';
  if (this.value.changePercent < -5) return 'decreasing';
  return 'stable';
});

// Méthode pour mettre à jour la valeur
MetricsSchema.methods.updateValue = function(newValue, metadata = {}) {
  const previousValue = this.value.current;
  
  // Mettre à jour les valeurs
  this.value.previous = previousValue;
  this.value.current = newValue;
  this.value.change = newValue - previousValue;
  
  if (previousValue !== 0) {
    this.value.changePercent = ((newValue - previousValue) / previousValue) * 100;
  }
  
  // Mettre à jour les statistiques
  this.updateStatistics(newValue);
  
  // Vérifier les seuils
  this.checkThresholds(newValue);
  
  // Ajouter à l'historique
  this.addToHistory(newValue, metadata);
  
  this.updatedAt = new Date();
  return this.save();
};

// Méthode pour mettre à jour les statistiques
MetricsSchema.methods.updateStatistics = function(newValue) {
  if (this.value.min === undefined || newValue < this.value.min) {
    this.value.min = newValue;
  }
  if (this.value.max === undefined || newValue > this.value.max) {
    this.value.max = newValue;
  }
  
  // Calculer la moyenne (simplifié)
  if (this.history.length > 0) {
    const sum = this.history.reduce((acc, h) => acc + h.value, 0) + newValue;
    this.value.average = sum / (this.history.length + 1);
  }
};

// Méthode pour vérifier les seuils
MetricsSchema.methods.checkThresholds = function(value) {
  let newStatus = 'normal';
  
  if (this.thresholds.critical !== undefined && value >= this.thresholds.critical) {
    newStatus = 'critical';
  } else if (this.thresholds.warning !== undefined && value >= this.thresholds.warning) {
    newStatus = 'warning';
  }
  
  if (newStatus !== this.status) {
    this.status = newStatus;
    this.triggerAlert(newStatus, value);
  }
};

// Méthode pour déclencher une alerte
MetricsSchema.methods.triggerAlert = function(alertType, value) {
  this.alerts.push({
    type: alertType,
    triggeredAt: new Date(),
    threshold: this.thresholds[alertType],
    actualValue: value,
    message: `${this.name} reached ${alertType} threshold: ${value} ${this.unit}`,
  });
};

// Méthode pour ajouter à l'historique
MetricsSchema.methods.addToHistory = function(value, metadata = {}) {
  this.history.push({
    timestamp: new Date(),
    value,
    status: this.status,
    metadata,
  });
  
  // Garder seulement les 1000 dernières entrées
  if (this.history.length > 1000) {
    this.history = this.history.slice(-1000);
  }
};

// Méthode pour calculer les percentiles
MetricsSchema.methods.calculatePercentiles = function() {
  if (this.history.length === 0) return;
  
  const values = this.history.map(h => h.value).sort((a, b) => a - b);
  const n = values.length;
  
  this.value.median = values[Math.floor(n * 0.5)];
  this.value.percentile95 = values[Math.floor(n * 0.95)];
  this.value.percentile99 = values[Math.floor(n * 0.99)];
};

// Index pour les performances
MetricsSchema.index({ enterprise: 1 });
MetricsSchema.index({ team: 1 });
MetricsSchema.index({ user: 1 });
MetricsSchema.index({ type: 1 });
MetricsSchema.index({ category: 1 });
MetricsSchema.index({ status: 1 });
MetricsSchema.index({ timestamp: -1 });
MetricsSchema.index({ 'metadata.environment': 1 });

const Metrics = mongoose.models.Metrics || mongoose.model('Metrics', MetricsSchema);
export { Metrics };
export default Metrics; 