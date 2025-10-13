import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Organization from '@/models/Organization';

/**
 * POST /api/admin/impersonate
 * Allow superadmin to impersonate users/organizations for debugging and support
 */
export async function POST(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // Only superadmins can impersonate
    if (authResult.user.role !== 'superadmin') {
      return NextResponse.json(
        { success: false, error: 'Superadmin permission required' },
        { status: 403 }
      );
    }

    const { targetUserId, targetTenantId } = await request.json();

    if (!targetUserId && !targetTenantId) {
      return NextResponse.json(
        { success: false, error: 'Either targetUserId or targetTenantId is required' },
        { status: 400 }
      );
    }

    await dbConnect();

    let targetUser = null;
    let targetOrganization = null;

    // If targetUserId is provided, impersonate that user
    if (targetUserId) {
      targetUser = await User.findById(targetUserId).select('-password');
      if (!targetUser) {
        return NextResponse.json(
          { success: false, error: 'Target user not found' },
          { status: 404 }
        );
      }

      // If user has a tenantId, get their organization
      if (targetUser.tenantId) {
        targetOrganization = await Organization.findByTenantId(targetUser.tenantId);
      }
    }

    // If targetTenantId is provided, get the organization and its owner
    if (targetTenantId) {
      targetOrganization = await Organization.findByTenantId(targetTenantId);
      if (!targetOrganization) {
        return NextResponse.json(
          { success: false, error: 'Target organization not found' },
          { status: 404 }
        );
      }

      // Get the organization owner
      targetUser = await User.findById(targetOrganization.owner).select('-password');
    }

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'No valid target user found' },
        { status: 404 }
      );
    }

    // Create impersonation session data
    const impersonationData = {
      originalUserId: authResult.user.id,
      originalUserEmail: authResult.user.email,
      originalUserRole: authResult.user.role,
      impersonatedUserId: targetUser._id.toString(),
      impersonatedUserEmail: targetUser.email,
      impersonatedUserRole: targetUser.role,
      impersonatedTenantId: targetUser.tenantId,
      impersonatedOrganizationRole: targetUser.organizationRole,
      impersonatedAt: new Date().toISOString(),
      isImpersonating: true
    };

    // Create a special impersonation token
    const impersonationToken = btoa(JSON.stringify({
      ...impersonationData,
      timestamp: Date.now(),
      expiresAt: Date.now() + (2 * 60 * 60 * 1000) // 2 hours for impersonation
    }));

    return NextResponse.json({
      success: true,
      message: `Successfully impersonating ${targetUser.email}`,
      impersonationData,
      token: impersonationToken
    });

  } catch (error) {
    console.error('[API /api/admin/impersonate] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to start impersonation' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/impersonate
 * Stop impersonation and return to original user
 */
export async function DELETE(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // Check if currently impersonating
    if (!authResult.user.isImpersonating) {
      return NextResponse.json(
        { success: false, error: 'Not currently impersonating' },
        { status: 400 }
      );
    }

    // Only the original superadmin can stop impersonation
    if (authResult.user.role !== 'superadmin') {
      return NextResponse.json(
        { success: false, error: 'Only the original superadmin can stop impersonation' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Impersonation stopped successfully'
    });

  } catch (error) {
    console.error('[API /api/admin/impersonate DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to stop impersonation' },
      { status: 500 }
    );
  }
}
