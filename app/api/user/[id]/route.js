import { NextResponse } from 'next/server';
import { dbConnect } from '../../../lib/mongodb.js';
import User from '../../../models/User.js';

/**
 * API Route pour un utilisateur spécifique
 * GET /api/user/[id] - Récupérer un utilisateur
 * PUT /api/user/[id] - Mettre à jour un utilisateur
 * DELETE /api/user/[id] - Supprimer un utilisateur
 */

export async function GET(request, { params }) {
  try {
    const { id } = params;
    await dbConnect();
    const user = await User.findById(id).select('-password');
    if (!user) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }
    return NextResponse.json({
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      preferences: user.preferences || {},
      settings: user.settings || {},
      collections: user.collections || [],
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  } catch (error) {
    console.error('Erreur API user GET:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();
    await dbConnect();
    const update = { ...body };
    delete update.password;
    const user = await User.findByIdAndUpdate(id, update, { new: true }).select('-password');
    if (!user) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }
    return NextResponse.json({
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      preferences: user.preferences || {},
      settings: user.settings || {},
      collections: user.collections || [],
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  } catch (error) {
    console.error('Erreur API user PUT:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    await dbConnect();
    await User.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur API user DELETE:', error);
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

export async function PATCH() {
  return NextResponse.json(
    { error: 'Méthode non autorisée' },
    { status: 405 }
  );
} 