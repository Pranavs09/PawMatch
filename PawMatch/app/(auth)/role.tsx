import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getErrorMessage } from '@/utils/errors';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateProfileRole } from '@/services/api/auth';

export default function RoleSelectScreen() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);

  async function choose(role: 'owner' | 'caregiver') {
    setBusy(true);
    try {
      await updateProfileRole(role);
      router.replace('/(app)/(tabs)');
    } catch (e) {
      Alert.alert('Could not save role', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 bg-brand-50 px-6 dark:bg-ink-950" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}>
      <Pressable onPress={() => router.back()} className="mb-6 self-start">
        <Text className="text-brand-700 dark:text-brand-400">Back</Text>
      </Pressable>
      <Text className="text-3xl font-bold text-ink-900 dark:text-white">How will you use PawMatch?</Text>
      <Text className="mt-2 text-base text-ink-600 dark:text-ink-300">You can refine your profile later in settings.</Text>

      <View className="mt-10 gap-4">
        <Card className="gap-3">
          <Text className="text-lg font-semibold text-ink-900 dark:text-white">Pet parent</Text>
          <Text className="text-sm leading-5 text-ink-600 dark:text-ink-400">Book walks, sitting, grooming, and boarding from vetted pros.</Text>
          <Button title="I am a pet parent" loading={busy} onPress={() => void choose('owner')} />
        </Card>
        <Card className="gap-3">
          <Text className="text-lg font-semibold text-ink-900 dark:text-white">Caregiver</Text>
          <Text className="text-sm leading-5 text-ink-600 dark:text-ink-400">List services, set pricing, and manage bookings in one place.</Text>
          <Button title="I am a caregiver" loading={busy} variant="secondary" onPress={() => void choose('caregiver')} />
        </Card>
      </View>
    </View>
  );
}
