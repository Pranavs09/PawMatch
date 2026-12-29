import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { registerSchema } from '@/features/auth/schemas';
import { getErrorMessage } from '@/utils/errors';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signUpWithEmail } from '@/services/api/auth';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setBusy(true);
    try {
      await signUpWithEmail(values.email, values.password, values.fullName);
      Alert.alert('Check your email', 'We sent a verification link if your project has email confirmations enabled.', [
        { text: 'OK', onPress: () => router.replace('/(auth)/login') },
      ]);
    } catch (e) {
      Alert.alert('Sign up failed', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  });

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      className="flex-1 bg-white dark:bg-ink-900"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 24, flexGrow: 1 }}
    >
      <Pressable onPress={() => router.back()} className="mb-6 self-start">
        <Text className="text-brand-700 dark:text-brand-400">Back</Text>
      </Pressable>
      <Text className="text-3xl font-bold text-ink-900 dark:text-white">Create your account</Text>
      <Text className="mt-2 text-base text-ink-500 dark:text-ink-400">Join as a pet parent or caregiver in a few steps.</Text>

      <View className="mt-10 gap-4">
        <Controller
          control={control}
          name="fullName"
          render={({ field, fieldState }) => <Input label="Full name" error={fieldState.error?.message} {...field} />}
        />
        <Controller
          control={control}
          name="email"
          render={({ field, fieldState }) => (
            <Input label="Email" keyboardType="email-address" autoCapitalize="none" error={fieldState.error?.message} {...field} />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field, fieldState }) => (
            <Input label="Password" secureTextEntry error={fieldState.error?.message} {...field} />
          )}
        />
        <Button title="Continue" loading={busy} onPress={onSubmit} />
        <Link href="/(auth)/role" asChild>
          <Button title="Choose role next" variant="ghost" />
        </Link>
      </View>

      <View className="mt-auto flex-row justify-center gap-1 pt-10">
        <Text className="text-ink-500 dark:text-ink-400">Already have an account?</Text>
        <Link href="/(auth)/login" asChild>
          <Pressable>
            <Text className="font-semibold text-brand-700 dark:text-brand-400">Sign in</Text>
          </Pressable>
        </Link>
      </View>
    </ScrollView>
  );
}
