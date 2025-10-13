'use client';

import { getAllArticles } from './feedService';

/**
 * Génère un lien public pour un ensemble d'articles.
 * @param {object} shareContext - Contexte de partage (ex: { type: 'feed', id: 'feedId123', name: 'Mon Feed' })
 * @returns {string|null} - Le lien public ou null en cas d'erreur
 */
export function generatePublicLink(shareContext) {
  if (!shareContext || !shareContext.id || !shareContext.type) return null;

  // Générer un token unique pour ce contexte de partage
  const token = generateToken(shareContext.type, shareContext.id);

  // Construire l'URL avec le token
  const baseUrl = window.location.origin;
  const publicLink = `${baseUrl}/share/${token}`;

  // Stocker l'information de partage (peut être dans localStorage ou une future API)
  // Pour l'instant, on simule un stockage simple
  const sharedLinks = JSON.parse(localStorage.getItem('sharedLinks') || '{}');
  sharedLinks[token] = { ...shareContext, publicLink, createdAt: new Date().toISOString() };
  localStorage.setItem('sharedLinks', JSON.stringify(sharedLinks));

  console.log(`Lien public généré pour ${shareContext.type} '${shareContext.name || shareContext.id}': ${publicLink}`);
  return publicLink;
}

/**
 * Génère un token unique pour un contexte de partage
 * @param {string} type - Type de contexte (ex: 'feed', 'collection')
 * @param {string} id - L'ID du contexte
 * @returns {string} - Le token généré
 */
function generateToken(type, id) {
  // Combiner le type, l'ID avec un timestamp et une valeur aléatoire
  const timestamp = new Date().getTime();
  const random = Math.random().toString(36).substring(2, 10);
  // Format: type-id-timestamp-random
  const data = `${type}-${id}-${timestamp}-${random}`;

  // Encoder en base64 pour obtenir un token URL-friendly
  return btoa(data);
}

/**
 * Récupère le contexte de partage à partir d'un token public
 * @param {string} token - Le token public
 * @returns {object|null} - Le contexte de partage ou null si non trouvé/expiré
 */
export function getShareContextFromToken(token) {
  try {
    // Décoder le token pour une vérification initiale (optionnel, car on va chercher dans sharedLinks)
    // const decodedData = atob(token); // Peut être utilisé pour une validation rapide du format

    const sharedLinks = JSON.parse(localStorage.getItem('sharedLinks') || '{}');
    const shareContext = sharedLinks[token];

    if (shareContext) {
      // Optionnel: vérifier si le lien a expiré (ex: après 7 jours)
      // const createdAt = new Date(shareContext.createdAt);
      // const now = new Date();
      // if ((now - createdAt) > 7 * 24 * 60 * 60 * 1000) {
      //   console.log(`Lien partagé expiré pour token: ${token}`);
      //   delete sharedLinks[token]; // Nettoyer les liens expirés
      //   localStorage.setItem('sharedLinks', JSON.stringify(sharedLinks));
      //   return null;
      // }
      return shareContext;
    }
    return null;
  } catch (error) {
    console.error('Erreur lors de la récupération du contexte de partage depuis le token:', error);
    return null;
  }
}

/**
 * Récupère les articles pour un lien public basé sur le contexte de partage
 * @param {string} token - Le token public
 * @returns {Promise<Array>} - Les articles filtrés pour ce contexte
 */
export async function getArticlesForPublicLink(token) {
  try {
    // Récupérer le contexte de partage depuis le token
    const shareContext = getShareContextFromToken(token);
    if (!shareContext) return [];

    const allArticles = await getAllArticles(); // Utilise la fonction importée

    // Filtrer les articles en fonction du type de contexte
    if (shareContext.type === 'feed') {
      return allArticles.filter(article => article.feedId === shareContext.id);
    } else if (shareContext.type === 'collection') {
      // Logique pour filtrer par collection (si implémenté)
      // Pour l'instant, on retourne un tableau vide ou tous les articles si pas de logique spécifique
      console.warn('Filtrage par collection non implémenté pour les liens publics, retourne tous les articles.');
      return allArticles; // Ou [] si on ne veut rien retourner par défaut
    } else if (shareContext.type === 'search') {
      // Logique pour une recherche sauvegardée (si implémenté)
      const query = shareContext.query.toLowerCase();
      return allArticles.filter(article => 
        article.title.toLowerCase().includes(query) || 
        (article.content && article.content.toLowerCase().includes(query))
      );
    }
    // Autres types de contexte peuvent être ajoutés ici

    return []; // Retourner un tableau vide si le type de contexte n'est pas géré
  } catch (error) {
    console.error('Erreur lors de la récupération des articles pour le lien public:', error);
    return [];
  }
}

/**
 * Prépare le contenu HTML pour un digest.
 * @param {object} context - Contexte pour le digest (ex: { id: 'feedId123', name: 'Mon Feed X', type: 'feed' })
 * @param {Array} articles - Les articles à inclure dans le digest
 * @returns {string} - Le contenu HTML du digest
 */
