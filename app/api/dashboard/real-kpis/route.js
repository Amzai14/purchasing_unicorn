export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import RealKPIService from '@/services/realKPIService';

export async function GET(request) {
  try {
    // Récupérer le token d'authentification depuis les cookies
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token');

    if (!token) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      );
    }

    try {
      // Décoder le token
      const tokenData = JSON.parse(atob(token.value));
      
      // Vérifier l'expiration
      if (Date.now() > tokenData.expiresAt) {
        return NextResponse.json(
          { error: 'Session expirée' },
          { status: 401 }
        );
      }

      // Calculer les KPIs réels basés sur les données localStorage
      const realKPIs = RealKPIService.calculateAllKPIs();
      const basicStats = RealKPIService.getBasicStats();

      return NextResponse.json({
        success: true,
        data: {
          ...realKPIs,
          basicStats
        },
        timestamp: new Date().toISOString()
      });

    } catch (tokenError) {
      return NextResponse.json(
        { error: 'Token invalide' },
        { status: 401 }
      );
    }

  } catch (error) {
    console.error('Erreur lors du calcul des KPIs réels:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors du calcul des KPIs réels',
        details: error.message 
      },
      { status: 500 }
    );
  }
}
