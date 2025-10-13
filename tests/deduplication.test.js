// Tests unitaires pour la déduplication des articles
// Utilise Jest comme framework de test

const crypto = require('crypto');

// Fonctions de déduplication à tester
function generateDeduplicationHash(article) {
  if (!article.url && !article.title) {
    throw new Error('Article doit avoir au moins une URL ou un titre');
  }
  
  // Utiliser l'URL comme identifiant principal, sinon le titre normalisé
  const identifier = article.url || normalizeTitle(article.title);
  return crypto.createHash('sha256').update(identifier).digest('hex');
}

function normalizeTitle(title) {
  if (!title) return '';
  
  return title
    .toLowerCase()
    .trim()
    // Supprimer la ponctuation
    .replace(/[^\w\s]/g, ' ')
    // Normaliser les espaces
    .replace(/\s+/g, ' ')
    // Supprimer les mots vides courants
    .replace(/\b(le|la|les|un|une|des|de|du|et|ou|à|dans|sur|pour|avec|par|sans)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function checkSimilarity(title1, title2, threshold = 0.8) {
  if (!title1 || !title2) return false;
  
  const normalized1 = normalizeTitle(title1);
  const normalized2 = normalizeTitle(title2);
  
  // Calcul de similarité basé sur les mots communs
  const words1 = normalized1.split(' ').filter(w => w.length > 2);
  const words2 = normalized2.split(' ').filter(w => w.length > 2);
  
  if (words1.length === 0 || words2.length === 0) return false;
  
  const commonWords = words1.filter(word => words2.includes(word));
  const similarity = (2 * commonWords.length) / (words1.length + words2.length);
  
  return similarity >= threshold;
}

function deduplicateArticles(articles, windowDays = 30) {
  const now = new Date();
  const windowMs = windowDays * 24 * 60 * 60 * 1000;
  const cutoffDate = new Date(now.getTime() - windowMs);
  
  const seenHashes = new Set();
  const seenTitles = [];
  const deduplicated = [];
  
  // Trier par date (plus récent en premier)
  const sortedArticles = articles.sort((a, b) => 
    new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt)
  );
  
  for (const article of sortedArticles) {
    const articleDate = new Date(article.publishedAt || article.createdAt);
    
    // Ignorer les articles trop anciens
    if (articleDate < cutoffDate) {
      continue;
    }
    
    try {
      // Vérification par hash (URL ou titre normalisé)
      const hash = generateDeduplicationHash(article);
      if (seenHashes.has(hash)) {
        continue;
      }
      
      // Vérification par similarité de titre
      const isSimilar = seenTitles.some(seenTitle => 
        checkSimilarity(article.title, seenTitle)
      );
      
      if (isSimilar) {
        continue;
      }
      
      // Article unique, l'ajouter
      seenHashes.add(hash);
      if (article.title) {
        seenTitles.push(article.title);
      }
      deduplicated.push({
        ...article,
        deduplicationHash: hash
      });
      
    } catch (error) {
      console.warn('Erreur lors de la déduplication:', error.message, article);
      // En cas d'erreur, inclure l'article pour éviter la perte de données
      deduplicated.push(article);
    }
  }
  
  return deduplicated;
}

// Export des fonctions pour les tests
module.exports = {
  generateDeduplicationHash,
  normalizeTitle,
  checkSimilarity,
  deduplicateArticles
};

// Tests
describe('Déduplication des articles', () => {
  describe('normalizeTitle', () => {
    test('devrait normaliser un titre basique', () => {
      const result = normalizeTitle('Apple annonce de nouveaux produits');
      expect(result).toBe('apple annonce nouveaux produits');
    });

    test('devrait supprimer la ponctuation', () => {
      const result = normalizeTitle('Apple: nouveaux iPhone, iPad et MacBook!');
      expect(result).toBe('apple nouveaux iphone ipad macbook');
    });

    test('devrait supprimer les mots vides', () => {
      const result = normalizeTitle('Le nouveau produit de la société Apple');
      expect(result).toBe('nouveau produit société apple');
    });

    test('devrait gérer les espaces multiples', () => {
      const result = normalizeTitle('Apple    annonce     nouveaux    produits');
      expect(result).toBe('apple annonce nouveaux produits');
    });

    test('devrait gérer les chaînes vides', () => {
      expect(normalizeTitle('')).toBe('');
      expect(normalizeTitle('   ')).toBe('');
    });
  });

  describe('generateDeduplicationHash', () => {
    test('devrait générer un hash basé sur l\'URL', () => {
      const article = {
        url: 'https://example.com/article1',
        title: 'Titre de l\'article'
      };
      
      const hash = generateDeduplicationHash(article);
      expect(hash).toHaveLength(64); // SHA256 = 64 caractères hex
      expect(typeof hash).toBe('string');
    });

    test('devrait générer un hash basé sur le titre si pas d\'URL', () => {
      const article = {
        title: 'Apple annonce de nouveaux produits'
      };
      
      const hash = generateDeduplicationHash(article);
      expect(hash).toHaveLength(64);
    });

    test('devrait générer le même hash pour le même contenu', () => {
      const article1 = { url: 'https://example.com/test' };
      const article2 = { url: 'https://example.com/test' };
      
      const hash1 = generateDeduplicationHash(article1);
      const hash2 = generateDeduplicationHash(article2);
      
      expect(hash1).toBe(hash2);
    });

    test('devrait lever une erreur si ni URL ni titre', () => {
      const article = { content: 'Contenu sans titre ni URL' };
      expect(() => generateDeduplicationHash(article)).toThrow();
    });
  });

  describe('checkSimilarity', () => {
    test('devrait détecter des titres identiques', () => {
      const title1 = 'Apple annonce de nouveaux produits';
      const title2 = 'Apple annonce de nouveaux produits';
      
      expect(checkSimilarity(title1, title2)).toBe(true);
    });

    test('devrait détecter des titres très similaires', () => {
      const title1 = 'Apple annonce de nouveaux iPhone et iPad';
      const title2 = 'Apple annonce nouveaux iPhone et iPad';
      
      expect(checkSimilarity(title1, title2)).toBe(true);
    });

    test('devrait rejeter des titres différents', () => {
      const title1 = 'Apple annonce de nouveaux produits';
      const title2 = 'Microsoft lance Windows 11';
      
      expect(checkSimilarity(title1, title2)).toBe(false);
    });

    test('devrait gérer les variations de ponctuation', () => {
      const title1 = 'Apple: nouveaux produits!';
      const title2 = 'Apple nouveaux produits';
      
      expect(checkSimilarity(title1, title2)).toBe(true);
    });

    test('devrait utiliser le seuil personnalisé', () => {
      const title1 = 'Apple nouveaux produits innovation';
      const title2 = 'Apple nouveaux services';
      
      expect(checkSimilarity(title1, title2, 0.9)).toBe(false);
      expect(checkSimilarity(title1, title2, 0.4)).toBe(true);
    });
  });

  describe('deduplicateArticles', () => {
    const baseDate = new Date('2024-01-15T10:00:00Z');
    
    const createArticle = (id, title, url, daysAgo = 0) => ({
      id,
      title,
      url,
      publishedAt: new Date(baseDate.getTime() - daysAgo * 24 * 60 * 60 * 1000).toISOString(),
      content: `Contenu de l'article ${id}`
    });

    test('devrait supprimer les doublons par URL', () => {
      const articles = [
        createArticle(1, 'Article 1', 'https://example.com/article1'),
        createArticle(2, 'Article 1 bis', 'https://example.com/article1'), // Même URL
        createArticle(3, 'Article 2', 'https://example.com/article2')
      ];
      
      const result = deduplicateArticles(articles);
      expect(result).toHaveLength(2);
      expect(result.map(a => a.id)).toEqual([1, 3]);
    });

    test('devrait supprimer les doublons par similarité de titre', () => {
      const articles = [
        createArticle(1, 'Apple annonce de nouveaux produits', 'https://site1.com/1'),
        createArticle(2, 'Apple annonce nouveaux produits', 'https://site2.com/2'), // Titre similaire
        createArticle(3, 'Microsoft lance Windows 11', 'https://site3.com/3')
      ];
      
      const result = deduplicateArticles(articles);
      expect(result).toHaveLength(2);
      expect(result.map(a => a.id)).toEqual([1, 3]);
    });

    test('devrait respecter la fenêtre temporelle', () => {
      const articles = [
        createArticle(1, 'Article récent', 'https://example.com/1', 5),   // 5 jours
        createArticle(2, 'Article ancien', 'https://example.com/2', 35),  // 35 jours
        createArticle(3, 'Article très récent', 'https://example.com/3', 1) // 1 jour
      ];
      
      const result = deduplicateArticles(articles, 30); // Fenêtre de 30 jours
      expect(result).toHaveLength(2);
      expect(result.map(a => a.id)).toEqual([3, 1]); // Triés par date décroissante
    });

    test('devrait préserver l\'ordre chronologique (plus récent en premier)', () => {
      const articles = [
        createArticle(1, 'Article 1', 'https://example.com/1', 10),
        createArticle(2, 'Article 2', 'https://example.com/2', 5),
        createArticle(3, 'Article 3', 'https://example.com/3', 1)
      ];
      
      const result = deduplicateArticles(articles);
      expect(result.map(a => a.id)).toEqual([3, 2, 1]);
    });

    test('devrait ajouter le hash de déduplication', () => {
      const articles = [
        createArticle(1, 'Article test', 'https://example.com/1')
      ];
      
      const result = deduplicateArticles(articles);
      expect(result[0]).toHaveProperty('deduplicationHash');
      expect(result[0].deduplicationHash).toHaveLength(64);
    });

    test('devrait gérer les articles sans URL', () => {
      const articles = [
        { id: 1, title: 'Article sans URL 1', publishedAt: baseDate.toISOString() },
        { id: 2, title: 'Article sans URL 1', publishedAt: baseDate.toISOString() }, // Même titre
        { id: 3, title: 'Article sans URL 2', publishedAt: baseDate.toISOString() }
      ];
      
      const result = deduplicateArticles(articles);
      expect(result).toHaveLength(2);
      expect(result.map(a => a.id)).toEqual([1, 3]);
    });

    test('devrait gérer les erreurs gracieusement', () => {
      const articles = [
        createArticle(1, 'Article valide', 'https://example.com/1'),
        { id: 2, content: 'Article sans titre ni URL', publishedAt: baseDate.toISOString() },
        createArticle(3, 'Autre article valide', 'https://example.com/3')
      ];
      
      const result = deduplicateArticles(articles);
      expect(result).toHaveLength(3); // L'article invalide est conservé
    });
  });

  describe('Cas d\'usage réels', () => {
    test('déduplication d\'articles de presse similaires', () => {
      const articles = [
        {
          id: 1,
          title: 'Apple présente ses nouveaux iPhone 15',
          url: 'https://techcrunch.com/apple-iphone-15',
          publishedAt: '2024-01-15T10:00:00Z'
        },
        {
          id: 2,
          title: 'Apple dévoile les iPhone 15 avec USB-C',
          url: 'https://theverge.com/apple-iphone-15-usbc',
          publishedAt: '2024-01-15T11:00:00Z'
        },
        {
          id: 3,
          title: 'Nouveaux iPhone 15 d\'Apple: toutes les nouveautés',
          url: 'https://lemonde.fr/apple-iphone-15-nouveautes',
          publishedAt: '2024-01-15T12:00:00Z'
        },
        {
          id: 4,
          title: 'Microsoft annonce des mises à jour pour Teams',
          url: 'https://microsoft.com/teams-updates',
          publishedAt: '2024-01-15T13:00:00Z'
        }
      ];
      
      const result = deduplicateArticles(articles);
      
      // Devrait garder seulement le plus récent des articles iPhone et l'article Microsoft
      expect(result).toHaveLength(2);
      expect(result.find(a => a.id === 4)).toBeDefined(); // Article Microsoft conservé
      expect(result.find(a => a.title.includes('iPhone'))).toBeDefined(); // Un article iPhone conservé
    });

    test('gestion des articles avec URLs identiques mais titres différents', () => {
      const articles = [
        {
          id: 1,
          title: 'Titre original',
          url: 'https://example.com/article',
          publishedAt: '2024-01-15T10:00:00Z'
        },
        {
          id: 2,
          title: 'Titre mis à jour',
          url: 'https://example.com/article', // Même URL
          publishedAt: '2024-01-15T11:00:00Z'
        }
      ];
      
      const result = deduplicateArticles(articles);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(2); // Le plus récent est conservé
    });
  });
});