import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';
import { logUserManagementEvent } from '@/services/auditService';
import crypto from 'crypto';

/**
 * Convert string values to boolean
 */
function convertToBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lowerValue = value.toLowerCase().trim();
    return lowerValue === 'true' || lowerValue === 'yes' || lowerValue === '1';
  }
  return false;
}

/**
 * POST /api/admin/organization/users/import
 * Import users from CSV (organization admin only)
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
    const { users, sendInvitations = true } = body;

    if (!users || !Array.isArray(users) || users.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Users array is required' },
        { status: 400 }
      );
    }

    await dbConnect();

    const results = {
      success: [],
      errors: [],
      skipped: []
    };

    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };

    for (let i = 0; i < users.length; i++) {
      const userData = users[i];
      
      console.log('[CSV IMPORT] Processing user data:', {
        row: i + 1,
        userData,
        tenantId: tenantContext.tenantId
      });
      
      try {
        // Validate required fields
        if (!userData.email || !userData.firstName || !userData.lastName) {
          results.errors.push({
            row: i + 1,
            email: userData.email || 'N/A',
            error: 'Email, first name, and last name are required'
          });
          continue;
        }

        // Check if user already exists
        const existingUser = await User.findOne({ 
          email: userData.email.toLowerCase() 
        });

        if (existingUser) {
          if (existingUser.tenantId === tenantContext.tenantId) {
            results.skipped.push({
              row: i + 1,
              email: userData.email,
              reason: 'User already exists in organization'
            });
            continue;
          } else if (existingUser.tenantId) {
            results.errors.push({
              row: i + 1,
              email: userData.email,
              error: 'User already exists in another organization'
            });
            continue;
          }
        }

        // Generate invitation token if needed
        const invitationToken = crypto.randomBytes(32).toString('hex');
        const invitationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

        const newUserData = {
          email: userData.email.toLowerCase(),
          firstName: userData.firstName.trim(),
          lastName: userData.lastName.trim(),
          jobTitle: userData.jobTitle?.trim() || '',
          department: userData.department || 'Other',
          phone: userData.phone?.trim() || '',
          mobilePhone: userData.mobilePhone?.trim() || '',
          officeLocation: userData.officeLocation?.trim() || '',
          // Ensure tenantId is always an ObjectId of the organization
          tenantId: tenantContext.organization?._id || tenantContext.tenantId,
          organizationRole: userData.organizationRole || 'member',
          status: 'pending',
          invitationToken,
          invitationExpires,
          invitedBy: user.id,
          invitedAt: new Date(),
          // Set permissions (convert string values to boolean)
          canCreateCollections: convertToBoolean(userData.canCreateCollections) ?? true,
          canShareCollections: convertToBoolean(userData.canShareCollections) ?? true,
          canInviteUsers: convertToBoolean(userData.canInviteUsers) ?? false,
          canManageFeeds: convertToBoolean(userData.canManageFeeds) ?? true,
          // Set preferences
          emailNotifications: convertToBoolean(userData.emailNotifications) ?? true,
          notificationFrequency: userData.notificationFrequency || 'daily',
          languagePreference: userData.languagePreference || 'fr',
          timezone: userData.timezone || 'Europe/Paris'
        };

        let targetUser;
        if (existingUser) {
          // Update existing user with invitation details
          Object.assign(existingUser, newUserData);
          targetUser = await existingUser.save();
          console.log('[CSV IMPORT] Updated existing user:', targetUser._id, targetUser.email);
        } else {
          // Create new user
          targetUser = new User(newUserData);
          await targetUser.save();
          console.log('[CSV IMPORT] Created new user:', targetUser._id, targetUser.email, targetUser.status);
        }

        results.success.push({
          row: i + 1,
          email: userData.email,
          userId: targetUser._id,
          status: 'created'
        });

        // Log audit event
        await logUserManagementEvent(
          user.id,
          tenantContext.tenantId,
          'import_user',
          targetUser._id,
          {
            userEmail: targetUser.email,
            organizationRole: targetUser.organizationRole,
            importSource: 'csv',
            operation: 'import_user_from_csv'
          },
          requestInfo
        );

        // TODO: Send invitation email if requested
        if (sendInvitations) {
          console.log(`[IMPORT] Would send invitation email to ${userData.email}`);
        }

      } catch (error) {
        console.error(`[IMPORT] Error processing user ${userData.email}:`, error);
        results.errors.push({
          row: i + 1,
          email: userData.email || 'N/A',
          error: error.message || 'Unknown error'
        });
      }
    }

    // Log bulk import event
    await logUserManagementEvent(
      user.id,
      tenantContext.tenantId,
      'bulk_import',
      null,
      {
        totalUsers: users.length,
        successfulImports: results.success.length,
        errors: results.errors.length,
        skipped: results.skipped.length,
        operation: 'bulk_import_users_from_csv'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: `Import completed: ${results.success.length} successful, ${results.errors.length} errors, ${results.skipped.length} skipped`,
      data: {
        summary: {
          total: users.length,
          successful: results.success.length,
          errors: results.errors.length,
          skipped: results.skipped.length
        },
        results
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/import POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to import users' },
      { status: 500 }
    );
  }
});

/**
 * GET /api/admin/organization/users/import/template
 * Download CSV template for user import
 */
export const GET = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { user } = authResult;

    // Check if user is organization admin or owner
    if (user.organizationRole !== 'admin' && user.organizationRole !== 'owner') {
      return NextResponse.json(
        { success: false, error: 'Access denied - organization admin required' },
        { status: 403 }
      );
    }

    // CSV template with headers and example data
    const csvTemplate = `First Name,Last Name,Email,Job Title,Department,Phone,Mobile Phone,Office Location,Role,Can Create Collections,Can Share Collections,Can Invite Users,Can Manage Feeds,Email Notifications,Notification Frequency,Language,Timezone
John,Doe,john.doe@company.com,Purchasing Manager,Purchasing,+33 1 23 45 67 89,+33 6 12 34 56 78,Paris HQ,member,Yes,Yes,No,Yes,Yes,daily,fr,Europe/Paris
Jane,Smith,jane.smith@company.com,IT Manager,IT & Telecom,+33 1 23 45 67 90,+33 6 12 34 56 79,Lyon Office,admin,Yes,Yes,Yes,Yes,Yes,realtime,en,Europe/Paris`;

    return new NextResponse(csvTemplate, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="users-import-template.csv"',
        'Cache-Control': 'no-cache'
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/import/template GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to download template' },
      { status: 500 }
    );
  }
});
