# Configuration de la Clé API Hugging Face

## Où ajouter la clé API ?

La clé API Hugging Face doit être configurée dans les **paramètres utilisateur** de l'application AchatNews.

### Étapes de configuration :

1. **Lancez l'application** :
   ```bash
   npm run dev
   ```

2. **Accédez au dashboard** : `http://localhost:3000/dashboard`

3. **Ouvrez les paramètres** :
   - Cliquez sur l'icône ⚙️ (engrenage) dans l'en-tête du dashboard
   - Ou utilisez le bouton "Paramètres" dans l'interface

4. **Naviguez vers l'onglet "Résumé IA"** :
   - Dans la modal des paramètres, cliquez sur l'onglet "Résumé IA"

5. **Ajoutez votre clé API** :
   - Trouvez le champ "Clé API Hugging Face"
   - Collez votre clé API (format : `hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`)
   - Cliquez sur "Sauvegarder"

## Comment obtenir une clé API Hugging Face ?

1. **Créez un compte** sur [huggingface.co](https://huggingface.co)

2. **Accédez aux paramètres de tokens** :
   - Allez sur [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)

3. **Créez un nouveau token** :
   - Cliquez sur "New token"
   - Donnez un nom à votre token (ex: "AchatNews")
   - Sélectionnez le type "Read" (suffisant pour les résumés)
   - Cliquez sur "Generate a token"

4. **Copiez votre clé** :
   - Copiez la clé générée (commence par `hf_`)
   - ⚠️ **Important** : Sauvegardez cette clé car elle ne sera plus affichée

## Utilisation

- **Optionnelle** : La clé API est optionnelle. Sans clé, l'application utilise l'API publique de Hugging Face (limitée)
- **Avec clé** : Quotas plus élevés et performances améliorées
- **Sécurité** : La clé est stockée localement dans votre navigateur (localStorage)
- **Validation** : L'application valide automatiquement la clé lors de la sauvegarde

## Fonctionnalités de résumé IA

Une fois la clé configurée, vous pouvez :

1. **Générer des résumés** :
   - Cliquez sur un article dans le dashboard
   - Cliquez sur le bouton "Résumé" dans la modal
   - Le résumé est généré automatiquement

2. **Personnaliser les résumés** :
   - Longueur : Court, Moyen, Long
   - Langue : Français, Anglais, Espagnol, Allemand
   - Options : Points clés, expansion automatique

3. **Gestion des quotas** :
   - Quotas quotidiens et mensuels
   - Notifications automatiques
   - Suivi de l'utilisation

## Dépannage

### Erreur "Clé API invalide"
- Vérifiez que la clé commence par `hf_`
- Assurez-vous que le token n'a pas expiré
- Vérifiez les permissions du token sur Hugging Face

### Erreur "Quota dépassé"
- Attendez la réinitialisation quotidienne/mensuelle
- Ou contactez l'administrateur pour augmenter vos quotas

### Résumé non généré
- Vérifiez votre connexion internet
- Assurez-vous que l'article contient suffisamment de texte
- Vérifiez les logs de la console pour plus de détails

## Support

Pour toute question ou problème :
- Consultez les logs de la console du navigateur
- Vérifiez les paramètres dans l'onglet "Résumé IA"
- Contactez l'équipe de développement