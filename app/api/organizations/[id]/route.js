import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, getTenantContext, isSystemAdmin } from '@/lib/tenantContext';
import { getOrganization, updateOrganization } from '@/services/organizationService';

/**
 * GET /api/organizations/[id]
 * Get organization details
 */
export const GET = withTenantContext(async function(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { id: tenantId } = params;
    const userId = authResult.user.id;

    // Check if user has access to this organization
    if (authResult.user.tenantId !== tenantId && !isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    const organization = await getOrganization(tenantId);
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: organization
    });

  } catch (error) {
    console.error('[API /api/organizations/[id] GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get organization' },
      { status: 500 }
    );
  }
});

/**
 * PUT /api/organizations/[id]
 * Update organization
 */
export const PUT = withTenantContext(async function(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { id: tenantId } = params;
    const userId = authResult.user.id;
    const body = await request.json();

    // Check if user has access to this organization
    if (authResult.user.tenantId !== tenantId && !isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    const organization = await updateOrganization(tenantId, body, userId);

    return NextResponse.json({
      success: true,
      data: organization
    });

  } catch (error) {
    console.error('[API /api/organizations/[id] PUT] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update organization' },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/organizations/[id]
 * Delete organization (only for system admins)
 */
export const DELETE = withTenantContext(async function(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // Only system admins can delete organizations
    if (!isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Admin permission required' },
        { status: 403 }
      );
    }

    const { id: tenantId } = params;
    
    // TODO: Implement organization deletion
    // This should handle:
    // - Remove all users from organization
    // - Delete all collections, feeds, etc.
    // - Clean up related data
    
    return NextResponse.json({
      success: true,
      message: 'Organization deletion not yet implemented'
    });

  } catch (error) {
    console.error('[API /api/organizations/[id] DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete organization' },
      { status: 500 }
    );
  }
});

