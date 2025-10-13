import { NextResponse } from 'next/server';
import { checkQuotaLimit } from '@/services/quotaService';

/**
 * Middleware to check quota limits before allowing resource creation
 */
export async function quotaCheckMiddleware(request, resourceType, amount = 1) {
  try {
    // Extract tenantId from request headers or user context
    let tenantId = request.headers.get('x-tenant-id');

    if (!tenantId) {
      const contextTenantId = request.tenantContext?.tenantId;
      if (contextTenantId) {
        tenantId = contextTenantId.toString();
      }
    }

    if (!tenantId) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Tenant context not found',
          quotaError: true 
        },
        { status: 400 }
      );
    }

    // Check quota limit
    const quotaCheck = await checkQuotaLimit(tenantId, resourceType, amount);
    
    if (quotaCheck.limitReached) {
      return NextResponse.json(
        { 
          success: false, 
          error: `You've reached your limit of ${quotaCheck.limit} ${quotaCheck.resource}. Upgrade your plan to continue.`,
          quotaError: true,
          quotaInfo: {
            current: quotaCheck.current,
            limit: quotaCheck.limit,
            resource: quotaCheck.resource
          },
          upgradeUrl: '/pricing'
        },
        { status: 402 } // Payment Required
      );
    }

    // Quota check passed
    return null;
  } catch (error) {
    console.error('[quotaCheckMiddleware] Error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to check quota limits',
        quotaError: true 
      },
      { status: 500 }
    );
  }
}

/**
 * Higher-order function to wrap API routes with quota checking
 */
export function withQuotaCheck(resourceType, amount = 1) {
  return function(handler) {
    return async function(request, context) {
      // Check quota before executing the handler
      const quotaResponse = await quotaCheckMiddleware(request, resourceType, amount);
      if (quotaResponse) {
        return quotaResponse;
      }

      // Execute the original handler
      return handler(request, context);
    };
  };
}

/**
 * Utility function to check quota in API routes
 */
export async function checkQuota(request, resourceType, amount = 1) {
  const quotaResponse = await quotaCheckMiddleware(request, resourceType, amount);
  return quotaResponse;
}
