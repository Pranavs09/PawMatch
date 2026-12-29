import { useAuth } from '@/providers/AuthProvider';
import { Redirect } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { env } from '@/constants/env';

export default function SplashGate() {
  const { initialized, session } = useAuth();

  if (!initialized) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-ink-900">
        <ActivityIndicator size="large" color="#16a34a" />
        <Text className="mt-4 text-ink-500 dark:text-ink-400">Loading PawMatch…</Text>
      </View>
    );
  }

  if (!env.supabaseUrl) {
    return (
      <View className="flex-1 justify-center gap-4 bg-white px-8 dark:bg-ink-900">
        <Text className="text-2xl font-bold text-ink-900 dark:text-ink-50">Configure Supabase</Text>
        <Text className="text-base leading-6 text-ink-600 dark:text-ink-300">
          Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`, then restart Expo.
        </Text>
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/welcome" />;
  }

  return <Redirect href="/(app)/(tabs)" />;
}
