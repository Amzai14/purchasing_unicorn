import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    console.log('[DEBUG/DB] Testing database connection...');
    
    // Test database connection
    await dbConnect();
    
    return NextResponse.json({
      success: true,
      message: 'Database connection successful',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[DEBUG/DB] Database connection failed:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
