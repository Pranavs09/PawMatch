import type { MessageRow } from '@/types/domain';
import { getSupabase } from '@/services/supabase/client';

export async function fetchMyConversations() {
  const supabase = getSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const uid = userData.user?.id;
  if (!uid) throw new Error('Not signed in');

  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .or(`owner_id.eq.${uid},caregiver_id.eq.${uid}`)
    .order('last_message_at', { ascending: false, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function getOrCreateConversation(ownerId: string, caregiverId: string, bookingId?: string | null) {
  const supabase = getSupabase();

  let q = supabase.from('conversations').select('id').eq('owner_id', ownerId).eq('caregiver_id', caregiverId);
  if (bookingId) {
    q = q.eq('booking_id', bookingId);
  } else {
    q = q.is('booking_id', null);
  }

  const { data: existing, error: findError } = await q.maybeSingle();
  if (findError) throw findError;
  if (existing) return existing.id as string;

  const { data: created, error: insertError } = await supabase
    .from('conversations')
    .insert({ owner_id: ownerId, caregiver_id: caregiverId, booking_id: bookingId ?? null })
    .select('id')
    .single();

  if (insertError) throw insertError;
  return created.id as string;
}

export async function fetchMessages(conversationId: string): Promise<MessageRow[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MessageRow[];
}

export async function sendMessage(conversationId: string, body: string) {
  const supabase = getSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const sender_id = userData.user?.id;
  if (!sender_id) throw new Error('Not signed in');

  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id, body })
    .select()
    .single();
  if (error) throw error;
  return data as MessageRow;
}

export function subscribeToMessages(conversationId: string, onInsert: (row: MessageRow) => void) {
  const supabase = getSupabase();
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (payload) => {
        onInsert(payload.new as MessageRow);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
