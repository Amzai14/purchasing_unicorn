import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { withTenantContext, getTenantContext } from '@/lib/tenantContext';
import Collection from '@/models/Collection';
import { dbConnect } from '@/lib/mongodb';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

/**
 * GET /api/test-tenant
 * Test endpoint to verify tenant isolation
 */
export const GET = withTenantContext(async function(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const tenantContext = getTenantContext(request);
    const userId = authResult.user.id;

    await dbConnect();

    // CRITICAL: Test should FAIL if user has no tenantId
    if (!authResult.user.tenantId) {
      return NextResponse.json({
        success: false,
        error: 'SECURITY FAILURE: User has no assigned organization',
        data: {
          user: {
            id: userId,
            tenantId: authResult.user.tenantId,
            role: authResult.user.role
          },
          tenantContext: {
            tenantId: tenantContext.tenantId,
            source: tenantContext.source,
            organization: tenantContext.organization?.name || 'N/A'
          },
          tenantCollections: {
            count: 0,
            samples: []
          },
          allCollections: {
            count: 0,
            samples: []
          },
          message: 'SECURITY TEST FAILED: User without organization should not access any data'
        }
      }, { status: 403 });
    }

    // Get collections for current tenant
    const collections = await Collection.find({ tenantId: tenantContext.tenantId })
      .select('name tenantId owner')
      .limit(5);

    // Get total count for current tenant
    const totalCollections = await Collection.countDocuments({ tenantId: tenantContext.tenantId });

    // Get all collections (should be filtered by tenant in real usage)
    const allCollections = await Collection.find({})
      .select('name tenantId')
      .limit(10);

    // SECURITY CHECK: Verify user cannot access collections from other tenants
    const crossTenantAccess = allCollections.filter(col => 
      col.tenantId && col.tenantId !== authResult.user.tenantId
    );

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: userId,
          tenantId: authResult.user.tenantId,
          role: authResult.user.role
        },
        tenantContext: {
          tenantId: tenantContext.tenantId,
          source: tenantContext.source,
          organization: tenantContext.organization?.name || 'N/A'
        },
        tenantCollections: {
          count: totalCollections,
          samples: collections
        },
        allCollections: {
          count: allCollections.length,
          samples: allCollections
        },
        securityChecks: {
          crossTenantAccessDetected: crossTenantAccess.length > 0,
          crossTenantCollections: crossTenantAccess.map(col => ({
            name: col.name,
            tenantId: col.tenantId
          }))
        },
        message: 'Tenant isolation test completed successfully'
      }
    });

  } catch (error) {
    console.error('[API /api/test-tenant GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to test tenant isolation' },
      { status: 500 }
    );
  }
});
