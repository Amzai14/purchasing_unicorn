/**
 * API Invitations d'équipe
 * 
 * GET /api/teams/[id]/invitations - Récupérer les invitations
 * POST /api/teams/[id]/invitations - Créer une invitation
 */

import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { getCurrentAuthUser } from '@/services/authService';
import * as teamService from '@/services/teamService';

/**
 * Récupérer les invitations d'une équipe
 */
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id: teamId } = params;

    // Récupérer l'utilisateur connecté
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié' },
        { status: 401 }
      );
    }

    // Récupérer l'équipe avec les invitations
    const team = await teamService.getTeamById(teamId, user.id);

    // Filtrer les invitations selon les permissions
    const invitations = team.invitations.filter(inv => {
      // Les admins et propriétaires voient toutes les invitations
      const member = team.members.find(m => m.user._id.toString() === user.id);
      if (member && (member.role === 'owner' || member.role === 'admin')) {
        return true;
      }
      // Les autres membres voient seulement leurs propres invitations
      return inv.email === user.email;
    });

    return NextResponse.json({
      success: true,
      invitations,
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des invitations:', error);
    
    if (error.message.includes('non trouvée') || error.message.includes('non autorisé')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

/**
 * Créer une invitation d'équipe
 */
export async function POST(request, { params }) {
  try {
    await dbConnect();

    const { id: teamId } = params;

    // Récupérer l'utilisateur connecté
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié' },
        { status: 401 }
      );
    }

    // Récupérer les données de la requête
    const { email, role } = await request.json();

    // Validation des données
    if (!email || !email.trim()) {
      return NextResponse.json(
        { success: false, error: 'L\'email est requis' },
        { status: 400 }
      );
    }

    // Validation du format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, error: 'Format d\'email invalide' },
        { status: 400 }
      );
    }

    // Validation du rôle
    const validRoles = ['admin', 'member', 'viewer'];
    if (role && !validRoles.includes(role)) {
      return NextResponse.json(
        { success: false, error: 'Rôle invalide' },
        { status: 400 }
      );
    }

    // Informations de sécurité
    const requestInfo = {
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      userAgent: request.headers.get('user-agent'),
    };

    // Créer l'invitation
    const team = await teamService.createTeamInvitation(
      teamId,
      email.trim().toLowerCase(),
      role || 'member',
      user.id,
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'Invitation envoyée avec succès',
      team,
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur lors de la création de l\'invitation:', error);
    
    if (error.message.includes('déjà')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 409 }
      );
    }

    if (error.message.includes('insuffisantes')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 403 }
      );
    }

    if (error.message.includes('non trouvée')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
} 