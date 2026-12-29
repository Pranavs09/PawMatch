import { getSupabase } from '@/services/supabase/client';

export async function createReview(bookingId: string, rating: number, comment?: string) {
  const supabase = getSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const reviewer_id = userData.user?.id;
  if (!reviewer_id) throw new Error('Not signed in');

  const { data, error } = await supabase
    .from('reviews')
    .insert({ booking_id: bookingId, reviewer_id, rating, comment: comment ?? null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchReviewsForCaregiver(caregiverUserId: string) {
  const supabase = getSupabase();
  const { data: bookings, error: bErr } = await supabase.from('bookings').select('id').eq('caregiver_id', caregiverUserId);
  if (bErr) throw bErr;
  const ids = (bookings ?? []).map((b) => b.id);
  if (!ids.length) return [];

  const { data: reviews, error: rErr } = await supabase
    .from('reviews')
    .select('*')
    .in('booking_id', ids)
    .order('created_at', { ascending: false });
  if (rErr) throw rErr;
  return reviews ?? [];
}
