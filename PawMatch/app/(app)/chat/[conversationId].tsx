import { useAuth } from '@/providers/AuthProvider';
import { fetchMessages, sendMessage, subscribeToMessages } from '@/services/api/messages';
import type { MessageRow } from '@/types/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ChatThreadScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<MessageRow>>(null);

  const messages = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => fetchMessages(String(conversationId)),
    enabled: !!conversationId,
  });

  useEffect(() => {
    if (!conversationId) return;
    const unsub = subscribeToMessages(String(conversationId), (row) => {
      qc.setQueryData<MessageRow[]>(['messages', conversationId], (prev) => [...(prev ?? []), row]);
    });
    return unsub;
  }, [conversationId, qc]);

  const send = useMutation({
    mutationFn: () => sendMessage(String(conversationId), draft.trim()),
    onSuccess: () => {
      setDraft('');
      void messages.refetch();
    },
  });

  return (
    <KeyboardAvoidingView className="flex-1 bg-white dark:bg-ink-900" behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 56}>
      <FlatList
        ref={listRef}
        data={messages.data ?? []}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 8, gap: 8 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => {
          const mine = item.sender_id === user?.id;
          return (
            <View className={`max-w-[85%] rounded-2xl px-3 py-2 ${mine ? 'self-end bg-brand-600' : 'self-start bg-ink-100 dark:bg-ink-800'}`}>
              <Text className={`text-base ${mine ? 'text-white' : 'text-ink-900 dark:text-ink-50'}`}>{item.body}</Text>
            </View>
          );
        }}
      />
      <View className="flex-row items-end gap-2 border-t border-ink-100 px-3 py-2 dark:border-ink-800" style={{ paddingBottom: insets.bottom + 8 }}>
        <TextInput
          className="max-h-28 flex-1 rounded-2xl border border-ink-200 bg-white px-3 py-2 text-base text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-50"
          placeholder="Message"
          placeholderTextColor="#94a3b8"
          multiline
          value={draft}
          onChangeText={setDraft}
        />
        <Pressable
          accessibilityRole="button"
          className="mb-2 rounded-2xl bg-brand-600 px-4 py-2"
          onPress={() => {
            if (!draft.trim()) return;
            send.mutate();
          }}
        >
          <Text className="font-semibold text-white">Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
