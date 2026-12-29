import { cn } from '@/utils/cn';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

export function Input({
  label,
  error,
  className,
  onChange,
  onChangeText,
  ...props
}: TextInputProps & { label?: string; error?: string }) {
  // react-hook-form passes `onChange` with the raw string; RN TextInput uses `onChangeText`.
  const handleChangeText = (text: string) => {
    onChangeText?.(text);
    if (onChange) {
      // RHF `field.onChange` expects the string value; RN's TextInput `onChange` uses an event.
      (onChange as unknown as (value: string) => void)(text);
    }
  };

  return (
    <View className="gap-1.5">
      {label ? <Text className="text-sm font-medium text-ink-700 dark:text-ink-200">{label}</Text> : null}
      <TextInput
        placeholderTextColor="#94a3b8"
        className={cn(
          'rounded-2xl border border-ink-200 bg-white px-4 py-3.5 text-base text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-50',
          error && 'border-red-500',
          className,
        )}
        {...props}
        onChangeText={handleChangeText}
      />
      {error ? <Text className="text-xs text-red-600 dark:text-red-400">{error}</Text> : null}
    </View>
  );
}
