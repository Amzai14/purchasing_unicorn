// Test simple pour vérifier l'API de scraping d'articles
const testUrl = 'https://example.com';

async function testArticleScraping() {
  try {
    console.log('Test de l\'API de scraping d\'articles...');
    
    const response = await fetch(`http://localhost:3000/api/articles/${encodeURIComponent(testUrl)}/full-content`);
    const data = await response.json();
    
    console.log('Status:', response.status);
    console.log('Response:', data);
    
    if (response.ok) {
      console.log('✅ API fonctionne correctement');
    } else {
      console.log('❌ Erreur API:', data.error);
    }
  } catch (error) {
    console.error('❌ Erreur de connexion:', error.message);
  }
}

testArticleScraping();









