import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import Organization from '@/models/Organization';
import dbConnect from '@/lib/mongodb';

/**
 * Extract tenant information from request
 * Primary method: NextAuth session
 * Fallback: subdomain extraction
 */
export async function getTenantFromRequest(request) {
  try {
    // Ensure DB connection is established before any queries
    await dbConnect();
    
    // Method 1: Extract from NextAuth session
    try {
      const { auth } = await import('../../auth');
      const session = await auth();
      console.log('[tenantContext.getTenantFromRequest] Session:', session);
      
      if (session?.user?.tenantId) {
        let organization = null;
        const tenantIdValue = session.user.tenantId;
        console.log('[tenantContext.getTenantFromRequest] TenantId from session:', tenantIdValue);
        
        // Try ObjectId lookup first when it looks like one
        if (typeof tenantIdValue === 'string' && tenantIdValue.length === 24) {
          try { organization = await Organization.findById(tenantIdValue); } catch (_) {}
        }
        // Fallback to legacy string tenantId lookup
        if (!organization) {
          try { organization = await Organization.findOne({ tenantId: tenantIdValue }); } catch (_) {}
        }
        if (organization) {
          console.log('[tenantContext.getTenantFromRequest] Found organization:', organization.name);
          return { 
            tenantId: organization.tenantId || organization._id, 
            organization, 
            source: 'nextauth_session',
            user: session.user
          };
        } else {
          console.log('[tenantContext.getTenantFromRequest] No organization found for tenantId:', tenantIdValue);
          // Return tenant context even without organization for now
          return {
            tenantId: tenantIdValue,
            organization: null,
            source: 'nextauth_session_no_org',
            user: session.user
          };
        }
      } else {
        console.log('[tenantContext.getTenantFromRequest] No tenantId in session:', session?.user);
      }
    } catch (authError) {
      console.log('[tenantContext.getTenantFromRequest] NextAuth not available, trying other methods:', authError);
    }
    
    // Method 2: Extract from subdomain
    const host = request.headers.get('host') || '';
    const subdomain = extractSubdomain(host);
    
    if (subdomain && subdomain !== 'www' && subdomain !== 'app') {
      const organization = await Organization.findBySubdomain(subdomain);
      if (organization) {
        return {
          tenantId: organization.tenantId || organization._id, // Use organization's tenantId (string) or fallback to _id
          organization,
          source: 'subdomain'
        };
      }
    }

    // Method 3: Extract from JWT token (fallback)
    const authToken = extractAuthToken(request);
    if (authToken) {
      const tokenData = parseAuthToken(authToken);
      if (tokenData?.tenantId) {
        let organization = null;
        const tenantIdValue = tokenData.tenantId;
        // Try ObjectId lookup first when it looks like one
        if (typeof tenantIdValue === 'string' && tenantIdValue.length === 24) {
          try { organization = await Organization.findById(tenantIdValue); } catch (_) {}
        }
        // Fallback to legacy string tenantId lookup
        if (!organization) {
          try { organization = await Organization.findOne({ tenantId: tenantIdValue }); } catch (_) {}
        }
        if (organization) {
          return { tenantId: organization.tenantId || organization._id, organization, source: 'jwt' };
        }
      }
      // Fallback: derive from user document when token has userId
      if (tokenData?.userId) {
        try {
          const User = (await import('@/models/User')).default;
          const userDoc = await User.findById(tokenData.userId).select('tenantId');
          if (userDoc?.tenantId) {
            let organization = null;
            try { organization = await Organization.findById(userDoc.tenantId); } catch (_) {}
            if (!organization) {
              try { organization = await Organization.findOne({ tenantId: userDoc.tenantId }); } catch (_) {}
            }
            if (organization) {
              return { tenantId: organization.tenantId || organization._id, organization, source: 'user_fallback' };
            }
          }
        } catch (e) {
          console.error('[tenantContext.getTenantFromRequest] User fallback error:', e);
        }
      }
    }

    // Method 4: Default tenant (for development or single-tenant mode)
    const defaultTenantId = process.env.DEFAULT_TENANT_ID || 'default';
    console.log('[tenantContext.getTenantFromRequest] Trying default tenant:', defaultTenantId);
    
    let defaultOrg = null;
    try {
      defaultOrg = await Organization.findByTenantId(defaultTenantId);
    } catch (error) {
      console.log('[tenantContext.getTenantFromRequest] Error finding default org:', error);
    }
    
    if (!defaultOrg) {
      // Try to find any organization as fallback
      try {
        defaultOrg = await Organization.findOne({});
        console.log('[tenantContext.getTenantFromRequest] Using first available org:', defaultOrg?.name);
      } catch (error) {
        console.log('[tenantContext.getTenantFromRequest] No organizations found:', error);
      }
    }
    
    return {
      tenantId: defaultOrg?.tenantId || defaultOrg?._id || null, // Use organization's tenantId (string) or fallback to _id
      organization: defaultOrg,
      source: 'default'
    };

  } catch (error) {
    console.error('[tenantContext.getTenantFromRequest] Error:', error);
    throw new Error('Failed to resolve tenant context');
  }
}

