/**
 * Fix Super Admin Password
 * Properly hash the password for the super admin user
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/achatnews';

async function fixAdminPassword() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to database\n');

    const userSchema = new mongoose.Schema({
      email: String,
      password: String,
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
      console.log('🔧 Fixing super admin password...');
      
      // Hash the password properly
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash('SuperAdmin123!', saltRounds);
      
      // Update the user
      admin.password = hashedPassword;
      admin.role = 'superadmin';
      admin.tenantId = null;
      admin.organizationRole = null;
      admin.status = 'active';
      
      await admin.save();
      
      console.log('✅ Super admin password fixed successfully!');
      console.log('\n🎯 Super Admin Credentials:');
      console.log('   Email: admin@achatnews.com');
      console.log('   Password: SuperAdmin123!');
      console.log('\n🔑 You can now login with these credentials!');
      
    } else {
      console.log('❌ Admin user not found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

fixAdminPassword().catch(console.error);
