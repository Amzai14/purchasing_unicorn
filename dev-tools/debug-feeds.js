// Script de débogage pour examiner les feeds existants
import { getAllFeeds } from './app/services/feedManagerService.js';

async function debugFeeds() {
  try {
    const feeds = await getAllFeeds();
    console.log('=== FEEDS EXISTANTS ===');
    console.log(`Nombre total de feeds: ${feeds.length}`);
    console.log('');
    
    feeds.forEach((feed, index) => {
      console.log(`${index + 1}. ID: ${feed.id}`);
      console.log(`   Titre: "${feed.title}"`);
      console.log(`   Titre normalisé: "${feed.title.toLowerCase().trim()}"`);
      console.log(`   Type: ${feed.sourceType}`);
      console.log(`   Mots-clés inclus: ${JSON.stringify(feed.includeKeywords)}`);
      console.log(`   Actif: ${feed.isActive}`);
      console.log('---');
    });
    
    // Rechercher spécifiquement les feeds avec "mnmll"
    console.log('\n=== RECHERCHE "mnmll" ===');
    const mnmllFeeds = feeds.filter(feed => 
      feed.title.toLowerCase().includes('mnmll') ||
      (Array.isArray(feed.includeKeywords) && feed.includeKeywords.some(k => k.toLowerCase().includes('mnmll'))) ||
      (typeof feed.includeKeywords === 'string' && feed.includeKeywords.toLowerCase().includes('mnmll'))
    );
    
    if (mnmllFeeds.length > 0) {
      console.log(`Trouvé ${mnmllFeeds.length} feed(s) contenant "mnmll":`);
      mnmllFeeds.forEach(feed => {
        console.log(`- ID: ${feed.id}, Titre: "${feed.title}", Mots-clés: ${JSON.stringify(feed.includeKeywords)}`);
      });
    } else {
      console.log('Aucun feed trouvé contenant "mnmll"');
    }
    
  } catch (error) {
    console.error('Erreur lors du débogage:', error);
  }
}

debugFeeds();