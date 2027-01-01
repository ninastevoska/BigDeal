import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { providerTeamRepository } from '@/data/repositories/providerTeamRepository';

import { AppIcon } from '@/shared/components/AppIcon';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  userId: string;
  onPress: () => void;
};

function getInvitationLabel(count: number): string {
  if (count === 0) return 'Ni čakajočih povabil';
  if (count === 1) return '1 čakajoče povabilo';
  if (count === 2) return '2 čakajoči povabili';
  if (count === 3 || count === 4) {
    return `${count} čakajoča povabila`;
  }

  return `${count} čakajočih povabil`;
}

export function ProfileInvitationsShortcut({
  userId,
  onPress,
}: Props) {
    const [pending, setPending] = useState<{
    userId: string;
    count: number | null;
  } | null>(null);

  const pendingCount =
    pending?.userId === userId
      ? pending.count
      : null;

  const load = useCallback(() => {
    let active = true;

    providerTeamRepository
      .getReceivedInvitations()
      .then(invitations => {
        if (!active) return;

        setPending({
          userId,
          count: invitations.filter(
            invitation => invitation.status === 'PENDING'
          ).length,
        });
      })
      .catch(() => {
        if (active) {
          setPending({
            userId,
            count: null,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [userId]);

  useFocusEffect(load);

  useFocusEffect(load);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Poslovna povabila"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.icon}>
        <AppIcon
          name="users"
          color={colors.primary}
          size={23}
        />
      </View>

      <View style={styles.info}>
        <Text style={styles.title}>
          Poslovna povabila
        </Text>

        <Text style={styles.description}>
          {pendingCount === null
            ? 'Preglej prejeta povabila'
            : getInvitationLabel(pendingCount)}
        </Text>
      </View>

      {pendingCount !== null && pendingCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {pendingCount > 99 ? '99+' : pendingCount}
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
    paddingHorizontal: spacing.xs,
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