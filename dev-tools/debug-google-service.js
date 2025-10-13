import { ingestGoogleNews } from './app/services/googleNewsService.js';

async function debugGoogleNewsService() {
  console.log('=== Debug du service Google News ===\n');
  
  const testQueries = [
    'achat',
    'procurement',
    'marché public'
  ];
  
  for (const query of testQueries) {
    console.log(`\n--- Test pour "${query}" ---`);
    
    try {
      const articles = await ingestGoogleNews(query, {
        language: 'fr',
        country: 'FR',
        dateFilter: ''
      });
      
      console.log(`✅ Service retourne ${articles.length} articles`);
      
      if (articles.length > 0) {
        console.log(`Premier article:`);
        console.log(`  - Titre: "${articles[0].title}"`);
        console.log(`  - Source: ${articles[0].sourceName}`);
        console.log(`  - Link: ${articles[0].link}`);
        console.log(`  - Date: ${articles[0].pubDate}`);
      } else {
        console.log('❌ Aucun article retourné par le service');
      }
      
    } catch (error) {
      console.log(`❌ Erreur dans le service: ${error.message}`);
    }
  }
}

debugGoogleNewsService().catch(console.error);