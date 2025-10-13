import { NextResponse } from 'next/server';
import { summarizeText } from '../../services/summarizerService.js';
import { checkSummaryQuota, useSummaryQuota } from '../../services/userService.js';

/**
 * API Route pour générer des résumés d'articles
 * POST /api/summarize
 * Body: { content: string, apiKey?: string, articleId?: string }
 * Response: { summary: string, quotaInfo?: object } | { error: string }
 */
export async function POST(request) {
  try {
    // Vérifier le Content-Type
    const contentType = request.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      return NextResponse.json(
        { error: 'Content-Type doit être application/json' },
        { status: 400 }
      );
    }

    // Parser le body
    let body;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json(
        { error: 'Corps de requête JSON invalide' },
        { status: 400 }
      );
    }

    // Valider les paramètres
    const { content, apiKey, articleId } = body;
    
    if (!content) {
      return NextResponse.json(
        { error: 'Le paramètre "content" est requis' },
        { status: 400 }
      );
    }

    if (typeof content !== 'string') {
      return NextResponse.json(
        { error: 'Le paramètre "content" doit être une chaîne de caractères' },
        { status: 400 }
      );
    }

    if (content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Le contenu ne peut pas être vide' },
        { status: 400 }
      );
    }



    // Générer le résumé
    try {
      const result = await summarizeText(content, apiKey);
      
      if (result.error) {
        // Gérer les différents types d'erreurs
        switch (result.error) {
          case 'API_KEY_INVALID':
            return NextResponse.json(
              { error: 'Clé API Hugging Face invalide' },
              { status: 401 }
            );
          case 'QUOTA_EXCEEDED':
            return NextResponse.json(
              { error: 'Quota API dépassé. Veuillez réessayer plus tard.' },
              { status: 429 }
            );
          case 'TIMEOUT':
            return NextResponse.json(
              { error: 'Délai d\'attente dépassé. Veuillez réessayer.' },
              { status: 408 }
            );
          case 'SERVICE_UNAVAILABLE':
            return NextResponse.json(
              { error: 'Service temporairement indisponible. Veuillez réessayer plus tard.' },
              { status: 503 }
            );
          default:
            return NextResponse.json(
              { error: result.message || 'Erreur lors de la génération du résumé' },
              { status: 400 }
            );
        }
      }

      return NextResponse.json(
        { 
          summary: result.summary
        },
        { status: 200 }
      );
      
    } catch (summaryError) {
      console.error('Erreur lors de la génération du résumé:', summaryError);
      
      // Gestion des erreurs spécifiques
      if (summaryError.message.includes('Clé API')) {
        return NextResponse.json(
          { error: summaryError.message },
          { status: 401 }
        );
      }
      
      if (summaryError.message.includes('Quota')) {
        return NextResponse.json(
          { error: summaryError.message },
          { status: 429 }
        );
      }
      
      if (summaryError.message.includes('Timeout')) {
        return NextResponse.json(
          { error: 'La génération du résumé a pris trop de temps. Veuillez réessayer.' },
          { status: 408 }
        );
      }
      
      if (summaryError.message.includes('modèle est en cours de chargement')) {
        return NextResponse.json(
          { error: 'Le service de résumé est temporairement indisponible. Veuillez réessayer dans quelques instants.' },
          { status: 503 }
        );
      }
      
      // Erreur générique
      console.error('Erreur non gérée lors de la génération du résumé (summaryError):', summaryError);
      return NextResponse.json(
        { error: 'Erreur lors de la génération du résumé. Veuillez réessayer.' },
        { status: 500 }
      );
    }
    
  } catch (error) {
    console.error('Erreur inattendue dans l\'API summarize (catch principal):', error);
    console.error('Détails de l\'erreur:', error.message, error.stack);
    
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

/**
 * Méthode GET non supportée
 */
export async function GET() {
  return NextResponse.json(
    { error: 'Méthode GET non supportée. Utilisez POST.' },
    { status: 405 }
  );
}

/**
 * Autres méthodes non supportées
 */
export async function PUT() {
  return NextResponse.json(
    { error: 'Méthode PUT non supportée. Utilisez POST.' },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Méthode DELETE non supportée. Utilisez POST.' },
    { status: 405 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: 'Méthode PATCH non supportée. Utilisez POST.' },
    { status: 405 }
  );
}