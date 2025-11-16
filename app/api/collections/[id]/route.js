import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import { auth } from '../../../../auth';
import { withTenantContext } from '@/lib/tenantContext';
import { getUserTeamContext, checkCollectionAccess } from '@/utils/collectionPermissions';
import AuditLog from '@/models/AuditLog';
import mongoose from 'mongoose';

/**
 * API Route pour les opérations sur une collection spécifique
 * GET /api/collections/:id - Récupérer une collection
 * PUT /api/collections/:id - Mettre à jour une collection
 * DELETE /api/collections/:id - Supprimer une collection
 */

/**
 * Récupérer une collection par son ID
 * @param {string} id - ID de la collection
 */
export const GET = withTenantContext(async function(request, { params }) {
  try {
    const { id } = await params;
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID de collection requis' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }
    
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
    
    const collection = await Collection.findOne({ 
      _id: id, 
      tenantId: tenantContext.tenantId 
    });
    
    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvée' },
        { status: 404 }
      );
    }
    
    // Check authorization using permissions
    const access = checkCollectionAccess(collection, userId, teamContext, session.user.role, session.user.organizationRole);
    if (!access.canView) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé' },
        { status: 403 }
      );
    }
    
    return NextResponse.json({
      success: true,
      collection: {
        ...collection.toObject(),
        userPermission: access.permission,
        isOwner: access.isOwner,
        canEdit: access.canEdit,
        canDelete: access.canDelete
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Erreur API collections GET by ID:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});

/**
 * Mettre à jour une collection
 * @param {string} id - ID de la collection
 */
export const PUT = withTenantContext(async function(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID de collection requis' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }
    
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
    
    const collection = await Collection.findOne({ 
      _id: id, 
      tenantId: tenantContext.tenantId 
    });
    
    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvée' },
        { status: 404 }
      );
    }
    
    // Check authorization - user needs edit permission
    const access = checkCollectionAccess(collection, userId, teamContext, session.user.role, session.user.organizationRole);
    if (!access.canEdit) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé - permission d\'édition requise' },
        { status: 403 }
      );
    }
    
    // Validation des données
    if (body.name && (typeof body.name !== 'string' || body.name.trim().length < 3 || body.name.trim().length > 100)) {
      return NextResponse.json(
        { success: false, error: 'Le nom de la collection doit contenir entre 3 et 100 caractères' },
        { status: 400 }
      );
    }
    
    // Update allowed fields
    if (body.name) collection.name = body.name.trim();
    if (body.description !== undefined) collection.description = body.description;
    if (body.color) collection.color = body.color;
    if (body.icon) collection.icon = body.icon;
    if (body.category !== undefined) collection.category = body.category;
    
    collection.updatedAt = new Date();
    
    await collection.save();
    
    // Log activity: collection updated
    try {
      const tenantContext = request.tenantContext;
      const organization = tenantContext?.organization;
      
      if (organization?.tenantId) {
        await AuditLog.create({
          tenantId: organization.tenantId,
          userId: userId,
          action: 'collection_updated',
          resource: 'collection',
          resourceId: collection._id,
          metadata: {
            collectionName: collection.name,
            updatedFields: Object.keys(body).filter(key => body[key] !== undefined),
          },
          success: true
        });
      }
    } catch (logError) {
      console.error('[API collections PUT] Activity log failed:', logError);
      // Don't fail the request if activity logging fails
    }
    
    // Compute access permissions for the response (reuse existing team context)
    const updatedAccess = checkCollectionAccess(collection, userId, teamContext, session.user.role, session.user.organizationRole);
    
    return NextResponse.json({
      success: true,
      collection: {
        ...collection.toObject(),
        userPermission: updatedAccess.permission,
        isOwner: updatedAccess.isOwner,
        canEdit: updatedAccess.canEdit,
        canDelete: updatedAccess.canDelete
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Erreur API collections PUT:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return NextResponse.json(
        { success: false, error: 'Données de collection invalides', details: error.message },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});

/**
 * Supprimer une collection
 * @param {string} id - ID de la collection
 */
export const DELETE = withTenantContext(async function(request, { params }) {
  try {
    const { id } = await params;
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID de collection requis' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'ID de collection invalide' },
        { status: 400 }
      );
    }
    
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
    
    const collection = await Collection.findOne({ 
      _id: id, 
      tenantId: tenantContext.tenantId 
    });
    
    if (!collection || collection.status === 'deleted') {
      return NextResponse.json(
        { success: false, error: 'Collection non trouvée' },
        { status: 404 }
      );
    }
    
    // Check authorization - user needs delete permission (owner or admin)
    const access = checkCollectionAccess(collection, userId, teamContext, session.user.role, session.user.organizationRole);
    if (!access.canDelete) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé - seul le propriétaire ou un administrateur peut supprimer' },
        { status: 403 }
      );
    }
    
    // Get collection data before deletion for response
    const collectionData = {
      ...collection.toObject(),
      userPermission: access.permission,
      isOwner: access.isOwner,
      canEdit: access.canEdit,
      canDelete: access.canDelete
    };
    
    // Perform soft delete
    collection.status = 'deleted';
    collection.updatedAt = new Date();
    
    await collection.save();
    
    return NextResponse.json({
      success: true,
      message: 'Collection supprimée avec succès',
      collection: collectionData
    }, { status: 200 });
  } catch (error) {
    console.error('Erreur API collections DELETE:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});
