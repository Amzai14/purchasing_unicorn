import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';
import { logUserLogin } from '@/services/auditService';

/**
 * POST /api/test-audit
 * Test audit log creation and retrieval
 */
export async function POST(request) {
  try {
    await dbConnect();
    
    // Create a test audit log
    const testUserId = '507f1f77bcf86cd799439011'; // Test ObjectId
    const testTenantId = 'test-tenant';
    
    console.log('[TEST] Creating test audit log...');
    
    const auditResult = await logUserLogin(
      testUserId,
      testTenantId,
      {
        loginMethod: 'test',
        testData: 'This is a test audit log'
      },
      {
        ip: '127.0.0.1',
        userAgent: 'Test Agent'
      }
    );
    
    console.log('[TEST] Audit log creation result:', auditResult);
    
    // Try to retrieve the audit log
    const retrievedLogs = await AuditLog.find({
      tenantId: testTenantId,
      userId: testUserId
    }).sort({ createdAt: -1 }).limit(5);
    
    console.log('[TEST] Retrieved audit logs:', retrievedLogs.length);
    
    return NextResponse.json({
      success: true,
      data: {
        auditLogCreated: !!auditResult,
        auditLogId: auditResult?._id,
        retrievedLogs: retrievedLogs.length,
        logs: retrievedLogs
      }
    });
    
  } catch (error) {
    console.error('[TEST] Audit test error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
