import AuditLog from '@/models/AuditLog';
import { dbConnect } from '@/lib/mongodb';

/**
 * Audit service for logging all tenant actions
 * Provides GDPR-compliant audit logging with data retention policies
 */

/**
 * Create an audit log entry
 */
export async function logAction(data) {
  try {
    await dbConnect();
    
    const auditData = {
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
      retentionUntil: data.retentionUntil
    };
    
    console.log('[auditService.logAction] Creating audit log:', {
      tenantId: auditData.tenantId,
      userId: auditData.userId,
      action: auditData.action,
      resource: auditData.resource
    });
    
    const result = await AuditLog.log(auditData);
    console.log('[auditService.logAction] Audit log result:', result ? 'Success' : 'Failed');
    
    return result;
  } catch (error) {
    console.error('[auditService.logAction] Error:', error);
    // Don't throw error to avoid breaking the main operation
    return null;
  }
}

/**
 * Log user authentication events
 */
export async function logAuthEvent(userId, tenantId, action, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action,
    resource: 'auth',
    metadata: {
      ...metadata,
      timestamp: new Date().toISOString()
    },
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    requestId: requestInfo.requestId
  });
}

/**
 * Log data access events
 */
export async function logDataAccess(userId, tenantId, resource, resourceId, action = 'read', metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action,
    resource,
    resourceId,
    metadata: {
      ...metadata,
      accessType: 'data_access',
      timestamp: new Date().toISOString()
    },
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    requestId: requestInfo.requestId
  });
}

/**
 * Log data modification events
 */
export async function logDataModification(userId, tenantId, resource, resourceId, action, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action,
    resource,
    resourceId,
    metadata: {
      ...metadata,
      modificationType: 'data_modification',
      timestamp: new Date().toISOString()
    },
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    requestId: requestInfo.requestId
  });
}

/**
 * Log sharing events
 */
export async function logSharingEvent(userId, tenantId, resource, resourceId, action, targetUserId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action,
    resource,
    resourceId,
    dataSubject: targetUserId,
    metadata: {
      ...metadata,
      sharingType: 'data_sharing',
      targetUserId,
      timestamp: new Date().toISOString()
    },
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    requestId: requestInfo.requestId
  });
}

/**
 * Log organization management events
 */
export async function logOrganizationEvent(userId, tenantId, action, organizationId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action,
    resource: 'organization',
    resourceId: organizationId,
    metadata: {
      ...metadata,
      managementType: 'organization_management',
      timestamp: new Date().toISOString()
    },
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    requestId: requestInfo.requestId
  });
}

/**
 * Log user management events
 */
export async function logUserManagementEvent(adminUserId, tenantId, action, targetUserId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId: adminUserId,
    action,
    resource: 'user',
    resourceId: targetUserId,
    dataSubject: targetUserId,
    metadata: {
      ...metadata,
      managementType: 'user_management',
      targetUserId,
      timestamp: new Date().toISOString()
    },
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    requestId: requestInfo.requestId
  });
}

/**
 * Get audit logs for a tenant
 */
export async function getTenantAuditLogs(tenantId, options = {}) {
  try {
    await dbConnect();
    return await AuditLog.getTenantLogs(tenantId, options);
  } catch (error) {
    console.error('[auditService.getTenantAuditLogs] Error:', error);
    throw new Error(`Failed to get audit logs: ${error.message}`);
  }
}

/**
 * Get audit logs for a data subject (GDPR compliance)
 */
export async function getDataSubjectAuditLogs(dataSubjectId, options = {}) {
  try {
    await dbConnect();
    return await AuditLog.getDataSubjectLogs(dataSubjectId, options);
  } catch (error) {
    console.error('[auditService.getDataSubjectAuditLogs] Error:', error);
    throw new Error(`Failed to get data subject audit logs: ${error.message}`);
  }
}

/**
 * Export audit logs for a tenant (GDPR data portability)
 */
export async function exportTenantAuditLogs(tenantId, options = {}) {
  try {
    await dbConnect();
    
    const logs = await AuditLog.getTenantLogs(tenantId, {
      ...options,
      limit: 10000 // Large limit for export
    });
    
    return {
      exportDate: new Date().toISOString(),
      tenantId,
      totalLogs: logs.length,
      logs: logs.map(log => ({
        id: log._id,
        timestamp: log.createdAt,
        action: log.action,
        resource: log.resource,
        resourceId: log.resourceId,
        userId: log.userId,
        metadata: log.metadata,
        success: log.success,
        error: log.error,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent
      }))
    };
  } catch (error) {
    console.error('[auditService.exportTenantAuditLogs] Error:', error);
    throw new Error(`Failed to export audit logs: ${error.message}`);
  }
}

