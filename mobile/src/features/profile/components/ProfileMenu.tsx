import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type IconName = ComponentProps<typeof AppIcon>['name'];

export type ProfileMenuItem = {
  key: string;
  icon: IconName;
  label: string;
  description?: string;
  onPress: () => void;
};

// Kartica z vrsticami menija v profilu (po prototipu).
export function ProfileMenu({ items }: { items: ProfileMenuItem[] }) {
  return (
    <View style={styles.card}>
      {items.map((item, index) => (
        <Pressable
          key={item.key}
          onPress={item.onPress}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          accessibilityHint={item.description}
          style={({ pressed }) => [
            styles.row,
            index > 0 && styles.divider,
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name={item.icon} size={20} color={colors.primary} />
          <View style={styles.text}>
            <Text style={styles.label}>{item.label}</Text>
            {item.description ? <Text style={styles.description}>{item.description}</Text> : null}
          </View>
          <AppIcon name="chevron-right" size={20} color={colors.textSecondary} />
        </Pressable>
      ))}
    </View>
  );
}

// Glava podstrani profila z gumbom nazaj.
export function ProfileSubpageHeader({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children?: ReactNode;
}) {
  return (
    <View style={styles.subpageHeader}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Nazaj na profil"
        style={styles.back}
      >
        <AppIcon name="chevron-left" size={20} color={colors.primary} />
        <Text style={styles.backText}>Profil</Text>
      </Pressable>
      <Text style={styles.subpageTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 56,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { backgroundColor: colors.surfaceSecondary },
  text: { flex: 1, gap: 2 },
  label: { ...typography.body, color: colors.text },
  description: { ...typography.caption, color: colors.textSecondary },
  subpageHeader: { gap: spacing.xs },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: spacing.xs },
  backText: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
  subpageTitle: { ...typography.screenTitle, color: colors.text },
});
