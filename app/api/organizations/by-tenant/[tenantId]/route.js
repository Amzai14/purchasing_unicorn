import { NextResponse } from 'next/server';
import { auth } from '../../../../../auth';
import { getOrganization } from '@/services/organizationService';

/**
 * GET /api/organizations/by-tenant/[tenantId]
 * Get organization details by tenantId
 */
export async function GET(request, { params }) {
  try {
    // Verify authentication using NextAuth
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { tenantId } = params;
    const userId = session.user.id;
    const allowMissing = request.nextUrl?.searchParams?.get('allowMissing') === '1';

    // Check if user has access to this organization
    if (session.user.tenantId !== tenantId && session.user.role !== 'superadmin') {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    const organization = await getOrganization(tenantId);

    if (!organization) {
      const payload = { success: false, error: 'Organization not found' };
      if (allowMissing) {
        return NextResponse.json(payload, { status: 200 });
      }
      return NextResponse.json(
        payload,
        { status: 404 }
      );
    }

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
