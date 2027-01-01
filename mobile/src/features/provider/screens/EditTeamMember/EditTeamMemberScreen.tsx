import { useRef, useState } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type {
  ProviderBusiness,
  ProviderPermissions,
} from '@/data/repositories/providerRepository';

import {
  getTeamErrorMessage,
  providerTeamRepository,
  type TeamMember,
} from '@/data/repositories/providerTeamRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { EmptyState } from '@/shared/components/EmptyState';
import { FormMessage } from '@/shared/components/FormMessage';
import { IconButton } from '@/shared/components/IconButton';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';
import { UserAvatar } from '@/shared/components/UserAvatar';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import { TeamPermissionsEditor } from '../../components/TeamPermissions';

import {
  canGrantTeamPermissions,
  teamPermissions,
} from '../../teamPermissions';

type Props = {
  business: ProviderBusiness;
  member: TeamMember;
  currentUserId: string;
  onBack: () => void;
  onSuccess: () => void;
};

type Operation = 'saving' | 'revoking' | null;

export default function EditTeamMemberScreen({
  business,
  member,
  currentUserId,
  onBack,
  onSuccess,
}: Props) {
  const [permissions, setPermissions] =
    useState<ProviderPermissions>({
      ...member.permissions,
    });

  const [operation, setOperation] =
    useState<Operation>(null);

  const [confirmRevoke, setConfirmRevoke] =
    useState(false);

  const [error, setError] = useState('');

  const [result, setResult] =
    useState<'saved' | 'revoked' | null>(null);

  const operationLocked = useRef(false);

  const name =
    `${member.firstName} ${member.lastName}`.trim() ||
    member.email ||
    'Uporabnik BigDeal';

  const busy = operation !== null;

  const canEdit =
    business.permissions.canManageTeam &&
    member.isActive &&
    member.role !== 'OWNER' &&
    member.userId !== currentUserId &&
    canGrantTeamPermissions(
      business.permissions,
      member.permissions
    );

  const canSave =
    canEdit &&
    canGrantTeamPermissions(
      business.permissions,
      permissions
    );

  const changed = teamPermissions.some(
    permission =>
      permissions[permission.key] !==
      member.permissions[permission.key]
  );

  async function savePermissions() {
    if (
      !canSave ||
      !changed ||
      confirmRevoke ||
      operationLocked.current
    ) {
      return;
    }

    operationLocked.current = true;

    setOperation('saving');
    setError('');

    try {
      await providerTeamRepository.updatePermissions({
        businessId: business.id,
        userId: member.userId,
        permissions,
      });

      setResult('saved');

    } catch (saveError) {
      setError(getTeamErrorMessage(saveError));

    } finally {
      operationLocked.current = false;
      setOperation(null);
    }
  }

  async function revokeMember() {
    if (
      !canEdit ||
      !confirmRevoke ||
      operationLocked.current
    ) {
      return;
    }

    operationLocked.current = true;

    setOperation('revoking');
    setError('');

    try {
      await providerTeamRepository.revokeMember(
        business.id,
        member.userId
      );

      setResult('revoked');

    } catch (revokeError) {
      setError(getTeamErrorMessage(revokeError));

    } finally {
      operationLocked.current = false;
      setOperation(null);
    }
  }

  if (!canEdit) {
    return (
      <EmptyState
        title="Dostop ni dovoljen"
        description="Tega člana ekipe ne moreš urejati."
        actionLabel="Nazaj"
        onAction={onBack}
      />
    );
  }

  if (result) {
    return (
      <View style={styles.container}>
        <View style={styles.successContent}>
          <View style={styles.successIcon}>
            <AppIcon
              name="check"
              size={38}
              color={colors.primary}
            />
          </View>

          <Text style={styles.successTitle}>
            {result === 'saved'
              ? 'Pooblastila posodobljena!'
              : 'Dostop odvzet!'}
          </Text>

          <Text style={styles.successDescription}>
            {result === 'saved'
              ? `Pooblastila uporabnika ${name} so bila uspešno posodobljena.`
              : `Uporabnik ${name} nima več poslovnega dostopa do podjetja ${business.name}.`}
          </Text>
        </View>

        <PrimaryButton
          title="Nazaj na ekipo"
          onPress={onSuccess}
          fullWidth
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel="Nazaj"
          onPress={onBack}
          disabled={busy}
        />

        <View style={styles.headerInfo}>
          <Text style={styles.title}>
            Uredi člana ekipe
          </Text>

          <Text style={styles.description}>
            {business.name}
          </Text>
        </View>
      </View>

      <View style={styles.memberCard}>
        <UserAvatar
          name={name}
          imageUrl={member.avatarUrl}
          size={52}
        />

        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>
            {name}
          </Text>

          {member.email ? (
            <Text style={styles.description}>
              {member.email}
            </Text>
          ) : null}

          <Text style={styles.description}>
            Zaposleni
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>
        Poslovna pooblastila
      </Text>

      <TeamPermissionsEditor
        permissions={permissions}
        allowedPermissions={business.permissions}
        onChange={setPermissions}
        disabled={busy || confirmRevoke}
      />

      {error ? (
        <FormMessage
          type="error"
          message={error}
        />
      ) : null}

      <PrimaryButton
        title="Shrani spremembe"
        onPress={savePermissions}
        disabled={
          !changed ||
          !canSave ||
          busy ||
          confirmRevoke
        }
        loading={operation === 'saving'}
        fullWidth
      />

      <View style={styles.divider} />

      {!confirmRevoke ? (
        <Pressable
          onPress={() => {
            setError('');
            setConfirmRevoke(true);
          }}
          accessibilityRole="button"
          disabled={busy}
          style={styles.revokeAction}
        >
          <AppIcon
            name="log-out"
            size={20}
            color={colors.error}
          />

          <Text style={styles.revokeText}>
            Odvzemi dostop zaposlenemu
          </Text>
        </Pressable>
      ) : (
        <View style={styles.confirmationCard}>
          <Text style={styles.confirmationTitle}>
            Odvzemi poslovni dostop?
          </Text>

          <Text style={styles.description}>
            Uporabnik {name} ne bo mogel več izvajati
            poslovnih dejanj v podjetju {business.name}.
            Njegov osebni račun in zgodovina poslovnih
            dejanj bosta ohranjena.
          </Text>

          <PrimaryButton
            title="Potrdi odvzem dostopa"
            onPress={revokeMember}
            loading={operation === 'revoking'}
            fullWidth
            style={styles.dangerButton}
          />

          <SecondaryButton
            title="Ne, obdrži dostop"
            onPress={() => {
              setConfirmRevoke(false);
              setError('');
            }}
            disabled={busy}
            fullWidth
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  headerInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  sectionTitle: {
    ...typography.cardTitle,
    color: colors.text,
    marginTop: spacing.sm,
  },

  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },

  memberInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  memberName: {
    ...typography.cardTitle,
    color: colors.text,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },

  revokeAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },

  revokeText: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: '600',
  },

  confirmationCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },

  confirmationTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },

  dangerButton: {
    backgroundColor: colors.error,
  },

  successContent: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
  },

  successIcon: {
    width: 84,
    height: 84,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },

  successTitle: {
    ...typography.screenTitle,
    color: colors.primary,
    textAlign: 'center',
  },

  successDescription: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});