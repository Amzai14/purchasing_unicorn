/**
 * Create Super Admin via API
 */

const adminData = {
  email: 'admin@achatnews.com',
  password: 'SuperAdmin123!',
  firstName: 'System',
  lastName: 'Administrator',
  company: 'AchatNews Platform'
};

async function createAdmin() {
  try {
    console.log('🔧 Creating Super Admin via API...\n');
    
    const response = await fetch('http://localhost:3000/api/auth/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(adminData)
    });

    const result = await response.json();
    
    if (response.ok && result.success) {
      console.log('✅ Super admin user created successfully!');
      console.log('\n🎯 Super Admin Credentials:');
      console.log('   Email: admin@achatnews.com');
      console.log('   Password: SuperAdmin123!');
      console.log('\n⚠️  Note: You need to manually update the user role to "superadmin" in the database');
      console.log('   The signup API creates users with role "user" by default');
    } else {
      console.log('❌ Error creating super admin:', result.error);
      if (result.error.includes('already exists')) {
        console.log('✅ Super admin already exists!');
        console.log('\n🎯 Super Admin Credentials:');
        console.log('   Email: admin@achatnews.com');
        console.log('   Password: SuperAdmin123!');
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createAdmin();
