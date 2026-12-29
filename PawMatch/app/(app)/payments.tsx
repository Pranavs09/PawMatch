import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { env } from '@/constants/env';
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PaymentsScreen() {
  const pk = env.stripePublishableKey;
  if (!pk) {
    return (
      <ScrollView className="flex-1 bg-white dark:bg-ink-900" contentContainerStyle={{ padding: 24 }}>
        <Text className="text-lg font-semibold text-ink-900 dark:text-white">Stripe not configured</Text>
        <Text className="mt-2 text-sm leading-5 text-ink-600 dark:text-ink-300">Add EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY to your environment and rebuild a dev client.</Text>
      </ScrollView>
    );
  }

  return (
    <StripeProvider publishableKey={pk} merchantIdentifier={process.env.EXPO_PUBLIC_STRIPE_MERCHANT_ID}>
      <PaymentsInner />
    </StripeProvider>
  );
}

function PaymentsInner() {
  const insets = useSafeAreaInsets();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  async function runTestSheet() {
    const { error: initError } = await initPaymentSheet({
      merchantDisplayName: 'PawMatch',
      paymentIntentClientSecret: 'replace_with_server_client_secret',
      defaultBillingDetails: { name: 'Test User' },
    });
    if (initError) {
      Alert.alert('Init failed', initError.message);
      return;
    }
    const { error: presentError } = await presentPaymentSheet();
    if (presentError) {
      Alert.alert('Payment cancelled', presentError.message);
    } else {
      Alert.alert('Success', 'Payment sheet completed (requires a real client secret from your Edge Function).');
    }
  }

  return (
    <ScrollView className="flex-1 bg-white dark:bg-ink-900" contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 16 }}>
      <Text className="text-2xl font-bold text-ink-900 dark:text-white">Payments</Text>
      <Card className="gap-2 border-0 bg-brand-50/80 dark:bg-ink-800/80">
        <Text className="text-base font-semibold text-ink-900 dark:text-white">Escrow-style flow</Text>
        <Text className="text-sm leading-5 text-ink-600 dark:text-ink-300">
          Use the Supabase Edge Function `create-payment-intent` with `capture_method: manual`, then capture after booking completion and transfer to the
          caregiver Connect account from a trusted backend job.
        </Text>
      </Card>
      <Button title="Open test payment sheet" variant="secondary" onPress={() => void runTestSheet()} />
    </ScrollView>
  );
}
