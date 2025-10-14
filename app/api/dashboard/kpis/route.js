export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import procurementKPIService from '@/services/procurementKPIService';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';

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

      // Connecter à la base de données
      await dbConnect();

      // Rechercher l'utilisateur dans MongoDB
      const user = await User.findById(tokenData.userId).select('-password');
      
      if (!user) {
        return NextResponse.json(
          { error: 'Utilisateur non trouvé' },
          { status: 401 }
        );
      }

      const userId = user._id.toString();
      const enterpriseId = user.enterprise || null;

      // Calculer les KPIs avancés
      const kpis = await procurementKPIService.calculateExecutiveKPIs(userId, enterpriseId);

      return NextResponse.json({
        success: true,
        data: kpis,
        timestamp: new Date().toISOString()
      });

    } catch (tokenError) {
      return NextResponse.json(
        { error: 'Token invalide' },
        { status: 401 }
      );
    }

  } catch (error) {
    console.error('Erreur lors du calcul des KPIs:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors du calcul des KPIs',
        details: error.message 
      },
      { status: 500 }
    );
  }
}
