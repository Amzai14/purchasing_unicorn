import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, isSystemAdmin } from '@/lib/tenantContext';
import { logUserManagementEvent, extractRequestInfo } from '@/services/auditService';
import User from '@/models/User';
import Organization from '@/models/Organization';
import { dbConnect } from '@/lib/mongodb';

/**
 * POST /api/admin/users/[userId]/assign-organization
 * Assign user to organization (superadmin only)
 */
export const POST = withTenantContext(async function(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // SECURITY: Only superadmin can assign users to organizations
    if (!isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied - superadmin role required' },
        { status: 403 }
      );
    }

    const { userId } = params;
    const body = await request.json();

    if (!body.organizationId || !body.organizationRole) {
      return NextResponse.json(
        { success: false, error: 'Organization ID and role are required' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Validate organization exists
    const organization = await Organization.findById(body.organizationId);
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Check if user is already in an organization
    if (user.tenantId && user.tenantId.toString() !== body.organizationId) {
      return NextResponse.json(
        { success: false, error: 'User is already assigned to another organization' },
        { status: 409 }
      );
    }

    // Validate organization role
    const validRoles = ['member', 'admin', 'owner'];
    if (!validRoles.includes(body.organizationRole)) {
      return NextResponse.json(
        { success: false, error: 'Invalid organization role' },
        { status: 400 }
      );
    }

    // If assigning as owner, check if org already has an owner
    if (body.organizationRole === 'owner' && organization.owner) {
      return NextResponse.json(
        { success: false, error: 'Organization already has an owner' },
        { status: 409 }
      );
    }

    // Update user
    const updateData = {
      tenantId: organization.tenantId,
      organizationRole: body.organizationRole,
      status: 'active'
    };

    await User.findByIdAndUpdate(userId, updateData);

    // Update organization if user is being made owner
    if (body.organizationRole === 'owner') {
      organization.owner = userId;
      organization.admins = [userId];
      await organization.save();
    } else if (body.organizationRole === 'admin') {
      // Add to admins if not already there
      if (!organization.admins.includes(userId)) {
        organization.admins.push(userId);
        await organization.save();
      }
    }

    // Get updated user data
    const updatedUser = await User.findById(userId)
      .select('-password -__v')
      .populate('tenantId', 'name tenantId', Organization);

    // Log audit event
    const requestInfo = extractRequestInfo(request);
    await logUserManagementEvent(
      authResult.user.id,
      organization.tenantId,
      'assign',
      userId,
      {
        organizationName: organization.name,
        organizationId: organization._id,
        assignedRole: body.organizationRole,
        previousTenantId: user.tenantId,
        operation: 'assign_user_to_organization'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'User successfully assigned to organization',
      data: updatedUser
    });

  } catch (error) {
    console.error('[API /api/admin/users/[userId]/assign-organization POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to assign user to organization' },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/admin/users/[userId]/assign-organization
 * Remove user from organization (superadmin only)
 */
export const DELETE = withTenantContext(async function(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // SECURITY: Only superadmin can remove users from organizations
    if (!isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied - superadmin role required' },
        { status: 403 }
      );
    }

    const { userId } = params;

    await dbConnect();

    // Get user and their current organization
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    if (!user.tenantId) {
      return NextResponse.json(
        { success: false, error: 'User is not assigned to any organization' },
        { status: 400 }
      );
    }

    const organization = await Organization.findOne({ tenantId: user.tenantId });
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    // If user is the owner, cannot remove them
    if (organization.owner && organization.owner.toString() === userId) {
      return NextResponse.json(
        { success: false, error: 'Cannot remove organization owner. Transfer ownership first.' },
        { status: 409 }
      );
    }

    // Remove user from organization
    await User.findByIdAndUpdate(userId, {
      $unset: { tenantId: 1, organizationRole: 1 },
      status: 'pending'
    });

    // Remove from admins if they were an admin
    if (organization.admins.includes(userId)) {
      organization.admins = organization.admins.filter(adminId => adminId.toString() !== userId);
      await organization.save();
    }

    // Log audit event
    const requestInfo = extractRequestInfo(request);
    await logUserManagementEvent(
      authResult.user.id,
      organization.tenantId,
      'unassign',
      userId,
      {
        organizationName: organization.name,
        organizationId: organization._id,
        previousRole: user.organizationRole,
        operation: 'remove_user_from_organization'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'User successfully removed from organization'
    });

  } catch (error) {
    console.error('[API /api/admin/users/[userId]/assign-organization DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to remove user from organization' },
      { status: 500 }
    );
  }
});
