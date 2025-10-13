# Module de Partage par Email - AchatNews

## 🎯 Vue d'ensemble

Le module de partage par email permet aux utilisateurs de partager leurs collections d'articles sous forme de newsletters professionnelles. Il inclut des fonctionnalités de test, de tracking et d'analytics pour une expérience complète de veille collaborative.

## ✨ Fonctionnalités principales

### 📧 Envoi d'emails
- **Test d'envoi** : Envoi à soi-même pour vérifier le rendu
- **Envoi réel** : Diffusion à l'équipe avec confirmation
- **Template responsive** : Compatible tous clients mails
- **Personnalisation** : Message d'introduction et sélection d'articles

### 📊 Analytics et tracking
- **Tracking des ouvertures** : Pixel invisible pour compter les ouvertures
- **Tracking des clics** : Liens trackés pour chaque article
- **Dashboard analytics** : Statistiques détaillées par envoi
- **Historique** : Suivi de tous les envois par collection

### 🔒 Sécurité et RGPD
- **Désabonnement automatique** : Lien dans le footer de chaque newsletter
- **Validation des emails** : Côté client et serveur
- **Chiffrement** : Des données sensibles en base
- **Conformité** : Respect des bonnes pratiques RGPD

### 🎨 UX/UI Premium
- **Design moderne** : Interface professionnelle et intuitive
- **Responsive** : Optimisé mobile et desktop
- **Notifications** : Feedback clair pour toutes les actions
- **Indicateurs visuels** : Articles déjà envoyés marqués

## 🏗️ Architecture technique

### Composants React
- `EmailShareModal.js` : Modal principal de partage
- `EmailHistory.js` : Historique des envois
- `EmailStats.js` : Statistiques détaillées
- `Notification.js` : Système de notifications

### Services
- `emailService.js` : Service client pour les opérations email
- API Routes Next.js pour le backend

### API Routes
- `/api/email/send` : Envoi d'emails
- `/api/email/track` : Tracking des ouvertures/clics
- `/api/email/stats/[id]` : Statistiques détaillées
- `/api/email/unsubscribe` : Gestion des désabonnements

### Services d'email supportés
- **SendGrid** (recommandé) : Excellent délivrabilité
- **Resend** : API moderne et simple
- **SMTP direct** : Pour entreprises avec serveur propre

## 🚀 Installation et configuration

### 1. Installation des dépendances
```bash
npm install nodemailer
```

### 2. Configuration des variables d'environnement
Créez un fichier `.env.local` :
```env
# Service d'email (sendgrid, resend, smtp)
EMAIL_SERVICE=sendgrid

# Configuration SendGrid
SENDGRID_API_KEY=your_api_key
SENDGRID_FROM_EMAIL=noreply@achatnews.com
SENDGRID_FROM_NAME=AchatNews

# URL de l'API
NEXT_PUBLIC_API_URL=http://localhost:3000

# MongoDB (optionnel)
MONGODB_URI=mongodb://localhost:27017/achatnews
```

### 3. Test de configuration
```bash
node test-email-config.js
```

## 📖 Utilisation

### Partage d'une collection
1. Naviguez vers une collection
2. Cliquez sur "Partager par email"
3. Saisissez les destinataires (séparés par virgules)
4. Ajoutez un message d'introduction (optionnel)
5. Sélectionnez les articles à inclure
6. Testez l'envoi puis envoyez

### Consultation des analytics
1. Dans une collection, cliquez sur "Historique"
2. Consultez les statistiques de chaque envoi
3. Analysez les taux d'ouverture et de clic

### Gestion des désabonnements
- Lien automatique dans le footer des newsletters
- Traitement via `/api/email/unsubscribe`
- Conformité RGPD

## 🔧 Fonctionnalités avancées

### Validation côté client
- Vérification des formats d'email
- Validation des articles sélectionnés
- Messages d'erreur clairs

### Logging détaillé
- Logs côté client avec préfixe `[EmailService]`
- Logs côté serveur avec préfixe `[Email API]`
- Debugging facilité

### Gestion d'erreur robuste
- Messages d'erreur personnalisés
- Fallback en cas d'échec
- Timeouts configurables

### Performance
- Limite recommandée : 50 destinataires par envoi
- Timeout : 10 secondes par service
- Optimisation pour éviter les blocages

## 📊 Analytics et tracking

### Métriques disponibles
- **Taux d'ouverture** : Pourcentage d'emails ouverts
- **Taux de clic global** : Clics sur tous les liens
- **Clics par article** : Performance individuelle
- **Historique complet** : Tous les envois avec dates

### Stockage des données
- **localStorage** : Historique client et articles envoyés
- **MongoDB** : Analytics détaillés (optionnel)
- **Chiffrement** : Des données sensibles

## 🛡️ Sécurité

### Validation
- Emails validés côté client et serveur
- Protection contre les injections
- Limitation du nombre de destinataires

### Conformité RGPD
- Désabonnement automatique
- Données minimales stockées
- Consentement transparent

### Protection anti-spam
- Configuration des en-têtes appropriés
- Authentification des domaines
- Monitoring de la réputation

## 🎨 Personnalisation

### Template de newsletter
- Design responsive et moderne
- Couleurs AchatNews
- Logo et branding cohérents
- Compatible tous clients mails

### Styles CSS
- Classes Tailwind CSS
- Responsive design
- Thème cohérent avec l'application

## 🧪 Tests

### Test de configuration
```bash
node test-email-config.js
```

### Test manuel
1. Créez une collection avec des articles
2. Testez l'envoi avec votre email
3. Vérifiez le rendu dans différents clients
4. Consultez les analytics

### Test automatisé
- Validation des variables d'environnement
- Vérification des dépendances
- Test de connexion à l'API

## 🚀 Déploiement

### Variables de production
```env
EMAIL_SERVICE=sendgrid
SENDGRID_API_KEY=your_production_key
NEXT_PUBLIC_API_URL=https://your-domain.com
```

### Monitoring
- Logs d'erreur détaillés
- Métriques de performance
- Alertes en cas d'échec

## 🔄 Roadmap

### Fonctionnalités futures
- [ ] Planification d'envois
- [ ] Templates personnalisables
- [ ] Intégration CRM
- [ ] A/B testing
- [ ] Segmentation des listes
- [ ] Automatisation des envois

### Améliorations techniques
- [ ] Retry automatique en cas d'échec
- [ ] Cache des templates
- [ ] Compression des emails
- [ ] Support de pièces jointes

## 🆘 Support et dépannage

### Problèmes courants

#### "Service d'email non configuré"
- Vérifiez `EMAIL_SERVICE` dans `.env.local`
- Assurez-vous que les variables correspondantes sont définies

#### "API key not configured"
- Vérifiez votre clé API
- Assurez-vous que l'email d'expédition est autorisé

#### Emails non reçus
- Vérifiez le dossier spam
- Testez avec un email différent
- Vérifiez la configuration du service

#### Erreur de timeout
- Vérifiez votre connexion internet
- Augmentez les timeouts si nécessaire
- Testez avec un service différent

### Logs utiles
```javascript
// Côté client
console.log('[EmailService]', 'Messages de debug');

// Côté serveur
console.log('[Email API]', 'Messages de debug');
```

### Contact
Pour toute question technique :
1. Consultez les logs dans la console
2. Vérifiez la configuration dans `EMAIL_CONFIG.md`
3. Testez avec le script `test-email-config.js`

## 📄 Licence

Ce module fait partie d'AchatNews et suit les mêmes conditions de licence que le projet principal.

---

**AchatNews** - Veille collaborative pour entreprises
*Module de partage par email v1.0* 