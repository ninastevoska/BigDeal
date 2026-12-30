import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type FormMessageProps = {
  type: 'error' | 'success' | 'info';
  message: string;
};

const TONES = {
  error: { icon: 'circle-alert', color: colors.error, background: '#F8E4E1' },
  success: { icon: 'circle-check', color: colors.success, background: '#E3F1E8' },
  info: { icon: 'info', color: colors.primary, background: colors.accentSoft },
} as const;

// Obvestilo pod obrazcem: napaka, uspeh ali namig.
export function FormMessage({ type, message }: FormMessageProps) {
  const tone = TONES[type];

  return (
    <View
      style={[styles.container, { backgroundColor: tone.background }]}
      accessibilityRole={type === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
    >
      <AppIcon name={tone.icon} size={18} color={tone.color} />
      <Text style={[styles.text, { color: tone.color }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: { ...typography.bodySmall, flex: 1 },
});
