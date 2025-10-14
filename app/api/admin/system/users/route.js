import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';
import Organization from '@/models/Organization';

/**
 * GET /api/admin/system/users
 * Get all users across all organizations for superadmin
 */
export const GET = async (request) => {
  try {
    await connectDB();

    // Get auth token from cookies
    const cookieHeader = request.headers.get('cookie');
    if (!cookieHeader) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      acc[key] = value;
      return acc;
    }, {});
    
    let authToken = cookies['auth-token'];
    if (!authToken) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // URL decode the token in case it's encoded
    try {
      authToken = decodeURIComponent(authToken);
    } catch (e) {
      // If decoding fails, use the original token
    }

    // Parse token to get user info
    try {
      console.log('[API /api/admin/system/users] Auth token found, length:', authToken.length);
      console.log('[API /api/admin/system/users] Token preview:', authToken.substring(0, 50) + '...');
      
      let tokenData;
      
      // Check if it's a JWT token (3 parts) or a simple base64 token (1 part)
      const tokenParts = authToken.split('.');
      console.log('[API /api/admin/system/users] Token parts count:', tokenParts.length);
      
      if (tokenParts.length === 3) {
        // JWT token format
        const payload = tokenParts[1];
        const paddedPayload = payload + '='.repeat((4 - payload.length % 4) % 4);
        tokenData = JSON.parse(Buffer.from(paddedPayload, 'base64').toString('utf-8'));
      } else if (tokenParts.length === 1) {
        // Simple base64 token format (used by login route)
        const paddedToken = authToken + '='.repeat((4 - authToken.length % 4) % 4);
        tokenData = JSON.parse(Buffer.from(paddedToken, 'base64').toString('utf-8'));
      } else {
        console.error('[API /api/admin/system/users] Invalid token format, parts:', tokenParts.length);
        console.error('[API /api/admin/system/users] Token content:', authToken);
        return NextResponse.json(
          { success: false, error: 'Invalid token format' },
          { status: 401 }
        );
      }
      
      const user = await User.findById(tokenData.userId).select('role');
      if (!user || user.role !== 'superadmin') {
        return NextResponse.json(
          { success: false, error: 'Access denied - superadmin role required' },
          { status: 403 }
        );
      }
    } catch (tokenError) {
      console.error('[API /api/admin/system/users] Token parsing error:', tokenError);
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    // Fetch all users with organization information
    const users = await User.find({})
      .select('-password -invitationToken')
      .populate('tenantId', 'name tenantId subdomain')
      .sort({ createdAt: -1 });

    // Fetch all organizations for reference
    const organizations = await Organization.find({})
      .select('name tenantId subdomain subscriptionPlan status')
      .sort({ name: 1 });

    // Group users by organization
    const usersByOrganization = {};
    const pendingUsers = [];
    const stats = {
      total: users.length,
      withOrganization: 0,
      withoutOrganization: 0,
      byRole: {},
      byStatus: {}
    };

    users.forEach(user => {
      // Update statistics
      stats.byRole[user.role] = (stats.byRole[user.role] || 0) + 1;
      stats.byStatus[user.status] = (stats.byStatus[user.status] || 0) + 1;

      if (user.tenantId) {
        stats.withOrganization++;
        const orgId = user.tenantId._id.toString();
        if (!usersByOrganization[orgId]) {
          usersByOrganization[orgId] = {
            organization: user.tenantId,
            users: []
          };
        }
        usersByOrganization[orgId].users.push(user);
      } else {
        stats.withoutOrganization++;
        pendingUsers.push(user);
      }
    });

    // Convert to array format
    const organizationUsers = Object.values(usersByOrganization);

    console.log('[API /api/admin/system/users] Fetched users:', {
      totalUsers: users.length,
      organizations: organizations.length,
      usersByOrg: organizationUsers.length,
      pendingUsers: pendingUsers.length
    });

    return NextResponse.json({
      success: true,
      data: {
        users: users,
        organizations: organizations,
        usersByOrganization: organizationUsers,
        pendingUsers: pendingUsers,
        stats: stats
      }
    });

  } catch (error) {
    console.error('[API /api/admin/system/users] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch users' },
      { status: 500 }
    );
  }
};
