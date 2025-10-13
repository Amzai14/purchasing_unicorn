/**
 * Update existing user to Super Admin role
 */

import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/achatnews';

async function updateAdminRole() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to database\n');

    const userSchema = new mongoose.Schema({
      email: String,
      firstName: String,
      lastName: String,
      role: String,
      tenantId: String,
      organizationRole: String,
      status: String
    });

    const User = mongoose.models.User || mongoose.model('User', userSchema);

    // Find the admin user
    const admin = await User.findOne({ email: 'admin@achatnews.com' });
    
    if (admin) {
      console.log('🔧 Updating user to Super Admin role...');
      
      // Update to super admin
      admin.role = 'superadmin';
      admin.tenantId = null; // Super admin doesn't need a tenant
      admin.organizationRole = null;
      admin.status = 'active';
      
      await admin.save();
      
      console.log('✅ User updated to Super Admin successfully!');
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
      
    } else {
      console.log('❌ Admin user not found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

updateAdminRole().catch(console.error);
