export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';

/**
 * GET /api/debug/audit-logs
 * Debug endpoint to check audit logs
 */
export async function GET(request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const userId = searchParams.get('userId');
    
    let query = {};
    if (tenantId) query.tenantId = tenantId;
    if (userId) query.userId = userId;
    
    const count = await AuditLog.countDocuments(query);
    const recent = await AuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('userId', 'firstName lastName email')
      .lean();
    
    return NextResponse.json({
      success: true,
      data: {
        count,
        recent,
        query
      }
    });
    
  } catch (error) {
    console.error('[DEBUG] Audit logs error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
