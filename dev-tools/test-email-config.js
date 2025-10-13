#!/usr/bin/env node

/**
 * Script de test pour vérifier la configuration du module d'email
 * Usage: node test-email-config.js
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

// Vérifier si le fichier .env.local existe
function checkEnvFile() {
  log.title('Vérification du fichier .env.local');
  
  const envPath = path.join(process.cwd(), '.env.local');
  
  if (!fs.existsSync(envPath)) {
    log.error('Fichier .env.local non trouvé');
    log.info('Créez le fichier .env.local avec les variables d\'environnement requises');
    log.info('Voir EMAIL_CONFIG.md pour la configuration');
    return false;
  }
  
  log.success('Fichier .env.local trouvé');
  return true;
}

// Vérifier les variables d'environnement
function checkEnvVariables() {
  log.title('Vérification des variables d\'environnement');
  
  const requiredVars = {
    EMAIL_SERVICE: 'Service d\'email (sendgrid, resend, smtp)',
    NEXT_PUBLIC_API_URL: 'URL de l\'API'
  };
  
  const serviceVars = {
    sendgrid: ['SENDGRID_API_KEY', 'SENDGRID_FROM_EMAIL', 'SENDGRID_FROM_NAME'],
    resend: ['RESEND_API_KEY', 'RESEND_FROM_EMAIL'],
    smtp: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM_EMAIL']
  };
  
  let allValid = true;
  
  // Vérifier les variables de base
  for (const [varName, description] of Object.entries(requiredVars)) {
    if (!process.env[varName]) {
      log.error(`${varName} manquant: ${description}`);
      allValid = false;
    } else {
      log.success(`${varName}: ${process.env[varName]}`);
    }
  }
  
  // Vérifier les variables selon le service
  const emailService = process.env.EMAIL_SERVICE;
  if (emailService && serviceVars[emailService]) {
    log.info(`\nVérification des variables pour ${emailService.toUpperCase()}:`);
    
    for (const varName of serviceVars[emailService]) {
      if (!process.env[varName]) {
        log.error(`${varName} manquant pour ${emailService}`);
        allValid = false;
      } else {
        // Masquer les clés API sensibles
        const displayValue = varName.includes('KEY') || varName.includes('PASS') 
          ? '***' + process.env[varName].slice(-4)
          : process.env[varName];
        log.success(`${varName}: ${displayValue}`);
      }
    }
  } else {
    log.error(`Service d'email '${emailService}' non reconnu`);
    log.info('Services supportés: sendgrid, resend, smtp');
    allValid = false;
  }
  
  return allValid;
}

// Vérifier les dépendances
function checkDependencies() {
  log.title('Vérification des dépendances');
  
  const packagePath = path.join(process.cwd(), 'package.json');
  
  if (!fs.existsSync(packagePath)) {
    log.error('package.json non trouvé');
    return false;
  }
  
  try {
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
    
    const requiredDeps = ['nodemailer'];
    let allValid = true;
    
    for (const dep of requiredDeps) {
      if (dependencies[dep]) {
        log.success(`${dep}: ${dependencies[dep]}`);
      } else {
        log.error(`${dep} manquant`);
        log.info(`Installez avec: npm install ${dep}`);
        allValid = false;
      }
    }
    
    return allValid;
  } catch (error) {
    log.error('Erreur lors de la lecture du package.json');
    return false;
  }
}

// Vérifier les fichiers du module d'email
function checkEmailModuleFiles() {
  log.title('Vérification des fichiers du module d\'email');
  
  const requiredFiles = [
    'app/api/email/send/route.js',
    'app/api/email/track/route.js',
    'app/api/email/stats/[trackingId]/route.js',
    'app/api/email/unsubscribe/route.js',
    'app/services/emailService.js',
    'app/components/EmailShareModal.js',
    'app/components/EmailHistory.js',
    'app/components/EmailStats.js',
    'app/components/Notification.js'
  ];
  
  let allValid = true;
  
  for (const file of requiredFiles) {
    const filePath = path.join(process.cwd(), file);
    if (fs.existsSync(filePath)) {
      log.success(`${file}`);
    } else {
      log.error(`${file} manquant`);
      allValid = false;
    }
  }
  
  return allValid;
}

// Test de connexion à l'API
async function testApiConnection() {
  log.title('Test de connexion à l\'API');
  
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  
  try {
    const response = await fetch(`${apiUrl}/api/email/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipients: ['test@example.com'],
        collection: { name: 'Test' },
        articles: [{ title: 'Test', link: 'https://example.com' }],
        isTest: true
      }),
    });
    
    if (response.ok) {
      log.success('API accessible et fonctionnelle');
      return true;
    } else {
      const errorData = await response.json();
      log.warning(`API accessible mais erreur de configuration: ${errorData.error || 'Erreur inconnue'}`);
      return false;
    }
  } catch (error) {
    log.error(`Impossible de se connecter à l'API: ${error.message}`);
    log.info('Assurez-vous que le serveur Next.js est démarré (npm run dev)');
    return false;
  }
}

// Fonction principale
async function main() {
  console.log(`${colors.bright}${colors.cyan}Test de Configuration du Module d'Email - AchatNews${colors.reset}\n`);
  
  let allChecksPassed = true;
  
  // Vérifications de base
  if (!checkEnvFile()) allChecksPassed = false;
  if (!checkDependencies()) allChecksPassed = false;
  if (!checkEmailModuleFiles()) allChecksPassed = false;
  
  // Charger les variables d'environnement si .env.local existe
  if (fs.existsSync('.env.local')) {
    const envContent = fs.readFileSync('.env.local', 'utf8');
    const envVars = {};
    
    envContent.split('\n').forEach(line => {
      const [key, ...valueParts] = line.split('=');
      if (key && valueParts.length > 0) {
        envVars[key.trim()] = valueParts.join('=').trim();
      }
    });
    
    // Ajouter les variables à process.env pour les tests
    Object.assign(process.env, envVars);
    
    if (!checkEnvVariables()) allChecksPassed = false;
  }
  
  // Test de l'API
  const apiTest = await testApiConnection();
  if (!apiTest) allChecksPassed = false;
  
  // Résumé
  log.title('Résumé des vérifications');
  
  if (allChecksPassed) {
    log.success('Toutes les vérifications sont passées !');
    log.info('Le module d\'email est prêt à être utilisé.');
    log.info('Testez en allant dans une collection et en cliquant sur "Partager par email".');
  } else {
    log.error('Certaines vérifications ont échoué.');
    log.info('Consultez EMAIL_CONFIG.md pour la configuration complète.');
    log.info('Vérifiez les logs ci-dessus pour identifier les problèmes.');
  }
  
  console.log('\n' + '='.repeat(50));
}

// Exécuter le script
if (require.main === module) {
  main().catch(error => {
    log.error(`Erreur lors du test: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { main }; 