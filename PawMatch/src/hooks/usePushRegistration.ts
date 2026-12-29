import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { getSupabase } from '@/services/supabase/client';
import { useAuth } from '@/providers/AuthProvider';

function expoProjectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function usePushRegistration() {
  const { user } = useAuth();
  const registered = useRef(false);

  useEffect(() => {
    if (!user?.id || registered.current) return;

    (async () => {
      const { status: existing } = await Notifications.getPermissionsAsync();
      let finalStatus = existing;
      if (existing !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') return;

      const projectId = expoProjectId();
      let token: string;
      if (Platform.OS === 'android') {
        token = (await Notifications.getDevicePushTokenAsync()).data;
      } else {
        if (!projectId) return;
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      }

      registered.current = true;

      const supabase = getSupabase();
      await supabase.from('profiles').update({ push_token: token }).eq('id', user.id);
    })().catch(() => {
      registered.current = false;
    });
  }, [user?.id]);
}
