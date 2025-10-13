import { NextResponse } from 'next/server';
import { dbConnect } from '../../../../../lib/mongodb.js';
import User from '../../../../../models/User.js';

/**
 * API Route pour récupérer un utilisateur par email
 * GET /api/user/email/[email] - Récupérer un utilisateur par email
 */

export async function GET(request, { params }) {
  try {
    const { email } = params;
    await dbConnect();
    const user = await User.findOne({ email: decodeURIComponent(email).toLowerCase() }).select('-password');
    if (!user) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }
    return NextResponse.json({
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  } catch (error) {
    console.error('Erreur API user email GET:', error);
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

export async function PUT() {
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