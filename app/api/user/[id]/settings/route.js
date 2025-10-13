import { NextResponse } from 'next/server';

/**
 * API Route pour les paramètres utilisateur
 * GET /api/user/[id]/settings - Récupérer les paramètres d'un utilisateur
 * PUT /api/user/[id]/settings - Mettre à jour les paramètres d'un utilisateur
 */

export async function GET(request, { params }) {
  try {
    const { id } = params;
    
    // Pour le moment, retourner des paramètres par défaut
    // Dans une vraie application, ceci récupérerait depuis la base de données
    const settings = {
      notifications: {
        quotaWarnings: true,
        quotaExhausted: true,
        quotaReset: true,
        quotaIncreased: true,
        autoHide: true,
        hideDelay: 5000
      },
      display: {
        theme: 'auto',
        articlesPerPage: 20,
        showQuotaInHeader: true,
        compactMode: false,
        showImages: true,
        showSummaryButton: true
      },
      aiSummary: {
        autoExpand: false,
        preferredLength: 'medium',
        includeKeyPoints: true,
        language: 'fr',
        apiKey: ''
      },
      account: {
        email: 'user@example.com',
        name: 'Utilisateur Test',
        timezone: 'Europe/Paris'
      }
    };

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Erreur API user settings GET:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();
    
    // Pour le moment, retourner les paramètres mis à jour
    // Dans une vraie application, ceci mettrait à jour la base de données
    const updatedSettings = {
      ...body,
      updatedAt: new Date().toISOString()
    };

    return NextResponse.json(updatedSettings);
  } catch (error) {
    console.error('Erreur API user settings PUT:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// Méthodes non autorisées
export async function POST() {
  return NextResponse.json(
    { error: 'Méthode non autorisée' },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Méthode non autorisée' },
    { status: 405 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: 'Méthode non autorisée' },
    { status: 405 }
  );
} 