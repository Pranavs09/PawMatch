import Constants from 'expo-constants';

type Extra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  stripePublishableKey?: string;
  googleWebClientId?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

function read(key: keyof Extra, envKey: string): string | undefined {
  return extra[key] ?? (process.env as Record<string, string | undefined>)[envKey];
}

export const env = {
  supabaseUrl: read('supabaseUrl', 'EXPO_PUBLIC_SUPABASE_URL') ?? '',
  supabaseAnonKey: read('supabaseAnonKey', 'EXPO_PUBLIC_SUPABASE_ANON_KEY') ?? '',
  stripePublishableKey: read('stripePublishableKey', 'EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY') ?? '',
  googleWebClientId: read('googleWebClientId', 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID') ?? '',
};

export function assertSupabaseConfigured(): void {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY');
  }
}
