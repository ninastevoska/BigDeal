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

import type { ProviderBusiness } from '@/data/repositories/providerRepository';

import {
  getTeamErrorMessage,
  providerTeamRepository,
  type SentTeamInvitation,
  type TeamMember,
} from '@/data/repositories/providerTeamRepository';

import { EmptyState } from '@/shared/components/EmptyState';
import { FormMessage } from '@/shared/components/FormMessage';
import { IconButton } from '@/shared/components/IconButton';
import { LoadingState } from '@/shared/components/LoadingState';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import {
  SentTeamInvitationCard,
  TeamMemberCard,
} from '../../components/TeamCards';

import {
  canGrantTeamPermissions,
} from '../../teamPermissions';

type Props = {
  business: ProviderBusiness;
  currentUserId: string;
  initialTab?: Tab;
  onBack: () => void;
  onInvite: () => void;
  onEditMember: (member: TeamMember) => void;
};

type Tab = 'members' | 'invitations';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      members: TeamMember[];
      invitations: SentTeamInvitation[];
    };

export default function TeamOverviewScreen({
  business,
  currentUserId,
  initialTab = 'members',
  onBack,
  onInvite,
  onEditMember,
}: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);

  const [state, setState] = useState<ScreenState>({
    status: 'loading',
  });

  const [reloadKey, setReloadKey] = useState(0);

  const [selectedInvitationId, setSelectedInvitationId] =
    useState<string | null>(null);

  const [revoking, setRevoking] = useState(false);

  const [message, setMessage] = useState('');

  const operationLocked = useRef(false);

  const businessId = business.id;

  useEffect(() => {
    let active = true;

    Promise.all([
      providerTeamRepository.getMembers(businessId),
      providerTeamRepository.getSentInvitations(businessId),
    ])
      .then(([members, invitations]) => {
        if (!active) return;

        setState({
          status: 'ready',
          members,
          invitations,
        });
      })
      .catch(error => {
        if (!active) return;

        setState({
          status: 'error',
          message: getTeamErrorMessage(error),
        });
      });

    return () => {
      active = false;
    };
  }, [businessId, reloadKey]);

  function reload() {
    setState({ status: 'loading' });
    setSelectedInvitationId(null);
    setMessage('');
    setReloadKey(value => value + 1);
  }

  function canEditMember(member: TeamMember): boolean {
    return (
      business.permissions.canManageTeam &&
      member.isActive &&
      member.role !== 'OWNER' &&
      member.userId !== currentUserId &&
      canGrantTeamPermissions(
        business.permissions,
        member.permissions
      )
    );
  }

  function canRevokeInvitation(
    invitation: SentTeamInvitation
  ): boolean {
    return (
      business.permissions.canManageTeam &&
      invitation.status === 'PENDING' &&
      canGrantTeamPermissions(
        business.permissions,
        invitation.permissions
      )
    );
  }

  async function revokeInvitation() {
    if (
      !selectedInvitationId ||
      state.status !== 'ready' ||
      operationLocked.current
    ) {
      return;
    }

    const invitation = state.invitations.find(
      item => item.id === selectedInvitationId
    );

    if (!invitation || !canRevokeInvitation(invitation)) return;

    operationLocked.current = true;

    setRevoking(true);
    setMessage('');

    try {
      await providerTeamRepository.revokeInvitation(
        invitation.id
      );

      setState(previous => {
        if (previous.status !== 'ready') {
          return previous;
        }

        return {
          ...previous,
          invitations: previous.invitations.map(item =>
            item.id === invitation.id
              ? { ...item, status: 'REVOKED' }
              : item
          ),
        };
      });

      setSelectedInvitationId(null);

    } catch (error) {
      setMessage(getTeamErrorMessage(error));

    } finally {
      operationLocked.current = false;
      setRevoking(false);
    }
  }

  function renderContent() {
    if (state.status === 'loading') {
      return (
        <LoadingState message="Nalaganje ekipe ..." />
      );
    }

    if (state.status === 'error') {
      return (
        <EmptyState
          title="Napaka pri nalaganju"
          description={state.message}
          actionLabel="Poskusi znova"
          onAction={reload}
        />
      );
    }

    const activeMembers = state.members.filter(
      member => member.isActive
    );

    const inactiveMembers = state.members.filter(
      member => !member.isActive
    );

    const pendingInvitations = state.invitations.filter(
      invitation => invitation.status === 'PENDING'
    );

    return (
      <>
        <View style={styles.tabs}>
          <Pressable
            onPress={() => {
              setTab('members');
              setSelectedInvitationId(null);
              setMessage('');
            }}
            disabled={revoking}
            accessibilityRole="tab"
            accessibilityState={{
              selected: tab === 'members',
            }}
            style={[
              styles.tab,
              tab === 'members' && styles.selectedTab,
            ]}
          >
            <Text style={styles.tabText}>
              Člani ({activeMembers.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setTab('invitations');
              setSelectedInvitationId(null);
              setMessage('');
            }}
            disabled={revoking}
            accessibilityRole="tab"
            accessibilityState={{
              selected: tab === 'invitations',
            }}
            style={[
              styles.tab,
              tab === 'invitations' && styles.selectedTab,
            ]}
          >
            <Text style={styles.tabText}>
              Povabila ({pendingInvitations.length})
            </Text>
          </Pressable>
        </View>

        {tab === 'members' ? (
          <>
            {activeMembers.map(member => (
              <TeamMemberCard
                key={member.userId}
                member={member}
                isCurrentUser={
                  member.userId === currentUserId
                }
                canEdit={canEditMember(member)}
                onEdit={() => onEditMember(member)}
              />
            ))}

            {activeMembers.length === 0 && (
              <EmptyState
                title="Ni aktivnih članov"
              />
            )}

            {inactiveMembers.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>
                  Nekdanji člani
                </Text>

                {inactiveMembers.map(member => (
                  <TeamMemberCard
                    key={member.userId}
                    member={member}
                    isCurrentUser={false}
                    canEdit={false}
                    onEdit={() => undefined}
                  />
                ))}
              </>
            )}
          </>
        ) : (
          <>
            {state.invitations.length === 0 && (
              <EmptyState
                title="Še ni poslanih povabil"
                description="Povabi uporabnika, da se pridruži tvoji ekipi."
                actionLabel="Povabi zaposlenega"
                onAction={onInvite}
              />
            )}

            {state.invitations.map(invitation => (
              <View
                key={invitation.id}
                style={styles.invitationGroup}
              >
                <SentTeamInvitationCard
                  invitation={invitation}
                  canRevoke={canRevokeInvitation(invitation)}
                  disabled={revoking}
                  onRevoke={() => {
                    setMessage('');
                    setSelectedInvitationId(invitation.id);
                  }}
                />

                {selectedInvitationId === invitation.id && (
                  <View style={styles.confirmationCard}>
                    <Text style={styles.confirmationTitle}>
                      Prekliči povabilo?
                    </Text>

                    <Text style={styles.subtitle}>
                      Uporabnik tega povabila ne bo mogel
                      več sprejeti.
                    </Text>

                    {message ? (
                      <FormMessage
                        type="error"
                        message={message}
                      />
                    ) : null}

                    <PrimaryButton
                      title="Potrdi preklic"
                      onPress={revokeInvitation}
                      loading={revoking}
                      fullWidth
                      style={styles.dangerButton}
                    />

                    <SecondaryButton
                      title="Ne, obdrži povabilo"
                      onPress={() => {
                        setSelectedInvitationId(null);
                        setMessage('');
                      }}
                      disabled={revoking}
                      fullWidth
                    />
                  </View>
                )}
              </View>
            ))}
          </>
        )}
      </>
    );
  }

  if (!business.permissions.canManageTeam) {
    return (
      <EmptyState
        title="Dostop ni dovoljen"
        description="Za upravljanje ekipe nimaš ustreznih pooblastil."
        actionLabel="Nazaj"
        onAction={onBack}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel="Nazaj"
          onPress={onBack}
          disabled={revoking}
        />

        <View style={styles.headerInfo}>
          <Text style={styles.title}>
            Upravljaj ekipo
          </Text>

          <Text style={styles.subtitle}>
            {business.name}
          </Text>
        </View>

        <IconButton
          icon="refresh-cw"
          accessibilityLabel="Osveži ekipo"
          onPress={reload}
          variant="ghost"
          disabled={
            revoking || state.status === 'loading'
          }
        />
      </View>

      <PrimaryButton
        title="Povabi zaposlenega"
        onPress={onInvite}
        fullWidth
        disabled={revoking}
      />

      {renderContent()}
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

  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },

  tab: {
    flex: 1,
    minHeight: 42,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },

  selectedTab: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },

  tabText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
  },

  sectionTitle: {
    ...typography.cardTitle,
    marginTop: spacing.lg,
    color: colors.textSecondary,
  },

  invitationGroup: {
    gap: spacing.sm,
  },

  confirmationCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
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
});