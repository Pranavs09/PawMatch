import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { fetchMyBookings, updateBookingStatus } from '@/services/api/bookings';
import type { BookingStatus } from '@/types/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export default function BookingsScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['bookings', 'mine'],
    queryFn: fetchMyBookings,
  });

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) => updateBookingStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings', 'mine'] }),
  });

  const now = Date.now();
  const filtered = (data ?? []).filter((b) => {
    const t = new Date(b.starts_at).getTime();
    return tab === 'upcoming' ? t >= now && b.status !== 'cancelled' && b.status !== 'completed' : t < now || b.status === 'completed' || b.status === 'cancelled';
  });

  return (
    <View className="flex-1 bg-brand-50/80 dark:bg-ink-950" style={{ paddingTop: insets.top + 8 }}>
      <Text className="px-5 text-2xl font-bold text-ink-900 dark:text-white">Bookings</Text>
      <View className="mt-4 flex-row gap-2 px-5">
        <TabPill label="Upcoming" active={tab === 'upcoming'} onPress={() => setTab('upcoming')} />
        <TabPill label="Past" active={tab === 'past'} onPress={() => setTab('past')} />
      </View>

      {isPending ? (
        <Text className="px-5 py-8 text-ink-500">Loading…</Text>
      ) : isError ? (
        <EmptyState title="Could not load bookings" actionLabel="Retry" onAction={() => void refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No bookings yet" description="Request a booking from a caregiver profile." />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }}>
          {filtered.map((b) => (
            <Card key={b.id} className="gap-2 border-0 bg-white/95 dark:bg-ink-900/95">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-400">{STATUS_LABEL[b.status]}</Text>
                <Text className="text-xs text-ink-500">{format(new Date(b.starts_at), 'MMM d, h:mm a')}</Text>
              </View>
              <Text className="text-lg font-semibold text-ink-900 dark:text-white">${(b.total_cents / 100).toFixed(2)} total</Text>
              <Text className="text-sm text-ink-600 dark:text-ink-300">{b.notes ?? 'No notes'}</Text>
              {b.status === 'pending' ? (
                <View className="mt-2 flex-row gap-2">
                  <ActionChip
                    label="Accept"
                    onPress={() =>
                      mutation.mutate(
                        { id: b.id, status: 'accepted' },
                        { onError: (e) => Alert.alert('Update failed', String(e)) },
                      )
                    }
                  />
                  <ActionChip
                    label="Decline"
                    onPress={() =>
                      mutation.mutate(
                        { id: b.id, status: 'cancelled' },
                        { onError: (e) => Alert.alert('Update failed', String(e)) },
                      )
                    }
                  />
                </View>
              ) : null}
            </Card>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function TabPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className={`rounded-full px-4 py-2 ${active ? 'bg-brand-600' : 'bg-white dark:bg-ink-800'}`}>
      <Text className={`text-sm font-semibold ${active ? 'text-white' : 'text-ink-700 dark:text-ink-200'}`}>{label}</Text>
    </Pressable>
  );
}

function ActionChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="rounded-xl border border-ink-200 px-3 py-2 dark:border-ink-600">
      <Text className="text-sm font-medium text-ink-800 dark:text-ink-100">{label}</Text>
    </Pressable>
  );
}
