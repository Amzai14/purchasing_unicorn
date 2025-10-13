# Configuration du Module d'Email - AchatNews

## Variables d'Environnement Requises

Créez un fichier `.env.local` à la racine du projet avec les variables suivantes :

```env
# Configuration du service d'email
# Choisissez un service : sendgrid, resend, ou smtp
EMAIL_SERVICE=sendgrid

# Configuration SendGrid (recommandé)
SENDGRID_API_KEY=your_sendgrid_api_key_here
SENDGRID_FROM_EMAIL=noreply@achatnews.com
SENDGRID_FROM_NAME=AchatNews

# Configuration Resend (alternative moderne)
RESEND_API_KEY=your_resend_api_key_here
RESEND_FROM_EMAIL=noreply@achatnews.com

# Configuration SMTP direct (pour entreprises)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM_EMAIL=noreply@achatnews.com

# URL de l'API (pour les liens de tracking)
NEXT_PUBLIC_API_URL=http://localhost:3000

# Base de données MongoDB (optionnel, pour les analytics)
MONGODB_URI=mongodb://localhost:27017/achatnews
```

## Installation des Dépendances

```bash
npm install nodemailer
```

## Services d'Email Supportés

### 1. SendGrid (Recommandé)
- **Avantages** : Très fiable, excellent délivrabilité, analytics avancés
- **Configuration** : Créez un compte sur sendgrid.com et obtenez une API key
- **Variables** : `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`, `SENDGRID_FROM_NAME`

### 2. Resend
- **Avantages** : API moderne, simple à utiliser, bon débit
- **Configuration** : Créez un compte sur resend.com
- **Variables** : `RESEND_API_KEY`, `RESEND_FROM_EMAIL`

### 3. SMTP Direct
- **Avantages** : Contrôle total, pour entreprises avec serveur propre
- **Configuration** : Utilisez votre serveur SMTP ou Gmail/Outlook
- **Variables** : `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`

## Test de Configuration

1. **Démarrez le serveur** :
   ```bash
   npm run dev
   ```

2. **Allez dans une collection** :
   - Naviguez vers `/collections`
   - Sélectionnez une collection

3. **Testez l'envoi** :
   - Cliquez sur "Partager par email"
   - Saisissez votre email
   - Cliquez sur "Test d'envoi"

4. **Vérifiez les logs** :
   - Ouvrez la console du navigateur
   - Regardez les logs avec le préfixe `[EmailService]` et `[Email API]`

## Dépannage

### Erreur "Service d'email non configuré"
- Vérifiez que `EMAIL_SERVICE` est défini
- Vérifiez que les variables correspondantes sont configurées

### Erreur "API key not configured"
- Vérifiez que votre clé API est correcte
- Vérifiez que l'email d'expédition est autorisé

### Erreur "Timeout"
- Vérifiez votre connexion internet
- Vérifiez la configuration SMTP si applicable

### Emails non reçus
- Vérifiez le dossier spam
- Vérifiez que l'email d'expédition est valide
- Testez avec un email différent

## Sécurité

- **Ne commitez jamais** le fichier `.env.local`
- **Utilisez des clés API** avec les permissions minimales
- **Validez les emails** côté client et serveur
- **Limitez le nombre** de destinataires par envoi

## Performance

- **Limite recommandée** : 50 destinataires par envoi
- **Timeout configuré** : 10 secondes par service
- **Retry automatique** : Non implémenté (à ajouter si nécessaire)

## Analytics

Le module inclut :
- **Tracking des ouvertures** : Pixel invisible
- **Tracking des clics** : Liens trackés
- **Historique local** : Stocké dans localStorage
- **Statistiques détaillées** : Via API `/api/email/stats/[id]`

## Support

Pour toute question ou problème :
1. Vérifiez les logs dans la console
2. Testez avec différents services d'email
3. Vérifiez la configuration des variables d'environnement 