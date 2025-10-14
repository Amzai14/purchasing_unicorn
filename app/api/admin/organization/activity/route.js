import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import { dbConnect } from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';
import User from '@/models/User';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/organization/activity
 * Get organization activity logs
 */
export const GET = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const tenantContext = request.tenantContext;
    const organization = tenantContext?.organization;
    const tenantId = organization?.tenantId;
    const organizationId = organization?._id;

    if (!tenantId || !organizationId) {
      return NextResponse.json(
        { success: false, error: 'Organization context not found' },
        { status: 400 }
      );
    }

    // Only owners and admins can view activity logs
    if (!['owner', 'admin'].includes(authResult.user.organizationRole)) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions to view activity logs' },
        { status: 403 }
      );
    }

    await dbConnect();

    // Get query parameters for pagination and filtering
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const action = searchParams.get('action');
    const resource = searchParams.get('resource');

    // Build query
    const query = { tenantId };
    if (action) query.action = action;
    if (resource) query.resource = resource;

    // Get activity logs with pagination
    const skip = (page - 1) * limit;
    const activities = await AuditLog.find(query)
      .populate('userId', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const totalCount = await AuditLog.countDocuments(query);

    // Transform activities to match the expected format
    const transformedActivities = activities.map(activity => ({
      id: activity._id,
      action: activity.action,
      description: getActivityDescription(activity),
      user: activity.userId ? {
        name: `${activity.userId.firstName} ${activity.userId.lastName}`,
        email: activity.userId.email
      } : null,
      timestamp: activity.createdAt,
      type: getActivityType(activity.action),
      metadata: activity.metadata,
      success: activity.success
    }));

    return NextResponse.json({
      success: true,
      data: transformedActivities,
      pagination: {
        page,
        limit,
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/activity] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch activity logs' },
      { status: 500 }
    );
  }
});

/**
 * Generate human-readable description for activity
 */
function getActivityDescription(activity) {
  const { action, metadata, resource } = activity;
  
  switch (action) {
    case 'member_invited':
      return `Invited ${metadata.inviteeEmail} as ${metadata.role}`;
    case 'member_removed':
      return `Removed ${metadata.removedUserEmail} from the organization`;
    case 'member_role_updated':
      return `Changed ${metadata.updatedUserEmail}'s role from ${metadata.oldRole} to ${metadata.newRole}`;
    case 'invite_sent':
      return `Sent invitation to ${metadata.inviteeEmail}`;
    case 'invite_accepted':
      return `${metadata.inviteeEmail} accepted the invitation`;
    case 'invite_canceled':
      return `Cancelled invitation to ${metadata.inviteeEmail}`;
    case 'invite_resent':
      return `Re-sent invitation to ${metadata.inviteeEmail}`;
    case 'collection_created':
      return `Created collection "${metadata.collectionName || 'Untitled'}"`;
    case 'collection_updated':
      return `Updated collection "${metadata.collectionName || 'Untitled'}"`;
    case 'collection_deleted':
      return `Deleted collection "${metadata.collectionName || 'Untitled'}"`;
    case 'feed_created':
      return `Created feed "${metadata.feedTitle || 'Untitled'}"`;
    case 'feed_updated':
      return `Updated feed "${metadata.feedTitle || 'Untitled'}"`;
    case 'feed_deleted':
      return `Deleted feed "${metadata.feedTitle || 'Untitled'}"`;
    case 'organization_updated':
      return 'Updated organization settings';
    case 'subscription_updated':
      return `Changed subscription plan to ${metadata.newPlan}`;
    default:
      return `${action.replace(/_/g, ' ')} ${resource || ''}`;
  }
}

/**
 * Get activity type for icon display
 */
function getActivityType(action) {
  if (action.includes('member') || action.includes('invite')) {
    return 'user_management';
  } else if (action.includes('collection')) {
    return 'content';
  } else if (action.includes('feed')) {
    return 'content';
  } else if (action.includes('organization') || action.includes('subscription')) {
    return 'settings';
  } else {
    return 'system';
  }
}
