import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';
import { logUserManagementEvent } from '@/services/auditService';

/**
 * GET /api/admin/organization/users/[userId]
 * Get user details (organization admin only)
 */
export const GET = withTenantContext(async (request, { params }) => {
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

    // Find user in the organization
    const targetUser = await User.findOne({ 
      _id: userId, 
      tenantId: tenantContext.tenantId 
    }).select('-password -__v');

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: targetUser
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/[userId] GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch user details' },
      { status: 500 }
    );
  }
});

/**
 * PUT /api/admin/organization/users/[userId]
 * Update user details (organization admin only)
 */
export const PUT = withTenantContext(async (request, { params }) => {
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

    const body = await request.json();
    console.log('[API] User update request body:', body);
    
    const { 
      organizationRole,
      firstName,
      lastName,
      email,
      jobTitle,
      department,
      phone,
      mobilePhone,
      officeLocation,
      canCreateCollections,
      canShareCollections,
      canInviteUsers,
      canManageFeeds,
      emailNotifications,
      notificationFrequency,
      languagePreference,
      timezone
    } = body;

    if (!organizationRole) {
      return NextResponse.json(
        { success: false, error: 'Organization role is required' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find the target user
    const targetUser = await User.findOne({ 
      _id: userId, 
      tenantId: tenantContext.tenantId 
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found in organization' },
        { status: 404 }
      );
    }

    // Prevent changing owner role
    if (targetUser.organizationRole === 'owner') {
      return NextResponse.json(
        { success: false, error: 'Cannot modify owner role' },
        { status: 400 }
      );
    }

    // Prevent non-owners from creating admins
    if (organizationRole === 'admin' && user.organizationRole !== 'owner') {
      return NextResponse.json(
        { success: false, error: 'Only organization owners can assign admin roles' },
        { status: 403 }
      );
    }

    const oldRole = targetUser.organizationRole;
    
    // Update all user fields
    targetUser.firstName = firstName;
    targetUser.lastName = lastName;
    targetUser.email = email;
    targetUser.jobTitle = jobTitle;
    targetUser.department = department;
    targetUser.phone = phone;
    targetUser.mobilePhone = mobilePhone;
    targetUser.officeLocation = officeLocation;
    targetUser.organizationRole = organizationRole;
    targetUser.canCreateCollections = canCreateCollections;
    targetUser.canShareCollections = canShareCollections;
    targetUser.canInviteUsers = canInviteUsers;
    targetUser.canManageFeeds = canManageFeeds;
    targetUser.emailNotifications = emailNotifications;
    targetUser.notificationFrequency = notificationFrequency;
    targetUser.languagePreference = languagePreference;
    targetUser.timezone = timezone;
    
    await targetUser.save();

    // Log audit event
    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };

    await logUserManagementEvent(
      user.id,
      tenantContext.tenantId,
      'update',
      targetUser._id,
      {
        userEmail: targetUser.email,
        oldRole,
        newRole: organizationRole,
        operation: 'update_user_details',
        updatedFields: {
          firstName,
          lastName,
          email,
          jobTitle,
          department,
          phone,
          mobilePhone,
          officeLocation,
          organizationRole,
          canCreateCollections,
          canShareCollections,
          canInviteUsers,
          canManageFeeds,
          emailNotifications,
          notificationFrequency,
          languagePreference,
          timezone
        }
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'User details updated successfully',
      data: {
        id: targetUser._id,
        email: targetUser.email,
        firstName: targetUser.firstName,
        lastName: targetUser.lastName,
        jobTitle: targetUser.jobTitle,
        department: targetUser.department,
        organizationRole: targetUser.organizationRole
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/[userId] PUT] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update user role' },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/admin/organization/users/[userId]
 * Remove user from organization (organization admin only)
 */
export const DELETE = withTenantContext(async (request, { params }) => {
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

    // Find the target user
    const targetUser = await User.findOne({ 
      _id: userId, 
      tenantId: tenantContext.tenantId 
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found in organization' },
        { status: 404 }
      );
    }

    // Prevent removing owner
    if (targetUser.organizationRole === 'owner') {
      return NextResponse.json(
        { success: false, error: 'Cannot remove organization owner' },
        { status: 400 }
      );
    }

    // Prevent removing yourself
    if (targetUser._id.toString() === user.id) {
      return NextResponse.json(
        { success: false, error: 'Cannot remove yourself from organization' },
        { status: 400 }
      );
    }

    // Remove user from organization
    targetUser.tenantId = null;
    targetUser.organizationRole = null;
    targetUser.status = 'pending';
    await targetUser.save();

    // Log audit event
    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };

    await logUserManagementEvent(
      user.id,
      tenantContext.tenantId,
      'remove_user',
      targetUser._id,
      {
        userEmail: targetUser.email,
        userRole: targetUser.organizationRole,
        operation: 'remove_user_from_organization'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'User removed from organization successfully',
      data: {
        id: targetUser._id,
        email: targetUser.email,
        firstName: targetUser.firstName,
        lastName: targetUser.lastName
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/[userId] DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to remove user' },
      { status: 500 }
    );
  }
});
