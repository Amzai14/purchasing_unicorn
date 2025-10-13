/**
 * API d'authentification - Endpoint d'inscription
 * 
 * POST /api/auth/signup
 * Body: { email, password, firstName, lastName, company? }
 * Response: { success: boolean, user?: object, error?: string }
 */

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { dbConnect } from '../../../lib/mongodb.js';
import User from '../../../models/User.js';
import Organization from '../../../models/Organization.js';
import { createOrganization } from '../../../services/organizationService.js';
import { sendWelcomeEmail } from '../../../lib/emailTemplates.js';

export async function POST(request) {
  try {
    const { email, password, firstName, lastName, company, organizationName } = await request.json();

    // Validation des champs
    if (!email || !password || !firstName || !lastName || !company) {
      return NextResponse.json(
        { success: false, error: 'Email, mot de passe, prénom, nom et entreprise requis' },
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

    // Validation du mot de passe
    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Le mot de passe doit contenir au moins 8 caractères' },
        { status: 400 }
      );
    }

    // Connecter à la base de données
    await dbConnect();

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findOne({ 
      email: email.toLowerCase() 
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Un compte avec cette adresse email existe déjà' },
        { status: 409 }
      );
    }

    // Create user first
    const newUser = new User({
      email: email.toLowerCase(),
      password: password,
      firstName,
      lastName,
      company: company || '',
      role: 'user',
      tenantId: null, // Will be set after organization creation
      organizationRole: null, // Will be set to 'owner' after organization creation
      status: 'active', // Self-serve users are active immediately
      createdAt: new Date(),
      subscriptionStatus: 'inactive'
    });

    await newUser.save();

    // Create organization with user as owner
    const orgName = organizationName || company;
    const organizationData = {
      name: orgName,
      description: `Organization for ${orgName}`,
      company: {
        name: company,
        industry: 'Other',
        size: 'sme'
      }
    };

    const organization = await createOrganization(organizationData, newUser._id);

    // Créer les données de session (sans le mot de passe)
    const sessionData = {
      id: newUser._id.toString(),
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      company: newUser.company,
      role: newUser.role,
      tenantId: organization.tenantId,
      organizationRole: 'owner',
      loginTime: new Date().toISOString()
    };

    // Créer un token de session simple
    const token = btoa(JSON.stringify({
      userId: newUser._id.toString(),
      email: newUser.email,
      tenantId: organization.tenantId,
      timestamp: Date.now(),
      expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24h
    }));

    // Définir le cookie de session (HttpOnly, Secure)
    const cookieStore = await cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24h en secondes
      path: '/'
    });

    // Send welcome email (don't await to avoid blocking the response)
    sendWelcomeEmail({
      email: newUser.email,
      firstName: newUser.firstName,
      organizationName: organization.name
    }).catch(error => {
      console.error('Failed to send welcome email:', error);
      // Don't fail the signup if email fails
    });

    return NextResponse.json({
      success: true,
      user: sessionData
    });

  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
} 