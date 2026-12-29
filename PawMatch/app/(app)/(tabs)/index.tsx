import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { SERVICE_LABELS } from '@/constants/services';
import { searchCaregivers } from '@/services/api/caregivers';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['caregivers', 'featured'],
    queryFn: () => searchCaregivers({ minRating: 0 }),
  });

  const featured = (data ?? []).filter((c) => c.services.length > 0).slice(0, 8);

  return (
    <View className="flex-1 bg-brand-50/80 dark:bg-ink-950" style={{ paddingTop: insets.top + 8 }}>
      <View className="px-5 pb-4">
        <Text className="text-3xl font-bold text-ink-900 dark:text-white">Discover care</Text>
        <Text className="mt-1 text-base text-ink-600 dark:text-ink-300">Featured caregivers near you</Text>
      </View>

      {isPending ? (
        <View className="gap-3 px-5">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </View>
      ) : isError ? (
        <EmptyState
          title="Could not load caregivers"
          description={
            __DEV__ && error instanceof Error
              ? `${error.message}\n\nIf you see “infinite recursion” or policies on \`profiles\`, run supabase/migrations/00002_fix_is_admin_rls_recursion.sql in the Supabase SQL editor, then retry.`
              : 'Check your Supabase RLS policies and network, then try again.'
          }
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      ) : featured.length === 0 ? (
        <EmptyState
          title="No caregivers yet"
          description="Seed caregiver_profiles and caregiver_services in Supabase to see listings here."
          actionLabel="Go to search"
          onAction={() => router.push('/(app)/(tabs)/search')}
        />
      ) : (
        <FlatList
          data={featured}
          keyExtractor={(item) => item.user_id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24, gap: 12 }}
          renderItem={({ item }) => {
            const minPrice = Math.min(...item.services.map((s) => s.base_price_cents));
            const types = [...new Set(item.services.map((s) => SERVICE_LABELS[s.service_type]))].slice(0, 3).join(' · ');
            return (
              <Link href={`/(app)/caregiver/${item.user_id}`} asChild>
                <Pressable>
                  <Card className="flex-row gap-4 border-0 bg-white/95 dark:bg-ink-900/95">
                    <Image
                      source={item.avatar_url ? { uri: item.avatar_url } : require('../../../assets/icon.png')}
                      className="h-20 w-20 rounded-2xl"
                      contentFit="cover"
                    />
                    <View className="flex-1 justify-center gap-1">
                      <Text className="text-lg font-semibold text-ink-900 dark:text-white">{item.display_name ?? 'Caregiver'}</Text>
                      {item.headline ? <Text className="text-sm text-ink-500 dark:text-ink-400">{item.headline}</Text> : null}
                      <Text className="text-xs text-ink-500 dark:text-ink-400">{types}</Text>
                      <Text className="text-sm font-semibold text-brand-700 dark:text-brand-400">
                        From ${(minPrice / 100).toFixed(0)} · ★ {item.rating_avg.toFixed(1)} ({item.rating_count})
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
