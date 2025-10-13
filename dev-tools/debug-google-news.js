// Script de diagnostic pour Google News
import fetch from 'node-fetch';

async function testGoogleNewsAPI() {
  console.log('🔍 Test de diagnostic Google News API\n');
  
  const tests = [
    { name: 'Test simple - achat', query: 'achat' },
    { name: 'Test avec guillemets', query: '"marché public"' },
    { name: 'Test avec site', query: 'achat site:lesechos.fr' },
    { name: 'Test avec exclusion', query: 'achat -sport' }
  ];
  
  for (const test of tests) {
    console.log(`📰 ${test.name}: ${test.query}`);
    
    try {
      const url = `http://localhost:3000/api/simple-news?query=${encodeURIComponent(test.query)}`;
      console.log(`   URL: ${url}`);
      
      const response = await fetch(url, {
        method: 'GET',
        timeout: 15000
      });
      
      if (!response.ok) {
        console.log(`   ❌ HTTP ${response.status}: ${response.statusText}`);
        continue;
      }
      
      const data = await response.json();
      
      if (data.error) {
        console.log(`   ❌ Erreur API: ${data.error}`);
      } else if (Array.isArray(data)) {
        console.log(`   ✅ ${data.length} articles trouvés`);
        if (data.length > 0) {
          console.log(`   📄 Premier: "${data[0].title}"`);
          console.log(`   🔗 Source: ${data[0].sourceName || data[0].source}`);
        }
      } else {
        console.log(`   ⚠️  Réponse inattendue:`, typeof data, Object.keys(data || {}));
      }
      
    } catch (error) {
      console.log(`   ❌ Erreur: ${error.message}`);
    }
    
    console.log('');
  }
}

// Test direct du service Google News
async function testGoogleNewsService() {
  console.log('🔧 Test direct du service Google News\n');
  
  try {
    const { ingestGoogleNews } = await import('./app/services/googleNewsService.js');
    
    const articles = await ingestGoogleNews('achat', {
      language: 'fr',
      country: 'FR'
    });
    
    console.log(`✅ Service direct: ${articles.length} articles`);
    if (articles.length > 0) {
      console.log(`📄 Premier: "${articles[0].title}"`);
    }
    
  } catch (error) {
    console.log(`❌ Erreur service: ${error.message}`);
  }
}

// Exécuter les tests
async function runDiagnostic() {
  await testGoogleNewsAPI();
  console.log('='.repeat(60));
  await testGoogleNewsService();
}

runDiagnostic().catch(console.error);