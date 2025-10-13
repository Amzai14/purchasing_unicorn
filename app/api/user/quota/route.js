import { NextResponse } from 'next/server';

/**
 * API Route pour récupérer les informations de quota utilisateur
 * GET /api/user/quota
 * Response: { quotaInfo: object, canUseSummary: boolean } | { error: string }
 */
export async function GET() {
  try {
    // Version serveur-safe - retourner des quotas par défaut sans restrictions
    const quotaInfo = {
      user: {
        email: 'user@example.com',
        isActive: true
      },
      quota: {
        dailyUsed: 0,
        monthlyUsed: 0,
        dailyLimit: 1000,
        monthlyLimit: 10000,
        dailyRemaining: 1000,
        monthlyRemaining: 10000
      },
      canUseSummary: true,
      reason: null
    };

    return NextResponse.json({
      canUseSummary: quotaInfo.canUseSummary,
      reason: quotaInfo.reason,
      quotaInfo: quotaInfo.quota,
      user: quotaInfo.user
    });
  } catch (error) {
    console.error('Erreur API user/quota:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

/**
 * API Route pour mettre à jour les quotas utilisateur (pour les admins)
 * PUT /api/user/quota
 * Body: { dailySummaryQuota?: number, monthlySummaryQuota?: number }
 * Response: { success: boolean, quotaInfo: object } | { error: string }
 */
export async function PUT(request) {
  try {
    const body = await request.json();
    const { dailySummaryQuota, monthlySummaryQuota } = body;

    // Validation des paramètres
    if (dailySummaryQuota !== undefined && (typeof dailySummaryQuota !== 'number' || dailySummaryQuota < 0)) {
      return NextResponse.json(
        { error: 'dailySummaryQuota doit être un nombre positif' },
        { status: 400 }
      );
    }

    if (monthlySummaryQuota !== undefined && (typeof monthlySummaryQuota !== 'number' || monthlySummaryQuota < 0)) {
      return NextResponse.json(
        { error: 'monthlySummaryQuota doit être un nombre positif' },
        { status: 400 }
      );
    }

    // Version serveur-safe - retourner un succès
    // Dans une vraie application, ceci mettrait à jour la base de données
    const updatedQuotaInfo = {
      dailyUsed: 0,
      monthlyUsed: 0,
      dailyLimit: dailySummaryQuota || 10,
      monthlyLimit: monthlySummaryQuota || 100,
      dailyRemaining: (dailySummaryQuota || 10) - 0,
      monthlyRemaining: (monthlySummaryQuota || 100) - 0
    };

    return NextResponse.json({
      success: true,
      quotaInfo: updatedQuotaInfo
    });
  } catch (error) {
    console.error('Erreur API user/quota PUT:', error);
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