import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type {
  SentTeamInvitation,
  TeamInvitationStatus,
  TeamMember,
} from '@/data/repositories/providerTeamRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { SecondaryButton } from '@/shared/components/SecondaryButton';
import { UserAvatar } from '@/shared/components/UserAvatar';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import { getRoleLabel } from '../providerLabels';
import { getEnabledTeamPermissions } from '../teamPermissions';

const invitationStatusLabels: Record<
  TeamInvitationStatus,
  string
> = {
  PENDING: 'Čaka na sprejem',
  ACCEPTED: 'Sprejeto',
  DECLINED: 'Zavrnjeno',
  REVOKED: 'Preklicano',
  EXPIRED: 'Poteklo',
};

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('sl-SI', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

type MemberCardProps = {
  member: TeamMember;
  isCurrentUser: boolean;
  canEdit: boolean;
  onEdit: () => void;
};

export function TeamMemberCard({
  member,
  isCurrentUser,
  canEdit,
  onEdit,
}: MemberCardProps) {
  const name =
    `${member.firstName} ${member.lastName}`.trim() ||
    member.email ||
    'Uporabnik BigDeal';

  const permissions = getEnabledTeamPermissions(
    member.permissions
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <UserAvatar
          name={name}
          imageUrl={member.avatarUrl}
          size={46}
        />

        <View style={styles.identity}>
          <Text style={styles.name}>
            {name}{isCurrentUser ? ' (ti)' : ''}
          </Text>

          <Text style={styles.secondaryText}>
            {getRoleLabel(member.role)}
          </Text>
        </View>

        <View
          style={[
            styles.badge,
            member.isActive && styles.activeBadge,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              member.isActive && styles.successText,
            ]}
          >
            {member.isActive ? 'Aktivno' : 'Neaktivno'}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={styles.secondaryText}>
        {!member.isActive
          ? 'Poslovni dostop je odvzet.'
          : member.role === 'OWNER'
            ? 'Vsa poslovna pooblastila'
            : permissions.length > 0
              ? permissions.map(item => item.label).join(' · ')
              : 'Brez dodeljenih pooblastil'}
      </Text>

      {canEdit && (
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Uredi pooblastila: ${name}`}
          style={({ pressed }) => [
            styles.action,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.actionText}>
            Uredi pooblastila
          </Text>

          <AppIcon
            name="chevron-right"
            size={18}
            color={colors.offerReservableAction}
          />
        </Pressable>
      )}
    </View>
  );
}

type InvitationCardProps = {
  invitation: SentTeamInvitation;
  canRevoke: boolean;
  onRevoke: () => void;
  disabled?: boolean;
};

export function SentTeamInvitationCard({
  invitation,
  canRevoke,
  onRevoke,
  disabled = false,
}: InvitationCardProps) {
  const pending = invitation.status === 'PENDING';
  const accepted = invitation.status === 'ACCEPTED';

  const name =
    invitation.recipientName ?? invitation.email;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <UserAvatar
          name={name}
          imageUrl={invitation.avatarUrl}
          size={46}
        />

        <View style={styles.identity}>
          <Text style={styles.name}>
            {name}
          </Text>

          <Text style={styles.secondaryText}>
            Poslano {formatDate(invitation.createdAt)}
          </Text>
        </View>
      </View>

      <View style={styles.invitationMeta}>
        <View
          style={[
            styles.badge,
            pending && styles.pendingBadge,
            accepted && styles.activeBadge,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              pending && styles.pendingText,
              accepted && styles.successText,
            ]}
          >
            {invitationStatusLabels[invitation.status]}
          </Text>
        </View>

        {pending && (
          <Text style={styles.secondaryText}>
            Velja do {formatDate(invitation.expiresAt)}
          </Text>
        )}
      </View>

      {pending && canRevoke && (
        <>
          <View style={styles.divider} />

          <SecondaryButton
            title="Prekliči povabilo"
            onPress={onRevoke}
            disabled={disabled}
            fullWidth
            size="compact"
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  identity: {
    flex: 1,
    gap: spacing.xs,
  },

  name: {
    ...typography.cardTitle,
    color: colors.text,
  },

  secondaryText: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  badge: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },

  activeBadge: {
    backgroundColor: colors.offerReservableSoft,
  },

  pendingBadge: {
    backgroundColor: colors.accentSoft,
  },

  badgeText: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  successText: {
    color: colors.success,
  },

  pendingText: {
    color: colors.warning,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },

  actionText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.offerReservableAction,
  },

  pressed: {
    opacity: 0.7,
  },

  invitationMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});