/**
 * Extract subdomain from host header
 */
function extractSubdomain(host) {
  if (!host) return null;
  
  const parts = host.split('.');
  if (parts.length >= 3) {
    return parts[0].toLowerCase();
  }
  
  return null;
}

/**
 * Extract auth token from request headers
 */
function extractAuthToken(request) {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  
  const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
    const [key, value] = cookie.trim().split('=');
    acc[key] = value;
    return acc;
  }, {});
  
  return cookies['auth-token'] || null;
}

/**
 * Parse auth token to extract tenantId
 */
function parseAuthToken(token) {
  try {
    if (!token) {
      console.error('[tenantContext.parseAuthToken] No token provided');
      return null;
    }

    // Clean the token (remove any whitespace or extra characters)
    let cleanToken = token.trim();
    // URL decode if needed
    try { cleanToken = decodeURIComponent(cleanToken); } catch (_) {}
    // Normalize whitespace to '+' for base64 decoding
    cleanToken = cleanToken.replace(/\s/g, '+');
    
    // Support both JWT (3 parts) and simple base64 (1 part)
    const parts = cleanToken.split('.');
    let decodedJson = null;
    
    if (parts.length === 3) {
      // JWT token: decode payload (second part), handle base64url
      const rawPayload = parts[1];
      const base64Payload = rawPayload.replace(/-/g, '+').replace(/_/g, '/');
      const paddedPayload = base64Payload + '='.repeat((4 - base64Payload.length % 4) % 4);
      const decoded = typeof Buffer !== 'undefined'
        ? Buffer.from(paddedPayload, 'base64').toString('utf-8')
        : atob(paddedPayload);
      decodedJson = JSON.parse(decoded);
    } else if (parts.length === 1) {
      // Simple base64 or base64url token: decode entire string
      const base64Token = cleanToken.replace(/-/g, '+').replace(/_/g, '/');
      const paddedToken = base64Token + '='.repeat((4 - base64Token.length % 4) % 4);
      const decoded = typeof Buffer !== 'undefined'
        ? Buffer.from(paddedToken, 'base64').toString('utf-8')
        : atob(paddedToken);
      decodedJson = JSON.parse(decoded);
    } else {
      console.error('[tenantContext.parseAuthToken] Invalid token format, parts:', parts.length, 'token length:', cleanToken.length);
      return null;
    }
    
    return decodedJson;
  } catch (error) {
    console.error('[tenantContext.parseAuthToken] Error:', error, 'token preview:', token?.substring(0, 50));
    return null;
  }
}

/**
 * Middleware wrapper for API routes that adds tenant context
 */
