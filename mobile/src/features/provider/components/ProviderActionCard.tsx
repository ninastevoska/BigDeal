import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export type ProviderActionCardVariant = 'primary' | 'secondary' | 'buyer';

type Props = {
  label: string;
  icon: AppIconName;
  variant?: ProviderActionCardVariant;
  badge?: number | null;
  onPress: () => void;
};

const iconThemes: Partial<Record<AppIconName, { background: string; foreground: string }>> = {
  'calendar-days': { background: '#DCE8BD', foreground: '#425E27' },
  tags: { background: '#F4D9BD', foreground: '#87451E' },
  'clipboard-list': { background: '#D3E5F0', foreground: '#315B83' },
  chart: { background: '#E9D8ED', foreground: '#754783' },
  users: { background: '#CFE6DF', foreground: '#236654' },
  'building-2': { background: '#E9DFCE', foreground: '#735A38' },
};

export function ProviderActionCard({
  label,
  icon,
  variant = 'secondary',
  badge = null,
  onPress,
}: Props) {
  const isPrimary = variant === 'primary';
  const isDark = isPrimary && icon !== 'plus';
  const showBadge = badge !== null && badge > 0;
  const theme = iconThemes[icon] ?? {
    background: colors.accentSoft,
    foreground: colors.primary,
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={showBadge ? `${label}, ${badge}` : label}
      style={({ pressed }) => [
        styles.card,
        isPrimary ? styles.primary : styles.row,
        isDark && styles.dark,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.iconBox, !isPrimary && { backgroundColor: theme.background }]}>
        <AppIcon
          name={icon}
          size={isPrimary ? 30 : 23}
          color={isDark ? colors.textInverse : theme.foreground}
        />
      </View>

      <Text style={[
        styles.label,
        !isPrimary && styles.rowLabel,
        isDark && styles.lightText,
      ]}>
        {label}
      </Text>

      {showBadge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}

      {!isPrimary && (
        <AppIcon
          name={variant === 'buyer' ? 'arrow-right' : 'chevron-right'}
          size={18}
          color={colors.textSecondary}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  primary: {
    flex: 1,
    minHeight: 112,
    backgroundColor: colors.accent,
    justifyContent: 'space-between',
  },
  dark: {
    backgroundColor: colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.75,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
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
  badgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  label: {
    ...typography.cardTitle,
    color: colors.text,
  },
  rowLabel: {
    flex: 1,
    ...typography.bodySmall,
    fontWeight: '600',
  },
  lightText: {
    color: colors.textInverse,
  },
});
