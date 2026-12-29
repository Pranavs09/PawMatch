import { EmptyState } from '@/components/ui/EmptyState';
import { fetchMyConversations } from '@/services/api/messages';
import { useAuth } from '@/providers/AuthProvider';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['conversations'],
    queryFn: fetchMyConversations,
  });

  return (
    <View className="flex-1 bg-white dark:bg-ink-900" style={{ paddingTop: insets.top + 8 }}>
      <Text className="px-5 text-2xl font-bold text-ink-900 dark:text-white">Inbox</Text>
      {isPending ? (
        <Text className="px-5 py-8 text-ink-500">Loading…</Text>
      ) : isError ? (
        <EmptyState title="Could not load threads" actionLabel="Retry" onAction={() => void refetch()} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 8 }}
          ListEmptyComponent={<EmptyState title="No conversations" description="Open a caregiver profile and tap Message to start." />}
          renderItem={({ item }) => {
            const other = item.owner_id === user?.id ? item.caregiver_id : item.owner_id;
            return (
              <Pressable
                onPress={() => router.push(`/(app)/chat/${item.id}`)}
                className="rounded-2xl border border-ink-100 bg-white p-4 dark:border-ink-800 dark:bg-ink-800"
              >
                <Text className="text-base font-semibold text-ink-900 dark:text-white">Conversation</Text>
                <Text className="text-xs text-ink-500 dark:text-ink-400">With user {String(other).slice(0, 8)}…</Text>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}
