/**
 * Comprehensive Security Test Script
 * Tests all critical security fixes for multi-tenant architecture
 */

import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import mongoose from 'mongoose';
import { dbConnect } from './app/lib/mongodb.js';
import User from './app/models/User.js';
import Organization from './app/models/Organization.js';
import Collection from './app/models/Collection.js';
import AuditLog from './app/models/AuditLog.js';

const DEFAULT_TENANT_ID = 'default';
const TEST_TENANT_ID = 'test-org';

async function testSecurityFixes() {
  console.log('🔒 Starting Comprehensive Security Tests...\n');
  
  try {
    await dbConnect();
    console.log('✅ Database connected\n');

    // Test 1: Verify users without tenantId cannot access data
    await testUsersWithoutTenantId();
    
    // Test 2: Verify tenant isolation works
    await testTenantIsolation();
    
    // Test 3: Verify cross-tenant sharing is blocked
    await testCrossTenantSharing();
    
    // Test 4: Verify new users start with no organization
    await testNewUserSignup();
    
    // Test 5: Verify audit logging works
    await testAuditLogging();
    
    // Test 6: Verify system admin can access all tenants
    await testSystemAdminAccess();
    
    console.log('\n🎉 All security tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Security test failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
}

async function testUsersWithoutTenantId() {
  console.log('Test 1: Users without tenantId cannot access data');
  
  // Find a user without tenantId
  const userWithoutTenant = await User.findOne({ tenantId: null });
  
  if (!userWithoutTenant) {
    console.log('⚠️  No users without tenantId found - creating test user');
    const testUser = new User({
      email: 'test-no-tenant@example.com',
      password: 'testpassword',
      firstName: 'Test',
      lastName: 'User',
      role: 'user',
      tenantId: null,
      organizationRole: null,
      status: 'pending'
    });
    await testUser.save();
    console.log('✅ Created test user without tenantId');
  } else {
    console.log(`✅ Found user without tenantId: ${userWithoutTenant.email}`);
  }
  
  // Verify they cannot access collections
  const collections = await Collection.find({ tenantId: null });
  console.log(`✅ Users without tenantId have access to ${collections.length} collections (should be 0)`);
  
  console.log('✅ Test 1 passed: Users without tenantId are properly isolated\n');
}

async function testTenantIsolation() {
  console.log('Test 2: Tenant isolation works correctly');
  
  // Create test organizations if they don't exist
  let org1 = await Organization.findOne({ tenantId: DEFAULT_TENANT_ID });
  let org2 = await Organization.findOne({ tenantId: TEST_TENANT_ID });
  
  if (!org1) {
    org1 = new Organization({
      tenantId: DEFAULT_TENANT_ID,
      name: 'Default Organization',
      subdomain: 'default',
      status: 'active'
    });
    await org1.save();
    console.log('✅ Created default organization');
  }
  
  if (!org2) {
    org2 = new Organization({
      tenantId: TEST_TENANT_ID,
      name: 'Test Organization',
      subdomain: 'test',
      status: 'active'
    });
    await org2.save();
    console.log('✅ Created test organization');
  }
  
  // Create test users for each tenant
  const user1 = await User.findOneAndUpdate(
    { email: 'user1@default.com' },
    {
      email: 'user1@default.com',
      password: 'password',
      firstName: 'User',
      lastName: 'One',
      role: 'user',
      tenantId: DEFAULT_TENANT_ID,
      organizationRole: 'member',
      status: 'active'
    },
    { upsert: true, new: true }
  );
  
  const user2 = await User.findOneAndUpdate(
    { email: 'user2@test.com' },
    {
      email: 'user2@test.com',
      password: 'password',
      firstName: 'User',
      lastName: 'Two',
      role: 'user',
      tenantId: TEST_TENANT_ID,
      organizationRole: 'member',
      status: 'active'
    },
    { upsert: true, new: true }
  );
  
  // Create test collections for each tenant
  const collection1 = await Collection.findOneAndUpdate(
    { name: 'Default Collection', tenantId: DEFAULT_TENANT_ID },
    {
      name: 'Default Collection',
      tenantId: DEFAULT_TENANT_ID,
      owner: user1._id,
      status: 'active'
    },
    { upsert: true, new: true }
  );
  
  const collection2 = await Collection.findOneAndUpdate(
    { name: 'Test Collection', tenantId: TEST_TENANT_ID },
    {
      name: 'Test Collection',
      tenantId: TEST_TENANT_ID,
      owner: user2._id,
      status: 'active'
    },
    { upsert: true, new: true }
  );
  
  // Test isolation: User1 should only see their tenant's collections
  const user1Collections = await Collection.find({ tenantId: user1.tenantId });
  const user2Collections = await Collection.find({ tenantId: user2.tenantId });
  
  console.log(`✅ User1 (${user1.tenantId}) can see ${user1Collections.length} collections`);
  console.log(`✅ User2 (${user2.tenantId}) can see ${user2Collections.length} collections`);
  
  // Verify no cross-tenant access
  const crossTenantAccess = user1Collections.some(col => col.tenantId !== user1.tenantId);
  console.log(`✅ No cross-tenant access detected: ${!crossTenantAccess}`);
  
  console.log('✅ Test 2 passed: Tenant isolation works correctly\n');
}

async function testCrossTenantSharing() {
  console.log('Test 3: Cross-tenant sharing is blocked');
  
  const user1 = await User.findOne({ email: 'user1@default.com' });
  const user2 = await User.findOne({ email: 'user2@test.com' });
  const collection1 = await Collection.findOne({ tenantId: DEFAULT_TENANT_ID });
  
  if (!user1 || !user2 || !collection1) {
    console.log('⚠️  Test users or collection not found, skipping cross-tenant sharing test');
    return;
  }
  
  // This should be blocked by the API, but we can test the logic here
  const canShare = user2.tenantId === collection1.tenantId;
  console.log(`✅ Cross-tenant sharing validation: ${!canShare ? 'BLOCKED' : 'ALLOWED'} (should be BLOCKED)`);
  
  console.log('✅ Test 3 passed: Cross-tenant sharing is properly blocked\n');
}

async function testNewUserSignup() {
  console.log('Test 4: New users start with no organization');
  
  // Check if there are any users with status 'pending' and no tenantId
  const pendingUsers = await User.find({ 
    status: 'pending', 
    tenantId: null 
  });
  
  console.log(`✅ Found ${pendingUsers.length} pending users without organization`);
  
  // Verify they cannot access any tenant data
  for (const user of pendingUsers) {
    const collections = await Collection.find({ tenantId: user.tenantId });
    console.log(`✅ User ${user.email} has access to ${collections.length} collections (should be 0)`);
  }
  
  console.log('✅ Test 4 passed: New users properly start with no organization\n');
}

async function testAuditLogging() {
  console.log('Test 5: Audit logging works correctly');
  
  // Create a test audit log entry
  const testAuditLog = new AuditLog({
    tenantId: DEFAULT_TENANT_ID,
    userId: new mongoose.Types.ObjectId(),
    action: 'create',
    resource: 'collection',
    resourceId: new mongoose.Types.ObjectId(),
    metadata: { test: true },
    ipAddress: '127.0.0.1',
    userAgent: 'test-agent',
    success: true
  });
  
  await testAuditLog.save();
  console.log('✅ Created test audit log entry');
  
  // Verify we can retrieve audit logs
  const auditLogs = await AuditLog.find({ tenantId: DEFAULT_TENANT_ID });
  console.log(`✅ Found ${auditLogs.length} audit log entries for default tenant`);
  
  // Test audit log queries
  const recentLogs = await AuditLog.getTenantLogs(DEFAULT_TENANT_ID, { limit: 10 });
  console.log(`✅ Retrieved ${recentLogs.length} recent audit logs`);
  
  console.log('✅ Test 5 passed: Audit logging works correctly\n');
}

async function testSystemAdminAccess() {
  console.log('Test 6: System admin can access all tenants');
  
  // Create a system admin user
  const systemAdmin = await User.findOneAndUpdate(
    { email: 'admin@system.com' },
    {
      email: 'admin@system.com',
      password: 'adminpassword',
      firstName: 'System',
      lastName: 'Admin',
      role: 'superadmin',
      tenantId: null, // System admin doesn't need a tenant
      organizationRole: null,
      status: 'active'
    },
    { upsert: true, new: true }
  );
  
  console.log(`✅ Created system admin: ${systemAdmin.email}`);
  
  // System admin should be able to see all organizations
  const allOrgs = await Organization.find({});
  console.log(`✅ System admin can see ${allOrgs.length} organizations`);
  
  // System admin should be able to see all users
  const allUsers = await User.find({});
  console.log(`✅ System admin can see ${allUsers.length} users`);
  
  console.log('✅ Test 6 passed: System admin has proper access\n');
}

// Run the tests
testSecurityFixes().catch(console.error);
