import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import Organization from '@/models/Organization';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/organization/users?tenantId=xxx
 * Get users for a specific organization (superadmin only)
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
    let tokenData; // Ensure tokenData is available outside the try block
    try {
      console.log('[API /api/admin/organization/users] Auth token found, length:', authToken.length);
      console.log('[API /api/admin/organization/users] Token preview:', authToken.substring(0, 50) + '...');
      
      // Check if it's a JWT token (3 parts) or a simple base64 token (1 part)
      const tokenParts = authToken.split('.');
      console.log('[API /api/admin/organization/users] Token parts count:', tokenParts.length);
      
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
        console.error('[API /api/admin/organization/users] Invalid token format, parts:', tokenParts.length);
        console.error('[API /api/admin/organization/users] Token content:', authToken);
        return NextResponse.json(
          { success: false, error: 'Invalid token format' },
          { status: 401 }
        );
      }
      
      console.log('[API /api/admin/organization/users] Full token data:', tokenData);
      
      // If token doesn't have role info (old token), fetch from database
      let userRole = tokenData.role;
      let userOrgRole = tokenData.organizationRole;
      
      if (!userRole || !userOrgRole) {
        console.log('[API /api/admin/organization/users] Token missing role info, fetching from database...');
        const User = (await import('@/models/User')).default;
        const user = await User.findById(tokenData.userId).select('role organizationRole');
        if (user) {
          userRole = user.role;
          userOrgRole = user.organizationRole;
          console.log('[API /api/admin/organization/users] Database user data:', {
            role: userRole,
            organizationRole: userOrgRole
          });
        }
      }
      
      console.log('[API /api/admin/organization/users] Final user data:', { 
        userId: tokenData.userId, 
        role: userRole,
        organizationRole: userOrgRole 
      });
      
      // Allow superadmin or organization admin/owner
      const isSuperadmin = userRole === 'superadmin';
      const isOrgAdmin = userOrgRole === 'admin' || userOrgRole === 'owner';
      
      console.log('[API /api/admin/organization/users] Access check:', {
        isSuperadmin,
        isOrgAdmin,
        userRole: userRole,
        organizationRole: userOrgRole,
        hasAccess: isSuperadmin || isOrgAdmin
      });
      
      if (!isSuperadmin && !isOrgAdmin) {
        console.error('[API /api/admin/organization/users] Access denied:', { 
          userRole: userRole, 
          organizationRole: userOrgRole,
          isSuperadmin,
          isOrgAdmin
        });
        return NextResponse.json(
          { success: false, error: 'Access denied - superadmin or organization admin required' },
          { status: 403 }
        );
      }
      
      console.log('[API /api/admin/organization/users] Authentication successful for user:', userRole);
    } catch (tokenError) {
      console.error('[API /api/admin/organization/users] Token parsing error:', tokenError);
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    // Get tenantId from query parameters (for superadmin) or from authenticated user (for org admin)
    const { searchParams } = new URL(request.url);
    const queryTenantId = searchParams.get('tenantId');
    
    let organization;
    let tenantId;
    
    if (queryTenantId) {
      // Superadmin accessing specific organization
      tenantId = queryTenantId;
      organization = await Organization.findOne({ tenantId });
    } else {
      // Org admin accessing their own organization - get from token
      if (!tokenData.tenantId) {
        return NextResponse.json(
          { success: false, error: 'User not assigned to any organization' },
          { status: 400 }
        );
      }
      tenantId = tokenData.tenantId;
      
      console.log('[API /api/admin/organization/users] Org admin tenantId:', {
        tenantId,
        type: typeof tenantId,
        length: tenantId?.length
      });
      
      // Handle both ObjectId and string tenantId formats
      if (typeof tenantId === 'string' && tenantId.length === 24) {
        // Looks like ObjectId, try to find by _id
        console.log('[API /api/admin/organization/users] Looking for organization by _id:', tenantId);
        organization = await Organization.findById(tenantId);
      } else {
        // Looks like string tenantId, find by tenantId field
        console.log('[API /api/admin/organization/users] Looking for organization by tenantId field:', tenantId);
        organization = await Organization.findOne({ tenantId });
      }
      
      console.log('[API /api/admin/organization/users] Organization found:', organization ? 'Yes' : 'No');
    }

    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

  // Fetch users for this organization (compat: match both ObjectId and legacy string tenantId)
  const users = await User.find({
    $or: [
      { tenantId: organization._id },
      { tenantId: organization._id.toString() },
      { tenantId: organization.tenantId }
    ]
  })
      .select('-password -invitationToken')
      .sort({ createdAt: -1 });

    console.log('[API /api/admin/organization/users] Fetched users:', {
      tenantId,
      organizationName: organization.name,
      userCount: users.length
    });

    return NextResponse.json({
      success: true,
      data: users
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch users' },
      { status: 500 }
    );
  }
};