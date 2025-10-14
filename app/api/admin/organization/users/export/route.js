import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext } from '@/lib/tenantContext';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/organization/users/export
 * Export users to CSV (organization admin only)
 */
export const GET = withTenantContext(async function(request) {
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

    await dbConnect();

    // Get all users in the organization
    const users = await User.find({
      tenantId: tenantContext.tenantId
    }).select('-password -__v').sort({ createdAt: -1 });

    // Convert to CSV format
    const csvHeaders = [
      'First Name',
      'Last Name', 
      'Email',
      'Job Title',
      'Department',
      'Phone',
      'Mobile Phone',
      'Office Location',
      'Role',
      'Status',
      'Created At',
      'Last Login',
      'Can Create Collections',
      'Can Share Collections',
      'Can Invite Users',
      'Can Manage Feeds',
      'Email Notifications',
      'Notification Frequency',
      'Language',
      'Timezone'
    ];

    const csvRows = users.map(user => [
      user.firstName || '',
      user.lastName || '',
      user.email || '',
      user.jobTitle || '',
      user.department || '',
      user.phone || '',
      user.mobilePhone || '',
      user.officeLocation || '',
      user.organizationRole || '',
      user.status || 'active',
      user.createdAt ? user.createdAt.toISOString() : '',
      user.lastLoginAt ? user.lastLoginAt.toISOString() : '',
      user.canCreateCollections ? 'Yes' : 'No',
      user.canShareCollections ? 'Yes' : 'No',
      user.canInviteUsers ? 'Yes' : 'No',
      user.canManageFeeds ? 'Yes' : 'No',
      user.emailNotifications ? 'Yes' : 'No',
      user.notificationFrequency || '',
      user.languagePreference || '',
      user.timezone || ''
    ]);

    // Escape CSV values
    const escapeCsvValue = (value) => {
      if (value === null || value === undefined) return '';
      const stringValue = String(value);
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };

    // Build CSV content
    const csvContent = [
      csvHeaders.map(escapeCsvValue).join(','),
      ...csvRows.map(row => row.map(escapeCsvValue).join(','))
    ].join('\n');

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `users-export-${timestamp}.csv`;

    // Return CSV file
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-cache'
      }
    });

  } catch (error) {
    console.error('[API /api/admin/organization/users/export GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to export users' },
      { status: 500 }
    );
  }
});
