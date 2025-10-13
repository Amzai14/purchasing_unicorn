/**
 * Create Super Admin User Script
 * Creates a super admin user for testing the multi-tenant system
 */

import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import mongoose from 'mongoose';
import { dbConnect } from './app/lib/mongodb.js';
import User from './app/models/User.js';
import bcrypt from 'bcryptjs';

async function createSuperAdmin() {
  console.log('🔧 Creating Super Admin User...\n');
  
  try {
    await dbConnect();
    console.log('✅ Connected to database\n');

    // Super admin credentials
    const superAdminData = {
      email: 'admin@achatnews.com',
      password: 'SuperAdmin123!',
      firstName: 'System',
      lastName: 'Administrator',
      role: 'superadmin',
      tenantId: null, // Super admin doesn't need a tenant
      organizationRole: null,
      status: 'active',
      company: 'AchatNews Platform'
    };

    // Check if super admin already exists
    const existingAdmin = await User.findOne({ email: superAdminData.email });
    
    if (existingAdmin) {
      console.log('⚠️  Super admin already exists!');
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Role: ${existingAdmin.role}`);
      console.log(`   Status: ${existingAdmin.status}`);
      
      // Update to superadmin if not already
      if (existingAdmin.role !== 'superadmin') {
        existingAdmin.role = 'superadmin';
        existingAdmin.tenantId = null;
        existingAdmin.organizationRole = null;
        existingAdmin.status = 'active';
        await existingAdmin.save();
        console.log('✅ Updated existing user to super admin');
      }
    } else {
      // Hash the password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(superAdminData.password, saltRounds);
      
      // Create new super admin
      const superAdmin = new User({
        ...superAdminData,
        password: hashedPassword,
        createdAt: new Date()
      });
      
      await superAdmin.save();
      console.log('✅ Super admin user created successfully!');
    }

    console.log('\n🎯 Super Admin Credentials:');
    console.log('   Email: admin@achatnews.com');
    console.log('   Password: SuperAdmin123!');
    console.log('\n🔑 Login Instructions:');
    console.log('   1. Go to http://localhost:3000/signin');
    console.log('   2. Use the credentials above');
    console.log('   3. You will have access to:');
    console.log('      - System Admin Dashboard (/admin/system/organizations)');
    console.log('      - User Management (/admin/system/users)');
    console.log('      - All tenant data (bypass tenant restrictions)');
    console.log('      - Audit logs (/api/admin/audit-logs)');
    
    console.log('\n🧪 Test Features:');
    console.log('   - Create new organizations');
    console.log('   - Assign users to organizations');
    console.log('   - View all tenant data');
    console.log('   - Access audit logs');
    console.log('   - Manage system-wide settings');

  } catch (error) {
    console.error('❌ Error creating super admin:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
}

// Run the script
createSuperAdmin().catch(console.error);
