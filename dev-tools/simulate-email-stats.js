#!/usr/bin/env node

/**
 * Script pour simuler des données de tracking et tester les statistiques
 * Usage: node simulate-email-stats.js
 */

const fs = require('fs');

// Couleurs pour la console
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

const log = {
  info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  warning: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  title: (msg) => console.log(`\n${colors.bright}${colors.cyan}${msg}${colors.reset}`)
};

// Simuler des données de tracking
function simulateTrackingData() {
  log.title('Simulation de données de tracking');
  
  const trackingId = 'simulation-' + Date.now();
  const events = [];
  
  // Simuler des ouvertures
  for (let i = 0; i < 5; i++) {
    events.push({
      trackingId,
      type: 'open',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      ip: '192.168.1.' + (i + 1),
      timestamp: new Date(Date.now() - i * 60000), // 1 minute d'intervalle
      originalUrl: null
    });
  }
  
  // Simuler des clics sur articles
  for (let i = 0; i < 3; i++) {
    events.push({
      trackingId,
      type: `article_${i}`,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      ip: '192.168.1.' + (i + 10),
      timestamp: new Date(Date.now() - i * 30000), // 30 secondes d'intervalle
      originalUrl: `https://example.com/article-${i}`
    });
  }
  
  // Sauvegarder dans un fichier de simulation
  const trackingData = {
    trackingId,
    events,
    summary: {
      opens: events.filter(e => e.type === 'open').length,
      clicks: events.filter(e => e.type.startsWith('article_')).length,
      totalEvents: events.length
    }
  };
  
  fs.writeFileSync('tracking_simulation.json', JSON.stringify(trackingData, null, 2));
  log.success('Données de tracking simulées');
  log.info('Tracking ID:', trackingId);
  log.info('Événements:', events.length);
  log.info('Ouvertures:', trackingData.summary.opens);
  log.info('Clics:', trackingData.summary.clicks);
  
  return trackingId;
}

// Test des statistiques avec données simulées
async function testStatsWithSimulatedData() {
  log.title('Test des statistiques avec données simulées');
  
  const trackingId = simulateTrackingData();
  
  try {
    // Simuler les événements via l'API
    log.info('Simulation des événements via l\'API...');
    
         // Simuler les ouvertures
     for (let i = 0; i < 3; i++) {
       const response = await fetch(`http://localhost:3001/api/email/track?type=open&id=${trackingId}`);
       if (response.ok) {
         log.success(`Ouverture ${i + 1} simulée`);
       } else {
         log.error(`Erreur ouverture ${i + 1}`);
       }
       await new Promise(resolve => setTimeout(resolve, 200));
     }
     
     // Simuler les clics
     for (let i = 0; i < 2; i++) {
       const response = await fetch(`http://localhost:3001/api/email/track?type=article_${i}&id=${trackingId}&url=${encodeURIComponent(`https://example.com/article-${i}`)}`);
       if (response.ok || response.status === 307 || response.status === 302) {
         log.success(`Clic ${i + 1} simulé (${response.status})`);
       } else {
         log.error(`Erreur clic ${i + 1} (${response.status})`);
       }
       await new Promise(resolve => setTimeout(resolve, 200));
     }
    
    // Vérifier les logs du serveur
    log.info('Vérifiez les logs du serveur Next.js pour voir les événements de tracking');
    
  } catch (error) {
    log.error('Erreur lors de la simulation:', error.message);
  }
}

// Test de l'interface utilisateur
function testUIStats() {
  log.title('Test de l\'interface utilisateur des statistiques');
  
  log.info('Pour tester les statistiques dans l\'interface :');
  log.info('1. Envoyez un email de test');
  log.info('2. Cliquez sur "Historique"');
  log.info('3. Cliquez sur "Statistiques" pour un email');
  log.info('4. Vérifiez les métriques affichées');
  
  log.info('\nMétriques attendues :');
  log.info('- Nombre de destinataires');
  log.info('- Taux d\'ouverture');
  log.info('- Taux de clic global');
  log.info('- Clics par article');
  log.info('- Historique des événements');
}

// Fonction principale
async function main() {
  log.title('Simulation des statistiques d\'email - AchatNews');
  
     // Vérifier que le serveur fonctionne
   try {
     const response = await fetch('http://localhost:3001/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipients: ['test@example.com'],
        collection: { name: 'Test' },
        articles: [{ title: 'Test', link: 'https://example.com' }],
        isTest: true
      })
    });
    
    if (response.ok) {
      log.success('Serveur accessible');
    } else {
      log.error('Serveur non accessible');
      return;
    }
  } catch (error) {
    log.error('Serveur non accessible:', error.message);
    return;
  }
  
  // Tests
  await testStatsWithSimulatedData();
  testUIStats();
  
  log.title('Simulation terminée');
  log.info('Vérifiez les logs du serveur pour voir les événements de tracking');
}

// Exécuter si appelé directement
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { 
  main, 
  simulateTrackingData, 
  testStatsWithSimulatedData, 
  testUIStats 
}; 