// Test de l'API de scraping d'articles avec une URL réelle
const testUrl = 'https://www.ouest-france.fr/economie/entreprises/malaise-chez-concentrix-pres-de-vitre-les-partis-de-gauche-apportent-leur-soutien-aux-salaries-1234567890';

async function testArticleScraping() {
  try {
    console.log('Test de l\'API de scraping d\'articles...');
    console.log('URL de test:', testUrl);
    
    const response = await fetch(`http://localhost:3000/api/articles/${encodeURIComponent(testUrl)}/full-content`);
    const data = await response.json();
    
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(data, null, 2));
    
    if (response.ok) {
      console.log('✅ API fonctionne correctement');
      console.log('Titre:', data.data?.title);
      console.log('Contenu (premiers 200 caractères):', data.data?.content?.substring(0, 200) + '...');
    } else {
      console.log('❌ Erreur API:', data.error);
    }
  } catch (error) {
    console.error('❌ Erreur de connexion:', error.message);
  }
}

testArticleScraping();









