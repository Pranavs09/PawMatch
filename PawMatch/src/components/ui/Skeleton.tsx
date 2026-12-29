import { cn } from '@/utils/cn';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { View, type ViewProps } from 'react-native';

export function Skeleton({ className, ...props }: ViewProps) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={style}>
      <View className={cn('rounded-2xl bg-ink-200 dark:bg-ink-700', className)} {...props} />
    </Animated.View>
  );
}
