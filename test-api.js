const https = require('https');
const http = require('http');

// Test function to check API endpoints
async function testAPI() {
  console.log('Testing API endpoints...\n');
  
  // Test 1: Check if server is responding
  try {
    const response = await fetch('http://localhost:3000');
    console.log('✅ Server is responding');
  } catch (error) {
    console.log('❌ Server not responding:', error.message);
    return;
  }
  
  // Test 2: Check feeds API (should return 401 without auth)
  try {
    const response = await fetch('http://localhost:3000/api/feeds');
    const data = await response.json();
    console.log('📡 Feeds API Status:', response.status);
    console.log('📡 Feeds API Response:', data);
  } catch (error) {
    console.log('❌ Feeds API Error:', error.message);
  }
  
  // Test 3: Check notifications API (should return 401 without auth)
  try {
    const response = await fetch('http://localhost:3000/api/notifications');
    const data = await response.json();
    console.log('🔔 Notifications API Status:', response.status);
    console.log('🔔 Notifications API Response:', data);
  } catch (error) {
    console.log('❌ Notifications API Error:', error.message);
  }
  
  console.log('\n✅ API tests completed');
}

// Run the test
testAPI().catch(console.error);