/**
 * Clean up expired audit logs
 */
export async function cleanupExpiredAuditLogs() {
  try {
    await dbConnect();
    return await AuditLog.cleanupExpiredLogs();
  } catch (error) {
    console.error('[auditService.cleanupExpiredAuditLogs] Error:', error);
    throw new Error(`Failed to cleanup audit logs: ${error.message}`);
  }
}

/**
 * Extract request information for audit logging
 */
export function extractRequestInfo(request) {
  const headers = request.headers || {};
  
  return {
    ipAddress: headers.get('x-forwarded-for') || 
               headers.get('x-real-ip') || 
               headers.get('cf-connecting-ip') || 
               'unknown',
    userAgent: headers.get('user-agent') || 'unknown',
    requestId: headers.get('x-request-id') || 
               headers.get('x-correlation-id') || 
               `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  };
}

/**
 * Middleware helper to automatically log API requests
 */
export function createAuditMiddleware(options = {}) {
  return async function auditMiddleware(request, handler, context) {
    const startTime = Date.now();
    let auditData = null;
    
    try {
      // Extract request info
      const requestInfo = extractRequestInfo(request);
      
      // Get user info from auth (if available)
      const authResult = context?.authResult;
      if (authResult?.user) {
        auditData = {
          tenantId: authResult.user.tenantId,
          userId: authResult.user.id,
          action: request.method.toLowerCase(),
          resource: options.resource || 'api',
          metadata: {
            endpoint: request.url,
            method: request.method,
            startTime: new Date(startTime).toISOString()
          },
          ...requestInfo
        };
      }
      
      // Execute the handler
      const result = await handler(request, context);
      
      // Log successful request
      if (auditData) {
        auditData.metadata.endTime = new Date().toISOString();
        auditData.metadata.duration = Date.now() - startTime;
        auditData.metadata.statusCode = result?.status || 200;
        auditData.success = true;
        
        await logAction(auditData);
      }
      
      return result;
      
    } catch (error) {
      // Log failed request
      if (auditData) {
        auditData.metadata.endTime = new Date().toISOString();
        auditData.metadata.duration = Date.now() - startTime;
        auditData.metadata.error = error.message;
        auditData.success = false;
        auditData.error = error.message;
        
        await logAction(auditData);
      }
      
      throw error;
    }
  };
}

/**
 * Log user login events
 */
export async function logUserLogin(userId, tenantId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action: 'login',
    resource: 'user',
    resourceId: userId,
    metadata: {
      ...metadata,
      operation: 'user_login'
    },
    ipAddress: requestInfo.ip,
    userAgent: requestInfo.userAgent
  });
}

/**
 * Log user logout events
 */
export async function logUserLogout(userId, tenantId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action: 'logout',
    resource: 'user',
    resourceId: userId,
    metadata: {
      ...metadata,
      operation: 'user_logout'
    },
    ipAddress: requestInfo.ip,
    userAgent: requestInfo.userAgent
  });
}

/**
 * Log collection creation events
 */
export async function logCollectionCreate(userId, tenantId, collectionId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action: 'create',
    resource: 'collection',
    resourceId: collectionId,
    metadata: {
      ...metadata,
      operation: 'create_collection'
    },
    ipAddress: requestInfo.ip,
    userAgent: requestInfo.userAgent
  });
}

/**
 * Log collection update events
 */
export async function logCollectionUpdate(userId, tenantId, collectionId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action: 'update',
    resource: 'collection',
    resourceId: collectionId,
    metadata: {
      ...metadata,
      operation: 'update_collection'
    },
    ipAddress: requestInfo.ip,
    userAgent: requestInfo.userAgent
  });
}

/**
 * Log feed subscription events
 */
export async function logFeedSubscription(userId, tenantId, feedId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action: 'subscribe',
    resource: 'feed',
    resourceId: feedId,
    metadata: {
      ...metadata,
      operation: 'subscribe_to_feed'
    },
    ipAddress: requestInfo.ip,
    userAgent: requestInfo.userAgent
  });
}

/**
 * Log feed unsubscription events
 */
export async function logFeedUnsubscription(userId, tenantId, feedId, metadata = {}, requestInfo = {}) {
  return await logAction({
    tenantId,
    userId,
    action: 'unsubscribe',
    resource: 'feed',
    resourceId: feedId,
    metadata: {
      ...metadata,
      operation: 'unsubscribe_from_feed'
    },
    ipAddress: requestInfo.ip,
    userAgent: requestInfo.userAgent
  });
}
