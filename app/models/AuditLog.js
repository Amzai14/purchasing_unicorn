import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema({
  // Multi-tenant support
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  
  // User who performed the action
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Action performed
  action: {
    type: String,
    required: true,
    index: true
  },
  
  // Resource type
  resource: {
    type: String,
    required: true,
    enum: ['collection', 'user', 'organization', 'team', 'feed', 'notification', 'session', 'auth'],
    index: true
  },
  
  // Resource ID
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true
  },
  
  // Additional metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Request information
  ipAddress: {
    type: String,
    trim: true
  },
  
  userAgent: {
    type: String,
    trim: true
  },
  
  // Request details
  requestId: {
    type: String,
    trim: true
  },
  
  // Result of the action
  success: {
    type: Boolean,
    required: true,
    default: true
  },
  
  // Error details if action failed
  error: {
    type: String,
    trim: true
  },
  
  // GDPR compliance fields
  dataSubject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  
  // Retention policy
  retentionUntil: {
    type: Date,
    index: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
AuditLogSchema.index({ tenantId: 1, createdAt: -1 });
AuditLogSchema.index({ userId: 1, createdAt: -1 });
AuditLogSchema.index({ action: 1, resource: 1, createdAt: -1 });
AuditLogSchema.index({ resourceId: 1, resource: 1 });
AuditLogSchema.index({ dataSubject: 1, createdAt: -1 });
AuditLogSchema.index({ retentionUntil: 1 });

// Virtual for formatted timestamp
AuditLogSchema.virtual('formattedTimestamp').get(function() {
  return this.createdAt.toISOString();
});

// Static method to create audit log entry
AuditLogSchema.statics.log = async function(data) {
  try {
    const auditLog = new this({
      tenantId: data.tenantId,
      userId: data.userId,
      action: data.action,
      resource: data.resource,
      resourceId: data.resourceId,
      metadata: data.metadata || {},
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      requestId: data.requestId,
      success: data.success !== false,
      error: data.error,
      dataSubject: data.dataSubject,
      retentionUntil: data.retentionUntil || new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000)) // 7 years default
    });
    
    return await auditLog.save();
  } catch (error) {
    console.error('[AuditLog.log] Error creating audit log:', error);
    // Don't throw error to avoid breaking the main operation
    return null;
  }
};

// Static method to get audit logs for a tenant
AuditLogSchema.statics.getTenantLogs = function(tenantId, options = {}) {
  const query = { tenantId };
  
  if (options.userId) {
    query.userId = options.userId;
  }
  
  if (options.action) {
    query.action = options.action;
  }
  
  if (options.resource) {
    query.resource = options.resource;
  }
  
  if (options.startDate) {
    query.createdAt = { ...query.createdAt, $gte: options.startDate };
  }
  
  if (options.endDate) {
    query.createdAt = { ...query.createdAt, $lte: options.endDate };
  }
  
  return this.find(query)
    .populate('userId', 'firstName lastName email')
    .populate('dataSubject', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .limit(options.limit || 100);
};

// Static method to get audit logs for a data subject (GDPR)
AuditLogSchema.statics.getDataSubjectLogs = function(dataSubjectId, options = {}) {
  const query = { dataSubject: dataSubjectId };
  
  if (options.tenantId) {
    query.tenantId = options.tenantId;
  }
  
  if (options.startDate) {
    query.createdAt = { ...query.createdAt, $gte: options.startDate };
  }
  
  if (options.endDate) {
    query.createdAt = { ...query.createdAt, $lte: options.endDate };
  }
  
  return this.find(query)
    .populate('userId', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .limit(options.limit || 1000);
};

// Static method to clean up expired logs
AuditLogSchema.statics.cleanupExpiredLogs = async function() {
  try {
    const result = await this.deleteMany({
      retentionUntil: { $lt: new Date() }
    });
    
    console.log(`[AuditLog.cleanupExpiredLogs] Cleaned up ${result.deletedCount} expired audit logs`);
    return result.deletedCount;
  } catch (error) {
    console.error('[AuditLog.cleanupExpiredLogs] Error:', error);
    return 0;
  }
};

const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);

export { AuditLog };
export default AuditLog;