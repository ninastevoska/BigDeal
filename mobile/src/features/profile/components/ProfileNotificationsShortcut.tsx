import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  useNotifications,
} from '@/features/notifications/NotificationProvider';

import { AppIcon } from '@/shared/components/AppIcon';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  onPress: () => void;
};

export function ProfileNotificationsShortcut({
  onPress,
}: Props) {
  const { unreadCount } = useNotifications();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Obvestila"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.icon}>
        <AppIcon
          name="bell"
          color={colors.primary}
          size={23}
        />
      </View>

      <View style={styles.info}>
        <Text style={styles.title}>
          Obvestila
        </Text>

        <Text style={styles.description}>
          {unreadCount > 0
            ? 'Neprebrana obvestila'
            : 'Ni neprebranih obvestil'}
        </Text>
      </View>

      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount}
          </Text>
        </View>
      )}

      <AppIcon
        name="chevron-right"
        color={colors.textSecondary}
        size={20}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },

  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  info: {
    flex: 1,
    gap: spacing.xs,
  },

  title: {
    ...typography.cardTitle,
    color: colors.text,
  },

  description: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  badge: {
    minWidth: 24,
    minHeight: 24,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  badgeText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: '600',
  },

  pressed: {
    opacity: 0.75,
  },
});