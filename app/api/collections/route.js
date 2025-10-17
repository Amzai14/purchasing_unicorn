import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { auth } from '../../../auth';
import { withTenantContext, getTenantContext } from '@/lib/tenantContext';
import { getUserTeamContext, buildAccessibleCollectionsQuery, checkCollectionAccess } from '@/utils/collectionPermissions';
import { logCollectionCreate } from '@/services/auditService';
import { checkQuota } from '@/services/quotaMiddleware';
import { incrementUsage } from '@/services/quotaService';
import mongoose from 'mongoose';

/**
 * API Route pour les collections
 * GET /api/collections - Récupérer toutes les collections
 * POST /api/collections - Créer une nouvelle collection
 */

export const GET = withTenantContext(async function(request) {
  try {
    // Verify authentication
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    const userId = session.user.id;
    
    await dbConnect();
    
    // Get user's team context for sharing permissions
    const teamContext = await getUserTeamContext(userId);
    
    // Build query to find all accessible collections with tenant filtering
    const baseQuery = buildAccessibleCollectionsQuery(userId, teamContext, session.user.role);
    const query = {
      ...baseQuery,
      tenantId: tenantContext.tenantId // Ensure tenant isolation
    };
    const collections = await Collection.find(query).select({ articles: 0 }).sort({ createdAt: -1 }).lean();
    
    // Add permission metadata to each collection
    const collectionsWithPermissions = collections.map(col => {
      const access = checkCollectionAccess(col, userId, teamContext, session.user.role);
      return {
        ...col,
        _id: String(col._id),
        userPermission: access.permission,
        isOwner: access.isOwner,
        canEdit: access.canEdit,
        canDelete: access.canDelete,
        // Ensure stats are included for article count calculation
        stats: col.stats || { totalArticles: 0 },
        // Add articleCount for frontend compatibility
        articleCount: col.stats?.totalArticles || 0
      };
    });
    
    return NextResponse.json({
      success: true,
      data: collectionsWithPermissions
    }, { status: 200 });
  } catch (error) {
    console.error('Erreur API collections GET:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      code: error.code
    });
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur', details: error?.message || null },
      { status: 500 }
    );
  }
});

export const POST = withTenantContext(async function(request) {
  try {
    // Verify authentication
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    const userId = session.user.id;
    
    // Check quota before creating collection
    const quotaResponse = await checkQuota(request, 'collections', 1);
    if (quotaResponse) {
      return quotaResponse;
    }
    
    await dbConnect();
    const body = await request.json();
    
    // Validation des données
    if (!body.name || typeof body.name !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Le nom de la collection est requis' },
        { status: 400 }
      );
    }
    
    const trimmedName = body.name.trim();
    if (trimmedName.length < 3 || trimmedName.length > 100) {
      return NextResponse.json(
        { success: false, error: 'Le nom de la collection doit contenir entre 3 et 100 caractères' },
        { status: 400 }
      );
    }

    // Generate random color if not provided
    const randomColor = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');

    const newCollection = new Collection({
      name: trimmedName,
      description: body.description || '',
      color: body.color || randomColor,
      icon: body.icon || 'folder',
      articles: [],
      status: 'active',
      owner: userId,
      tenantId: tenantContext.tenantId, // Add tenant context
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newCollection.save();

    // Increment usage counter
    try {
      await incrementUsage(tenantContext.tenantId, 'collections', 1);
    } catch (usageError) {
      console.error('Failed to increment usage counter:', usageError);
      // Don't fail the collection creation if usage tracking fails
    }

    // Log collection creation activity
    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };
    
    await logCollectionCreate(
      userId,
      tenantContext.tenantId,
      newCollection._id,
      {
        collectionName: newCollection.name,
        collectionDescription: newCollection.description,
        collectionColor: newCollection.color,
        collectionIcon: newCollection.icon
      },
      requestInfo
    );
    
    return NextResponse.json({
      success: true,
      collection: newCollection
    }, { status: 201 });
  } catch (error) {
    console.error('Erreur API collections POST:', error);
    
    // Handle duplicate name errors
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, error: 'Une collection avec ce nom existe déjà' },
        { status: 409 }
      );
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return NextResponse.json(
        { success: false, error: 'Données de collection invalides', details: error.message },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur', details: error?.message || null },
      { status: 500 }
    );
  }
});
