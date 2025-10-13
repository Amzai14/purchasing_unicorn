/**
 * Check if Super Admin exists
 */

import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/achatnews';

async function checkAdmin() {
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

    const admin = await User.findOne({ email: 'admin@achatnews.com' });
    
    if (admin) {
      console.log('🎯 Super Admin Found:');
      console.log(`   Email: ${admin.email}`);
      console.log(`   Name: ${admin.firstName} ${admin.lastName}`);
      console.log(`   Role: ${admin.role}`);
      console.log(`   Status: ${admin.status}`);
      console.log(`   Tenant ID: ${admin.tenantId || 'null (system admin)'}`);
      console.log(`   Organization Role: ${admin.organizationRole || 'null'}`);
    } else {
      console.log('❌ Super Admin not found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

checkAdmin().catch(console.error);
