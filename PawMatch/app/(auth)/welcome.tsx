import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-brand-50 dark:bg-ink-950" style={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}>
      <View className="flex-1 justify-between px-6">
        <View className="gap-3 pt-8">
          <Text className="text-4xl font-bold tracking-tight text-ink-900 dark:text-white">PawMatch</Text>
          <Text className="text-lg leading-7 text-ink-600 dark:text-ink-300">
            Trusted pet care on your schedule — walking, sitting, grooming, and more.
          </Text>
        </View>

        <Card className="gap-4 border-0 bg-white/90 dark:bg-ink-900/90">
          <Text className="text-center text-sm font-medium uppercase tracking-wide text-ink-500 dark:text-ink-400">Get started</Text>
          <Link href="/(auth)/register" asChild>
            <Button title="Create account" />
          </Link>
          <Link href="/(auth)/login" asChild>
            <Button title="I already have an account" variant="secondary" />
          </Link>
        </Card>
      </View>
    </View>
  );
}
