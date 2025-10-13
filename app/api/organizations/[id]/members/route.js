import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, isSystemAdmin } from '@/lib/tenantContext';
import { getOrganizationMembers, addMember, removeMember, updateMemberRole } from '@/services/organizationService';

/**
 * GET /api/organizations/[id]/members
 * Get organization members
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

    const members = await getOrganizationMembers(tenantId, userId);

    return NextResponse.json({
      success: true,
      data: members
    });

  } catch (error) {
    console.error('[API /api/organizations/[id]/members GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get organization members' },
      { status: 500 }
    );
  }
});

/**
 * POST /api/organizations/[id]/members
 * Add member to organization
 */
export const POST = withTenantContext(async function(request, { params }) {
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

    if (!body.email) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    const member = await addMember(tenantId, body.email, body.role || 'member', userId);

    return NextResponse.json({
      success: true,
      data: member
    }, { status: 201 });

  } catch (error) {
    console.error('[API /api/organizations/[id]/members POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to add member' },
      { status: 500 }
    );
  }
});

/**
 * PUT /api/organizations/[id]/members/[userId]
 * Update member role
 */
export const PUT = withTenantContext(async function(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { id: tenantId, userId: memberId } = params;
    const userId = authResult.user.id;
    const body = await request.json();

    // Check if user has access to this organization
    if (authResult.user.tenantId !== tenantId && !isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    if (!body.role) {
      return NextResponse.json(
        { success: false, error: 'Role is required' },
        { status: 400 }
      );
    }

    await updateMemberRole(tenantId, memberId, body.role, userId);

    return NextResponse.json({
      success: true,
      message: 'Member role updated successfully'
    });

  } catch (error) {
    console.error('[API /api/organizations/[id]/members PUT] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update member role' },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/organizations/[id]/members/[userId]
 * Remove member from organization
 */
export const DELETE = withTenantContext(async function(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { id: tenantId, userId: memberId } = params;
    const userId = authResult.user.id;

    // Check if user has access to this organization
    if (authResult.user.tenantId !== tenantId && !isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    await removeMember(tenantId, memberId, userId);

    return NextResponse.json({
      success: true,
      message: 'Member removed successfully'
    });

  } catch (error) {
    console.error('[API /api/organizations/[id]/members DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to remove member' },
      { status: 500 }
    );
  }
});

