import { getSupabase } from '@/services/supabase/client';

export interface PaymentIntentResponse {
  clientSecret: string | null;
}

export async function createPaymentIntentViaEdge(params: {
  booking_id: string;
  amount_cents: number;
  currency?: string;
  customer_id?: string;
  metadata?: Record<string, string>;
}): Promise<PaymentIntentResponse> {
  const supabase = getSupabase();
  const { data, error } = await supabase.functions.invoke<PaymentIntentResponse>('create-payment-intent', {
    body: params,
  });
  if (error) throw error;
  if (!data?.clientSecret) {
    throw new Error('Payment intent did not return a client secret');
  }
  return data;
}
