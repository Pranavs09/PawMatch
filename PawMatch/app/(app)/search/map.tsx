import { searchCaregivers } from '@/services/api/caregivers';
import { useQuery } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DEFAULT_REGION = {
  latitude: 37.7749,
  longitude: -122.4194,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

export default function SearchMapScreen() {
  const insets = useSafeAreaInsets();
  const { data } = useQuery({
    queryKey: ['caregivers', 'map'],
    queryFn: () => searchCaregivers({}),
  });

  const markers = (data ?? []).filter((c) => c.latitude != null && c.longitude != null);

  return (
    <View className="flex-1 bg-white dark:bg-ink-900" style={{ paddingBottom: insets.bottom }}>
      <MapView
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={DEFAULT_REGION}
        showsUserLocation
      >
        {markers.map((c) => (
          <Marker
            key={c.user_id}
            coordinate={{ latitude: c.latitude!, longitude: c.longitude! }}
            title={c.display_name ?? 'Caregiver'}
            description={c.headline ?? ''}
          />
        ))}
      </MapView>
      <View className="absolute left-4 right-4 top-4 rounded-2xl bg-white/95 p-3 shadow dark:bg-ink-900/95">
        <Text className="text-sm font-medium text-ink-800 dark:text-ink-100">
          {markers.length} caregivers with coordinates on the map. Add `latitude` / `longitude` on profiles to populate pins.
        </Text>
      </View>
    </View>
  );
}
