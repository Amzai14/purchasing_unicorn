import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { getOrganization } from '@/services/organizationService';

/**
 * GET /api/organizations/by-tenant/[tenantId]
 * Get organization details by tenantId
 */
export async function GET(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { tenantId } = params;
    const userId = authResult.user.id;

    // Check if user has access to this organization
    if (authResult.user.tenantId !== tenantId && authResult.user.role !== 'superadmin') {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    const organization = await getOrganization(tenantId);

    return NextResponse.json({
      success: true,
      data: organization
    });

  } catch (error) {
    console.error('[API /api/organizations/by-tenant/[tenantId] GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get organization' },
      { status: 500 }
    );
  }
}
