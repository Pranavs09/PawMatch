import { Text, View } from 'react-native';
import { Button } from './Button';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View className="items-center justify-center gap-3 px-8 py-12">
      <Text className="text-center text-xl font-semibold text-ink-900 dark:text-ink-50">{title}</Text>
      {description ? <Text className="text-center text-base leading-6 text-ink-500 dark:text-ink-400">{description}</Text> : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} className="mt-2 w-full max-w-xs" /> : null}
    </View>
  );
}