export function withTenantContext(handler) {
  return async function(request, context) {
    try {
      // Get tenant context
      const tenantContext = await getTenantFromRequest(request);
      
      // Debug logging
      console.log('[withTenantContext] tenantContext:', tenantContext);
      console.log('[withTenantContext] request.url:', request.url);
      console.log('[withTenantContext] tenantContext.tenantId:', tenantContext?.tenantId);
      
      // Add tenant context to request
      request.tenantContext = tenantContext;
      
      // Handle users without tenantId (pending users)
      const authToken = extractAuthToken(request);
      if (authToken) {
        const tokenData = parseAuthToken(authToken);
        if (tokenData?.userId) {
          const User = (await import('@/models/User')).default;
          const user = await User.findById(tokenData.userId).select('tenantId role status');
          
          if (user && !user.tenantId && user.role !== 'superadmin') {
            // Allow access to pending approval page and user profile API
            const url = new URL(request.url);
            const pathname = url.pathname;
            
            const allowedPaths = [
              '/pending-approval',
              '/api/user/profile',
              '/api/auth/logout',
              '/api/auth/me'
            ];
            
            const isAllowedPath = allowedPaths.some(path => pathname.startsWith(path));
            
            if (!isAllowedPath) {
              console.warn(`[SECURITY] User ${user._id} attempted access without tenantId to ${pathname}`);
              return NextResponse.json(
                { 
                  success: false, 
                  error: 'Access denied - user not assigned to any organization. Please contact your administrator.',
                  redirectTo: '/pending-approval'
                },
                { status: 403 }
              );
            }
          }
          
          // For superadmin users without tenantId, allow access to all system admin routes
          if (user && !user.tenantId && user.role === 'superadmin') {
            const url = new URL(request.url);
            const pathname = url.pathname;
            
            // Allow superadmin access to all system admin routes
            const systemAdminPaths = [
              '/api/admin/system',
              '/api/admin/organizations',
              '/api/admin/users',
              '/api/admin/audit-logs'
            ];
            
            const isSystemAdminPath = systemAdminPaths.some(path => pathname.startsWith(path));
            
            if (isSystemAdminPath) {
              console.log(`[TENANT] Superadmin ${user._id} accessing system admin route: ${pathname}`);
            }
          }
        }
      }
      
      // Call the original handler
      return await handler(request, context);
      
    } catch (error) {
      console.error('[tenantContext.withTenantContext] Error:', error);
      return NextResponse.json(
        { success: false, error: 'Tenant resolution failed' },
        { status: 500 }
      );
    }
  };
}

/**
 * Validate that user belongs to the tenant
 */
export async function validateTenantAccess(userId, tenantId) {
  try {
    const User = (await import('@/models/User')).default;
    const user = await User.findOne({ 
      _id: userId, 
      tenantId: tenantId 
    }).select('_id tenantId role');
    
    return !!user;
  } catch (error) {
    console.error('[tenantContext.validateTenantAccess] Error:', error);
    return false;
  }
}

/**
 * Create tenant-aware query filter
 */
export function createTenantFilter(tenantId, additionalFilters = {}) {
  return {
    tenantId,
    ...additionalFilters
  };
}

/**
 * Apply tenant filter to Mongoose query
 */
export function applyTenantFilter(query, tenantId) {
  return query.where({ tenantId });
}

/**
 * Get tenant context from request (for use in API routes)
 */
export function getTenantContext(request) {
  return request.tenantContext || null;
}

/**
 * Create error response for tenant access denied
 */
export function createTenantAccessDeniedResponse() {
  return NextResponse.json(
    { 
      success: false, 
      error: 'Access denied - invalid tenant context' 
    },
    { status: 403 }
  );
}

/**
 * Check if user is system admin (can access any tenant)
 */
export function isSystemAdmin(userRole) {
  const normalizedRole = (userRole || '').toString().toLowerCase();
  return normalizedRole === 'superadmin';
}

/**
 * Check if user is organization admin (can manage within their org)
 */
export function isOrganizationAdmin(userRole, organizationRole) {
  const normalizedRole = (userRole || '').toString().toLowerCase();
  const normalizedOrgRole = (organizationRole || '').toString().toLowerCase();
  return normalizedRole === 'user' && (normalizedOrgRole === 'admin' || normalizedOrgRole === 'owner');
}

/**
 * Get tenant ID for user (handles system admin case)
 */
export function getEffectiveTenantId(userTenantId, userRole, requestTenantId) {
  // System admins can access any tenant
  if (isSystemAdmin(userRole)) {
    return requestTenantId || userTenantId;
  }
  
  // Regular users can only access their own tenant
  return userTenantId;
}
