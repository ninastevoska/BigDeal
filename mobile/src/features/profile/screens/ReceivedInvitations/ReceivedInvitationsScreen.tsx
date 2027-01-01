import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  getTeamErrorMessage,
  providerTeamRepository,
  type ReceivedTeamInvitation,
  type TeamInvitationStatus,
} from '@/data/repositories/providerTeamRepository';

import { TeamPermissionsSummary } from '@/features/provider/components/TeamPermissions';
import { AppIcon } from '@/shared/components/AppIcon';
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

type Props = {
  onBack: () => void;
  onOpenBusinesses: () => void;
  initialInvitationId?: string | null;
};

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      invitations: ReceivedTeamInvitation[];
    };

type Operation = 'accepting' | 'declining' | null;

const statusLabels: Record<TeamInvitationStatus, string> = {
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

export default function ReceivedInvitationsScreen({
  onBack,
  onOpenBusinesses,
  initialInvitationId = null,
}: Props) {
  const [state, setState] = useState<ScreenState>({
    status: 'loading',
  });

  const [reloadKey, setReloadKey] = useState(0);

  const [selectedId, setSelectedId] =
    useState<string | null>(initialInvitationId);

  const [operation, setOperation] =
    useState<Operation>(null);

  const [error, setError] = useState('');

  const [result, setResult] =
    useState<'accepted' | 'declined' | null>(null);

  const operationLocked = useRef(false);

  useEffect(() => {
    let active = true;

    providerTeamRepository
      .getReceivedInvitations()
      .then(invitations => {
        if (!active) return;

        setState({
          status: 'ready',
          invitations,
        });

        // Izbrano povabilo mora biti med povabili,
        // do katerih ima uporabnik dostop.
        setSelectedId(previous =>
          previous !== null &&
          invitations.some(
            invitation => invitation.id === previous
          )
            ? previous
            : null
        );
      })
      .catch(loadError => {
        if (!active) return;

        setState({
          status: 'error',
          message: getTeamErrorMessage(loadError),
        });
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const selectedInvitation =
    state.status === 'ready'
      ? state.invitations.find(
          invitation => invitation.id === selectedId
        ) ?? null
      : null;

  function backToList() {
    setSelectedId(null);
    setResult(null);
    setError('');
  }

  function reload() {
    // Ob napaki ohranimo izbrano povabilo,
    // da ga lahko ob ponovnem poskusu odpremo.
    if (state.status !== 'error') {
      backToList();
    }

    setState({ status: 'loading' });
    setReloadKey(value => value + 1);
  }

  function handleBack() {
    if (operation) return;

    if (selectedId && state.status === 'ready') {
      backToList();
    } else {
      onBack();
    }
  }

  async function respond(accept: boolean) {
    if (
      !selectedInvitation ||
      selectedInvitation.status !== 'PENDING' ||
      operationLocked.current
    ) {
      return;
    }

    operationLocked.current = true;

    setOperation(accept ? 'accepting' : 'declining');
    setError('');

    try {
      await providerTeamRepository.respondToInvitation(
        selectedInvitation.id,
        accept
      );

      setState(previous => {
        if (previous.status !== 'ready') {
          return previous;
        }

        return {
          ...previous,
          invitations: previous.invitations.map(invitation =>
            invitation.id === selectedInvitation.id
              ? {
                  ...invitation,
                  status: accept ? 'ACCEPTED' : 'DECLINED',
                }
              : invitation
          ),
        };
      });

      setResult(accept ? 'accepted' : 'declined');

    } catch (responseError) {
      setError(getTeamErrorMessage(responseError));

    } finally {
      operationLocked.current = false;
      setOperation(null);
    }
  }

  function renderInvitationCard(
    invitation: ReceivedTeamInvitation
  ) {
    const isPending = invitation.status === 'PENDING';

    return (
      <Pressable
        key={invitation.id}
        accessibilityRole="button"
        accessibilityLabel={
          `Povabilo: ${invitation.businessName}`
        }
        onPress={() => {
          setSelectedId(invitation.id);
          setError('');
        }}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.cardRow}>
          <View style={styles.businessIcon}>
            <AppIcon
              name="store"
              size={24}
              color={colors.primary}
            />
          </View>

          <View style={styles.businessInfo}>
            <Text style={styles.businessName}>
              {invitation.businessName}
            </Text>

            <Text style={styles.description}>
              {formatDate(invitation.createdAt)}
            </Text>

            <View
              style={[
                styles.badge,
                isPending && styles.pendingBadge,
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  isPending && styles.pendingText,
                ]}
              >
                {statusLabels[invitation.status]}
              </Text>
            </View>
          </View>

          <AppIcon
            name="chevron-right"
            color={colors.textSecondary}
            size={20}
          />
        </View>
      </Pressable>
    );
  }

  function renderContent() {
    if (state.status === 'loading') {
      return (
        <LoadingState message="Nalaganje povabil ..." />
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

    if (result && selectedInvitation) {
      const accepted = result === 'accepted';

      return (
        <>
          <View style={styles.successContent}>
            <View style={styles.successIcon}>
              <AppIcon
                name="check"
                size={38}
                color={colors.primary}
              />
            </View>

            <Text style={styles.successTitle}>
              {accepted
                ? 'Povabilo sprejeto!'
                : 'Povabilo zavrnjeno'}
            </Text>

            <Text style={styles.centeredDescription}>
              {accepted
                ? `Zdaj si član podjetja ${selectedInvitation.businessName}.`
                : `Povabilo podjetja ${selectedInvitation.businessName} je bilo zavrnjeno.`}
            </Text>
          </View>

          {accepted && (
            <PrimaryButton
              title="Odpri svoja podjetja"
              onPress={onOpenBusinesses}
              fullWidth
            />
          )}

          <SecondaryButton
            title="Nazaj na povabila"
            onPress={backToList}
            fullWidth
          />
        </>
      );
    }

    if (selectedInvitation) {
      const isPending =
        selectedInvitation.status === 'PENDING';

      return (
        <>
          <View style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.businessIcon}>
                <AppIcon
                  name="store"
                  size={26}
                  color={colors.primary}
                />
              </View>

              <View style={styles.businessInfo}>
                <Text style={styles.businessName}>
                  {selectedInvitation.businessName}
                </Text>

                <Text style={styles.description}>
                  Povabilo v poslovno ekipo
                </Text>
              </View>
            </View>

            <FormMessage
              type="info"
              message={
                statusLabels[selectedInvitation.status]
              }
            />

            <Text style={styles.description}>
              Prejeto {formatDate(selectedInvitation.createdAt)}
            </Text>

            {isPending && (
              <Text style={styles.description}>
                Velja do {formatDate(selectedInvitation.expiresAt)}
              </Text>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Dodeljena pooblastila
            </Text>

            <TeamPermissionsSummary
              permissions={selectedInvitation.permissions}
            />
          </View>

          {error ? (
            <FormMessage
              type="error"
              message={error}
            />
          ) : null}

          {isPending ? (
            <>
              <Text style={styles.description}>
                S sprejemom povabila pridobiš poslovni
                dostop do podjetja v okviru dodeljenih
                pooblastil.
              </Text>

              <PrimaryButton
                title="Sprejmi povabilo"
                onPress={() => respond(true)}
                loading={operation === 'accepting'}
                disabled={operation !== null}
                fullWidth
              />

              <SecondaryButton
                title="Zavrni povabilo"
                onPress={() => respond(false)}
                disabled={operation !== null}
                fullWidth
              />
            </>
          ) : null}
        </>
      );
    }

    const pending = state.invitations.filter(
      invitation => invitation.status === 'PENDING'
    );

    const previous = state.invitations.filter(
      invitation => invitation.status !== 'PENDING'
    );

    if (state.invitations.length === 0) {
      return (
        <EmptyState
          title="Nimaš poslovnih povabil"
          description="Tukaj bodo prikazana povabila podjetij, ki te želijo vključiti v svojo ekipo."
        />
      );
    }

    return (
      <>
        {pending.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>
              Čakajoča povabila ({pending.length})
            </Text>

            {pending.map(renderInvitationCard)}
          </>
        ) : (
          <Text style={styles.description}>
            Nimaš čakajočih povabil.
          </Text>
        )}

        {previous.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>
              Pretekla povabila
            </Text>

            {previous.map(renderInvitationCard)}
          </>
        )}
      </>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel="Nazaj"
          onPress={handleBack}
          disabled={operation !== null}
        />

        <Text style={styles.title}>
          {selectedInvitation
            ? 'Podrobnosti povabila'
            : 'Poslovna povabila'}
        </Text>

        {!selectedInvitation && (
          <IconButton
            icon="refresh-cw"
            accessibilityLabel="Osveži povabila"
            onPress={reload}
            variant="ghost"
            disabled={state.status === 'loading'}
          />
        )}
      </View>

      {renderContent()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
    flex: 1,
  },

  sectionTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },

  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },

  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  businessIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  businessInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  businessName: {
    ...typography.cardTitle,
    color: colors.text,
  },

  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },

  pendingBadge: {
    backgroundColor: colors.accentSoft,
  },

  badgeText: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  pendingText: {
    color: colors.warning,
  },

  pressed: {
    opacity: 0.75,
  },

  successContent: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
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

  centeredDescription: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});