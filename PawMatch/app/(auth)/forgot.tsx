import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { forgotSchema } from '@/features/auth/schemas';
import { getErrorMessage } from '@/utils/errors';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { requestPasswordReset } from '@/services/api/auth';

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setBusy(true);
    try {
      await requestPasswordReset(values.email);
      Alert.alert('Email sent', 'If an account exists, you will receive reset instructions.');
      router.back();
    } catch (e) {
      Alert.alert('Request failed', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  });

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-ink-900"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}
    >
      <Pressable onPress={() => router.back()} className="mb-6 self-start">
        <Text className="text-brand-700 dark:text-brand-400">Back</Text>
      </Pressable>
      <Text className="text-3xl font-bold text-ink-900 dark:text-white">Reset password</Text>
      <Text className="mt-2 text-base text-ink-500 dark:text-ink-400">We will email you a secure link to choose a new password.</Text>
      <View className="mt-10 gap-4">
        <Controller
          control={control}
          name="email"
          render={({ field, fieldState }) => (
            <Input label="Email" keyboardType="email-address" autoCapitalize="none" error={fieldState.error?.message} {...field} />
          )}
        />
        <Button title="Send reset link" loading={busy} onPress={onSubmit} />
      </View>
    </ScrollView>
  );
}
