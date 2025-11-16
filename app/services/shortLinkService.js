'use client';

/**
 * Service pour créer et gérer les liens courts
 */
export class ShortLinkService {
  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
  }

  /**
   * Crée un lien court pour une URL donnée
   * @param {string} originalUrl - L'URL originale à raccourcir
   * @returns {Promise<{shortUrl: string, originalUrl: string}>}
   */
  async createShortLink(originalUrl) {
    try {
      const response = await fetch('/api/shorten', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: originalUrl }),
      });

      if (!response.ok) {
        throw new Error('Failed to create short link');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating short link:', error);
      throw error;
    }
  }

  /**
   * Copie un lien court dans le presse-papiers
   * @param {string} url - L'URL à copier
   * @returns {Promise<boolean>} - True si la copie a réussi
   */
  async copyToClipboard(url) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        return true;
      } else {
        // Fallback pour les navigateurs plus anciens
        const textArea = document.createElement('textarea');
        textArea.value = url;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        return successful;
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      return false;
    }
  }

  /**
   * Crée un lien court et le copie dans le presse-papiers
   * @param {string} originalUrl - L'URL originale
   * @returns {Promise<{success: boolean, shortUrl?: string, error?: string}>}
   */
  async createAndCopyShortLink(originalUrl) {
    try {
      const { shortUrl } = await this.createShortLink(originalUrl);
      const copied = await this.copyToClipboard(shortUrl);
      
      if (copied) {
        return { success: true, shortUrl };
      } else {
        return { success: false, error: 'Failed to copy to clipboard' };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

// Instance singleton
export const shortLinkService = new ShortLinkService();









