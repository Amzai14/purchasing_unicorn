/**
 * Test script pour vérifier les API d'authentification
 */

const BASE_URL = 'http://localhost:3000';

async function testAuthAPIs() {
  console.log('🔍 Test des API d\'authentification...\n');

  try {
    // Utiliser un email unique avec timestamp
    const timestamp = Date.now();
    const testEmail = `test${timestamp}@example.com`;

    // Test 1: Signup
    console.log('1️⃣ Test d\'inscription...');
    const signupResponse = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: testEmail,
        password: 'test123',
        firstName: 'Test',
        lastName: 'User',
        company: 'Test Corp'
      }),
    });

    if (signupResponse.ok) {
      const signupData = await signupResponse.json();
      console.log('✅ Inscription réussie:', signupData);
      
      // Extraire le cookie d'authentification
      const cookieHeader = signupResponse.headers.get('set-cookie');
      console.log('🍪 Cookie reçu:', cookieHeader ? 'Oui' : 'Non');
      
      if (cookieHeader) {
        // Test 2: Vérification de session avec cookie
        console.log('\n2️⃣ Test de vérification de session...');
        const meResponse = await fetch(`${BASE_URL}/api/auth/me`, {
          method: 'GET',
          headers: {
            'Cookie': cookieHeader
          }
        });

        if (meResponse.ok) {
          const meData = await meResponse.json();
          console.log('✅ Session valide:', meData);
        } else {
          const meError = await meResponse.text();
          console.log('❌ Erreur de session:', meError);
        }

        // Test 3: Déconnexion
        console.log('\n3️⃣ Test de déconnexion...');
        const logoutResponse = await fetch(`${BASE_URL}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Cookie': cookieHeader
          }
        });

        if (logoutResponse.ok) {
          const logoutData = await logoutResponse.json();
          console.log('✅ Déconnexion réussie:', logoutData);
        } else {
          const logoutError = await logoutResponse.text();
          console.log('❌ Erreur de déconnexion:', logoutError);
        }

        // Test 4: Login après déconnexion
        console.log('\n4️⃣ Test de connexion...');
        const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testEmail,
            password: 'test123'
          }),
        });

        if (loginResponse.ok) {
          const loginData = await loginResponse.json();
          console.log('✅ Connexion réussie:', loginData);
        } else {
          const loginError = await loginResponse.text();
          console.log('❌ Erreur de connexion:', loginError);
        }
      }
    } else {
      const signupError = await signupResponse.text();
      console.log('❌ Erreur d\'inscription:', signupError);
    }

  } catch (error) {
    console.error('❌ Erreur générale:', error.message);
  }
}

// Exécuter les tests
testAuthAPIs(); 