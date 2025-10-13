import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';
import { logUserManagementEvent } from '@/services/auditService';

/**
 * POST /api/admin/organization/users/bulk
 * Bulk operations on users (organization admin only)
 */
export const POST = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { tenantContext } = request;
    const { user } = authResult;

    // Check if user is organization admin or owner
    if (user.organizationRole !== 'admin' && user.organizationRole !== 'owner') {
      return NextResponse.json(
        { success: false, error: 'Access denied - organization admin required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { operation, userIds, data } = body;

    if (!operation || !userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Operation, userIds array, and data are required' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Verify all users exist in the organization
    const users = await User.find({
      _id: { $in: userIds },
      tenantId: tenantContext.tenantId
    });

    if (users.length !== userIds.length) {
      return NextResponse.json(
        { success: false, error: 'Some users not found in organization' },
        { status: 404 }
      );
    }

    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };

    let result;
    let operationName;

    switch (operation) {
      case 'updateRole':
        if (!data.organizationRole) {
          return NextResponse.json(
            { success: false, error: 'organizationRole is required for updateRole operation' },
            { status: 400 }
          );
        }
        
        result = await User.updateMany(
          { _id: { $in: userIds }, tenantId: tenantContext.tenantId },
          { 
            organizationRole: data.organizationRole,
            updatedAt: new Date()
          }
        );
        operationName = 'bulk_update_role';
        break;

      case 'updateDepartment':
        if (!data.department) {
          return NextResponse.json(
            { success: false, error: 'department is required for updateDepartment operation' },
            { status: 400 }
          );
        }
        
        result = await User.updateMany(
          { _id: { $in: userIds }, tenantId: tenantContext.tenantId },
          { 
            department: data.department,
            updatedAt: new Date()
          }
        );
        operationName = 'bulk_update_department';
        break;

      case 'deactivate':
        result = await User.updateMany(
          { _id: { $in: userIds }, tenantId: tenantContext.tenantId },
          { 
            status: 'deactivated',
            deactivatedAt: new Date(),
            deactivatedBy: user.id,
            updatedAt: new Date()
          }
        );
        operationName = 'bulk_deactivate_users';
        break;

      case 'reactivate':
        result = await User.updateMany(
          { _id: { $in: userIds }, tenantId: tenantContext.tenantId },
          { 
            status: 'active',
            deactivatedAt: null,
            deactivatedBy: null,
            updatedAt: new Date()
          }
        );
        operationName = 'bulk_reactivate_users';
        break;

      case 'updatePermissions':
        if (!data.permissions) {
          return NextResponse.json(
            { success: false, error: 'permissions object is required for updatePermissions operation' },
            { status: 400 }
          );
        }
        
        const updateData = {
          updatedAt: new Date()
        };
        
        if (data.permissions.canCreateCollections !== undefined) {
          updateData.canCreateCollections = data.permissions.canCreateCollections;
        }
        if (data.permissions.canShareCollections !== undefined) {
          updateData.canShareCollections = data.permissions.canShareCollections;
        }
        if (data.permissions.canInviteUsers !== undefined) {
          updateData.canInviteUsers = data.permissions.canInviteUsers;
        }
        if (data.permissions.canManageFeeds !== undefined) {
          updateData.canManageFeeds = data.permissions.canManageFeeds;
        }
        
        result = await User.updateMany(
          { _id: { $in: userIds }, tenantId: tenantContext.tenantId },
          updateData
        );
        operationName = 'bulk_update_permissions';
        break;

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid operation. Supported operations: updateRole, updateDepartment, deactivate, reactivate, updatePermissions' },
          { status: 400 }
        );
    }

    // Log audit event
    await logUserManagementEvent(
      user.id,
      tenantContext.tenantId,
      operationName,
      null,
      {
        operation,
        affectedUserIds: userIds,
        affectedUserCount: userIds.length,
        operationData: data,
        operation: `bulk_${operation}_users`
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: `Bulk operation completed successfully`,
      data: {
        operation,
        affectedCount: result.modifiedCount,
        totalRequested: userIds.length
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/bulk POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to perform bulk operation' },
      { status: 500 }
    );
  }
});
