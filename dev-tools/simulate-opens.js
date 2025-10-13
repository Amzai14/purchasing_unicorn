const http = require('http');

function makeRequest(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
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
        resolve({
          status: res.statusCode,
          data: body
        });
      });
    });

    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function simulateOpens() {
  console.log('🧪 Simulation d\'ouvertures manuelles...\n');

  try {
    // Utiliser un trackingId qui existe
    const trackingId = 'email_1753929898864_hwfoti0mn';
    
    console.log('1️⃣ Simulation de 3 ouvertures...');
    
    // Simuler plusieurs ouvertures
    for (let i = 0; i < 3; i++) {
      const result = await makeRequest(`/api/email/track?type=open&id=${trackingId}`);
      console.log(`   Ouverture ${i + 1}: ${result.status === 200 ? '✅' : '❌'}`);
    }

    console.log('\n2️⃣ Vérification des statistiques...');
    const statsResult = await makeRequest(`/api/email/stats/${trackingId}`);
    
    if (statsResult.status === 200) {
      const stats = JSON.parse(statsResult.data);
      console.log('📊 Statistiques après simulation:');
      console.log('   - Ouvertures:', stats.opens);
      console.log('   - Clics totaux:', stats.totalClicks);
      console.log('   - Taux d\'ouverture:', stats.openRate);
      console.log('   - Taux de clic:', stats.clickRate);
      
      if (stats.opens > 0) {
        console.log('\n🎉 SUCCÈS! Les ouvertures sont maintenant détectées!');
        console.log('📝 Dans l\'interface, vous devriez maintenant voir:');
        console.log('   - Ouvertures > 0');
        console.log('   - Taux d\'ouverture calculé');
        console.log('   - Taux d\'engagement calculé');
      } else {
        console.log('\n❌ Les ouvertures ne sont toujours pas détectées');
      }
    } else {
      console.log('❌ Erreur lors de la récupération des stats:', statsResult.data);
    }

  } catch (error) {
    console.error('❌ Erreur lors de la simulation:', error.message);
  }
}

simulateOpens(); 