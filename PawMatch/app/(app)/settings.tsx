import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { queryClient } from '@/lib/queryClient';
import { signOutEverywhere } from '@/services/api/auth';
import { getSupabase } from '@/services/supabase/client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [push, setPush] = useState(true);
  const [marketing, setMarketing] = useState(false);

  async function savePrefs() {
    try {
      const supabase = getSupabase();
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (!uid) return;
      await supabase.from('profiles').update({ notification_prefs: { push, marketing } }).eq('id', uid);
      Alert.alert('Saved', 'Notification preferences updated.');
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  }

  return (
    <ScrollView className="flex-1 bg-brand-50/80 dark:bg-ink-950" contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 16 }}>
      <Text className="text-xl font-bold text-ink-900 dark:text-white">Notifications</Text>
      <Card className="gap-4 border-0">
        <RowToggle label="Push notifications" value={push} onValueChange={setPush} />
        <RowToggle label="Product updates" value={marketing} onValueChange={setMarketing} />
        <Button title="Save preferences" variant="secondary" onPress={() => void savePrefs()} />
      </Card>

      <Text className="text-xl font-bold text-ink-900 dark:text-white">Privacy</Text>
      <Card className="border-0">
        <Text className="text-sm leading-5 text-ink-600 dark:text-ink-300">
          Location is used only while booking and during active walks. You can revoke access in system settings at any time.
        </Text>
      </Card>

      <Text className="text-xl font-bold text-ink-900 dark:text-white">Safety</Text>
      <Card className="border-0">
        <Text className="text-sm font-semibold text-ink-900 dark:text-white">Emergency vet hotline</Text>
        <Text className="mt-1 text-sm text-ink-600 dark:text-ink-300">ASPCA Poison Control: (888) 426-4435</Text>
      </Card>

      <Button
        title="Sign out"
        variant="ghost"
        onPress={async () => {
          await signOutEverywhere();
          queryClient.clear();
          router.replace('/(auth)/welcome');
        }}
      />
    </ScrollView>
  );
}

function RowToggle({ label, value, onValueChange }: { label: string; value: boolean; onValueChange: (v: boolean) => void }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-base text-ink-900 dark:text-white">{label}</Text>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}
