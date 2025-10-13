import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Organization from '@/models/Organization';
import User from '@/models/User';

/**
 * GET /api/admin/organizations/[tenantId]
 * Get organization details by tenantId (superadmin only)
 */
export const GET = async (request, { params }) => {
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
      console.log('[API /api/admin/organizations/[tenantId]] Auth token found, length:', authToken.length);
      console.log('[API /api/admin/organizations/[tenantId]] Token preview:', authToken.substring(0, 50) + '...');
      
      let tokenData;
      
      // Check if it's a JWT token (3 parts) or a simple base64 token (1 part)
      const tokenParts = authToken.split('.');
      console.log('[API /api/admin/organizations/[tenantId]] Token parts count:', tokenParts.length);
      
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
        console.error('[API /api/admin/organizations/[tenantId]] Invalid token format, parts:', tokenParts.length);
        console.error('[API /api/admin/organizations/[tenantId]] Token content:', authToken);
        return NextResponse.json(
          { success: false, error: 'Invalid token format' },
          { status: 401 }
        );
      }
      
      console.log('[API /api/admin/organizations/[tenantId]] Token data:', { userId: tokenData.userId, role: tokenData.role });
      
      const user = await User.findById(tokenData.userId).select('role');
      if (!user || user.role !== 'superadmin') {
        console.error('[API /api/admin/organizations/[tenantId]] User not found or not superadmin:', { user: user?.role });
        return NextResponse.json(
          { success: false, error: 'Access denied - superadmin role required' },
          { status: 403 }
        );
      }
      
      console.log('[API /api/admin/organizations/[tenantId]] Authentication successful for user:', user.role);
    } catch (tokenError) {
      console.error('[API /api/admin/organizations/[tenantId]] Token parsing error:', tokenError);
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    const { tenantId } = params;

    // Find organization by tenantId
    const organization = await Organization.findOne({ tenantId })
      .select('-__v');

    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    console.log('[API /api/admin/organizations/[tenantId]] Fetched organization:', {
      tenantId,
      organizationName: organization.name
    });

    return NextResponse.json({
      success: true,
      data: organization
    });

  } catch (error) {
    console.error('[API /api/admin/organizations/[tenantId]] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch organization' },
      { status: 500 }
    );
  }
};
