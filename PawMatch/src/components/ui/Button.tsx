import { cn } from '@/utils/cn';
import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native';

type Variant = 'primary' | 'secondary' | 'ghost';

const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 active:bg-brand-700 dark:bg-brand-500',
  secondary: 'bg-ink-200 active:bg-ink-300 dark:bg-ink-700 dark:active:bg-ink-600',
  ghost: 'bg-transparent active:bg-ink-100 dark:active:bg-ink-800',
};

const textVariants: Record<Variant, string> = {
  primary: 'text-white font-semibold',
  secondary: 'text-ink-900 dark:text-ink-50 font-semibold',
  ghost: 'text-brand-700 dark:text-brand-300 font-semibold',
};

export function Button({
  title,
  variant = 'primary',
  loading,
  className,
  disabled,
  ...props
}: PressableProps & { title: string; variant?: Variant; loading?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      className={cn(
        'min-h-12 items-center justify-center rounded-2xl px-5 shadow-sm shadow-ink-900/10 dark:shadow-black/40',
        variants[variant],
        (disabled || loading) && 'opacity-50',
        className,
      )}
      {...props}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? '#fff' : '#334155'} /> : <Text className={textVariants[variant]}>{title}</Text>}
    </Pressable>
  );
}
