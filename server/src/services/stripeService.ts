import Stripe from 'stripe';
import { env } from '../config/env.js';

const hasStripe = Boolean(env.stripeSecretKey && env.stripeSecretKey.startsWith('sk_'));

export const stripe = hasStripe ? new Stripe(env.stripeSecretKey) : null;

export function isStripeEnabled() {
  return Boolean(stripe);
}

export async function createPaymentIntent(params: {
  amountCents: number;
  currency: string;
  metadata: Record<string, string>;
}) {
  if (!stripe) {
    // Demo mode — fake client secret for local development without Stripe keys
    return {
      id: `pi_demo_${Date.now()}`,
      client_secret: `pi_demo_${Date.now()}_secret_demo`,
      status: 'requires_payment_method' as const,
      demo: true,
    };
  }

  const intent = await stripe.paymentIntents.create({
    amount: params.amountCents,
    currency: params.currency,
    automatic_payment_methods: { enabled: true },
    metadata: params.metadata,
  });

  return {
    id: intent.id,
    client_secret: intent.client_secret!,
    status: intent.status,
    demo: false,
  };
}
