import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SERVICE_LABELS } from '@/constants/services';
import { createBookingRequest } from '@/services/api/bookings';
import { fetchCaregiverDetail } from '@/services/api/caregivers';
import { fetchMyPets } from '@/services/api/pets';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, setHours, setMinutes } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Step = 1 | 2 | 3 | 4;

export default function BookingFlowScreen() {
  const { caregiverId } = useLocalSearchParams<{ caregiverId: string }>();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>(1);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [petId, setPetId] = useState<string | null>(null);
  const [days, setDays] = useState(1);

  const detail = useQuery({
    queryKey: ['caregiver', caregiverId],
    queryFn: () => fetchCaregiverDetail(String(caregiverId)),
    enabled: !!caregiverId,
  });

  const pets = useQuery({
    queryKey: ['pets', 'mine'],
    queryFn: fetchMyPets,
  });

  const selectedService = useMemo(
    () => detail.data?.services?.find((s: { id: string }) => s.id === serviceId),
    [detail.data?.services, serviceId],
  );

  const pricing = useMemo(() => {
    if (!selectedService) return { subtotal: 0, fee: 0, total: 0 };
    const subtotal = selectedService.base_price_cents * days;
    const fee = Math.round(subtotal * 0.12);
    return { subtotal, fee, total: subtotal + fee };
  }, [selectedService, days]);

  const booking = useMutation({
    mutationFn: async () => {
      if (!caregiverId || !serviceId || !petId || !selectedService) throw new Error('Missing selections');
      const start = setMinutes(setHours(addDays(new Date(), 1), 9), 0);
      const end = addDays(start, days);
      return createBookingRequest({
        caregiver_id: String(caregiverId),
        pet_id: petId,
        service_id: serviceId,
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        notes: 'Requested via PawMatch app',
        price_subtotal_cents: pricing.subtotal,
        platform_fee_cents: pricing.fee,
        total_cents: pricing.total,
        price_breakdown: [
          { label: 'Service', amount_cents: pricing.subtotal },
          { label: 'Platform fee', amount_cents: pricing.fee },
        ],
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['bookings', 'mine'] });
      Alert.alert('Request sent', 'The caregiver will accept or decline shortly.', [
        { text: 'OK', onPress: () => router.replace('/(app)/(tabs)/bookings') },
      ]);
    },
    onError: (e) => Alert.alert('Booking failed', String(e)),
  });

  if (!caregiverId) return null;

  return (
    <ScrollView className="flex-1 bg-white dark:bg-ink-900" contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 16 }}>
      <Text className="text-2xl font-bold text-ink-900 dark:text-white">Book a visit</Text>
      <StepIndicator step={step} />

      {step === 1 ? (
        <View className="gap-3">
          <Text className="text-lg font-semibold text-ink-900 dark:text-white">Choose a service</Text>
          {(detail.data?.services ?? []).map((s: { id: string; title: string; service_type: string; base_price_cents: number }) => (
            <SelectRow key={s.id} title={s.title} subtitle={`${SERVICE_LABELS[s.service_type as keyof typeof SERVICE_LABELS]} · $${(s.base_price_cents / 100).toFixed(0)}`} selected={serviceId === s.id} onPress={() => setServiceId(s.id)} />
          ))}
          <Button title="Continue" disabled={!serviceId} onPress={() => setStep(2)} />
        </View>
      ) : null}

      {step === 2 ? (
        <View className="gap-3">
          <Text className="text-lg font-semibold text-ink-900 dark:text-white">Which pet?</Text>
          {(pets.data ?? []).length === 0 ? (
            <Text className="text-sm text-ink-500">Add a pet in Supabase or the pets screen (coming soon) before booking.</Text>
          ) : (
            (pets.data ?? []).map((p: { id: string; name: string }) => (
              <SelectRow key={p.id} title={p.name} subtitle="Your pet" selected={petId === p.id} onPress={() => setPetId(p.id)} />
            ))
          )}
          <View className="flex-row gap-2">
            <Button title="Back" variant="secondary" className="flex-1" onPress={() => setStep(1)} />
            <Button title="Continue" className="flex-1" disabled={!petId} onPress={() => setStep(3)} />
          </View>
        </View>
      ) : null}

      {step === 3 ? (
        <View className="gap-3">
          <Text className="text-lg font-semibold text-ink-900 dark:text-white">Duration</Text>
          {[1, 2, 3, 5].map((d) => (
            <SelectRow key={d} title={`${d} day${d > 1 ? 's' : ''}`} subtitle="Multi-day stays supported" selected={days === d} onPress={() => setDays(d)} />
          ))}
          <View className="flex-row gap-2">
            <Button title="Back" variant="secondary" className="flex-1" onPress={() => setStep(2)} />
            <Button title="Review" className="flex-1" onPress={() => setStep(4)} />
          </View>
        </View>
      ) : null}

      {step === 4 ? (
        <Card className="gap-3 border-0 bg-brand-50/80 dark:bg-ink-800/80">
          <Text className="text-lg font-semibold text-ink-900 dark:text-white">Pricing</Text>
          <Row label="Subtotal" value={`$${(pricing.subtotal / 100).toFixed(2)}`} />
          <Row label="Platform fee" value={`$${(pricing.fee / 100).toFixed(2)}`} />
          <Row label="Total" value={`$${(pricing.total / 100).toFixed(2)}`} emphasis />
          <Text className="text-xs leading-5 text-ink-500 dark:text-ink-400">
            Funds are authorized then captured after the visit completes. Caregiver payouts run via Stripe Connect (configure in backend).
          </Text>
          <View className="flex-row gap-2 pt-2">
            <Button title="Back" variant="secondary" className="flex-1" onPress={() => setStep(3)} />
            <Button title="Submit request" className="flex-1" loading={booking.isPending} onPress={() => booking.mutate()} />
          </View>
        </Card>
      ) : null}
    </ScrollView>
  );
}

function StepIndicator({ step }: { step: Step }) {
  return (
    <View className="flex-row gap-2">
      {([1, 2, 3, 4] as const).map((s) => (
        <View key={s} className={`h-1 flex-1 rounded-full ${step >= s ? 'bg-brand-600' : 'bg-ink-200 dark:bg-ink-700'}`} />
      ))}
    </View>
  );
}

function SelectRow({ title, subtitle, selected, onPress }: { title: string; subtitle: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress}>
      <Card className={`border ${selected ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/40' : 'border-ink-100 dark:border-ink-800'}`}>
        <Text className="text-base font-semibold text-ink-900 dark:text-white">{title}</Text>
        <Text className="text-xs text-ink-500 dark:text-ink-400">{subtitle}</Text>
      </Card>
    </Pressable>
  );
}

function Row({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className={`text-sm ${emphasis ? 'font-bold text-ink-900 dark:text-white' : 'text-ink-600 dark:text-ink-300'}`}>{label}</Text>
      <Text className={`text-sm ${emphasis ? 'font-bold text-ink-900 dark:text-white' : 'text-ink-600 dark:text-ink-300'}`}>{value}</Text>
    </View>
  );
}
