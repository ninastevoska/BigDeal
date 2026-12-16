import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export type ProviderActionCardVariant = 'primary' | 'secondary' | 'buyer';

type Props = {
  label: string;
  icon: string;
  variant?: ProviderActionCardVariant;
  badge?: number | null;
  onPress: () => void;
};

export function ProviderActionCard({
  label,
  icon,
  variant = 'secondary',
  badge = null,
  onPress,
}: Props) {
  const isPrimary = variant === 'primary';
  const showBadge = badge !== null && badge > 0;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={showBadge ? `${label}, ${badge}` : label}
      style={({ pressed }) => [
        styles.card,
        styles[variant],
        pressed && (isPrimary ? styles.primaryPressed : styles.pressed),
      ]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.icon, isPrimary && styles.primaryIcon]}>{icon}</Text>

        {showBadge ? (
          <View style={[styles.badge, isPrimary && styles.primaryBadge]}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.label, isPrimary && styles.primaryLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  primary: {
    backgroundColor: colors.primary,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buyer: {
    backgroundColor: colors.accentSoft,
  },
  pressed: {
    opacity: 0.75,
  },
  primaryPressed: {
    backgroundColor: colors.primaryPressed,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  icon: {
    fontSize: 20,
  },
  primaryIcon: {
    fontSize: 24,
  },
  badge: {
    minWidth: 26,
    height: 26,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBadge: {
    backgroundColor: colors.accent,
  },
  badgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  label: {
    ...typography.bodySmall,
    color: colors.text,
  },
  primaryLabel: {
    ...typography.cardTitle,
    color: colors.textInverse,
  },
});