export function prepareDigestContent(context, articles) {
  if (!context || !articles || articles.length === 0) {
    return '<p>Aucun article trouvé pour cette période pour ce contexte.</p>';
  }

  const sortedArticles = [...articles].sort((a, b) =>
    new Date(b.pubDate) - new Date(a.pubDate)
  );
  const digestArticles = sortedArticles.slice(0, 50); // Augmentation à 50 articles pour le digest

  let html = `
    <h1>Digest hebdomadaire - ${context.name || 'Votre Sélection'}</h1>
    <p>Voici les ${digestArticles.length} articles les plus récents pour votre sélection "${context.name || 'Générale'}".</p>
    <hr />
  `;

  digestArticles.forEach(article => {
    const pubDate = new Date(article.pubDate).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    html += `
      <div style="margin-bottom: 20px;">
        <h2><a href="${article.link}" target="_blank">${article.title}</a></h2>
        <p><small>Source: ${article.sourceName} - Publié le ${pubDate}</small></p>
        ${article.image ? `<img src="${article.image}" alt="${article.title}" style="max-width: 100%; height: auto; margin-bottom: 10px;" />` : ''}
        <p>${article.content ? article.content.substring(0, 200) : ''}${article.content && article.content.length > 200 ? '...' : ''}</p>
        <p><a href="${article.link}" target="_blank">Lire l'article complet</a></p>
      </div>
      <hr />
    `;
  });

  // Ajouter un lien public si disponible pour ce contexte
  const sharedLinks = JSON.parse(localStorage.getItem('sharedLinks') || '{}');
  const token = Object.keys(sharedLinks).find(t => sharedLinks[t].id === context.id && sharedLinks[t].type === context.type);
  if (token && sharedLinks[token] && sharedLinks[token].publicLink) {
    html += `
      <p>
        <a href="${sharedLinks[token].publicLink}" target="_blank">Voir tous les articles de cette sélection</a>
      </p>
    `;
  }

  return html;
}

/**
 * Envoie un digest par email.
 * @param {string} email - L'adresse email du destinataire
 * @param {object} context - Contexte pour l'email (ex: { id: feedId, name: 'Feed X', type: 'feed' })
 * @returns {Promise<boolean>} - true si l'envoi a réussi, false sinon
 */
export async function sendDigestEmail(email, context) {
  try {
    const allArticles = await getArticlesFromCache();
    // Le filtrage des articles devra être basé sur le contexte (ex: feedId)
    // Filtrer les articles en fonction du contexte
    let relevantArticles = [];
    if (context.type === 'feed') {
      relevantArticles = allArticles.filter(a => a.feedId === context.id);
    } else if (context.type === 'collection') {
      // Simuler la récupération des IDs d'articles d'une collection
      const collections = JSON.parse(localStorage.getItem('collections') || '[]');
      const collection = collections.find(c => c.id === context.id);
      if (collection && collection.articleIds) {
        relevantArticles = allArticles.filter(a => collection.articleIds.includes(a.id));
      }
    } else {
      // Par défaut, ou pour d'autres types, prendre les plus récents
      relevantArticles = allArticles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
    }
    // Retourner tous les articles sans limitation
    
    const digestContent = prepareDigestContent(context, relevantArticles);
    
    const emailServiceUrl = process.env.NEXT_PUBLIC_EMAIL_SERVICE_URL || 'https://api.emailjs.com/api/v1.0/email/send';
    const emailServiceId = process.env.NEXT_PUBLIC_EMAIL_SERVICE_ID || 'service_default';
    const emailTemplateId = process.env.NEXT_PUBLIC_EMAIL_TEMPLATE_ID || 'template_default';
    const emailUserId = process.env.NEXT_PUBLIC_EMAIL_USER_ID || 'user_default';
    
    const data = {
      service_id: emailServiceId,
      template_id: emailTemplateId,
      user_id: emailUserId,
      template_params: {
        to_email: email,
        from_name: 'AchatNews',
        subject: `Digest hebdomadaire - ${context.name || 'Votre Veille'}`,
        message: digestContent,
        context_name: context.name || 'N/A'
      }
    };
    
    const response = await fetch(emailServiceUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    
    if (response.ok) {
      console.log(`Digest envoyé à ${email} pour le contexte "${context.name || 'N/A'}"`);
      return true;
    } else {
      console.error('Erreur lors de l\'envoi de l\'email:', response.statusText);
      return false;
    }
  } catch (error) {
    console.error('Erreur lors de l\'envoi du digest:', error);
    return false;
  }
}

/**
 * Planifie l'envoi d'un digest hebdomadaire (fonctionnalité à revoir sans catégories)
 * @param {string} email - L'adresse email du destinataire
 * @param {object} context - Contexte pour l'email (ex: { id: feedId, name: 'Feed X' })
 * @param {number} dayOfWeek - Le jour de la semaine (0 pour Dimanche, 1 pour Lundi, etc.)
 */
export function scheduleWeeklyDigest(email, context, dayOfWeek = 1) {
  // Calculer le temps jusqu'au prochain envoi
  const now = new Date();
  const targetDay = dayOfWeek; // 1 = lundi (par défaut)
  const daysUntilTarget = (targetDay + 7 - now.getDay()) % 7;
  
  // Définir l'heure d'envoi (9h du matin)
  const targetDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilTarget,
    9, 0, 0
  );
  
  // Si la date cible est dans le passé (aujourd'hui mais après 9h), ajouter 7 jours
  if (targetDate <= now) {
    targetDate.setDate(targetDate.getDate() + 7);
  }
  
  // Calculer le délai en millisecondes
  const timeUntilTarget = targetDate - now;
  
  console.log(`Planification du digest hebdomadaire pour ${email}, contexte "${context.name || 'N/A'}" le ${days[dayOfWeek]} à ${targetTime.toLocaleTimeString()}`);
  const timeoutId = setTimeout(() => {
    // Envoyer le digest
    sendDigestEmail(email, context);
    
    // Reprogrammer pour la semaine suivante
    scheduleWeeklyDigest(email, context, dayOfWeek);
  }, timeUntilTarget);
  
  return timeoutId;
}

/**
 * Annule l'envoi programmé d'un digest hebdomadaire
 * @param {number} timeoutId - ID du timeout à annuler
 */
export function cancelWeeklyDigest(timeoutId) {
  if (timeoutId) {
    clearTimeout(timeoutId);
  }
}