import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { createCustomerPortalSession } from '@/services/stripeService';
import { getOrganization } from '@/services/organizationService';

export async function POST(request) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const { returnUrl } = await request.json();

    // Get user's organization
    const organization = await getOrganization(authResult.user.tenantId);
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Check if organization has a Stripe customer ID
    if (!organization.stripeCustomerId) {
      return NextResponse.json(
        { success: false, error: 'No billing information found' },
        { status: 400 }
      );
    }

    // Create customer portal session
    const session = await createCustomerPortalSession(
      organization.stripeCustomerId,
      returnUrl || `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/organizations/billing`
    );

    return NextResponse.json({
      success: true,
      url: session.url,
    });

  } catch (error) {
    console.error('[API /api/stripe/customer-portal] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create customer portal session' },
      { status: 500 }
    );
  }
}
