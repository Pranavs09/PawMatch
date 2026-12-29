import { cn } from '@/utils/cn';
import { View, type ViewProps } from 'react-native';

export function Card({ className, ...props }: ViewProps) {
  return (
    <View
      className={cn(
        'rounded-3xl border border-ink-100 bg-white p-4 shadow-sm shadow-ink-900/5 dark:border-ink-800 dark:bg-ink-900 dark:shadow-black/30',
        className,
      )}
      {...props}
    />
  );
}
