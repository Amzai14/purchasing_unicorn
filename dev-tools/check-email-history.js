#!/usr/bin/env node

/**
 * Script pour vérifier et simuler l'historique des emails
 * Usage: node check-email-history.js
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

// Simuler le localStorage
const EMAIL_STORAGE_KEY = 'achatnews_email_sends';

// Fonction pour simuler le localStorage
function getLocalStorage() {
  try {
    const data = fs.readFileSync('localStorage_simulation.json', 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return {};
  }
}

function setLocalStorage(key, value) {
  try {
    const data = getLocalStorage();
    data[key] = value;
    fs.writeFileSync('localStorage_simulation.json', JSON.stringify(data, null, 2));
    log.success(`Saved to localStorage: ${key}`);
  } catch (error) {
    log.error(`Failed to save to localStorage: ${error.message}`);
  }
}

// Ajouter un email de test à l'historique
function addTestEmail() {
  log.title('Ajout d\'un email de test à l\'historique');
  
  const testEmailData = {
    id: 'test-' + Date.now(),
    type: 'test',
    collectionId: 'bnb',
    recipients: ['h.hamza.salesforce@gmail.com'],
    articles: [
      {
        id: '1',
        title: 'Test Article 1',
        description: 'Description de test'
      },
      {
        id: '2', 
        title: 'Test Article 2',
        description: 'Description de test 2'
      }
    ],
    sentAt: new Date().toISOString(),
    status: 'sent',
    trackingId: 'track-' + Date.now(),
    introMessage: 'Voici ma sélection d\'articles pour cette semaine.'
  };
  
  // Récupérer l'historique existant
  const existingSends = getLocalStorage()[EMAIL_STORAGE_KEY] || [];
  
  // Ajouter le nouvel envoi
  existingSends.push(testEmailData);
  
  // Sauvegarder
  setLocalStorage(EMAIL_STORAGE_KEY, existingSends);
  
  log.success('Email de test ajouté à l\'historique');
  log.info('Données:', testEmailData);
}

// Vérifier l'historique actuel
function checkCurrentHistory() {
  log.title('Vérification de l\'historique actuel');
  
  const history = getLocalStorage()[EMAIL_STORAGE_KEY] || [];
  
  log.info(`Total emails dans l'historique: ${history.length}`);
  
  if (history.length === 0) {
    log.warning('Aucun email dans l\'historique');
    return;
  }
  
  history.forEach((email, index) => {
    log.info(`Email ${index + 1}:`);
    log.info(`  - ID: ${email.id}`);
    log.info(`  - Type: ${email.type}`);
    log.info(`  - Collection: ${email.collectionId}`);
    log.info(`  - Recipients: ${email.recipients?.length || 0}`);
    log.info(`  - Sent at: ${email.sentAt}`);
    log.info(`  - Status: ${email.status}`);
  });
}

// Filtrer par collection
function filterByCollection(collectionId) {
  log.title(`Filtrage pour la collection: ${collectionId}`);
  
  const history = getLocalStorage()[EMAIL_STORAGE_KEY] || [];
  const filteredHistory = history.filter(email => email.collectionId === collectionId);
  
  log.info(`Emails pour la collection ${collectionId}: ${filteredHistory.length}`);
  
  filteredHistory.forEach((email, index) => {
    log.info(`  ${index + 1}. ${email.type} - ${email.sentAt}`);
  });
}

// Fonction principale
function main() {
  log.title('Vérification de l\'historique des emails - AchatNews');
  
  // Vérifier l'historique actuel
  checkCurrentHistory();
  
  // Ajouter un email de test
  addTestEmail();
  
  // Vérifier à nouveau
  checkCurrentHistory();
  
  // Filtrer par collection
  filterByCollection('bnb');
  
  log.title('Vérification terminée');
  log.info('Maintenant, testez l\'historique dans votre application !');
}

// Exécuter si appelé directement
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main, addTestEmail, checkCurrentHistory, filterByCollection }; 