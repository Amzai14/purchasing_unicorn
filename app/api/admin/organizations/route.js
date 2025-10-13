import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, getTenantContext, isSystemAdmin } from '@/lib/tenantContext';
import { createOrganization } from '@/services/organizationService';
import { logOrganizationEvent, extractRequestInfo } from '@/services/auditService';
import Organization from '@/models/Organization';
import { dbConnect } from '@/lib/mongodb';

/**
 * GET /api/admin/organizations
 * Get all organizations (superadmin only)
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

    const organizations = await Organization.find({})
      .populate('owner', 'firstName lastName email')
      .select('-__v')
      .sort({ createdAt: -1 });

    // Log audit event
    const requestInfo = extractRequestInfo(request);
    await logOrganizationEvent(
      authResult.user.id,
      'system', // System-wide operation
      'read',
      null,
      { 
        totalOrganizations: organizations.length,
        operation: 'list_all_organizations'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      data: organizations
    });

  } catch (error) {
    console.error('[API /api/admin/organizations GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get organizations' },
      { status: 500 }
    );
  }
});

/**
 * POST /api/admin/organizations
 * Create a new organization (superadmin only)
 */
export const POST = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // SECURITY: Only superadmin can create organizations
    if (!isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied - superadmin role required' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Validate required fields
    if (!body.name || !body.subdomain || !body.ownerId) {
      return NextResponse.json(
        { success: false, error: 'Organization name, subdomain, and owner ID are required' },
        { status: 400 }
      );
    }

    // Validate that owner user exists
    const owner = await User.findById(body.ownerId);
    if (!owner) {
      return NextResponse.json(
        { success: false, error: 'Owner user not found' },
        { status: 404 }
      );
    }

    // Check if subdomain already exists
    const existingOrg = await Organization.findOne({ subdomain: body.subdomain });
    if (existingOrg) {
      return NextResponse.json(
        { success: false, error: 'Organization with this subdomain already exists' },
        { status: 409 }
      );
    }

    // Create organization data
    const organizationData = {
      name: body.name,
      description: body.description || '',
      subdomain: body.subdomain,
      tenantId: body.subdomain, // Use subdomain as tenantId
      dataRegion: body.dataRegion || 'EU',
      subscriptionPlan: 'free',
      subscriptionStatus: 'active',
      status: 'active'
    };

    // Create organization with specified owner
    const organization = await createOrganization(organizationData, body.ownerId);

    // Log audit event
    const requestInfo = extractRequestInfo(request);
    await logOrganizationEvent(
      authResult.user.id,
      organization.tenantId,
      'create',
      organization._id,
      {
        organizationName: organization.name,
        subdomain: organization.subdomain,
        dataRegion: organization.dataRegion,
        operation: 'create_organization'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'Organization created successfully',
      data: organization
    }, { status: 201 });

  } catch (error) {
    console.error('[API /api/admin/organizations POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create organization' },
      { status: 500 }
    );
  }
});
