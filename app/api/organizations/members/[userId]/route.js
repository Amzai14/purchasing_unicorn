import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { getTenantContext } from '@/lib/tenantContext';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Organization from '@/models/Organization';
import { logOrganizationEvent, extractRequestInfo } from '@/services/auditService';
import { decrementUsage } from '@/services/quotaService';

/**
 * DELETE /api/organizations/members/[userId]
 * Remove a member from the organization
 */
export async function DELETE(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { tenantId, organizationId } = getTenantContext();
    const { userId } = params;
    const currentUserId = authResult.user.id;

    if (!tenantId || !organizationId) {
      return NextResponse.json(
        { success: false, error: 'Organization context not found' },
        { status: 400 }
      );
    }

    // Only owners and admins can remove members
    if (!['owner', 'admin'].includes(authResult.user.organizationRole)) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions to remove members' },
        { status: 403 }
      );
    }

    // Cannot remove yourself
    if (userId === currentUserId) {
      return NextResponse.json(
        { success: false, error: 'You cannot remove yourself from the organization' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find the user to remove
    const userToRemove = await User.findById(userId);
    if (!userToRemove) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Verify user belongs to this organization
    if (userToRemove.tenantId !== tenantId) {
      return NextResponse.json(
        { success: false, error: 'User does not belong to this organization' },
        { status: 400 }
      );
    }

    // Get organization to check if user is owner
    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Only owners can remove other owners, admins can remove members
    if (userToRemove.organizationRole === 'owner' && authResult.user.organizationRole !== 'owner') {
      return NextResponse.json(
        { success: false, error: 'Only owners can remove other owners' },
        { status: 403 }
      );
    }

    // Cannot remove the last owner
    if (userToRemove.organizationRole === 'owner') {
      const ownerCount = await User.countDocuments({
        tenantId: tenantId,
        organizationRole: 'owner'
      });
      
      if (ownerCount <= 1) {
        return NextResponse.json(
          { success: false, error: 'Cannot remove the last owner of the organization' },
          { status: 400 }
        );
      }
    }

    // Remove user from organization
    await User.findByIdAndUpdate(userId, {
      tenantId: null,
      organizationRole: null,
      status: 'inactive'
    });

    // Remove from organization's admins array if they were an admin
    if (userToRemove.organizationRole === 'admin') {
      await organization.removeAdmin(userId);
    }

    // Decrement usage counter
    try {
      await decrementUsage(tenantId, 'users', 1);
    } catch (usageError) {
      console.error('Failed to decrement usage counter:', usageError);
      // Don't fail the removal if usage tracking fails
    }

    // Log audit event
    const requestInfo = extractRequestInfo(request);
    await logOrganizationEvent(
      currentUserId,
      tenantId,
      'member_removed',
      organizationId,
      {
        removedUserId: userId,
        removedUserEmail: userToRemove.email,
        removedUserRole: userToRemove.organizationRole,
        operation: 'remove_member'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'Member removed successfully'
    });

  } catch (error) {
    console.error('[API /api/organizations/members/[userId] DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to remove member' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/organizations/members/[userId]
 * Update member role
 */
export async function PUT(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { tenantId, organizationId } = getTenantContext();
    const { userId } = params;
    const currentUserId = authResult.user.id;
    const { role } = await request.json();

    if (!tenantId || !organizationId) {
      return NextResponse.json(
        { success: false, error: 'Organization context not found' },
        { status: 400 }
      );
    }

    // Only owners and admins can update member roles
    if (!['owner', 'admin'].includes(authResult.user.organizationRole)) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions to update member roles' },
        { status: 403 }
      );
    }

    // Cannot change your own role
    if (userId === currentUserId) {
      return NextResponse.json(
        { success: false, error: 'You cannot change your own role' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find the user to update
    const userToUpdate = await User.findById(userId);
    if (!userToUpdate) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Verify user belongs to this organization
    if (userToUpdate.tenantId !== tenantId) {
      return NextResponse.json(
        { success: false, error: 'User does not belong to this organization' },
        { status: 400 }
      );
    }

    // Get organization
    const organization = await Organization.findByTenantId(tenantId);
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Only owners can change roles to/from owner
    if ((userToUpdate.organizationRole === 'owner' || role === 'owner') && authResult.user.organizationRole !== 'owner') {
      return NextResponse.json(
        { success: false, error: 'Only owners can change owner roles' },
        { status: 403 }
      );
    }

    const oldRole = userToUpdate.organizationRole;

    // Update user role
    await User.findByIdAndUpdate(userId, {
      organizationRole: role
    });

    // Update organization admins array
    if (oldRole === 'admin' && role !== 'admin') {
      await organization.removeAdmin(userId);
    } else if (oldRole !== 'admin' && role === 'admin') {
      await organization.addAdmin(userId);
    }

    // Log audit event
    const requestInfo = extractRequestInfo(request);
    await logOrganizationEvent(
      currentUserId,
      tenantId,
      'member_role_updated',
      organizationId,
      {
        updatedUserId: userId,
        updatedUserEmail: userToUpdate.email,
        oldRole: oldRole,
        newRole: role,
        operation: 'update_member_role'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'Member role updated successfully'
    });

  } catch (error) {
    console.error('[API /api/organizations/members/[userId] PUT] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update member role' },
      { status: 500 }
    );
  }
}
