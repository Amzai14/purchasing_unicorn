import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { createCheckoutSession, createCustomer } from '@/services/stripeService';
import { getOrganization } from '@/services/organizationService';
import { getPlan } from '@/config/plans';

export async function POST(request) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const userId = authResult.user.id;
    const { planId, billingCycle = 'monthly' } = await request.json();

    // Validate plan
    const plan = getPlan(planId);
    if (!plan || plan.id === 'free') {
      return NextResponse.json(
        { success: false, error: 'Invalid plan selected' },
        { status: 400 }
      );
    }

    // Get user's organization
    const organization = await getOrganization(authResult.user.tenantId);
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Check if organization already has an active subscription
    if (organization.subscriptionStatus === 'active' && organization.subscriptionPlan !== 'free') {
      return NextResponse.json(
        { success: false, error: 'Organization already has an active subscription' },
        { status: 400 }
      );
    }

    // Get price ID for the selected plan and billing cycle
    const priceId = plan.stripePriceId[billingCycle];
    if (!priceId) {
      return NextResponse.json(
        { success: false, error: 'Price not configured for this plan' },
        { status: 400 }
      );
    }

    // Create or get Stripe customer
    let customerId = organization.stripeCustomerId;
    if (!customerId) {
      const customer = await createCustomer({
        email: authResult.user.email,
        name: organization.name,
        organizationId: organization._id.toString(),
        tenantId: organization.tenantId,
      });
      customerId = customer.id;
      
      // Update organization with customer ID
      await organization.updateOne({ stripeCustomerId: customerId });
    }

    // Create checkout session
    const session = await createCheckoutSession({
      customerId,
      priceId,
      successUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/pricing`,
      trialPeriodDays: plan.trialDays || 0,
      metadata: {
        organizationId: organization._id.toString(),
        tenantId: organization.tenantId,
        userId: userId,
        planId: planId,
        billingCycle: billingCycle,
      },
    });

    return NextResponse.json({
      success: true,
      url: session.url,
      sessionId: session.id,
    });

  } catch (error) {
    console.error('[API /api/stripe/create-checkout-session] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create checkout session' },
      { status: 500 }
    );
  }
} 