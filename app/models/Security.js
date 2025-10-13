import mongoose from 'mongoose';

const SecuritySchema = new mongoose.Schema({
  // Informations de base
  enterprise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Enterprise',
    required: true,
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

  // Type d'incident
  type: {
    type: String,
    enum: [
      'authentication_failure', 'brute_force', 'suspicious_login', 'data_breach',
      'malware_detection', 'ddos_attack', 'sql_injection', 'xss_attack',
      'privilege_escalation', 'data_exfiltration', 'insider_threat',
      'api_abuse', 'rate_limit_exceeded', 'anomaly_detection',
      'compliance_violation', 'audit_failure', 'system_compromise'
    ],
    required: true,
  },

  // Catégorie de menace
  category: {
    type: String,
    enum: ['authentication', 'authorization', 'data', 'network', 'application', 'system', 'compliance'],
    required: true,
  },

  // Sévérité
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true,
  },

  // Statut de l'incident
  status: {
    type: String,
    enum: ['open', 'investigating', 'contained', 'resolved', 'false_positive'],
    default: 'open',
  },

  // Détails de l'incident
  details: {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      enum: ['automated', 'manual', 'user_report', 'system_alert', 'audit'],
    },
    location: {
      ipAddress: String,
      country: String,
      city: String,
      userAgent: String,
      device: String,
    },
    affectedResources: [{
      type: String,
      enum: ['user', 'team', 'collection', 'article', 'api', 'database', 'system'],
    }],
    indicators: [{
      type: String,
      enum: ['ip_address', 'email', 'user_agent', 'session_id', 'api_token', 'file_hash', 'domain'],
      value: String,
      confidence: {
        type: Number,
        min: 0,
        max: 100,
      },
    }],
    timeline: [{
      timestamp: {
        type: Date,
        required: true,
      },
      event: {
        type: String,
        required: true,
      },
      actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      details: String,
    }],
  },

  // Analyse de la menace
  threatAnalysis: {
    ioc: [{
      type: String,
      enum: ['ip', 'domain', 'url', 'email', 'file_hash', 'registry_key', 'process_name'],
      value: String,
      confidence: Number,
    }],
    tactics: [{
      type: String,
      enum: ['reconnaissance', 'weaponization', 'delivery', 'exploitation', 'installation', 'command_control', 'actions'],
    }],
    techniques: [{
      type: String,
      enum: ['T1078', 'T1110', 'T1071', 'T1059', 'T1053', 'T1072', 'T1021'],
    }],
    attribution: {
      threatActor: String,
      motivation: String,
      capability: String,
      confidence: Number,
    },
    impact: {
      dataCompromised: {
        type: Boolean,
        default: false,
      },
      systemsAffected: [String],
      usersAffected: Number,
      financialImpact: Number,
      reputationImpact: String,
    },
  },

  // Actions de réponse
  response: {
    immediate: [{
      action: String,
      takenBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      takenAt: Date,
      result: String,
    }],
    containment: [{
      action: String,
      takenBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      takenAt: Date,
      result: String,
    }],
    eradication: [{
      action: String,
      takenBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      takenAt: Date,
      result: String,
    }],
    recovery: [{
      action: String,
      takenBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      takenAt: Date,
      result: String,
    }],
    lessons: [String],
  },

  // Notifications et escalade
  notifications: {
    sent: [{
      type: String,
      enum: ['email', 'sms', 'slack', 'webhook', 'ticket'],
      recipient: String,
      sentAt: Date,
      content: String,
    }],
    escalation: {
      level: {
        type: Number,
        min: 1,
        max: 5,
      },
      escalatedAt: Date,
      escalatedTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      }],
      reason: String,
    },
  },

  // Conformité et reporting
  compliance: {
    reportable: {
      type: Boolean,
      default: false,
    },
    reported: {
      type: Boolean,
      default: false,
    },
    reportedAt: Date,
    reportDetails: String,
    regulatoryRequirements: [String],
    dataProtectionImpact: {
      type: String,
      enum: ['none', 'low', 'medium', 'high'],
    },
  },

  // Métriques et analytics
  metrics: {
    detectionTime: Number, // Temps en ms entre l'événement et la détection
    responseTime: Number, // Temps en ms entre la détection et la première action
    resolutionTime: Number, // Temps en ms entre l'ouverture et la résolution
    falsePositive: {
      type: Boolean,
      default: false,
    },
    cost: {
      investigation: Number,
      remediation: Number,
      downtime: Number,
      total: Number,
    },
  },

  // Tags et classification
  tags: [{
    type: String,
    trim: true,
  }],
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },

  // Métadonnées
  metadata: {
    source: {
      type: String,
      enum: ['siem', 'ids', 'waf', 'antivirus', 'manual', 'user_report'],
    },
    correlation: [{
      incidentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Security',
      },
      relationship: String,
    }],
    externalReferences: [{
      type: String,
      enum: ['virustotal', 'abuseipdb', 'alienvault', 'mitre', 'custom'],
      url: String,
      data: mongoose.Schema.Types.Mixed,
    }],
  },

  // Timestamps
  detectedAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  resolvedAt: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual pour le temps de détection
