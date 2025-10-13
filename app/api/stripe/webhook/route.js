import { constructWebhookEvent } from '@/services/stripeService';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Organization from '@/models/Organization';
import { getPlan } from '@/config/plans';

// Ensure this route is always dynamic (we never want ISR caching)
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const sig = req.headers.get('stripe-signature');
  let event;

  try {
    const rawBody = await req.text();
    event = constructWebhookEvent(
      rawBody,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('⚠️  Webhook signature verification failed.', err.message);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutSessionCompleted(event.data.object);
      break;
    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionCanceled(event.data.object);
      break;
    case 'invoice.payment_succeeded':
      await handleInvoicePaymentSucceeded(event.data.object);
      break;
    case 'invoice.payment_failed':
      await handleInvoicePaymentFailed(event.data.object);
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  return new Response(JSON.stringify({ received: true }), { status: 200 });
}

async function handleCheckoutSessionCompleted(session) {
  try {
    await dbConnect();
    
    const stripeCustomerId = session.customer;
    const subscriptionId = session.subscription;
    const metadata = session.metadata || {};
    
    // Get organization from metadata
    const organizationId = metadata.organizationId;
    const tenantId = metadata.tenantId;
    
    if (!organizationId && !tenantId) {
      console.error('No organization ID or tenant ID in session metadata');
      return;
    }
    
    // Find organization
    const organization = organizationId 
      ? await Organization.findById(organizationId)
      : await Organization.findOne({ tenantId });
    
    if (!organization) {
      console.error('Organization not found for subscription');
      return;
    }
    
    // Determine plan from subscription
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const priceId = subscription.items.data[0].price.id;
    
    // Map price ID to plan
    let planId = 'free';
    if (priceId === process.env.STRIPE_PRO_MONTHLY_PRICE_ID || priceId === process.env.STRIPE_PRO_ANNUAL_PRICE_ID) {
      planId = 'pro';
    } else if (priceId === process.env.STRIPE_BUSINESS_MONTHLY_PRICE_ID || priceId === process.env.STRIPE_BUSINESS_ANNUAL_PRICE_ID) {
      planId = 'business';
    }
    
    // Update organization
    await Organization.findByIdAndUpdate(organization._id, {
      stripeCustomerId,
      subscriptionId,
      subscriptionStatus: 'active',
      subscriptionPlan: planId,
    });
    
    // Update owner user
    await User.findByIdAndUpdate(organization.owner, {
      stripeCustomerId,
      subscriptionId,
      subscriptionStatus: 'active',
      subscriptionPlan: planId,
    });
    
    console.log(`[Webhook] Subscription activated for organization ${organization.name} (${planId})`);
  } catch (err) {
    console.error('Error in handleCheckoutSessionCompleted', err);
  }
}

async function handleSubscriptionUpdated(subscription) {
  try {
    await dbConnect();
    
    const stripeCustomerId = subscription.customer;
    const subscriptionId = subscription.id;
    
    // Find organization by Stripe customer ID
    const organization = await Organization.findOne({ stripeCustomerId });
    if (!organization) {
      console.error('Organization not found for subscription update');
      return;
    }
    
    // Determine plan from subscription
    const priceId = subscription.items.data[0].price.id;
    let planId = 'free';
    if (priceId === process.env.STRIPE_PRO_MONTHLY_PRICE_ID || priceId === process.env.STRIPE_PRO_ANNUAL_PRICE_ID) {
      planId = 'pro';
    } else if (priceId === process.env.STRIPE_BUSINESS_MONTHLY_PRICE_ID || priceId === process.env.STRIPE_BUSINESS_ANNUAL_PRICE_ID) {
      planId = 'business';
    }
    
    // Update organization
    await Organization.findByIdAndUpdate(organization._id, {
      subscriptionStatus: subscription.status,
      subscriptionPlan: planId,
    });
    
    // Update owner user
    await User.findByIdAndUpdate(organization.owner, {
      subscriptionStatus: subscription.status,
      subscriptionPlan: planId,
    });
    
    console.log(`[Webhook] Subscription updated for organization ${organization.name} (${planId})`);
  } catch (err) {
    console.error('Error in handleSubscriptionUpdated', err);
  }
}

async function handleInvoicePaymentSucceeded(invoice) {
  try {
    await dbConnect();
    const stripeCustomerId = invoice.customer;
    
    // Update organization
    await Organization.findOneAndUpdate(
      { stripeCustomerId },
      { subscriptionStatus: 'active' }
    );
    
    // Update owner user
    await User.findOneAndUpdate(
      { stripeCustomerId },
      { subscriptionStatus: 'active' }
    );
    
    console.log(`[Webhook] Payment succeeded for customer ${stripeCustomerId}`);
  } catch (err) {
    console.error('Error in handleInvoicePaymentSucceeded', err);
  }
}

async function handleInvoicePaymentFailed(invoice) {
  try {
    await dbConnect();
    const stripeCustomerId = invoice.customer;
    
    // Update organization
    await Organization.findOneAndUpdate(
      { stripeCustomerId },
      { subscriptionStatus: 'past_due' }
    );
    
    // Update owner user
    await User.findOneAndUpdate(
      { stripeCustomerId },
      { subscriptionStatus: 'past_due' }
    );
    
    console.log(`[Webhook] Payment failed for customer ${stripeCustomerId}`);
  } catch (err) {
    console.error('Error in handleInvoicePaymentFailed', err);
  }
}

async function handleSubscriptionCanceled(subscription) {
  try {
    await dbConnect();
    const stripeCustomerId = subscription.customer;
    
    // Update organization
    await Organization.findOneAndUpdate(
      { stripeCustomerId },
      {
        subscriptionStatus: 'canceled',
        subscriptionPlan: 'free', // Downgrade to free
      }
    );
    
    // Update owner user
    await User.findOneAndUpdate(
      { stripeCustomerId },
      {
        subscriptionStatus: 'canceled',
        subscriptionPlan: 'free',
      }
    );
    
    console.log(`[Webhook] Subscription canceled for customer ${stripeCustomerId}`);
  } catch (err) {
    console.error('Error in handleSubscriptionCanceled', err);
  }
} 