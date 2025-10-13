/**
 * Service de résumé automatique utilisant l'API Hugging Face
 * Modèle: facebook/bart-large-cnn
 */

const HF_API_URL = 'https://api-inference.huggingface.co/models/facebook/bart-large-cnn';
const MAX_TEXT_LENGTH = 2000;
const REQUEST_TIMEOUT = 30000; // 30 secondes

/**
 * Tronque le texte à la dernière phrase complète avant la limite
 * @param {string} text - Texte à tronquer
 * @param {number} maxLength - Longueur maximale
 * @returns {string} Texte tronqué
 */
function truncateToLastSentence(text, maxLength = MAX_TEXT_LENGTH) {
  if (text.length <= maxLength) {
    return text;
  }

  // Tronquer à la limite
  let truncated = text.substring(0, maxLength);
  
  // Chercher la dernière phrase complète
  const sentenceEnders = ['.', '!', '?'];
  let lastSentenceEnd = -1;
  
  for (const ender of sentenceEnders) {
    const pos = truncated.lastIndexOf(ender);
    if (pos > lastSentenceEnd) {
      lastSentenceEnd = pos;
    }
  }
  
  // Si on trouve une fin de phrase, tronquer là
  if (lastSentenceEnd > 0) {
    return truncated.substring(0, lastSentenceEnd + 1);
  }
  
  // Sinon, tronquer au dernier espace
  const lastSpace = truncated.lastIndexOf(' ');
  if (lastSpace > 0) {
    return truncated.substring(0, lastSpace);
  }
  
  return truncated;
}

/**
 * Nettoie le texte en supprimant les balises HTML et les caractères indésirables
 * @param {string} text - Texte à nettoyer
 * @returns {string} Texte nettoyé
 */
function cleanText(text) {
  if (!text) return '';
  
  // Supprimer les balises HTML
  let cleaned = text.replace(/<[^>]*>/g, ' ');
  
  // Décoder les entités HTML courantes
  cleaned = cleaned
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
  
  // Normaliser les espaces
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  
  return cleaned;
}

/**
 * Appelle l'API Hugging Face pour générer un résumé
 * @param {string} text - Texte à résumer
 * @param {string} apiKey - Clé API Hugging Face (optionnelle)
 * @returns {Promise<string>} Résumé généré
 */
export async function summarizeText(text, apiKey = null) {
  try {
    // Nettoyer et valider le texte
    const cleanedText = cleanText(text);
    
    if (!cleanedText || cleanedText.length < 50) {
      throw new Error('Le texte est trop court pour être résumé (minimum 50 caractères)');
    }
    
    // Tronquer si nécessaire
    const processedText = truncateToLastSentence(cleanedText);
    
    // Préparer les headers
    const headers = {
      'Content-Type': 'application/json',
    };
    
    // Ajouter la clé API si fournie
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }
    
    // Préparer la requête
    const requestBody = {
      inputs: processedText,
      parameters: {
        max_length: 150,
        min_length: 30,
        do_sample: false
      }
    };
    
    // Créer un controller pour le timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    
    try {
      // Appeler l'API Hugging Face
      const response = await fetch(HF_API_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Erreur API Hugging Face:', response.status, errorText);
        
        if (response.status === 401) {
          throw new Error('Clé API Hugging Face invalide ou manquante');
        } else if (response.status === 429) {
          throw new Error('Quota API dépassé. Veuillez réessayer plus tard.');
        } else if (response.status === 503) {
          throw new Error('Le modèle est en cours de chargement. Veuillez réessayer dans quelques instants.');
        } else {
          throw new Error(`Erreur API: ${response.status} - ${errorText}`);
        }
      }
      
      const result = await response.json();
      
      // Vérifier le format de la réponse
      if (!Array.isArray(result) || !result[0] || !result[0].summary_text) {
        console.error('Format de réponse inattendu:', result);
        throw new Error('Format de réponse inattendu de l\'API');
      }
      
      const summary = result[0].summary_text.trim();
      
      if (!summary) {
        throw new Error('Le résumé généré est vide');
      }
      
      return summary;
      
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Timeout: La génération du résumé a pris trop de temps');
      }
      
      throw error;
    }
    
  } catch (error) {
    console.error('Erreur lors de la génération du résumé:', error);
    throw error;
  }
}

/**
 * Valide si une clé API Hugging Face est valide
 * @param {string} apiKey - Clé API à valider
 * @returns {Promise<boolean>} True si la clé est valide
 */
export async function validateApiKey(apiKey) {
  if (!apiKey) return false;
  
  try {
    const response = await fetch('https://huggingface.co/api/whoami', {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    
    return response.ok;
  } catch (error) {
    console.error('Erreur lors de la validation de la clé API:', error);
    return false;
  }
}

export default {
  summarizeText,
  validateApiKey
};