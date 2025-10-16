const https = require('https');
const http = require('http');

// Test function to check API endpoints with detailed response
async function testAPI() {
  console.log('Testing API endpoints with detailed response...\n');
  
  // Test 1: Check feeds API
  try {
    const response = await fetch('http://localhost:3000/api/feeds');
    const text = await response.text();
    console.log('📡 Feeds API Status:', response.status);
    console.log('📡 Feeds API Headers:', Object.fromEntries(response.headers.entries()));
    console.log('📡 Feeds API Response (first 200 chars):', text.substring(0, 200));
    console.log('📡 Feeds API Response (last 200 chars):', text.substring(Math.max(0, text.length - 200)));
  } catch (error) {
    console.log('❌ Feeds API Error:', error.message);
  }
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Test 2: Check notifications API
  try {
    const response = await fetch('http://localhost:3000/api/notifications');
    const text = await response.text();
    console.log('🔔 Notifications API Status:', response.status);
    console.log('🔔 Notifications API Headers:', Object.fromEntries(response.headers.entries()));
    console.log('🔔 Notifications API Response (first 200 chars):', text.substring(0, 200));
    console.log('🔔 Notifications API Response (last 200 chars):', text.substring(Math.max(0, text.length - 200)));
  } catch (error) {
    console.log('❌ Notifications API Error:', error.message);
  }
  
  console.log('\n✅ Detailed API tests completed');
}

// Run the test
testAPI().catch(console.error);
