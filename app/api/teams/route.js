/**
 * API Teams - Gestion des équipes
 * 
 * GET /api/teams - Récupérer les équipes de l'utilisateur
 * POST /api/teams - Créer une nouvelle équipe
 */

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { dbConnect } from '@/lib/mongodb';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import { getCurrentAuthUser } from '../../services/authService';
import * as teamService from '../../services/teamService';

/**
 * Récupérer les équipes de l'utilisateur connecté
 */
export const GET = withTenantContext(async function(request) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;
    
    const { tenantContext } = request;
    const userId = authResult.user.id;
    
    await dbConnect();

    // Récupérer les équipes avec tenant filtering
    const teams = await teamService.getUserTeams(userId, tenantContext.tenantId);

    return NextResponse.json({
      success: true,
      teams,
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des équipes:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}););

/**
 * Créer une nouvelle équipe
 */
export const POST = withTenantContext(async function(request) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;
    
    const { tenantContext } = request;
    const userId = authResult.user.id;
    
    await dbConnect();

    // Récupérer les données de la requête
    const { name, description, company, settings } = await request.json();

    // Validation des données
    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Le nom de l\'équipe est requis' },
        { status: 400 }
      );
    }

    if (name.length > 100) {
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

    // Créer l'équipe
    const teamData = {
      name: name.trim(),
      description: description?.trim() || '',
      company: company?.trim() || '',
      settings: settings || {},
      tenantId: tenantContext.tenantId, // Add tenant context
    };

    const team = await teamService.createTeam(teamData, userId, requestInfo);

    return NextResponse.json({
      success: true,
      team,
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur lors de la création de l\'équipe:', error);
    
    if (error.message.includes('déjà')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}); 