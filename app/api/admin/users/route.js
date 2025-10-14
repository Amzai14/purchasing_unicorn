import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, isSystemAdmin } from '@/lib/tenantContext';
import User from '@/models/User';
import Organization from '@/models/Organization';
import { dbConnect } from '@/lib/mongodb';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/users
 * Get all users (superadmin only)
 */
export const GET = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // SECURITY: Only superadmin can access this endpoint
    if (!isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied - superadmin role required' },
        { status: 403 }
      );
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all';
    const tenantId = searchParams.get('tenantId');

    // Build query
    let query = {};
    if (status !== 'all') {
      query.status = status;
    }
    if (tenantId) {
      query.tenantId = tenantId;
    }

    const users = await User.find(query)
      .select('-password -__v')
      .populate('tenantId', 'name tenantId', Organization)
      .sort({ createdAt: -1 });

    // Get statistics
    const stats = {
      total: await User.countDocuments(),
      pending: await User.countDocuments({ status: 'pending' }),
      active: await User.countDocuments({ status: 'active' }),
      withOrganization: await User.countDocuments({ tenantId: { $ne: null } }),
      withoutOrganization: await User.countDocuments({ tenantId: null })
    };

    return NextResponse.json({
      success: true,
      data: users,
      stats
    });

  } catch (error) {
    console.error('[API /api/admin/users GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get users' },
      { status: 500 }
    );
  }
});