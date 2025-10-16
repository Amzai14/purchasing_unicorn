import { NextResponse } from 'next/server';

/**
 * Next.js middleware for authentication and tenant resolution
 * This middleware runs on every request and handles auth + tenant context
 */

export default function middleware(req) {
  const { pathname } = req.nextUrl;
  
  // Skip middleware for static files and API routes that handle their own auth
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/public/')
  ) {
    return NextResponse.next();
  }

  // Note: Do NOT call NextAuth auth() in middleware (Edge runtime). Auth is enforced
  // in server components and API routes instead. Middleware remains tenant-only.

  // Extract tenant from subdomain
  const host = req.headers.get('host') || '';
  const subdomain = extractSubdomain(host);
  
  // Add tenant context to request headers for client-side access
  const requestHeaders = new Headers(req.headers);
  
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
     * - api/auth (NextAuth API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api/auth|_next/static|_next/image|favicon.ico).*)',
  ],
};
