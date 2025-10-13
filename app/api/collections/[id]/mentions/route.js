import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { dbConnect } from '../../../../lib/mongodb.js';
import { Collection } from '../../../../models/Collection.js';
import { verifyAuth, createAuthResponse } from '../../../../lib/auth.js';
import { getUserTeamContext, checkCollectionAccess } from '../../../../../utils/collectionPermissions.js';
import { getMentionableUsers } from '../../../../utils/mentionParser.js';

export async function GET(request, { params }) {
  try {
    const { id } = params || {};
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID de collection requis' },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }

    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) {
      return authError;
    }

    const userId = authResult.user.id;

    await dbConnect();

    const teamContext = await getUserTeamContext(userId);

    // Fetch collection to check access
    const collection = await Collection.findById(id)
      .select('name owner team sharing status')
      .populate([
        { path: 'owner', select: 'firstName lastName email' },
        { path: 'sharing.sharedWith.user', select: 'firstName lastName email' },
        { path: 'sharing.sharedWith.team', select: 'name slug' },
      ]);

    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvee' },
        { status: 404 }
      );
    }

    const access = checkCollectionAccess(collection, userId, teamContext, authResult.user.role);
    
    // Check if user has access to view this collection
    const ownerId = (collection.owner?._id || collection.owner)?.toString?.() || null;
    const sharedWith = Array.isArray(collection?.sharing?.sharedWith) ? collection.sharing.sharedWith : [];
    const hasDirectShare = sharedWith.some(entry => {
      const shareUser = entry?.user;
      const shareUserId = (shareUser?._id || shareUser)?.toString?.();
      return shareUserId && shareUserId === userId;
    });
    const hasTeamShare = sharedWith.some(entry => {
      const shareTeam = entry?.team;
      const shareTeamId = (shareTeam?._id || shareTeam)?.toString?.();
      return shareTeamId && Array.isArray(teamContext?.ids) && teamContext.ids.includes(shareTeamId);
    });
    const hasPublicView = Boolean(collection?.sharing?.isPublic);
    const hasOwnerAccess = ownerId && ownerId === userId;

    const canViewCollection = access.canView || hasOwnerAccess || hasDirectShare || hasTeamShare || hasPublicView;

    if (!canViewCollection) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Acces non autorise' 
        },
        { status: 403 }
      );
    }

    // Get mentionable users
    const mentionableUsers = await getMentionableUsers(id, userId);

    // Filter users based on query if provided
    let filteredUsers = mentionableUsers;
    if (query && query.trim()) {
      const searchTerm = query.toLowerCase().trim();
      filteredUsers = mentionableUsers.filter(user => {
        const firstName = (user.firstName || '').toLowerCase();
        const lastName = (user.lastName || '').toLowerCase();
        const email = (user.email || '').toLowerCase();
        const fullName = user.fullName.toLowerCase();
        
        return firstName.includes(searchTerm) || 
               lastName.includes(searchTerm) || 
               email.includes(searchTerm) || 
               fullName.includes(searchTerm);
      });
    }

    // Format response for autocomplete
    const suggestions = filteredUsers.map(user => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      fullName: user.fullName,
      displayName: user.fullName || user.email,
      // For autocomplete, we'll use email as the primary identifier
      mentionText: user.email
    }));

    return NextResponse.json({ 
      success: true, 
      data: {
        suggestions,
        total: suggestions.length
      }
    }, { status: 200 });

  } catch (error) {
    console.error('[API /api/collections/[id]/mentions GET] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
