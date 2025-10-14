/**
 * API d'authentification - Endpoint de connexion
 * 
 * POST /api/auth/login
 * Body: { email, password }
 * Response: { success: boolean, user?: object, error?: string }
 */

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcryptjs';
import { logUserLogin } from '../../../services/auditService.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

/**
 * Vérifie un mot de passe à l'aide de bcrypt
 */
async function verifyPassword(password, hashedPassword) {
  return bcrypt.compare(password, hashedPassword);
}

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    // Validation des champs
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email et mot de passe requis' },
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

    // Connecter à la base de données
    await dbConnect();

    // Rechercher l'utilisateur dans MongoDB (inclure le mot de passe)
    const user = await User.findOne({ 
      email: email.toLowerCase() 
    }).select('+password'); // Explicitly include password field
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Email ou mot de passe invalide' },
        { status: 401 }
      );
    }

    // Vérifier le mot de passe
    const passwordIsValid = await verifyPassword(password, user.password);
    if (!passwordIsValid) {
      return NextResponse.json(
        { success: false, error: 'Email ou mot de passe invalide' },
        { status: 401 }
      );
    }

    // Créer les données de session (sans le mot de passe)
    const sessionData = {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      company: user.company,
      role: user.role || 'user',
      loginTime: new Date().toISOString()
    };

    // Créer un token de session simple (base64)
    const token = Buffer.from(JSON.stringify({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      organizationRole: user.organizationRole,
      tenantId: user.tenantId,
      timestamp: Date.now(),
      expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24h
    })).toString('base64');

    // Mettre à jour lastLoginAt
    await User.findByIdAndUpdate(user._id, { lastLoginAt: new Date() });

    // Log user login activity
    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };
    
    const auditResult = await logUserLogin(
      user._id,
      user.tenantId,
      {
        loginMethod: 'email_password',
        userAgent: requestInfo.userAgent
      },
      requestInfo
    );
    
    console.log('[LOGIN] Audit log created:', auditResult ? 'Success' : 'Failed');

    // Définir le cookie de session (HttpOnly, Secure)
    const cookieStore = cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.VERCEL_URL ? true : process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24h en secondes
      path: '/'
    });

    return NextResponse.json({
      success: true,
      user: sessionData
    });

  } catch (error) {
    console.error('Erreur lors de la connexion:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}