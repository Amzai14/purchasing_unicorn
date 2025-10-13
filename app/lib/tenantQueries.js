import mongoose from 'mongoose';

/**
 * Wrap Mongoose queries with tenant scope
 * Automatically adds tenantId filter to all queries
 */
export function withTenantScope(tenantId) {
  return function(query) {
    if (query && typeof query.where === 'function') {
      return query.where({ tenantId });
    }
    return query;
  };
}

/**
 * Create a tenant-aware model wrapper
 * Automatically injects tenantId into all queries
 */
export function createTenantAwareModel(Model, tenantId) {
  const originalFind = Model.find.bind(Model);
  const originalFindOne = Model.findOne.bind(Model);
  const originalFindById = Model.findById.bind(Model);
  const originalFindByIdAndUpdate = Model.findByIdAndUpdate.bind(Model);
  const originalFindByIdAndDelete = Model.findByIdAndDelete.bind(Model);
  const originalFindOneAndUpdate = Model.findOneAndUpdate.bind(Model);
  const originalFindOneAndDelete = Model.findOneAndDelete.bind(Model);
  const originalCount = Model.countDocuments.bind(Model);
  const originalAggregate = Model.aggregate.bind(Model);

  // Override find methods
  Model.find = function(filter = {}, ...args) {
    const tenantFilter = { ...filter, tenantId };
    return originalFind(tenantFilter, ...args);
  };

  Model.findOne = function(filter = {}, ...args) {
    const tenantFilter = { ...filter, tenantId };
    return originalFindOne(tenantFilter, ...args);
  };

  Model.findById = function(id, ...args) {
    return originalFindById(id, ...args).where({ tenantId });
  };

  Model.findByIdAndUpdate = function(id, update, ...args) {
    return originalFindByIdAndUpdate(id, update, ...args).where({ tenantId });
  };

  Model.findByIdAndDelete = function(id, ...args) {
    return originalFindByIdAndDelete(id, ...args).where({ tenantId });
  };

  Model.findOneAndUpdate = function(filter, update, ...args) {
    const tenantFilter = { ...filter, tenantId };
    return originalFindOneAndUpdate(tenantFilter, update, ...args);
  };

  Model.findOneAndDelete = function(filter, ...args) {
    const tenantFilter = { ...filter, tenantId };
    return originalFindOneAndDelete(tenantFilter, ...args);
  };

  Model.countDocuments = function(filter = {}, ...args) {
    const tenantFilter = { ...filter, tenantId };
    return originalCount(tenantFilter, ...args);
  };

  Model.aggregate = function(pipeline, ...args) {
    // Add tenant filter to the beginning of the pipeline
    const tenantStage = { $match: { tenantId } };
    const modifiedPipeline = [tenantStage, ...pipeline];
    return originalAggregate(modifiedPipeline, ...args);
  };

  return Model;
}

/**
 * Validate tenant access for a user
 */
export async function validateTenantAccess(userId, tenantId, userRole = null) {
  try {
    // System admins can access any tenant
    if (isSystemAdmin(userRole)) {
      return true;
    }

    const User = (await import('@/models/User')).default;
    const user = await User.findOne({ 
      _id: userId, 
      tenantId: tenantId 
    }).select('_id tenantId role');
    
    return !!user;
  } catch (error) {
    console.error('[tenantQueries.validateTenantAccess] Error:', error);
    return false;
  }
}

/**
 * Check if user is system admin
 */
export function isSystemAdmin(userRole) {
  const normalizedRole = (userRole || '').toString().toLowerCase();
  return normalizedRole === 'admin' || normalizedRole === 'superadmin';
}

/**
 * Create tenant filter for queries
 */
export function createTenantFilter(tenantId, additionalFilters = {}) {
  return {
    tenantId,
    ...additionalFilters
  };
}

/**
 * Apply tenant filter to existing query
 */
export function applyTenantFilter(query, tenantId) {
  if (query && typeof query.where === 'function') {
    return query.where({ tenantId });
  }
  return query;
}

/**
 * Create tenant-aware aggregation pipeline
 */
export function createTenantAggregation(tenantId, pipeline = []) {
  const tenantStage = { $match: { tenantId } };
  return [tenantStage, ...pipeline];
}

/**
 * Validate that a document belongs to the tenant
 */
export async function validateDocumentTenant(Model, documentId, tenantId) {
  try {
    const doc = await Model.findById(documentId).select('tenantId');
    return doc && doc.tenantId === tenantId;
  } catch (error) {
    console.error('[tenantQueries.validateDocumentTenant] Error:', error);
    return false;
  }
}

/**
 * Get tenant-scoped query builder
 */
export function createTenantQueryBuilder(tenantId) {
  return {
    find: (Model, filter = {}) => Model.find({ ...filter, tenantId }),
    findOne: (Model, filter = {}) => Model.findOne({ ...filter, tenantId }),
    findById: (Model, id) => Model.findById(id).where({ tenantId }),
    count: (Model, filter = {}) => Model.countDocuments({ ...filter, tenantId }),
    aggregate: (Model, pipeline = []) => Model.aggregate(createTenantAggregation(tenantId, pipeline)),
    
    // Update operations
    updateOne: (Model, filter, update) => Model.updateOne({ ...filter, tenantId }, update),
    updateMany: (Model, filter, update) => Model.updateMany({ ...filter, tenantId }, update),
    findOneAndUpdate: (Model, filter, update, options) => Model.findOneAndUpdate({ ...filter, tenantId }, update, options),
    findByIdAndUpdate: (Model, id, update, options) => Model.findByIdAndUpdate(id, update, { ...options, tenantId }),
    
    // Delete operations
    deleteOne: (Model, filter) => Model.deleteOne({ ...filter, tenantId }),
    deleteMany: (Model, filter) => Model.deleteMany({ ...filter, tenantId }),
    findOneAndDelete: (Model, filter) => Model.findOneAndDelete({ ...filter, tenantId }),
    findByIdAndDelete: (Model, id) => Model.findByIdAndDelete(id).where({ tenantId })
  };
}

/**
 * Create tenant-aware service wrapper
 */
export function createTenantAwareService(service, tenantId) {
  return new Proxy(service, {
    get(target, prop) {
      const originalMethod = target[prop];
      
      if (typeof originalMethod === 'function') {
        return function(...args) {
          // Inject tenantId as first parameter if method expects it
          const methodString = originalMethod.toString();
          if (methodString.includes('tenantId') || methodString.includes('tenant')) {
            return originalMethod.call(target, tenantId, ...args);
          }
          return originalMethod.call(target, ...args);
        };
      }
      
      return originalMethod;
    }
  });
}

/**
 * Validate cross-tenant access (for system admins)
 */
export async function validateCrossTenantAccess(userId, userRole, targetTenantId) {
  try {
    // System admins can access any tenant
    if (isSystemAdmin(userRole)) {
      return true;
    }

    // Regular users can only access their own tenant
    const User = (await import('@/models/User')).default;
    const user = await User.findById(userId).select('tenantId');
    
    return user && user.tenantId === targetTenantId;
  } catch (error) {
    console.error('[tenantQueries.validateCrossTenantAccess] Error:', error);
    return false;
  }
}

/**
 * Get user's effective tenant ID (handles system admin case)
 */
export function getEffectiveTenantId(userTenantId, userRole, requestTenantId) {
  // System admins can access any tenant
  if (isSystemAdmin(userRole)) {
    return requestTenantId || userTenantId;
  }
  
  // Regular users can only access their own tenant
  return userTenantId;
}
