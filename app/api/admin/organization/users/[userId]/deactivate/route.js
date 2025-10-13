import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';
import { logUserManagementEvent } from '@/services/auditService';

/**
 * POST /api/admin/organization/users/[userId]/deactivate
 * Deactivate user (organization admin only)
 */
export const POST = withTenantContext(async (request, { params }) => {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { tenantContext } = request;
    const { user } = authResult;
    const { userId } = params;

    // Check if user is organization admin or owner
    if (user.organizationRole !== 'admin' && user.organizationRole !== 'owner') {
      return NextResponse.json(
        { success: false, error: 'Access denied - organization admin required' },
        { status: 403 }
      );
    }

    // Prevent self-deactivation
    if (user.id === userId) {
      return NextResponse.json(
        { success: false, error: 'You cannot deactivate your own account' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find user in the organization
    const targetUser = await User.findOne({ 
      _id: userId, 
      tenantId: tenantContext.tenantId 
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user is already deactivated
    if (targetUser.deactivatedAt) {
      return NextResponse.json(
        { success: false, error: 'User is already deactivated' },
        { status: 400 }
      );
    }

    // Deactivate user (soft delete)
    targetUser.deactivatedAt = new Date();
    targetUser.deactivatedBy = user.id;
    targetUser.status = 'inactive';
    await targetUser.save();

    // Log audit event
    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };

    await logUserManagementEvent(
      user.id,
      tenantContext.tenantId,
      'deactivate_user',
      targetUser._id,
      {
        userEmail: targetUser.email,
        userName: `${targetUser.firstName} ${targetUser.lastName}`,
        operation: 'deactivate_user'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'User deactivated successfully',
      data: {
        userId: targetUser._id,
        deactivatedAt: targetUser.deactivatedAt
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/[userId]/deactivate POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to deactivate user' },
      { status: 500 }
    );
  }
});
