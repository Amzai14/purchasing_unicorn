import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, getTenantContext } from '@/lib/tenantContext';
import { createOrganization, getUserOrganizations } from '@/services/organizationService';

/**
 * GET /api/organizations
 * Get user's organizations
 */
export const GET = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const userId = authResult.user.id;
    const organizations = await getUserOrganizations(userId);

    return NextResponse.json({
      success: true,
      data: organizations
    });

  } catch (error) {
    console.error('[API /api/organizations GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get organizations' },
      { status: 500 }
    );
  }
});

/**
 * POST /api/organizations
 * Create a new organization
 */
export const POST = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const userId = authResult.user.id;
    const body = await request.json();

    // Validate required fields
    if (!body.name) {
      return NextResponse.json(
        { success: false, error: 'Organization name is required' },
        { status: 400 }
      );
    }

    // Check if user already has an organization
    const existingOrgs = await getUserOrganizations(userId);
    if (existingOrgs.length > 0) {
      return NextResponse.json(
        { success: false, error: 'User already belongs to an organization' },
        { status: 400 }
      );
    }

    const organization = await createOrganization(body, userId);

    return NextResponse.json({
      success: true,
      data: organization
    }, { status: 201 });

  } catch (error) {
    console.error('[API /api/organizations POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create organization' },
      { status: 500 }
    );
  }
});