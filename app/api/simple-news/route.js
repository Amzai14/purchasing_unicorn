// app/api/simple-news/route.js

import { NextResponse } from 'next/server';
import { ingestGoogleNews } from '../../services/googleNewsService';
import { readRSSFeed, filterArticles } from '../../services/simpleNewsService';

/**
 * Endpoint API pour le service d'actualités ultra-simplifié
 * Support des filtres avancés Google News
 */

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  let query = searchParams.get('query'); // Requête construite côté client
  const keyword = searchParams.get('keyword'); // Alias temporaire pour compatibilité
  const rssUrl = searchParams.get('rssUrl');

  // Priorité à 'query', fallback sur 'keyword' si 'query' n'est pas fourni ou est vide
  if (!query && keyword) {
    query = keyword;
  }

  const exclude = searchParams.get('exclude');
  const operator = searchParams.get('operator') || 'OR';
  const preview = searchParams.get('preview') === 'true';
  
  // Paramètres pour filtrage côté serveur après récupération RSS
  const dateFilter = searchParams.get('dateFilter');
  const startsWith = searchParams.get('startsWith');
  const familleAchat = searchParams.get('familleAchat');
  const language = searchParams.get('language') || 'fr';
  const country = searchParams.get('country') || 'FR';

  // Logging détaillé
  console.debug('[simple-news] Requête reçue:', { query, keyword, rssUrl, exclude, operator, preview, dateFilter, startsWith, familleAchat, language, country });

  const excludeKeywords = exclude ? exclude.split(',').map(kw => kw.trim()) : [];

  let articles = [];

  try {
    // Validation du mot-clé (query/keyword) ou rssUrl
    if (!query && !rssUrl) { // Si ni query/keyword ni rssUrl n'est fourni
      console.log('[simple-news] Validation failed: No query/keyword or rssUrl provided');
      return NextResponse.json({ 
        error: 'Paramètre query (ou keyword) ou rssUrl requis.',
        details: 'Veuillez fournir soit un mot-clé de recherche, soit une URL RSS pour prévisualiser les résultats.'
      }, { status: 400 });
    }
    // Si query est fourni, il ne doit pas être vide. rssUrl peut être vide si query est fourni.
    if (query !== null && query.trim() === "" && rssUrl === null) { // query est fourni mais vide, et pas de rssUrl
        console.log('[simple-news] Validation failed: Empty query without rssUrl');
        return NextResponse.json({ 
            error: 'Le paramètre query (ou keyword) ne peut pas être vide si rssUrl n\'est pas fourni.',
            details: 'Veuillez saisir au moins un critère de recherche (mot-clé, phrase exacte, site web, etc.)'
        }, { status: 400 });
    }

    // Si rssUrl est fourni, il ne doit pas être vide. query/keyword peut être vide si rssUrl est fourni.
    if (rssUrl !== null && rssUrl.trim() === "" && query === null) { // rssUrl est fourni mais vide, et pas de query/keyword
        console.log('[simple-news] Validation failed: Empty rssUrl without query');
        return NextResponse.json({ 
            error: 'Le paramètre rssUrl ne peut pas être vide si query (ou keyword) n\'est pas fourni.',
            details: 'Veuillez fournir une URL RSS valide ou des critères de recherche.'
        }, { status: 400 });
    }
      
      // Site web spécifique
    // Récupérer les articles depuis Google News RSS ou flux RSS direct
    if (query) {
      // Utiliser le service Google News avec la requête construite côté client
      const options = { 
        language, 
        country,
        operator,
        dateFilter
      };
      
      // Récupérer de vrais articles Google News
      articles = await ingestGoogleNews(query, options);
      
      // Si aucun article trouvé, essayer avec des variantes de la requête
      if (articles.length === 0) {
        console.log(`[simple-news] Aucun article trouvé pour "${query}", essai avec variantes`);
        
        // Essayer avec des variantes de la requête
        const queryVariants = [
          query.replace(/"/g, ''), // Sans guillemets
          query.split(' ').slice(0, 2).join(' '), // Premiers mots seulement
          query.replace(/site:/g, ''), // Sans site:
          query.replace(/-\w+/g, '') // Sans exclusions
        ];
        
        for (const variant of queryVariants) {
          if (variant !== query && variant.trim()) {
            console.log(`[simple-news] Essai avec variante: "${variant}"`);
            const variantArticles = await ingestGoogleNews(variant, options);
            if (variantArticles.length > 0) {
              articles = variantArticles;
              console.log(`[simple-news] ${articles.length} articles trouvés avec la variante "${variant}"`);
              break;
            }
          }
        }
      }
      
    } else if (rssUrl) {
      articles = await readRSSFeed(rssUrl);
    }

    // Filtrage côté serveur après récupération RSS
    let filteredArticles = articles;
    
    // 1. Filtrage par exclusion de mots-clés génériques
    if (excludeKeywords.length > 0) {
      filteredArticles = filterArticles(filteredArticles, [], excludeKeywords);
    }
    
    // 2. Filtrage par date (si Google RSS n'a pas bien géré)
    if (dateFilter) {
      const now = new Date();
      let cutoffDate;
      
      switch (dateFilter) {
        case '1d':
          cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '1w':
          cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '1m':
          cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case '3m':
          cutoffDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
          break;
        case '1y':
          cutoffDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          break;
      }
      
      if (cutoffDate) {
        filteredArticles = filteredArticles.filter(article => {
          const articleDate = new Date(article.pubDate || article.date);
          return articleDate >= cutoffDate;
        });
      }
    }
    
    // 3. Filtrage "startsWith" sur les titres
    if (startsWith?.trim()) {
      const startsWithLower = startsWith.trim().toLowerCase();
      filteredArticles = filteredArticles.filter(article => 
        article.title?.toLowerCase().startsWith(startsWithLower)
      );
    }

    // Ajouter les métadonnées de recherche
    const response = {
      articles: filteredArticles,
      metadata: {
        query,
        familleAchat,
        filters: {
          dateFilter,
          startsWith,
          excludeKeywords
        },
        count: filteredArticles.length,
        language,
        country
      }
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Erreur API simple-news:', error);
    // Logguer le statut et le corps de la réponse en cas d'erreur externe
    if (error.response) {
      const errorBody = await error.response.text();
      console.error(`[simple-news] Erreur externe: Status ${error.response.status}, Body: ${errorBody}`);
    }
    
    // Gestion d'erreurs plus spécifique
    let errorMessage = 'Erreur serveur lors de la récupération des actualités';
    let details = '';
    
    if (error.message?.includes('fetch failed') || error.message?.includes('ENOTFOUND')) {
      errorMessage = 'Erreur de connexion réseau';
      details = 'Impossible de se connecter au service d\'actualités. Veuillez réessayer.';
    } else if (error.message?.includes('timeout')) {
      errorMessage = 'Délai d\'attente dépassé';
      details = 'Le service met trop de temps à répondre. Veuillez réessayer avec des critères plus spécifiques.';
    } else if (error.message?.includes('RSS')) {
      errorMessage = 'Erreur lors de la lecture du flux RSS';
      details = 'Vérifiez que l\'URL RSS est valide et accessible.';
    }
    
    return NextResponse.json({ 
      error: errorMessage, 
      details: details || error.message || 'Une erreur inattendue s\'est produite'
    }, { status: 500 });
  }
}