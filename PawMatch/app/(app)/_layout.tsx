import { usePushRegistration } from '@/hooks/usePushRegistration';
import { useAuth } from '@/providers/AuthProvider';
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

export default function AuthenticatedLayout() {
  const { initialized, session } = useAuth();
  usePushRegistration();

  if (!initialized) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-ink-900">
        <ActivityIndicator size="large" color="#16a34a" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/welcome" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTintColor: '#16a34a',
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="caregiver/[id]" options={{ headerShown: true, title: 'Caregiver' }} />
      <Stack.Screen name="booking/[caregiverId]" options={{ headerShown: true, title: 'Book' }} />
      <Stack.Screen name="chat/[conversationId]" options={{ headerShown: true, title: 'Messages' }} />
      <Stack.Screen name="message-compose" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: true, title: 'Settings' }} />
      <Stack.Screen name="payments" options={{ headerShown: true, title: 'Payments' }} />
      <Stack.Screen name="search/map" options={{ headerShown: true, title: 'Map' }} />
    </Stack>
  );
}
