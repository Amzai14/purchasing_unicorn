import Stripe from 'stripe';

function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error('Stripe not configured: set STRIPE_SECRET_KEY to enable payments.');
  }
  // Use a stable, GA API version supported by the Stripe SDK
  return new Stripe(secretKey, { apiVersion: '2023-10-16' });
}

/**
 * Create a Stripe customer for an organization
 */
export async function createCustomer(organizationData) {
  try {
    const stripe = getStripe();
    const customer = await stripe.customers.create({
      email: organizationData.email,
      name: organizationData.name,
      metadata: {
        organizationId: organizationData.organizationId,
        tenantId: organizationData.tenantId,
      },
    });
    return customer;
  } catch (error) {
    console.error('[stripeService.createCustomer] Error:', error);
    throw new Error(`Failed to create Stripe customer: ${error.message}`);
  }
}

/**
 * Create a checkout session for subscription
 */
export async function createCheckoutSession({
  customerId,
  priceId,
  successUrl,
  cancelUrl,
  trialPeriodDays = 14,
  metadata = {}
}) {
  try {
    const stripe = getStripe();
    const sessionParams = {
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata,
    };

    // Add trial period for Pro plan
    if (trialPeriodDays > 0) {
      sessionParams.subscription_data = {
        trial_period_days: trialPeriodDays,
      };
    }

    const session = await stripe.checkout.sessions.create(sessionParams);
    return session;
  } catch (error) {
    console.error('[stripeService.createCheckoutSession] Error:', error);
    throw new Error(`Failed to create checkout session: ${error.message}`);
  }
}

/**
 * Create a customer portal session
 */
export async function createCustomerPortalSession(customerId, returnUrl) {
  try {
    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return session;
  } catch (error) {
    console.error('[stripeService.createCustomerPortalSession] Error:', error);
    throw new Error(`Failed to create customer portal session: ${error.message}`);
  }
}

/**
 * Retrieve subscription details
 */
export async function getSubscription(subscriptionId) {
  try {
    const stripe = getStripe();
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return subscription;
  } catch (error) {
    console.error('[stripeService.getSubscription] Error:', error);
    throw new Error(`Failed to retrieve subscription: ${error.message}`);
  }
}

/**
 * Retrieve customer details
 */
export async function getCustomer(customerId) {
  try {
    const stripe = getStripe();
    const customer = await stripe.customers.retrieve(customerId);
    return customer;
  } catch (error) {
    console.error('[stripeService.getCustomer] Error:', error);
    throw new Error(`Failed to retrieve customer: ${error.message}`);
  }
}

/**
 * Update subscription
 */
export async function updateSubscription(subscriptionId, updates) {
  try {
    const stripe = getStripe();
    const subscription = await stripe.subscriptions.update(subscriptionId, updates);
    return subscription;
  } catch (error) {
    console.error('[stripeService.updateSubscription] Error:', error);
    throw new Error(`Failed to update subscription: ${error.message}`);
  }
}

/**
 * Cancel subscription
 */
export async function cancelSubscription(subscriptionId, immediately = false) {
  try {
    const stripe = getStripe();
    const subscription = await stripe.subscriptions.cancel(subscriptionId, {
      prorate: !immediately,
    });
    return subscription;
  } catch (error) {
    console.error('[stripeService.cancelSubscription] Error:', error);
    throw new Error(`Failed to cancel subscription: ${error.message}`);
  }
}

/**
 * Construct webhook event
 */
export function constructWebhookEvent(payload, signature, secret) {
  try {
    const stripe = getStripe();
    return stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    console.error('[stripeService.constructWebhookEvent] Error:', error);
    throw new Error(`Webhook signature verification failed: ${error.message}`);
  }
}
