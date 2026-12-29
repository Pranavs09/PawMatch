import { getSupabase } from '@/services/supabase/client';

export async function fetchMyPets() {
  const supabase = getSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const uid = userData.user?.id;
  if (!uid) throw new Error('Not signed in');

  const { data, error } = await supabase.from('pets').select('*').eq('owner_id', uid).order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
