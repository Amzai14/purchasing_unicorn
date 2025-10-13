const http = require('http');

function makeRequest(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (data) {
      const jsonData = JSON.stringify(data);
      options.headers['Content-Length'] = Buffer.byteLength(jsonData);
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const jsonBody = JSON.parse(body);
          resolve({
            status: res.statusCode,
            data: jsonBody
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: body
          });
        }
      });
    });

    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function test() {
  console.log('🧪 Test simple des API email...\n');

  try {
    // Test 1: Envoyer un email
    console.log('1️⃣ Test envoi email...');
    const sendResult = await makeRequest('/api/email/send', 'POST', {
      recipients: ['test@example.com'],
      subject: 'Test Simple',
      message: 'Test des statistiques',
      articles: [
        {
          id: 'article-1',
          title: 'Article Test 1 - Titre Complet',
          link: 'https://example.com/article1',
          description: 'Description de l\'article 1'
        }
      ],
      collection: { id: 'test-collection', name: 'Test Collection' },
      isTest: true
    });

    console.log('✅ Envoi:', sendResult.status, sendResult.data);
    console.log('📋 Réponse complète:', JSON.stringify(sendResult.data, null, 2));

    if (sendResult.data.trackingId) {
      const trackingId = sendResult.data.trackingId;
      
      // Test 2: Simuler une ouverture
      console.log('\n2️⃣ Test ouverture...');
      const openResult = await makeRequest(`/api/email/track?type=open&id=${trackingId}`);
      console.log('✅ Ouverture:', openResult.status);

      // Test 3: Simuler un clic
      console.log('\n3️⃣ Test clic...');
      const clickResult = await makeRequest(`/api/email/track?type=article_0&id=${trackingId}&url=https://example.com/article1`);
      console.log('✅ Clic:', clickResult.status);

      // Test 4: Récupérer les stats
      console.log('\n4️⃣ Test statistiques...');
      const statsResult = await makeRequest(`/api/email/stats/${trackingId}`);
      console.log('✅ Stats:', statsResult.status, statsResult.data);

      if (statsResult.data.opens !== undefined) {
        console.log('\n🎉 SUCCÈS! Les statistiques fonctionnent:');
        console.log('   - Ouvertures:', statsResult.data.opens);
        console.log('   - Clics:', statsResult.data.totalClicks);
        console.log('   - Taux d\'ouverture:', statsResult.data.openRate);
      }
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

test(); 