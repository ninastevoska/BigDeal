import {
  useEffect,
  useRef,
  useState,
} from 'react';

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
  type InvitableUser,
} from '@/data/repositories/providerTeamRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { AppInput } from '@/shared/components/AppInput';
import { EmptyState } from '@/shared/components/EmptyState';
import { FormMessage } from '@/shared/components/FormMessage';
import { IconButton } from '@/shared/components/IconButton';
import { LoadingState } from '@/shared/components/LoadingState';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { UserAvatar } from '@/shared/components/UserAvatar';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import { TeamPermissionsEditor } from '../../components/TeamPermissions';

import {
  canGrantTeamPermissions,
  getDefaultTeamPermissions,
} from '../../teamPermissions';

type Props = {
  business: ProviderBusiness;
  onBack: () => void;
  onSuccess: () => void;
};

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; users: InvitableUser[] };

function getUserName(user: InvitableUser): string {
  return `${user.firstName} ${user.lastName}`.trim() ||
    'Uporabnik BigDeal';
}

export default function InviteTeamMemberScreen({
  business,
  onBack,
  onSuccess,
}: Props) {
  const [query, setQuery] = useState('');

  const [searchState, setSearchState] =
    useState<SearchState>({
      status: 'idle',
    });

  const [retryKey, setRetryKey] = useState(0);

  const [selectedUser, setSelectedUser] =
    useState<InvitableUser | null>(null);

  const [permissions, setPermissions] =
    useState<ProviderPermissions>(() =>
      getDefaultTeamPermissions(business.permissions)
    );

  const [sending, setSending] = useState(false);

  const [sent, setSent] = useState(false);

  const [error, setError] = useState('');

  const operationLocked = useRef(false);

  const businessId = business.id;

  // Zamik zmanjša število zahtev med tipkanjem.
  // Rezultat stare poizvedbe ne sme prepisati novega.
  useEffect(() => {
    if (selectedUser || query.trim().length < 3) {
      return;
    }

    let active = true;

    const timeout = setTimeout(() => {
      providerTeamRepository
        .searchUsers(businessId, query)
        .then(users => {
          if (!active) return;

          setSearchState({
            status: 'ready',
            users,
          });
        })
        .catch(searchError => {
          if (!active) return;

          setSearchState({
            status: 'error',
            message: getTeamErrorMessage(searchError),
          });
        });
    }, 400);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [businessId, query, selectedUser, retryKey]);

  function changeQuery(value: string) {
    setQuery(value);

    setSearchState(
      value.trim().length >= 3
        ? { status: 'loading' }
        : { status: 'idle' }
    );
  }

  function retrySearch() {
    setSearchState({ status: 'loading' });
    setRetryKey(value => value + 1);
  }

  function selectUser(user: InvitableUser) {
    setSelectedUser(user);
    setPermissions(
      getDefaultTeamPermissions(business.permissions)
    );
    setError('');
  }

  function handleBack() {
    if (sending) return;

    if (sent) {
      onSuccess();
      return;
    }

    if (selectedUser) {
      setSelectedUser(null);
      setError('');
      return;
    }

    onBack();
  }

  async function sendInvitation() {
    if (
      !selectedUser ||
      !business.permissions.canManageTeam ||
      !canGrantTeamPermissions(
        business.permissions,
        permissions
      ) ||
      operationLocked.current
    ) {
      return;
    }

    operationLocked.current = true;

    setSending(true);
    setError('');

    try {
      await providerTeamRepository.invite({
        businessId,
        userId: selectedUser.userId,
        permissions,
      });

      setSent(true);

    } catch (inviteError) {
      setError(getTeamErrorMessage(inviteError));

    } finally {
      operationLocked.current = false;
      setSending(false);
    }
  }

  function renderSearchResults() {
    switch (searchState.status) {
      case 'idle':
        return (
          <Text style={styles.description}>
            Vnesi vsaj tri znake imena ali celoten
            e-poštni naslov uporabnika.
          </Text>
        );

      case 'loading':
        return (
          <LoadingState message="Iskanje uporabnikov ..." />
        );

      case 'error':
        return (
          <EmptyState
            title="Napaka pri iskanju"
            description={searchState.message}
            actionLabel="Poskusi znova"
            onAction={retrySearch}
          />
        );

      case 'ready':
        if (searchState.users.length === 0) {
          return (
            <EmptyState
              title="Ni zadetkov"
              description="Preveri ime ali poskusi s celotnim e-poštnim naslovom."
            />
          );
        }

        return searchState.users.map(user => (
          <Pressable
            key={user.userId}
            onPress={() => selectUser(user)}
            accessibilityRole="button"
            accessibilityLabel={`Izberi ${getUserName(user)}`}
            style={({ pressed }) => [
              styles.userCard,
              pressed && styles.pressed,
            ]}
          >
            <UserAvatar
              name={getUserName(user)}
              imageUrl={user.avatarUrl}
              size={46}
            />

            <View style={styles.userInfo}>
              <Text style={styles.userName}>
                {getUserName(user)}
              </Text>
            </View>

            <AppIcon
              name="chevron-right"
              color={colors.textSecondary}
              size={20}
            />
          </Pressable>
        ));
    }
  }

  if (!business.permissions.canManageTeam) {
    return (
      <EmptyState
        title="Dostop ni dovoljen"
        description="Nimaš pooblastila za povabljanje zaposlenih."
        actionLabel="Nazaj"
        onAction={onBack}
      />
    );
  }

  if (sent && selectedUser) {
    return (
      <View style={styles.container}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel="Nazaj na ekipo"
          onPress={onSuccess}
        />

        <View style={styles.successContent}>
          <View style={styles.successIcon}>
            <AppIcon
              name="check"
              size={38}
              color={colors.primary}
            />
          </View>

          <Text style={styles.successTitle}>
            Povabilo poslano!
          </Text>

          <Text style={styles.successDescription}>
            {getUserName(selectedUser)} bo prejel(a)
            poslovno povabilo v aplikaciji BigDeal.
          </Text>

          <Text style={styles.successDescription}>
            Povabilo velja sedem dni.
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
          onPress={handleBack}
          disabled={sending}
        />

        <View style={styles.headerInfo}>
          <Text style={styles.title}>
            {selectedUser
              ? 'Dodeli pooblastila'
              : 'Povabi zaposlenega'}
          </Text>

          <Text style={styles.description}>
            {business.name}
          </Text>
        </View>
      </View>

      {!selectedUser ? (
        <>
          <AppInput
            value={query}
            onChangeText={changeQuery}
            placeholder="Ime, priimek ali e-pošta"
            accessibilityLabel="Iskanje uporabnikov"
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />

          {renderSearchResults()}
        </>
      ) : (
        <>
          <View style={styles.userCard}>
            <UserAvatar
              name={getUserName(selectedUser)}
              imageUrl={selectedUser.avatarUrl}
              size={46}
            />

            <View style={styles.userInfo}>
              <Text style={styles.userName}>
                {getUserName(selectedUser)}
              </Text>

              <Text style={styles.description}>
                Novi zaposleni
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
            disabled={sending}
          />

          <Text style={styles.description}>
            Uporabnik pridobi dostop do podjetja šele,
            ko sprejme povabilo.
          </Text>

          {error ? (
            <FormMessage
              type="error"
              message={error}
            />
          ) : null}

          <PrimaryButton
            title="Pošlji povabilo"
            onPress={sendInvitation}
            loading={sending}
            disabled={
              !canGrantTeamPermissions(
                business.permissions,
                permissions
              )
            }
            fullWidth
          />
        </>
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

  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },

  userInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  userName: {
    ...typography.cardTitle,
    color: colors.text,
  },

  pressed: {
    opacity: 0.7,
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
    alignItems: 'center',
    justifyContent: 'center',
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