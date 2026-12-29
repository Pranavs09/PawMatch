import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SERVICE_LABELS, SERVICE_TYPES } from '@/constants/services';
import type { ServiceType } from '@/types/domain';
import { searchCaregivers } from '@/services/api/caregivers';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [service, setService] = useState<ServiceType | undefined>();
  const [maxPrice, setMaxPrice] = useState<number | undefined>();
  const [minRating, setMinRating] = useState<number | undefined>();

  const filters = useMemo(
    () => ({
      serviceType: service,
      maxPriceCents: maxPrice,
      minRating,
    }),
    [service, maxPrice, minRating],
  );

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['caregivers', 'search', filters],
    queryFn: () => searchCaregivers(filters),
  });

  return (
    <View className="flex-1 bg-white dark:bg-ink-900" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center justify-between px-5 pb-3">
        <Text className="text-2xl font-bold text-ink-900 dark:text-white">Search</Text>
        <Pressable onPress={() => router.push('/(app)/search/map')} className="rounded-full bg-brand-100 px-3 py-1.5 dark:bg-brand-900/40">
          <Text className="text-sm font-semibold text-brand-800 dark:text-brand-200">Map</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="max-h-12 border-b border-ink-100 dark:border-ink-800" contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 12 }}>
        <Chip label="All services" active={!service} onPress={() => setService(undefined)} />
        {SERVICE_TYPES.map((t) => (
          <Chip key={t} label={SERVICE_LABELS[t]} active={service === t} onPress={() => setService(t)} />
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="max-h-11 border-b border-ink-100 dark:border-ink-800" contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 10 }}>
        <Chip label="Any price" active={maxPrice == null} onPress={() => setMaxPrice(undefined)} />
        {[35, 50, 75].map((d) => (
          <Chip key={d} label={`≤ $${d}`} active={maxPrice === d * 100} onPress={() => setMaxPrice(d * 100)} />
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="max-h-11" contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 10 }}>
        <Chip label="Any rating" active={minRating == null} onPress={() => setMinRating(undefined)} />
        {[4, 4.5].map((r) => (
          <Chip key={r} label={`★ ${r}+`} active={minRating === r} onPress={() => setMinRating(r)} />
        ))}
      </ScrollView>

      {isPending ? (
        <Text className="px-5 py-8 text-ink-500">Loading…</Text>
      ) : isError ? (
        <EmptyState title="Search failed" actionLabel="Retry" onAction={() => void refetch()} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.user_id}
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 12 }}
          ListEmptyComponent={<EmptyState title="No matches" description="Try widening your filters." />}
          renderItem={({ item }) => {
            const minPrice = Math.min(...item.services.map((s) => s.base_price_cents));
            return (
              <Link href={`/(app)/caregiver/${item.user_id}`} asChild>
                <Pressable>
                  <Card className="flex-row gap-3 border-0">
                    <Image source={item.avatar_url ? { uri: item.avatar_url } : require('../../../assets/icon.png')} className="h-16 w-16 rounded-2xl" />
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-ink-900 dark:text-white">{item.display_name ?? 'Caregiver'}</Text>
                      <Text className="text-xs text-ink-500 dark:text-ink-400">
                        ★ {item.rating_avg.toFixed(1)} · from ${(minPrice / 100).toFixed(0)}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              </Link>
            );
          }}
        />
      )}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full border px-3 py-1.5 ${active ? 'border-brand-600 bg-brand-600' : 'border-ink-200 bg-white dark:border-ink-700 dark:bg-ink-800'}`}
    >
      <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-ink-700 dark:text-ink-200'}`}>{label}</Text>
    </Pressable>
  );
}
