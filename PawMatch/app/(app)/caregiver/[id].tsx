import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SERVICE_LABELS } from '@/constants/services';
import { fetchCaregiverDetail } from '@/services/api/caregivers';
import { fetchReviewsForCaregiver } from '@/services/api/reviews';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CaregiverProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const detail = useQuery({
    queryKey: ['caregiver', id],
    queryFn: () => fetchCaregiverDetail(String(id)),
    enabled: !!id,
  });

  const reviews = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => fetchReviewsForCaregiver(String(id)),
    enabled: !!id,
  });

  useLayoutEffect(() => {
    const name = detail.data?.profile?.display_name ?? 'Caregiver';
    navigation.setOptions({ title: name });
  }, [detail.data?.profile?.display_name, navigation]);

  if (!id) return null;

  if (detail.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-ink-900">
        <Text className="text-ink-500">Loading profile…</Text>
      </View>
    );
  }

  if (detail.isError || !detail.data?.caregiver) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6 dark:bg-ink-900">
        <Text className="text-center text-base text-ink-600 dark:text-ink-300">Caregiver not found or you do not have access.</Text>
      </View>
    );
  }

  const { profile, caregiver, services, gallery } = detail.data;

  return (
    <ScrollView className="flex-1 bg-white dark:bg-ink-900" contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
      <View className="h-40 bg-brand-100 dark:bg-brand-900/30" />
      <View className="-mt-16 px-5">
        <Image
          source={profile?.avatar_url ? { uri: profile.avatar_url } : require('../../../assets/icon.png')}
          className="h-28 w-28 rounded-3xl border-4 border-white dark:border-ink-900"
        />
        <Text className="mt-4 text-2xl font-bold text-ink-900 dark:text-white">{profile?.display_name ?? 'Caregiver'}</Text>
        {caregiver.headline ? <Text className="mt-1 text-base text-ink-600 dark:text-ink-300">{caregiver.headline}</Text> : null}
        <Text className="mt-2 text-sm font-medium text-brand-700 dark:text-brand-400">
          ★ {Number(caregiver.rating_avg).toFixed(1)} · {caregiver.rating_count} reviews · {caregiver.experience_years}+ yrs experience
        </Text>
      </View>

      <View className="mt-6 gap-3 px-5">
        <Text className="text-lg font-semibold text-ink-900 dark:text-white">Services</Text>
        {services.map((s) => (
          <Card key={s.id} className="border-0 bg-brand-50/80 dark:bg-ink-800/80">
            <Text className="text-base font-semibold text-ink-900 dark:text-white">{s.title}</Text>
            <Text className="text-xs text-ink-500 dark:text-ink-400">{SERVICE_LABELS[s.service_type as keyof typeof SERVICE_LABELS]}</Text>
            <Text className="mt-2 text-sm font-semibold text-brand-700 dark:text-brand-400">${(s.base_price_cents / 100).toFixed(0)}</Text>
          </Card>
        ))}
      </View>

      {gallery.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-6" contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
          {gallery.map((g: { id: string; image_url: string }) => (
            <Image key={g.id} source={{ uri: g.image_url }} className="h-28 w-40 rounded-2xl" />
          ))}
        </ScrollView>
      ) : null}

      <View className="mt-8 px-5">
        <Text className="text-lg font-semibold text-ink-900 dark:text-white">About</Text>
        <Text className="mt-2 text-base leading-6 text-ink-600 dark:text-ink-300">{caregiver.bio ?? 'This caregiver has not added a bio yet.'}</Text>
      </View>

      <View className="mt-8 px-5">
        <Text className="text-lg font-semibold text-ink-900 dark:text-white">Reviews</Text>
        {(reviews.data ?? []).length === 0 ? (
          <Text className="mt-2 text-sm text-ink-500">No public reviews yet.</Text>
        ) : (
          (reviews.data ?? []).map((r: { id: string; rating: number; comment: string | null }) => (
            <Card key={r.id} className="mt-2 border-0">
              <Text className="font-semibold text-ink-900 dark:text-white">★ {r.rating}</Text>
              {r.comment ? <Text className="mt-1 text-sm text-ink-600 dark:text-ink-300">{r.comment}</Text> : null}
            </Card>
          ))
        )}
      </View>

      <View className="absolute bottom-0 left-0 right-0 border-t border-ink-100 bg-white/95 p-4 dark:border-ink-800 dark:bg-ink-900/95" style={{ paddingBottom: insets.bottom + 12 }}>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button title="Book" onPress={() => router.push(`/(app)/booking/${id}`)} />
          </View>
          <View className="flex-1">
            <Button title="Message" variant="secondary" onPress={() => router.push(`/(app)/message-compose?caregiverId=${id}`)} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
