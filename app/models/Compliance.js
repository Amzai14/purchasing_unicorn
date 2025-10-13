import mongoose from 'mongoose';

const ComplianceSchema = new mongoose.Schema({
  // Informations de base
  enterprise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Enterprise',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Type de conformité
  type: {
    type: String,
    enum: ['gdpr', 'soc2', 'iso27001', 'hipaa', 'pci_dss', 'sox', 'custom'],
    required: true,
  },

  // Catégorie de données
  dataCategory: {
    type: String,
    enum: ['personal', 'sensitive', 'financial', 'health', 'biometric', 'location', 'behavioral', 'other'],
    required: true,
  },

  // Consentement RGPD
  consent: {
    given: {
      type: Boolean,
      default: false,
    },
    givenAt: {
      type: Date,
    },
    withdrawn: {
      type: Boolean,
      default: false,
    },
    withdrawnAt: {
      type: Date,
    },
    version: {
      type: String,
      required: true,
    },
    purposes: [{
      type: String,
      enum: ['necessary', 'analytics', 'marketing', 'personalization', 'third_party', 'other'],
    }],
    legalBasis: {
      type: String,
      enum: ['consent', 'contract', 'legitimate_interest', 'legal_obligation', 'vital_interest', 'public_interest'],
    },
    granular: {
      type: Boolean,
      default: true,
    },
  },

  // Droit à l'oubli
  rightToErasure: {
    requested: {
      type: Boolean,
      default: false,
    },
    requestedAt: {
      type: Date,
    },
    processed: {
      type: Boolean,
      default: false,
    },
    processedAt: {
      type: Date,
    },
    reason: {
      type: String,
      enum: ['withdrawal', 'illegal_processing', 'legal_obligation', 'child_consent', 'other'],
    },
    dataRetention: {
      type: String,
      enum: ['deleted', 'anonymized', 'archived', 'retained'],
    },
  },

  // Droit d'accès
  rightToAccess: {
    requested: {
      type: Boolean,
      default: false,
    },
    requestedAt: {
      type: Date,
    },
    provided: {
      type: Boolean,
      default: false,
    },
    providedAt: {
      type: Date,
    },
    format: {
      type: String,
      enum: ['json', 'csv', 'pdf', 'xml'],
      default: 'json',
    },
    dataIncluded: [{
      type: String,
      enum: ['profile', 'activity', 'preferences', 'collections', 'articles', 'teams', 'audit_logs'],
    }],
  },

  // Droit de rectification
  rightToRectification: {
    requested: {
      type: Boolean,
      default: false,
    },
    requestedAt: {
      type: Date,
    },
    processed: {
      type: Boolean,
      default: false,
    },
    processedAt: {
      type: Date,
    },
    fields: [{
      type: String,
    }],
    reason: {
      type: String,
    },
  },

  // Portabilité des données
  dataPortability: {
    requested: {
      type: Boolean,
      default: false,
    },
    requestedAt: {
      type: Date,
    },
    provided: {
      type: Boolean,
      default: false,
    },
    providedAt: {
      type: Date,
    },
    format: {
      type: String,
      enum: ['json', 'csv', 'xml'],
      default: 'json',
    },
    dataIncluded: [{
      type: String,
    }],
  },

  // Limitation du traitement
  processingLimitation: {
    requested: {
      type: Boolean,
      default: false,
    },
    requestedAt: {
      type: Date,
    },
    active: {
      type: Boolean,
      default: false,
    },
    reason: {
      type: String,
      enum: ['accuracy_dispute', 'illegal_processing', 'erasure_request', 'other'],
    },
    limitedData: [{
      type: String,
    }],
  },

  // Politique de rétention
  retention: {
    policy: {
      type: String,
      enum: ['30_days', '90_days', '1_year', '3_years', '7_years', 'permanent'],
      default: '1_year',
    },
    retentionDate: {
      type: Date,
    },
    autoDelete: {
      type: Boolean,
      default: true,
    },
    legalHold: {
      type: Boolean,
      default: false,
    },
    legalHoldReason: {
      type: String,
    },
    legalHoldExpiresAt: {
      type: Date,
    },
  },

  // Transferts internationaux
  internationalTransfers: {
    hasTransfers: {
      type: Boolean,
      default: false,
    },
    countries: [{
      type: String,
    }],
    safeguards: [{
      type: String,
      enum: ['adequacy_decision', 'standard_contractual_clauses', 'binding_corporate_rules', 'certification', 'other'],
    }],
    documentation: {
      type: String,
    },
  },

  // Violations de données
  dataBreaches: [{
    detectedAt: {
      type: Date,
      required: true,
    },
    reportedAt: {
      type: Date,
    },
    type: {
      type: String,
      enum: ['unauthorized_access', 'data_loss', 'system_breach', 'human_error', 'other'],
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
    },
    affectedData: [{
      type: String,
    }],
    affectedUsers: {
      type: Number,
    },
    description: {
      type: String,
    },
    measures: [{
      type: String,
    }],
    reported: {
      type: Boolean,
      default: false,
    },
    notificationSent: {
      type: Boolean,
      default: false,
    },
  }],

  // Audit et conformité
  audit: {
    lastReview: {
      type: Date,
    },
    nextReview: {
      type: Date,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    findings: [{
      type: String,
      enum: ['compliant', 'minor_issue', 'major_issue', 'non_compliant'],
    }],
    recommendations: [{
      type: String,
    }],
    actions: [{
      description: String,
      assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      dueDate: Date,
      completed: {
        type: Boolean,
        default: false,
      },
      completedAt: Date,
    }],
  },

  // Certifications
  certifications: [{
    type: {
      type: String,
      enum: ['soc2_type1', 'soc2_type2', 'iso27001', 'gdpr_compliant', 'custom'],
    },
    issuedAt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
    },
    issuer: {
      type: String,
    },
    certificateId: {
      type: String,
    },
    scope: {
      type: String,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'suspended', 'pending'],
      default: 'active',
    },
  }],

  // Métadonnées
  metadata: {
    source: {
      type: String,
      enum: ['user_request', 'automated', 'audit', 'legal', 'other'],
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    tags: [{
      type: String,
    }],
    notes: {
      type: String,
    },
  },

  // Statut
  status: {
    type: String,
    enum: ['active', 'pending', 'completed', 'expired', 'violation'],
    default: 'active',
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

// Virtual pour vérifier si le consentement est valide
ComplianceSchema.virtual('isConsentValid').get(function() {
  return this.consent.given && !this.consent.withdrawn;
});

// Virtual pour vérifier si les données doivent être supprimées
ComplianceSchema.virtual('shouldBeDeleted').get(function() {
  if (this.retention.legalHold) return false;
  if (!this.retention.retentionDate) return false;
  return new Date() > this.retention.retentionDate;
});

// Virtual pour vérifier s'il y a des violations actives
ComplianceSchema.virtual('hasActiveBreaches').get(function() {
  return this.dataBreaches.some(breach => 
    !breach.reported && breach.detectedAt > new Date(Date.now() - 72 * 60 * 60 * 1000) // 72h
  );
});

// Méthode pour enregistrer un consentement
ComplianceSchema.methods.recordConsent = function(purposes, legalBasis, version) {
  this.consent.given = true;
  this.consent.givenAt = new Date();
  this.consent.purposes = purposes;
  this.consent.legalBasis = legalBasis;
  this.consent.version = version;
  this.consent.withdrawn = false;
  this.consent.withdrawnAt = null;
  return this.save();
};

// Méthode pour retirer le consentement
ComplianceSchema.methods.withdrawConsent = function() {
  this.consent.withdrawn = true;
  this.consent.withdrawnAt = new Date();
  return this.save();
};

// Méthode pour demander le droit à l'oubli
ComplianceSchema.methods.requestErasure = function(reason) {
  this.rightToErasure.requested = true;
  this.rightToErasure.requestedAt = new Date();
  this.rightToErasure.reason = reason;
  return this.save();
};

// Méthode pour traiter le droit à l'oubli
ComplianceSchema.methods.processErasure = function(dataRetention) {
  this.rightToErasure.processed = true;
  this.rightToErasure.processedAt = new Date();
  this.rightToErasure.dataRetention = dataRetention;
  return this.save();
};

// Méthode pour enregistrer une violation
ComplianceSchema.methods.recordBreach = function(breachData) {
  this.dataBreaches.push({
    ...breachData,
    detectedAt: new Date(),
  });
  return this.save();
};

// Méthode pour mettre en place un legal hold
ComplianceSchema.methods.setLegalHold = function(reason, expiresAt) {
  this.retention.legalHold = true;
  this.retention.legalHoldReason = reason;
  this.retention.legalHoldExpiresAt = expiresAt;
  return this.save();
};

// Index pour les performances
ComplianceSchema.index({ enterprise: 1 });
ComplianceSchema.index({ user: 1 });
ComplianceSchema.index({ type: 1 });
ComplianceSchema.index({ status: 1 });
ComplianceSchema.index({ 'consent.givenAt': 1 });
ComplianceSchema.index({ 'retention.retentionDate': 1 });
ComplianceSchema.index({ 'dataBreaches.detectedAt': 1 });

const Compliance = mongoose.models.Compliance || mongoose.model('Compliance', ComplianceSchema);
export { Compliance };
export default Compliance; 