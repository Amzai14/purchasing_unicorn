/**
 * Simple Super Admin Creation Script
 * Creates a super admin user using direct database operations
 */

import mongoose from 'mongoose';

// Simple connection without dotenv
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/achatnews';

async function createSuperAdmin() {
  console.log('🔧 Creating Super Admin User...\n');
  
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to database\n');

    // Define the User schema inline
    const userSchema = new mongoose.Schema({
      email: { type: String, required: true, unique: true },
      password: { type: String, required: true },
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
      company: { type: String, default: '' },
      role: { type: String, default: 'user' },
      tenantId: { type: String, default: null },
      organizationRole: { type: String, default: null },
      status: { type: String, default: 'pending' },
      subscriptionStatus: { type: String, default: 'inactive' },
      createdAt: { type: Date, default: Date.now }
    });

    const User = mongoose.models.User || mongoose.model('User', userSchema);

    // Super admin credentials
    const superAdminData = {
      email: 'admin@achatnews.com',
      password: 'SuperAdmin123!', // Will be hashed by the app
      firstName: 'System',
      lastName: 'Administrator',
      role: 'superadmin',
      tenantId: null,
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
      // Create new super admin (password will be hashed by the app on first login)
      const superAdmin = new User({
        ...superAdminData,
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
