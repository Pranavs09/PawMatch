import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { loginSchema } from '@/features/auth/schemas';
import { describeAuthSignInError, getErrorMessage } from '@/utils/errors';
import { zodResolver } from '@hookform/resolvers/zod';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signInWithApple, signInWithEmail, signInWithGoogle } from '@/services/api/auth';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setBusy(true);
    try {
      await signInWithEmail(values.email, values.password);
      router.replace('/(app)/(tabs)');
    } catch (e) {
      Alert.alert('Sign in failed', describeAuthSignInError(e));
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
      <Text className="text-3xl font-bold text-ink-900 dark:text-white">Welcome back</Text>
      <Text className="mt-2 text-base text-ink-500 dark:text-ink-400">Sign in to book trusted caregivers near you.</Text>

      <View className="mt-10 gap-4">
        <Controller
          control={control}
          name="email"
          render={({ field, fieldState }) => (
            <Input label="Email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} error={fieldState.error?.message} {...field} />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field, fieldState }) => (
            <Input label="Password" secureTextEntry error={fieldState.error?.message} {...field} />
          )}
        />
        <Link href="/(auth)/forgot" asChild>
          <Pressable>
            <Text className="text-sm font-medium text-brand-700 dark:text-brand-400">Forgot password?</Text>
          </Pressable>
        </Link>
        <Button title="Sign in" loading={busy} onPress={onSubmit} />
      </View>

      <View className="mt-8 gap-3">
        <Button title="Continue with Google" variant="secondary" loading={busy} onPress={() => void google()} />
        {Platform.OS === 'ios' ? (
          <Button title="Continue with Apple" variant="secondary" loading={busy} onPress={() => void apple()} />
        ) : null}
      </View>

      <View className="mt-auto flex-row justify-center gap-1 pt-10">
        <Text className="text-ink-500 dark:text-ink-400">New here?</Text>
        <Link href="/(auth)/register" asChild>
          <Pressable>
            <Text className="font-semibold text-brand-700 dark:text-brand-400">Create an account</Text>
          </Pressable>
        </Link>
      </View>
    </ScrollView>
  );

  async function google() {
    setBusy(true);
    try {
      await signInWithGoogle();
      router.replace('/(app)/(tabs)');
    } catch (e) {
      Alert.alert('Google sign-in', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function apple() {
    setBusy(true);
    try {
      const available = await AppleAuthentication.isAvailableAsync();
      if (!available) {
        Alert.alert('Apple Sign In', 'Not available on this device.');
        return;
      }
      await signInWithApple();
      router.replace('/(app)/(tabs)');
    } catch (e) {
      if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'ERR_REQUEST_CANCELED') return;
      Alert.alert('Apple sign-in', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
}
