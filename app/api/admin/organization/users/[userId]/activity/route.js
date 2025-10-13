import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';
import { getTenantAuditLogs } from '@/services/auditService';

/**
 * GET /api/admin/organization/users/[userId]/activity
 * Get user activity history (organization admin only)
 */
export const GET = withTenantContext(async function(request, { params }) {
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

    await dbConnect();

    // Verify the target user exists in the organization
    const targetUser = await User.findOne({
      _id: userId,
      tenantId: tenantContext.tenantId
    }).select('-password -__v');

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found in organization' },
        { status: 404 }
      );
    }

    // Get user activity from audit logs
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit')) || 50;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const options = {
      userId: userId,
      limit,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null
    };

    // Remove null/undefined values
    Object.keys(options).forEach(key => {
      if (options[key] === null || options[key] === undefined) {
        delete options[key];
      }
    });

    const activities = await getTenantAuditLogs(tenantContext.tenantId, options);

    // Get user statistics
    const stats = {
      totalActivities: activities.length,
      lastLogin: targetUser.lastLoginAt,
      accountCreated: targetUser.createdAt,
      activatedAt: targetUser.activatedAt,
      invitedAt: targetUser.invitedAt,
      invitedBy: targetUser.invitedBy
    };

    console.log('[API] User activity fetched:', {
      userId,
      tenantId: tenantContext.tenantId,
      activitiesCount: activities.length,
      options
    });

    // Get invited by user info if available
    if (targetUser.invitedBy) {
      const invitedByUser = await User.findById(targetUser.invitedBy)
        .select('firstName lastName email');
      if (invitedByUser) {
        stats.invitedByUser = {
          name: `${invitedByUser.firstName} ${invitedByUser.lastName}`,
          email: invitedByUser.email
        };
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: targetUser._id,
          email: targetUser.email,
          firstName: targetUser.firstName,
          lastName: targetUser.lastName,
          organizationRole: targetUser.organizationRole,
          status: targetUser.status
        },
        activities,
        stats
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/[userId]/activity GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch user activity' },
      { status: 500 }
    );
  }
});
