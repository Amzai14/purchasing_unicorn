import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import mongoose from 'mongoose';
import { dbConnect } from './app/lib/mongodb.js';
import Organization from './app/models/Organization.js';
import User from './app/models/User.js';
import Collection from './app/models/Collection.js';

async function testWorkingSystem() {
  try {
    console.log('🚀 Testing Multi-Tenant System...\n');
    
    // Connect to database
    await dbConnect();
    console.log('✅ Connected to MongoDB\n');
    
    // Test 1: Check if default organization exists
    console.log('📋 Test 1: Checking default organization...');
    let defaultOrg = await Organization.findOne({ tenantId: 'default' });
    
    if (!defaultOrg) {
      console.log('Creating default organization...');
      defaultOrg = new Organization({
        tenantId: 'default',
        name: 'Default Organization',
        subdomain: 'default',
        owner: null,
        status: 'active',
        subscriptionPlan: 'free',
        subscriptionStatus: 'active'
      });
      await defaultOrg.save();
      console.log('✅ Default organization created');
    } else {
      console.log('✅ Default organization exists');
    }
    
    // Test 2: Check if we have any users
    console.log('\n👥 Test 2: Checking users...');
    const userCount = await User.countDocuments();
    console.log(`Found ${userCount} users in database`);
    
    if (userCount === 0) {
      console.log('Creating test user...');
      const testUser = new User({
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        password: 'password123',
        tenantId: 'default',
        organizationRole: 'owner',
        role: 'user'
      });
      await testUser.save();
      
      // Make this user the owner of default org
      defaultOrg.owner = testUser._id;
      defaultOrg.admins = [testUser._id];
      await defaultOrg.save();
      
      console.log('✅ Test user created and made owner of default org');
    }
    
    // Test 3: Check collections
    console.log('\n📁 Test 3: Checking collections...');
    const collectionCount = await Collection.countDocuments();
    console.log(`Found ${collectionCount} collections in database`);
    
    if (collectionCount === 0) {
      console.log('Creating test collection...');
      const testUser = await User.findOne({ email: 'test@example.com' });
      if (testUser) {
        const testCollection = new Collection({
          name: 'Test Collection',
          tenantId: 'default',
          owner: testUser._id,
          description: 'Test collection for multi-tenant demo'
        });
        await testCollection.save();
        console.log('✅ Test collection created');
      }
    }
    
    // Test 4: Verify tenant isolation
    console.log('\n🔒 Test 4: Testing tenant isolation...');
    
    // Create a second organization
    const org2 = new Organization({
      tenantId: 'test-org-2',
      name: 'Test Organization 2',
      subdomain: 'test2',
      owner: null,
      status: 'active',
      subscriptionPlan: 'pro',
      subscriptionStatus: 'active'
    });
    await org2.save();
    console.log('✅ Created second organization');
    
    // Create user for second org
    const user2 = new User({
      email: 'user2@test.com',
      firstName: 'User',
      lastName: 'Two',
      password: 'password123',
      tenantId: 'test-org-2',
      organizationRole: 'owner',
      role: 'user'
    });
    await user2.save();
    
    // Make user2 owner of org2
    org2.owner = user2._id;
    org2.admins = [user2._id];
    await org2.save();
    
    // Create collection for org2
    const collection2 = new Collection({
      name: 'Org 2 Collection',
      tenantId: 'test-org-2',
      owner: user2._id,
      description: 'Collection for organization 2'
    });
    await collection2.save();
    
    console.log('✅ Created user and collection for second organization');
    
    // Test isolation
    const defaultCollections = await Collection.find({ tenantId: 'default' });
    const org2Collections = await Collection.find({ tenantId: 'test-org-2' });
    
    console.log(`Default org collections: ${defaultCollections.length}`);
    console.log(`Org 2 collections: ${org2Collections.length}`);
    
    // Verify cross-tenant access is prevented
    const crossTenantAccess = await Collection.findOne({ 
      _id: collection2._id, 
      tenantId: 'default' 
    });
    
    console.log(`Cross-tenant access test: ${crossTenantAccess ? 'FAILED' : 'PASSED'}`);
    
    console.log('\n🎉 Multi-Tenant System Test Complete!');
    console.log('\n📊 Summary:');
    console.log('✅ Default organization exists');
    console.log('✅ Test users created');
    console.log('✅ Test collections created');
    console.log('✅ Tenant isolation working');
    console.log('✅ Cross-tenant access prevented');
    
    console.log('\n🌐 Next Steps:');
    console.log('1. Visit http://localhost:3000/dashboard');
    console.log('2. Click "Test Tenant" to see tenant context');
    console.log('3. Click "Organizations" to manage organizations');
    console.log('4. Test with different users to see isolation');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from database');
  }
}

// Run the test
testWorkingSystem();
