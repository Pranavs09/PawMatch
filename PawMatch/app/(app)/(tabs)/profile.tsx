import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { queryClient } from '@/lib/queryClient';
import { useAuth } from '@/providers/AuthProvider';
import { signOutEverywhere } from '@/services/api/auth';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();

  return (
    <ScrollView className="flex-1 bg-brand-50/80 dark:bg-ink-950" contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, gap: 16 }}>
      <Text className="text-2xl font-bold text-ink-900 dark:text-white">Account</Text>
      <Card className="flex-row items-center gap-4 border-0 bg-white/95 dark:bg-ink-900/95">
        <Image source={profile?.avatar_url ? { uri: profile.avatar_url } : require('../../../assets/icon.png')} className="h-16 w-16 rounded-2xl" />
        <View className="flex-1">
          <Text className="text-lg font-semibold text-ink-900 dark:text-white">{profile?.display_name ?? 'Your profile'}</Text>
          <Text className="text-sm text-ink-500 dark:text-ink-400">{user?.email}</Text>
          <Text className="mt-1 text-xs font-medium uppercase text-brand-700 dark:text-brand-400">{profile?.role ?? 'owner'}</Text>
        </View>
      </Card>

      <MenuRow title="Settings" subtitle="Notifications, privacy, payments" onPress={() => router.push('/(app)/settings')} />
      <MenuRow title="Payments & receipts" subtitle="Cards, Stripe, escrow releases" onPress={() => router.push('/(app)/payments')} />
      <MenuRow title="Become a caregiver" subtitle="Switch role and publish services" onPress={() => router.push('/(auth)/role')} />

      <Button
        title="Log out"
        variant="secondary"
        onPress={async () => {
          await signOutEverywhere();
          queryClient.clear();
          router.replace('/(auth)/welcome');
        }}
      />
    </ScrollView>
  );
}

function MenuRow({ title, subtitle, onPress }: { title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress}>
      <Card className="gap-1 border-0 bg-white/95 dark:bg-ink-900/95">
        <Text className="text-base font-semibold text-ink-900 dark:text-white">{title}</Text>
        <Text className="text-sm text-ink-500 dark:text-ink-400">{subtitle}</Text>
      </Card>
    </Pressable>
  );
}
