export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
/**
 * API d'authentification - Endpoint de vérification de session
 * 
 * GET /api/auth/me
 * Response: { success: boolean, user?: object, error?: string }
 */

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';

export async function GET(request) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token');

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié' },
        { status: 401 }
      );
    }

    try {
      // Décoder le token (base64)
      const decoded = Buffer.from(token.value, 'base64').toString('utf-8');
      const tokenData = JSON.parse(decoded);
      
      // Vérifier l'expiration
      if (Date.now() > tokenData.expiresAt) {
        return NextResponse.json(
          { success: false, error: 'Session expirée' },
          { status: 401 }
        );
      }

      // Connecter à la base de données
      await dbConnect();

      // Rechercher l'utilisateur dans MongoDB
      const user = await User.findById(tokenData.userId).select('-password');
      
      if (!user) {
        return NextResponse.json(
          { success: false, error: 'Utilisateur non trouvé' },
          { status: 401 }
        );
      }

      return NextResponse.json({
        success: true,
        user: {
          id: user._id.toString(),
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          company: user.company,
          role: user.role || 'user',
          tenantId: user.tenantId,
          organizationRole: user.organizationRole,
          subscriptionStatus: user.subscriptionStatus
        }
      });

    } catch (tokenError) {
      return NextResponse.json(
        { success: false, error: 'Token invalide' },
        { status: 401 }
      );
    }

  } catch (error) {
    console.error('Erreur lors de la vérification de session:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}