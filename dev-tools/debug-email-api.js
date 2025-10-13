#!/usr/bin/env node

/**
 * Script de diagnostic pour l'API d'email
 * Usage: node debug-email-api.js
 */

const fs = require('fs');
const path = require('path');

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

// Vérifier si le serveur Next.js est en cours d'exécution
async function checkServerStatus() {
  log.title('Vérification du serveur Next.js');
  
  try {
    const response = await fetch('http://localhost:3000/api/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipients: ['test@example.com'],
        collection: { id: 'test', name: 'Test Collection' },
        articles: [{ id: '1', title: 'Test Article', description: 'Test' }],
        isTest: true
      }),
    });

    log.info(`Status: ${response.status}`);
    log.info(`OK: ${response.ok}`);
    
    const text = await response.text();
    log.info(`Response: ${text}`);
    
    if (response.ok) {
      log.success('Serveur accessible');
      return true;
    } else {
      log.error('Serveur accessible mais erreur API');
      return false;
    }
  } catch (error) {
    log.error('Serveur non accessible', error.message);
    return false;
  }
}

// Vérifier les variables d'environnement
function checkEnvironmentVariables() {
  log.title('Vérification des variables d\'environnement');
  
  // Charger .env.local si il existe
  const envPath = path.join(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    log.success('Fichier .env.local trouvé');
    
    const envContent = fs.readFileSync(envPath, 'utf8');
    const envLines = envContent.split('\n');
    
    const requiredVars = [
      'EMAIL_SERVICE',
      'SENDGRID_API_KEY',
      'SENDGRID_FROM_EMAIL',
      'SENDGRID_FROM_NAME'
    ];
    
    for (const varName of requiredVars) {
      const line = envLines.find(line => line.startsWith(varName + '='));
      if (line) {
        const value = line.split('=')[1];
        if (value && value.trim() !== '') {
          log.success(`${varName}: ${varName.includes('KEY') ? '***' + value.slice(-4) : value}`);
        } else {
          log.error(`${varName}: vide`);
        }
      } else {
        log.error(`${varName}: manquant`);
      }
    }
  } else {
    log.error('Fichier .env.local non trouvé');
  }
}

// Vérifier les fichiers de l'API
function checkApiFiles() {
  log.title('Vérification des fichiers API');
  
  const apiFiles = [
    'app/api/email/send/route.js',
    'app/services/emailService.js',
    'app/components/EmailShareModal.js'
  ];
  
  for (const file of apiFiles) {
    if (fs.existsSync(file)) {
      log.success(`${file}: trouvé`);
    } else {
      log.error(`${file}: manquant`);
    }
  }
}

// Test simple de l'API
async function testSimpleApi() {
  log.title('Test simple de l\'API');
  
  try {
    const testData = {
      recipients: ['test@example.com'],
      collection: { id: 'test', name: 'Test Collection' },
      articles: [
        { 
          id: '1', 
          title: 'Test Article', 
          description: 'Test Description',
          link: 'https://example.com',
          sourceName: 'Test Source',
          pubDate: new Date().toISOString()
        }
      ],
      isTest: true,
      trackingId: 'test-' + Date.now(),
      unsubscribeToken: 'unsub-' + Date.now()
    };

    log.info('Envoi de données de test...');
    
    const response = await fetch('http://localhost:3000/api/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData),
    });

    log.info(`Status: ${response.status}`);
    log.info(`OK: ${response.ok}`);
    
    const responseText = await response.text();
    log.info(`Response: ${responseText}`);
    
    if (response.ok) {
      try {
        const result = JSON.parse(responseText);
        log.success('API fonctionne correctement');
        log.info('Résultat:', result);
      } catch (parseError) {
        log.error('Réponse non-JSON reçue');
      }
    } else {
      log.error('Erreur API');
    }
    
  } catch (error) {
    log.error('Erreur lors du test API', error.message);
  }
}

// Fonction principale
async function main() {
  log.title('Diagnostic API Email - AchatNews');
  
  // Vérifications de base
  checkEnvironmentVariables();
  checkApiFiles();
  
  // Test du serveur
  const serverOk = await checkServerStatus();
  
  if (serverOk) {
    await testSimpleApi();
  } else {
    log.warning('Serveur non accessible. Démarrez avec: npm run dev');
  }
  
  log.title('Diagnostic terminé');
}

// Exécuter si appelé directement
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main }; 