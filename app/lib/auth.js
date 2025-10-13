import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';

/**
 * Verifies authentication by extracting and validating the auth token from cookies
 * @param {Request} request - The incoming request object
 * @returns {Promise<{user: Object}|{error: string, status: number}>} - User object or error
 */
export async function verifyAuth(request) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token');
    
    if (!token) {
      return { error: 'Non authentifié', status: 401 };
    }

    // Decode the token
    let tokenPayload;
    try {
      if (typeof atob === 'function') {
        tokenPayload = atob(token.value);
      } else if (typeof Buffer !== 'undefined') {
        tokenPayload = Buffer.from(token.value, 'base64').toString('utf-8');
      } else {
        throw new Error('Base64 decoding not supported in this environment');
      }
    } catch (decodeError) {
      console.error('Auth token decode error:', decodeError);
      return { error: 'Token invalide', status: 401 };
    }

    let tokenData;
    try {
      tokenData = JSON.parse(tokenPayload);
    } catch (parseError) {
      console.error('Auth token parse error:', parseError);
      return { error: 'Token invalide', status: 401 };
    }

    // Check if token is expired
    if (Date.now() > tokenData.expiresAt) {
      return { error: 'Session expirée', status: 401 };
    }

    // Connect to database and fetch user
    await dbConnect();
    const user = await User.findById(tokenData.userId).select('-password');
    
    if (!user) {
      return { error: 'Utilisateur non trouvé', status: 401 };
    }

    return { 
      user: { 
        id: user._id.toString(), 
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        organizationRole: user.organizationRole
      } 
    };

  } catch (error) {
    console.error('Auth verification error:', error);
    return { error: 'Erreur interne du serveur', status: 500 };
  }
}

/**
 * Creates an authentication error response if authentication failed
 * @param {Object} authResult - Result from verifyAuth function
 * @returns {NextResponse|null} - Error response or null if auth succeeded
 */
export function createAuthResponse(authResult) {
  if (authResult.error) {
    return NextResponse.json(
      { success: false, error: authResult.error }, 
      { status: authResult.status }
    );
  }
  return null;
}
