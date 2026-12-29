import type { Booking, BookingStatus } from '@/types/domain';
import { getSupabase } from '@/services/supabase/client';

export async function fetchMyBookings(): Promise<Booking[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .order('starts_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Booking[];
}

export async function updateBookingStatus(bookingId: string, status: BookingStatus) {
  const supabase = getSupabase();
  const { data, error } = await supabase.from('bookings').update({ status }).eq('id', bookingId).select().single();
  if (error) throw error;
  return data as Booking;
}

export interface CreateBookingInput {
  caregiver_id: string;
  pet_id: string;
  service_id: string;
  starts_at: string;
  ends_at: string;
  notes?: string;
  price_subtotal_cents: number;
  platform_fee_cents: number;
  total_cents: number;
  price_breakdown?: unknown[];
}

export async function createBookingRequest(input: CreateBookingInput) {
  const supabase = getSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const owner_id = userData.user?.id;
  if (!owner_id) throw new Error('Not signed in');

  const row = {
    ...input,
    owner_id,
    status: 'pending' as const,
    currency: 'usd',
    price_breakdown: input.price_breakdown ?? [],
  };

  const { data, error } = await supabase.from('bookings').insert(row).select().single();
  if (error) throw error;
  return data as Booking;
}
