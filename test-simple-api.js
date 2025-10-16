// Simple test to check if the issue is with tenant context or authentication
const https = require('https');
const http = require('http');

async function testSimpleAPI() {
  console.log('Testing simple API endpoints...\n');
  
  // Test 1: Check a simple API endpoint that doesn't use tenant context
  try {
    const response = await fetch('http://localhost:3000/api/auth/me');
    const text = await response.text();
    console.log('🔐 Auth API Status:', response.status);
    console.log('🔐 Auth API Response (first 200 chars):', text.substring(0, 200));
  } catch (error) {
    console.log('❌ Auth API Error:', error.message);
  }
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Test 2: Check if we can access the main page
  try {
    const response = await fetch('http://localhost:3000/');
    console.log('🏠 Main page Status:', response.status);
    console.log('🏠 Main page Content-Type:', response.headers.get('content-type'));
  } catch (error) {
    console.log('❌ Main page Error:', error.message);
  }
  
  console.log('\n✅ Simple API tests completed');
}

testSimpleAPI().catch(console.error);