SecuritySchema.virtual('detectionTimeHours').get(function() {
  if (!this.details.timeline || this.details.timeline.length === 0) return null;
  const firstEvent = this.details.timeline[0];
  return (this.detectedAt.getTime() - firstEvent.timestamp.getTime()) / (1000 * 60 * 60);
});

// Virtual pour le temps de résolution
SecuritySchema.virtual('resolutionTimeHours').get(function() {
  if (!this.resolvedAt) return null;
  return (this.resolvedAt.getTime() - this.detectedAt.getTime()) / (1000 * 60 * 60);
});

// Virtual pour vérifier si l'incident est actif
SecuritySchema.virtual('isActive').get(function() {
  return ['open', 'investigating', 'contained'].includes(this.status);
});

// Virtual pour le niveau de menace
SecuritySchema.virtual('threatLevel').get(function() {
  const severityMap = {
    'low': 1,
    'medium': 2,
    'high': 3,
    'critical': 4
  };
  return severityMap[this.severity] || 1;
});

// Méthode pour ajouter un événement à la timeline
SecuritySchema.methods.addTimelineEvent = function(event, actor = null, details = null) {
  this.details.timeline.push({
    timestamp: new Date(),
    event,
    actor,
    details,
  });
  return this.save();
};

// Méthode pour mettre à jour le statut
SecuritySchema.methods.updateStatus = function(newStatus, actor = null) {
  this.status = newStatus;
  this.updatedAt = new Date();
  
  if (newStatus === 'resolved') {
    this.resolvedAt = new Date();
  }
  
  this.addTimelineEvent(`Status changed to ${newStatus}`, actor);
  return this.save();
};

// Méthode pour ajouter une action de réponse
SecuritySchema.methods.addResponseAction = function(phase, action, takenBy, result) {
  this.response[phase].push({
    action,
    takenBy,
    takenAt: new Date(),
    result,
  });
  return this.save();
};

// Méthode pour escalader l'incident
SecuritySchema.methods.escalate = function(level, reason, escalatedTo) {
  this.notifications.escalation = {
    level,
    escalatedAt: new Date(),
    escalatedTo,
    reason,
  };
  return this.save();
};

// Méthode pour calculer les métriques
SecuritySchema.methods.calculateMetrics = function() {
  if (this.details.timeline && this.details.timeline.length > 0) {
    const firstEvent = this.details.timeline[0];
    this.metrics.detectionTime = this.detectedAt.getTime() - firstEvent.timestamp.getTime();
  }
  
  if (this.response.immediate && this.response.immediate.length > 0) {
    const firstAction = this.response.immediate[0];
    this.metrics.responseTime = firstAction.takenAt.getTime() - this.detectedAt.getTime();
  }
  
  if (this.resolvedAt) {
    this.metrics.resolutionTime = this.resolvedAt.getTime() - this.detectedAt.getTime();
  }
  
  return this.save();
};

// Index pour les performances
SecuritySchema.index({ enterprise: 1 });
SecuritySchema.index({ team: 1 });
SecuritySchema.index({ user: 1 });
SecuritySchema.index({ type: 1 });
SecuritySchema.index({ severity: 1 });
SecuritySchema.index({ status: 1 });
SecuritySchema.index({ detectedAt: -1 });
SecuritySchema.index({ 'details.location.ipAddress': 1 });
SecuritySchema.index({ 'threatAnalysis.ioc.value': 1 });

const Security = mongoose.models.Security || mongoose.model('Security', SecuritySchema);
export { Security };
export default Security; 