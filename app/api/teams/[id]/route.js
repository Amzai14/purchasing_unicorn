/**
 * API Team par ID - Gestion d'une équipe spécifique
 * 
 * GET /api/teams/[id] - Récupérer une équipe
 * PUT /api/teams/[id] - Mettre à jour une équipe
 * DELETE /api/teams/[id] - Supprimer une équipe
 */

import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { getCurrentAuthUser } from '@/services/authService';
import * as teamService from '@/services/teamService';

/**
 * Récupérer une équipe par ID
 */
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = params;

    // Récupérer l'utilisateur connecté
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié' },
        { status: 401 }
      );
    }

    // Récupérer l'équipe
    const team = await teamService.getTeamById(id, user.id);

    return NextResponse.json({
      success: true,
      team,
    });

  } catch (error) {
    console.error('Erreur lors de la récupération de l\'équipe:', error);
    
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
 * Mettre à jour une équipe
 */
export async function PUT(request, { params }) {
  try {
    await dbConnect();

    const { id } = params;

    // Récupérer l'utilisateur connecté
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié' },
        { status: 401 }
      );
    }

    // Récupérer les données de la requête
    const updateData = await request.json();

    // Validation des données
    if (updateData.name && updateData.name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Le nom de l\'équipe ne peut pas être vide' },
        { status: 400 }
      );
    }

    if (updateData.name && updateData.name.length > 100) {
      return NextResponse.json(
        { success: false, error: 'Le nom de l\'équipe ne peut pas dépasser 100 caractères' },
        { status: 400 }
      );
    }

    // Informations de sécurité
    const requestInfo = {
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      userAgent: request.headers.get('user-agent'),
    };

    // Mettre à jour l'équipe
    const team = await teamService.updateTeam(id, updateData, user.id, requestInfo);

    return NextResponse.json({
      success: true,
      team,
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'équipe:', error);
    
    if (error.message.includes('non trouvée')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 404 }
      );
    }

    if (error.message.includes('insuffisantes')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

/**
 * Supprimer une équipe
 */
export async function DELETE(request, { params }) {
  try {
    await dbConnect();

    const { id } = params;

    // Récupérer l'utilisateur connecté
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Non authentifié' },
        { status: 401 }
      );
    }

    // Informations de sécurité
    const requestInfo = {
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      userAgent: request.headers.get('user-agent'),
    };

    // Supprimer l'équipe
    await teamService.deleteTeam(id, user.id, requestInfo);

    return NextResponse.json({
      success: true,
      message: 'Équipe supprimée avec succès',
    });

  } catch (error) {
    console.error('Erreur lors de la suppression de l\'équipe:', error);
    
    if (error.message.includes('non trouvée')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 404 }
      );
    }

    if (error.message.includes('propriétaire')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
} 