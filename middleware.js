import { NextResponse } from 'next/server';

/**
 * Next.js middleware for tenant resolution
 * This middleware runs on every request and extracts tenant context
 */

export function middleware(request) {
  try {
    const { pathname } = request.nextUrl;
    
    // Skip middleware for static files and API routes that handle their own tenant context
    if (
      pathname.startsWith('/_next/') ||
      pathname.startsWith('/api/') ||
      pathname.startsWith('/favicon.ico') ||
      pathname.startsWith('/public/')
    ) {
      return NextResponse.next();
    }

    // Extract tenant from subdomain
    const host = request.headers.get('host') || '';
    const subdomain = extractSubdomain(host);
    
    // Add tenant context to request headers for client-side access
    const requestHeaders = new Headers(request.headers);
    
    if (subdomain && subdomain !== 'www' && subdomain !== 'app') {
      requestHeaders.set('x-tenant-subdomain', subdomain);
    }
    
    // Add default tenant if no subdomain
    if (!subdomain || subdomain === 'www' || subdomain === 'app') {
      requestHeaders.set('x-tenant-default', 'true');
    }

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

  } catch (error) {
    console.error('[tenantMiddleware] Error:', error);
    // Continue with request even if tenant resolution fails
    return NextResponse.next();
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
 * Configure which paths the middleware should run on
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
