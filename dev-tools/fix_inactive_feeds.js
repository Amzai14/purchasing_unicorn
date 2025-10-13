/**
 * Script utilitaire pour créer des feeds de démonstration actifs
 * Ce script crée des feeds actifs pour résoudre le problème d'inactivité
 */

const fs = require('fs');
const path = require('path');

// Fonction pour générer un ID unique
function generateId() {
  return 'feed_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Créer des feeds de démonstration actifs
function createDemoFeeds() {
  console.log('🔧 Création de feeds de démonstration actifs...');
  
  const demoFeeds = [
    {
      id: generateId(),
      title: 'Actualités Achats - Les Echos',
      description: 'Flux RSS des actualités achats des Echos',
      url: 'https://www.lesechos.fr/rss/thema/achats.xml',
      sourceType: 'rss',
      includeKeywords: ['achat', 'procurement', 'supply chain'],
      excludeKeywords: ['sport', 'people'],
      isActive: true,
      userId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: generateId(),
      title: 'Google News - Achats Publics',
      description: 'Recherche Google News sur les achats publics',
      url: '',
      sourceType: 'google-news',
      includeKeywords: ['achats publics', 'marchés publics', 'appels d\'offres'],
      excludeKeywords: ['sport', 'entertainment'],
      isActive: true,
      userId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: generateId(),
      title: 'Supply Chain Management News',
      description: 'Actualités supply chain et logistique',
      url: '',
      sourceType: 'google-news',
      includeKeywords: ['supply chain', 'logistique', 'procurement'],
      excludeKeywords: ['crypto', 'bitcoin'],
      isActive: true,
      userId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: generateId(),
      title: 'Achats & Stratégie',
      description: 'Veille stratégique achats',
      url: '',
      sourceType: 'google-news',
      includeKeywords: ['stratégie achats', 'sourcing', 'négociation'],
      excludeKeywords: ['immobilier', 'finance'],
      isActive: true,
      userId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: generateId(),
      title: 'Innovation Achats',
      description: 'Innovations dans le domaine des achats',
      url: '',
      sourceType: 'google-news',
      includeKeywords: ['innovation achats', 'digital procurement', 'e-procurement'],
      excludeKeywords: ['gaming', 'sport'],
      isActive: true,
      userId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
  
  // Créer le fichier de données localStorage simulé
  const localStorageData = {
    'achatnews_feeds': JSON.stringify(demoFeeds)
  };
  
  // Écrire dans un fichier JSON pour simulation
  const outputPath = path.join(__dirname, 'localStorage_simulation.json');
  fs.writeFileSync(outputPath, JSON.stringify(localStorageData, null, 2));
  
  console.log(`✅ ${demoFeeds.length} feeds de démonstration créés et sauvegardés dans ${outputPath}`);
  console.log('📋 Feeds créés:');
  demoFeeds.forEach((feed, index) => {
    console.log(`   ${index + 1}. ${feed.title} (${feed.sourceType}) - ACTIF`);
  });
  
  return demoFeeds;
}

// Exécuter le script
try {
  const feeds = createDemoFeeds();
  console.log(`\n🎉 Script terminé avec succès! ${feeds.length} feeds actifs créés.`);
} catch (error) {
  console.error('❌ Erreur:', error);
}