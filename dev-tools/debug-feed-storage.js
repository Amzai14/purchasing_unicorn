// Script pour examiner les feeds stockés dans localStorage

// Fonction pour simuler localStorage dans Node.js
const fs = require('fs');
const path = require('path');

// Simuler localStorage en lisant depuis un fichier
const FEEDS_STORAGE_KEY = 'achatnews_feeds';
const STORAGE_FILE = path.join(__dirname, 'localStorage_simulation.json');

function getLocalStorage() {
  try {
    if (fs.existsSync(STORAGE_FILE)) {
      const data = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8'));
      return data;
    }
  } catch (error) {
    console.error('Erreur lors de la lecture du fichier de simulation:', error);
  }
  return {};
}

function main() {
  console.log('=== Débogage des feeds stockés ===\n');
  
  // Récupérer les données du localStorage simulé
  const localStorage = getLocalStorage();
  
  if (!localStorage || !localStorage[FEEDS_STORAGE_KEY]) {
    console.log('❌ Aucune donnée de feeds trouvée dans le localStorage simulé');
    return;
  }
  
  try {
    const feeds = JSON.parse(localStorage[FEEDS_STORAGE_KEY]);
    console.log(`✅ ${feeds.length} feeds trouvés dans le localStorage`);
    
    // Rechercher le feed concentrix
    const concentrixFeed = feeds.find(feed => 
      feed.title && feed.title.toLowerCase().includes('concentrix'));
    
    if (concentrixFeed) {
      console.log('\n=== Feed concentrix trouvé ===');
      console.log(JSON.stringify(concentrixFeed, null, 2));
      
      // Analyser la configuration
      console.log('\n=== Analyse de la configuration ===');
      console.log('ID:', concentrixFeed.id);
      console.log('Type de source:', concentrixFeed.sourceType);
      console.log('URL:', concentrixFeed.url || 'Non définie');
      console.log('Mots-clés à inclure:', concentrixFeed.includeKeywords || []);
      console.log('Mots-clés à exclure:', concentrixFeed.excludeKeywords || []);
      
      if (concentrixFeed.query) {
        console.log('\nConfiguration de requête:');
        console.log('Include:', concentrixFeed.query.include || []);
        console.log('Exclude:', concentrixFeed.query.exclude || []);
      }
      
      // Vérifier les problèmes potentiels
      console.log('\n=== Problèmes potentiels ===');
      
      if (concentrixFeed.sourceType !== 'google-news' && concentrixFeed.sourceType !== 'rss') {
        console.log('❌ Type de source invalide:', concentrixFeed.sourceType);
      }
      
      if (concentrixFeed.sourceType === 'rss' && (!concentrixFeed.url || concentrixFeed.url.trim() === '')) {
        console.log('❌ URL manquante pour un feed RSS');
      }
      
      if (concentrixFeed.sourceType === 'google-news') {
        const hasIncludeKeywords = concentrixFeed.includeKeywords && concentrixFeed.includeKeywords.length > 0;
        const hasQueryInclude = concentrixFeed.query && concentrixFeed.query.include && concentrixFeed.query.include.length > 0;
        
        if (!hasIncludeKeywords && !hasQueryInclude) {
          console.log('❌ Aucun mot-clé à inclure défini pour Google News');
        }
      }
      
      // Suggérer des corrections
      console.log('\n=== Suggestions de correction ===');
      
      if (concentrixFeed.sourceType === 'google-news') {
        if (!concentrixFeed.includeKeywords || concentrixFeed.includeKeywords.length === 0) {
          console.log('➡️ Ajouter des mots-clés à inclure, par exemple: ["concentrix"]');
        }
        
        if (!concentrixFeed.query || !concentrixFeed.query.include || concentrixFeed.query.include.length === 0) {
          console.log('➡️ Ajouter des termes de recherche dans query.include, par exemple: ["concentrix"]');
        }
      }
    } else {
      console.log('❌ Feed concentrix non trouvé');
      
      // Lister tous les feeds disponibles
      console.log('\nFeeds disponibles:');
      feeds.forEach((feed, index) => {
        console.log(`${index + 1}. ${feed.title} (${feed.sourceType})`);
      });
    }
  } catch (error) {
    console.error('Erreur lors de l\'analyse des feeds:', error);
  }
}

main();