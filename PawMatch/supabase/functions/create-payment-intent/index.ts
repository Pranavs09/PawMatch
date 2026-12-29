// Deno / Supabase Edge Function — deploy: `supabase functions deploy create-payment-intent --no-verify-jwt` (use JWT verify in production)
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';

const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
const stripe = stripeSecret ? new Stripe(stripeSecret, { apiVersion: '2023-10-16', httpClient: Stripe.createFetchHttpClient() }) : null;

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  if (!stripe) {
    return new Response(JSON.stringify({ error: 'Stripe not configured' }), { status: 500 });
  }

  try {
    const { amount_cents, currency, booking_id, customer_id, metadata } = await req.json();
    if (!amount_cents || !booking_id) {
      return new Response(JSON.stringify({ error: 'amount_cents and booking_id required' }), { status: 400 });
    }

    const intent = await stripe.paymentIntents.create({
      amount: amount_cents,
      currency: currency ?? 'usd',
      customer: customer_id,
      capture_method: 'manual',
      metadata: { booking_id, ...(metadata ?? {}) },
      automatic_payment_methods: { enabled: true },
    });

    return new Response(JSON.stringify({ clientSecret: intent.client_secret }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
});
