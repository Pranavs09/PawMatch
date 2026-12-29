import { useAuth } from '@/providers/AuthProvider';
import { getOrCreateConversation } from '@/services/api/messages';
import { getErrorMessage } from '@/utils/errors';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

export default function MessageComposeScreen() {
  const { caregiverId } = useLocalSearchParams<{ caregiverId: string }>();
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id || !caregiverId) return;
    (async () => {
      try {
        const cid = await getOrCreateConversation(user.id, String(caregiverId), null);
        router.replace(`/(app)/chat/${cid}`);
      } catch (e) {
        setError(getErrorMessage(e));
      }
    })();
  }, [user?.id, caregiverId]);

  return (
    <View className="flex-1 items-center justify-center bg-white dark:bg-ink-900">
      {error ? <Text className="px-6 text-center text-red-600">{error}</Text> : <ActivityIndicator size="large" color="#16a34a" />}
    </View>
  );
}
