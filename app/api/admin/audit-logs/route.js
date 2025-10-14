import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, isSystemAdmin } from '@/lib/tenantContext';
import { getTenantAuditLogs, exportTenantAuditLogs } from '@/services/auditService';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/audit-logs
 * Get audit logs (superadmin only)
 */
export const GET = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // SECURITY: Only superadmin can access audit logs
    if (!isSystemAdmin(authResult.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Access denied - superadmin role required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const userId = searchParams.get('userId');
    const action = searchParams.get('action');
    const resource = searchParams.get('resource');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limit = parseInt(searchParams.get('limit')) || 100;
    const exportFormat = searchParams.get('export');

    // Build options
    const options = {
      tenantId,
      userId,
      action,
      resource,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      limit
    };

    // Remove null/undefined values
    Object.keys(options).forEach(key => {
      if (options[key] === null || options[key] === undefined) {
        delete options[key];
      }
    });

    if (exportFormat === 'json') {
      // Export audit logs
      const exportData = await exportTenantAuditLogs(tenantId, options);
      return NextResponse.json({
        success: true,
        data: exportData
      });
    } else {
      // Get audit logs
      const logs = await getTenantAuditLogs(tenantId, options);

      return NextResponse.json({
        success: true,
        data: logs,
        meta: {
          total: logs.length,
          limit,
          filters: {
            tenantId,
            userId,
            action,
            resource,
            startDate,
            endDate
          }
        }
      });
    }

  } catch (error) {
    console.error('[API /api/admin/audit-logs GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get audit logs' },
      { status: 500 }
    );
  }
});
