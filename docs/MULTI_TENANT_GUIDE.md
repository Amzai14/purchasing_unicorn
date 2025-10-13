# Multi-Tenant Architecture Guide

## Overview

This application implements a multi-tenant architecture using MongoDB with tenant isolation at the database level. Each organization (tenant) has complete data isolation while sharing the same application instance.

## Architecture

### Tenant Model
- **Organization** = Top-level tenant entity
- **TenantId** = Unique identifier for each organization
- **Subdomain** = Primary method for tenant resolution (e.g., `acme.yourdomain.com`)
- **JWT Fallback** = Secondary method using tenantId in auth tokens

### Data Isolation
- All models include `tenantId` field
- Database queries automatically filtered by tenantId
- Cross-tenant access prevented at application level
- System admins can access any tenant

## Models

### Organization Model
```javascript
// app/models/Organization.js
{
  tenantId: String,        // Unique tenant identifier
  name: String,           // Organization name
  subdomain: String,      // Subdomain for tenant resolution
  owner: ObjectId,        // Organization owner
  admins: [ObjectId],     // Organization admins
  settings: Object,       // Organization settings
  quotas: Object,         // Usage quotas
  usage: Object,          // Current usage stats
  subscriptionPlan: String // Billing plan
}
```

### Updated Models
All existing models now include:
```javascript
{
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  }
}
```

## Permission System

### Permission Levels
1. **Viewer** - Can only view
2. **Commenter** - Can view and comment
3. **Contributor** - Can view, comment, and add articles
4. **Editor** - Can view, comment, add and delete articles
5. **Owner** - Full control (rename, delete, manage access)
6. **Admin** - System admin (backend only, not in UI dropdown)

### Permission Details
```javascript
const PERMISSION_DETAILS = {
  owner: { level: 6, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true, isOwner: true },
  edit: { level: 3, canView: true, canEdit: true, canDelete: true, canAdd: true, canComment: true },
  contributor: { level: 2.5, canView: true, canEdit: false, canDelete: false, canAdd: true, canComment: true },
  comment: { level: 2, canView: true, canEdit: false, canDelete: false, canAdd: false, canComment: true },
  view: { level: 1, canView: true, canEdit: false, canDelete: false, canAdd: false, canComment: false }
};
```

## Tenant Resolution

### Primary Method: Subdomain
```javascript
// Extract from host header
const host = request.headers.get('host');
const subdomain = host.split('.')[0];
const organization = await Organization.findBySubdomain(subdomain);
```

### Fallback Method: JWT Token
```javascript
// Extract from auth token
const token = extractAuthToken(request);
const tokenData = parseAuthToken(token);
const organization = await Organization.findByTenantId(tokenData.tenantId);
```

### Default Tenant
```javascript
// For development or single-tenant mode
const defaultTenantId = process.env.DEFAULT_TENANT_ID || 'default';
```

## API Development

### Using Tenant Context
```javascript
import { withTenantContext, getTenantContext } from '@/lib/tenantContext';

export const GET = withTenantContext(async function(request) {
  const tenantContext = getTenantContext(request);
  const { tenantId, organization } = tenantContext;
  
  // All queries automatically filtered by tenantId
  const collections = await Collection.find({ tenantId });
  
  return NextResponse.json({ data: collections });
});
```

### Manual Tenant Filtering
```javascript
import { createTenantFilter, applyTenantFilter } from '@/lib/tenantQueries';

// Create tenant-aware query
const filter = createTenantFilter(tenantId, { status: 'active' });
const users = await User.find(filter);

// Apply to existing query
const query = User.find({ role: 'member' });
const tenantQuery = applyTenantFilter(query, tenantId);
```

### Tenant Validation
```javascript
import { validateTenantAccess } from '@/lib/tenantContext';

const hasAccess = await validateTenantAccess(userId, tenantId, userRole);
if (!hasAccess) {
  return NextResponse.json({ error: 'Access denied' }, { status: 403 });
}
```

## Service Layer

### Tenant-Aware Services
```javascript
// app/services/collectionService.js
export async function getCollections(tenantId, userId) {
  await dbConnect();
  
  // Validate tenant access
  const hasAccess = await validateTenantAccess(userId, tenantId);
  if (!hasAccess) {
    throw new Error('Access denied');
  }
  
  // Query with tenant filter
  const collections = await Collection.find({ tenantId })
    .populate('owner', 'firstName lastName email');
    
  return collections;
}
```

### Organization Service
```javascript
import { createOrganization, getOrganization } from '@/services/organizationService';

// Create organization
const org = await createOrganization({
  name: 'Acme Corp',
  subdomain: 'acme'
}, ownerId);

// Get organization
const org = await getOrganization('acme');
```

## Database Queries

### Automatic Tenant Filtering
```javascript
// All queries automatically include tenantId filter
const collections = await Collection.find({ status: 'active' });
// Equivalent to: Collection.find({ status: 'active', tenantId: currentTenantId })
```

### Cross-Tenant Queries (System Admin Only)
```javascript
// System admins can query across tenants
if (isSystemAdmin(userRole)) {
  const allCollections = await Collection.find({ status: 'active' });
}
```

### Aggregation with Tenant Filter
```javascript
import { createTenantAggregation } from '@/lib/tenantQueries';

const pipeline = createTenantAggregation(tenantId, [
  { $group: { _id: '$status', count: { $sum: 1 } } }
]);

const stats = await Collection.aggregate(pipeline);
```

