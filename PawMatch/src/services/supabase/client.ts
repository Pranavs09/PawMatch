import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { assertSupabaseConfigured, env } from '@/constants/env';

/** Replace with generated `Database` from Supabase CLI when your schema is live. */
let client: SupabaseClient<any> | null = null;

export function getSupabase(): SupabaseClient<any> {
  if (client) return client;
  assertSupabaseConfigured();
  client = createClient<any>(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}
