import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';
import { logUserManagementEvent } from '@/services/auditService';
import crypto from 'crypto';

/**
 * POST /api/admin/organization/users/invite
 * Invite new user to organization (organization admin only)
 */
export const POST = withTenantContext(async function(request) {
  try {
    console.log('[API /api/admin/organization/users/invite] Starting invite process...');
    
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { tenantContext } = request;
    const { user } = authResult;
    
    console.log('[API /api/admin/organization/users/invite] Auth successful:', {
      userId: user.id,
      userRole: user.role,
      organizationRole: user.organizationRole,
      tenantContext: tenantContext ? 'present' : 'missing'
    });

    // Determine target organization context
    const isSuperadmin = user.role === 'superadmin';
    const { searchParams } = new URL(request.url);
    const queryTenantId = searchParams.get('tenantId');
    
    console.log('[API /api/admin/organization/users/invite] Determining target org:', {
      isSuperadmin,
      queryTenantId,
      hasTenantContext: !!tenantContext,
      tenantContextTenantId: tenantContext?.tenantId
    });

    let targetOrganization = null;
    if (isSuperadmin) {
      // Superadmin must specify tenantId in query (either org._id or org.tenantId)
      if (!queryTenantId) {
        return NextResponse.json(
          { success: false, error: 'Tenant ID is required for superadmin invitations' },
          { status: 400 }
        );
      }
      // Resolve organization by _id or tenantId (string)
      if (queryTenantId.length === 24) {
        targetOrganization = await (await import('@/models/Organization')).default.findById(queryTenantId);
      }
      if (!targetOrganization) {
        targetOrganization = await (await import('@/models/Organization')).default.findOne({ tenantId: queryTenantId });
      }
      if (!targetOrganization) {
        return NextResponse.json(
          { success: false, error: 'Organization not found' },
          { status: 404 }
        );
      }
    } else {
      // Org admin must belong to an organization
      if (!tenantContext?.tenantId) {
        console.log('[API /api/admin/organization/users/invite] ERROR: Organization context missing');
        return NextResponse.json(
          { success: false, error: 'Organization context missing' },
          { status: 400 }
        );
      }
      
      console.log('[API /api/admin/organization/users/invite] Getting target org:', {
        fromContext: !!tenantContext.organization,
        tenantId: tenantContext.tenantId
      });
      
      targetOrganization = tenantContext.organization;
      if (!targetOrganization) {
        // Fallback fetch
        console.log('[API /api/admin/organization/users/invite] Fetching org from DB...');
        const Organization = (await import('@/models/Organization')).default;
        // Try by ObjectId first when it looks like one
        if (typeof tenantContext.tenantId === 'string' && tenantContext.tenantId.length === 24) {
          try {
            targetOrganization = await Organization.findById(tenantContext.tenantId);
          } catch (_) {}
        } else {
          // If tenantId was set to org._id earlier, ensure string compare
          try {
            targetOrganization = await Organization.findById(tenantContext.tenantId);
          } catch (_) {}
        }
        // Fallback to legacy string tenantId
        if (!targetOrganization) {
          try {
            targetOrganization = await Organization.findOne({ tenantId: tenantContext.tenantId });
          } catch (_) {}
        }
        console.log('[API /api/admin/organization/users/invite] Fetched org:', targetOrganization ? 'found' : 'not found');
      }
      
      if (!targetOrganization) {
        console.log('[API /api/admin/organization/users/invite] ERROR: Target organization not found');
        return NextResponse.json(
          { success: false, error: 'Organization not found' },
          { status: 404 }
        );
      }
      
      // Check if user is organization admin or owner
      console.log('[API /api/admin/organization/users/invite] Checking org role:', user.organizationRole);
      if (user.organizationRole !== 'admin' && user.organizationRole !== 'owner') {
        console.log('[API /api/admin/organization/users/invite] ERROR: Access denied - not admin/owner');
        return NextResponse.json(
          { success: false, error: 'Access denied - organization admin required' },
          { status: 403 }
        );
      }
      
      console.log('[API /api/admin/organization/users/invite] Authorization passed, target org:', targetOrganization._id);
    }

    const body = await request.json();
    console.log('[API /api/admin/organization/users/invite] Request body:', JSON.stringify(body, null, 2));
    
    const {
      email,
      firstName,
      lastName,
      jobTitle,
      department,
      organizationRole = 'member',
      permissions = {},
      sendInvitationEmail = true
    } = body;

    console.log('[API /api/admin/organization/users/invite] Parsed fields:', {
      email,
      firstName,
      lastName,
      jobTitle,
      department,
      organizationRole,
      permissions,
      sendInvitationEmail
    });

    if (!email || !firstName || !lastName) {
      console.log('[API /api/admin/organization/users/invite] Validation failed:', {
        email: !!email,
        firstName: !!firstName,
        lastName: !!lastName
      });
      return NextResponse.json(
        { success: false, error: 'Email, first name, and last name are required' },
        { status: 400 }
      );
    }
    
    console.log('[API /api/admin/organization/users/invite] Validation passed, proceeding...');

    await dbConnect();
    console.log('[API /api/admin/organization/users/invite] Database connected');

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    console.log('[API /api/admin/organization/users/invite] Existing user check:', {
      email: email.toLowerCase(),
      existingUser: existingUser ? 'found' : 'not found'
    });
    if (existingUser) {
      const existingTid = existingUser.tenantId ? existingUser.tenantId.toString() : null;
      const targetTid = targetOrganization?._id ? targetOrganization._id.toString() : (tenantContext?.tenantId?.toString() || null);
      console.log('[API /api/admin/organization/users/invite] Existing user tenant compare:', { existingTid, targetTid });
      if (existingTid && targetTid && existingTid === targetTid) {
        console.log('[API /api/admin/organization/users/invite] Rejecting: already member of this organization');
        return NextResponse.json(
          { success: false, error: 'User is already a member of this organization' },
          { status: 400 }
        );
      } else if (existingUser.tenantId) {
        console.log('[API /api/admin/organization/users/invite] Rejecting: already member of another organization');
        return NextResponse.json(
          { success: false, error: 'User is already a member of another organization' },
          { status: 400 }
        );
      }
    }

    // Generate invitation token
    const invitationToken = crypto.randomBytes(32).toString('hex');
    const invitationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    let targetUser;
    if (existingUser) {
      // Update existing user with invitation details
      targetUser = existingUser;
      // Ensure tenantId is always an ObjectId of the organization
      targetUser.tenantId = targetOrganization?._id || tenantContext.tenantId;
      targetUser.organizationRole = organizationRole;
      targetUser.status = 'pending';
      targetUser.invitationToken = invitationToken;
      targetUser.invitationExpires = invitationExpires;
      targetUser.invitedBy = user.id;
      targetUser.invitedAt = new Date();
    } else {
      // Create new user
      targetUser = new User({
        email: email.toLowerCase(),
        firstName,
        lastName,
        jobTitle,
        department,
        // Ensure tenantId is always an ObjectId of the organization
        tenantId: targetOrganization?._id || tenantContext.tenantId,
        organizationRole,
        status: 'pending',
        invitationToken,
        invitationExpires,
        invitedBy: user.id,
        invitedAt: new Date(),
        // Set permissions
        canCreateCollections: permissions.canCreateCollections ?? true,
        canShareCollections: permissions.canShareCollections ?? true,
        canInviteUsers: permissions.canInviteUsers ?? false,
        canManageFeeds: permissions.canManageFeeds ?? true,
        // Set preferences
        emailNotifications: true,
        notificationFrequency: 'daily',
        languagePreference: 'fr',
        timezone: 'Europe/Paris'
      });
    }

    await targetUser.save();

    // Log audit event
    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };

    await logUserManagementEvent(
      user.id,
      (targetOrganization?._id || tenantContext.tenantId),
      'invite_user',
      targetUser._id,
      {
        userEmail: targetUser.email,
        organizationRole,
        invitationToken: invitationToken.substring(0, 8) + '...', // Log partial token for security
        operation: 'invite_user_to_organization'
      },
      requestInfo
    );

    // TODO: Send invitation email
    if (sendInvitationEmail) {
      // This would integrate with your email service
      console.log(`[INVITATION] Would send email to ${email} with token: ${invitationToken}`);
    }

    return NextResponse.json({
      success: true,
      message: 'User invitation sent successfully',
      data: {
        id: targetUser._id,
        email: targetUser.email,
        firstName: targetUser.firstName,
        lastName: targetUser.lastName,
        organizationRole: targetUser.organizationRole,
        status: targetUser.status,
        invitationExpires: targetUser.invitationExpires
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/invite POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send invitation' },
      { status: 500 }
    );
  }
});