## Frontend Integration

### Tenant Context in Components
```javascript
// app/components/CollectionList.js
'use client';

import { useEffect, useState } from 'react';

export default function CollectionList() {
  const [collections, setCollections] = useState([]);
  
  useEffect(() => {
    // API calls automatically include tenant context
    fetch('/api/collections')
      .then(res => res.json())
      .then(data => setCollections(data.data));
  }, []);
  
  return (
    <div>
      {collections.map(collection => (
        <div key={collection.id}>{collection.name}</div>
      ))}
    </div>
  );
}
```

### Permission Checks
```javascript
// Check user permissions for UI rendering
const canEdit = access.canEdit || access.isOwner;
const canAdd = access.canAdd || access.canEdit || access.isOwner;
const canComment = access.canComment || access.canEdit || access.isOwner;
```

## Environment Configuration

### Required Environment Variables
```bash
# Multi-tenant configuration
DEFAULT_TENANT_ID=default
TENANT_SUBDOMAIN_ENABLED=true
TENANT_MODE=subdomain

# Organization settings
ORG_MAX_USERS=100
ORG_MAX_COLLECTIONS=500
```

### Tenant Configuration
```javascript
// app/config/tenant.js
export const tenantConfig = {
  defaultTenantId: process.env.DEFAULT_TENANT_ID || 'default',
  subdomainEnabled: process.env.TENANT_SUBDOMAIN_ENABLED === 'true',
  mode: process.env.TENANT_MODE || 'subdomain',
  maxUsers: parseInt(process.env.ORG_MAX_USERS) || 100,
  maxCollections: parseInt(process.env.ORG_MAX_COLLECTIONS) || 500
};
```

## Migration

### Adding TenantId to New Models
```javascript
// 1. Add tenantId field to schema
const NewModelSchema = new mongoose.Schema({
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  // ... other fields
});

// 2. Add index for performance
NewModelSchema.index({ tenantId: 1 });

// 3. Update service methods to include tenantId
export async function createNewModel(data, tenantId) {
  const model = new NewModel({ ...data, tenantId });
  return await model.save();
}
```

### Data Migration Script
```bash
# Run migration to add tenantId to existing data
node scripts/migrations/add-tenant-id.js
```

## Testing

### Tenant Isolation Tests
```javascript
// __tests__/tenant-isolation.test.js
describe('Tenant Isolation', () => {
  it('should prevent cross-tenant data access', async () => {
    const userA = await createTestUser('tenant-a');
    const userB = await createTestUser('tenant-b');
    
    // User A should not access User B's data
    const userBData = await User.findOne({ 
      _id: userB._id, 
      tenantId: userA.tenantId 
    });
    expect(userBData).toBeNull();
  });
});
```

### Testing with Tenant Context
```javascript
// Mock tenant context in tests
const mockRequest = {
  tenantContext: {
    tenantId: 'test-tenant',
    organization: mockOrg
  }
};
```

## Best Practices

### 1. Always Use Tenant Context
- Never query without tenantId filter
- Use `withTenantContext` middleware for API routes
- Validate tenant access before data operations

### 2. Handle System Admins
- System admins can access any tenant
- Use `isSystemAdmin()` helper function
- Provide admin-specific UI/functionality

### 3. Performance Optimization
- Add indexes on tenantId fields
- Use aggregation pipelines for complex queries
- Cache tenant context when possible

### 4. Error Handling
- Provide clear error messages for tenant access issues
- Log tenant-related errors for debugging
- Handle tenant resolution failures gracefully

### 5. Security
- Never trust client-side tenant information
- Always validate tenant access server-side
- Use HTTPS for subdomain-based tenant resolution

## Common Pitfalls

### 1. Forgetting Tenant Filter
```javascript
// ❌ Wrong - no tenant filter
const users = await User.find({ role: 'admin' });

// ✅ Correct - with tenant filter
const users = await User.find({ role: 'admin', tenantId });
```

### 2. Cross-Tenant Data Leakage
```javascript
// ❌ Wrong - could return data from other tenants
const collection = await Collection.findById(id);

// ✅ Correct - with tenant validation
const collection = await Collection.findOne({ _id: id, tenantId });
```

### 3. Missing Tenant Validation
```javascript
// ❌ Wrong - no access validation
export async function updateCollection(id, data) {
  return await Collection.findByIdAndUpdate(id, data);
}

// ✅ Correct - with tenant validation
export async function updateCollection(id, data, tenantId, userId) {
  const hasAccess = await validateTenantAccess(userId, tenantId);
  if (!hasAccess) throw new Error('Access denied');
  
  return await Collection.findOneAndUpdate({ _id: id, tenantId }, data);
}
```

## Troubleshooting

### Tenant Resolution Issues
1. Check subdomain configuration
2. Verify JWT token contains tenantId
3. Ensure default tenant exists
4. Check organization status is 'active'

### Permission Issues
1. Verify user belongs to correct tenant
2. Check permission level definitions
3. Ensure UI shows correct permission options
4. Validate API route permission checks

### Data Isolation Issues
1. Check all queries include tenantId filter
2. Verify indexes on tenantId fields
3. Test cross-tenant access prevention
4. Review aggregation pipelines

## Support

For questions or issues with the multi-tenant architecture:
1. Check this guide first
2. Review existing tests for examples
3. Check logs for tenant-related errors
4. Contact the development team
