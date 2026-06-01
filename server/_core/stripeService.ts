import Stripe from "stripe";
import { ENV } from "./env";
import {
  createSubscription,
  getSubscription,
  resetQuota,
} from "./billingService";

const stripe = new Stripe(ENV.stripeSecretKey || "");

/**
 * Create a Stripe customer for a user
 */
export async function createStripeCustomer(
  userId: number,
  email: string,
  name?: string
): Promise<string> {
  const customer = await stripe.customers.create({
    email,
    name,
    metadata: {
      userId: userId.toString(),
    },
  });

  return customer.id;
}

/**
 * Create a subscription for a user
 */
export async function createStripeSubscription(
  userId: number,
  tier: "basic" | "pro",
  stripeCustomerId: string
): Promise<string> {
  const priceId = getPriceId(tier);

  const subscription = await stripe.subscriptions.create({
    customer: stripeCustomerId,
    items: [{ price: priceId }],
    payment_behavior: "default_incomplete",
    expand: ["latest_invoice.payment_intent"],
  });

  // Create subscription record in database
  await createSubscription(userId, tier, stripeCustomerId, subscription.id);

  return subscription.id;
}

/**
 * Cancel a subscription
 */
export async function cancelStripeSubscription(
  stripeSubscriptionId: string
): Promise<void> {
  await stripe.subscriptions.cancel(stripeSubscriptionId);
}

/**
 * Get price ID for a tier
 */
function getPriceId(tier: "basic" | "pro"): string {
  const priceIds: Record<string, string> = {
    basic: ENV.stripePriceIdBasic || "",
    pro: ENV.stripePriceIdPro || "",
  };

  const priceId = priceIds[tier];
  if (!priceId) {
    throw new Error(`No price ID configured for tier: ${tier}`);
  }

  return priceId;
}

/**
 * Handle Stripe webhook events
 */
export async function handleStripeWebhook(
  event: Stripe.Event
): Promise<void> {
  switch (event.type) {
    case "customer.subscription.updated":
      await handleSubscriptionUpdated(
        event.data.object as Stripe.Subscription
      );
      break;

    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(
        event.data.object as Stripe.Subscription
      );
      break;

    case "invoice.payment_succeeded":
      await handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice);
      break;

    case "invoice.payment_failed":
      await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }
}

/**
 * Handle subscription updated event
 */
async function handleSubscriptionUpdated(
  subscription: Stripe.Subscription
): Promise<void> {
  const userId = parseInt(
    subscription.metadata?.userId || "0"
  );
  if (!userId) return;

  console.log(`[Stripe] Subscription updated for user ${userId}`);

  // Reset quota if subscription status changed to active
  if (subscription.status === "active") {
    await resetQuota(userId);
  }
}

/**
 * Handle subscription deleted event
 */
async function handleSubscriptionDeleted(
  subscription: Stripe.Subscription
): Promise<void> {
  const userId = parseInt(
    subscription.metadata?.userId || "0"
  );
  if (!userId) return;

  console.log(`[Stripe] Subscription deleted for user ${userId}`);

  // Update subscription status in database
  const userSub = await getSubscription(userId);
  if (userSub) {
    // Note: In a real app, you'd update the status to 'cancelled'
    // This requires adding an update method to billingService
  }
}

/**
 * Handle invoice payment succeeded event
 */
async function handleInvoicePaymentSucceeded(
  invoice: Stripe.Invoice
): Promise<void> {
  const userId = parseInt(
    invoice.metadata?.userId || "0"
  );
  if (!userId) return;

  console.log(
    `[Stripe] Payment succeeded for user ${userId}, amount: $${(invoice.amount_paid / 100).toFixed(2)}`
  );

  // Reset quota when payment succeeds
  await resetQuota(userId);
}

/**
 * Handle invoice payment failed event
 */
async function handleInvoicePaymentFailed(
  invoice: Stripe.Invoice
): Promise<void> {
  const userId = parseInt(
    invoice.metadata?.userId || "0"
  );
  if (!userId) return;

  console.log(
    `[Stripe] Payment failed for user ${userId}, amount: $${(invoice.amount_paid / 100).toFixed(2)}`
  );

  // TODO: Send email notification to user
  // TODO: Pause subscription if payment fails multiple times
}

/**
 * Get subscription details from Stripe
 */
export async function getStripeSubscription(
  stripeSubscriptionId: string
): Promise<Stripe.Subscription> {
  return await stripe.subscriptions.retrieve(stripeSubscriptionId);
}

/**
 * List invoices for a customer
 */
export async function getStripeInvoices(
  stripeCustomerId: string
): Promise<Stripe.Invoice[]> {
  const invoices = await stripe.invoices.list({
    customer: stripeCustomerId,
    limit: 50,
  });

  return invoices.data;
}

/**
 * Get payment method for a customer
 */
export async function getStripePaymentMethods(
  stripeCustomerId: string
): Promise<Stripe.PaymentMethod[]> {
  const methods = await stripe.paymentMethods.list({
    customer: stripeCustomerId,
    type: "card",
  });

  return methods.data;
}

/**
 * Update payment method for a subscription
 */
export async function updateStripePaymentMethod(
  stripeSubscriptionId: string,
  stripePaymentMethodId: string
): Promise<void> {
  await stripe.subscriptions.update(stripeSubscriptionId, {
    default_payment_method: stripePaymentMethodId,
  });
}
