import { useRef, useState } from 'react';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  providerPickupRepository,
  getPickupErrorMessage,
  type PickupReservation,
} from '@/data/repositories/providerPickupRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { AppInput } from '@/shared/components/AppInput';
import { IconButton } from '@/shared/components/IconButton';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';
import { FormMessage } from '@/shared/components/FormMessage';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import { PickupScanner } from '../../components/PickupScanner';
import { PickupDetailsCard } from '../../components/PickupDetailsCard';

type Props = {
  businessId: string;
  businessName: string;
  onBack: () => void;
};

type CurrentOperation = 'verifying' | 'confirming' | null;

// Obvestilo za rezervacije, ki jih ni mogoče potrditi.
function getUnavailableMessage(
  reservation: PickupReservation
): string {
  switch (reservation.status) {
    case 'COMPLETED':
      return 'Prevzem te rezervacije je že potrjen.';

    case 'CANCELLED':
      return 'Kupec je rezervacijo preklical.';

    case 'CANCELLED_BY_PROVIDER':
      return 'Ponudnik je rezervacijo preklical.';

    case 'EXPIRED':
      return 'Rezervacija je potekla.';

    default:
      return 'Prevzema te rezervacije ni mogoče potrditi.';
  }
}

export default function PickupScreen({
  businessId,
  businessName,
  onBack,
}: Props) {
  const [code, setCode] = useState('');

  const [reservation, setReservation] =
    useState<PickupReservation | null>(null);

  const [completed, setCompleted] = useState(false);

  const [operation, setOperation] =
    useState<CurrentOperation>(null);

  const [error, setError] = useState('');

  // Preprečimo sočasno izvajanje več zahtev.
  const operationLocked = useRef(false);

  const busy = operation !== null;

  const canConfirm = Boolean(
    reservation?.status === 'CONFIRMED' &&
    reservation.canConfirm
  );

  // Preverjanje skenirane ali ročno vnesene kode.
  async function verifyCode(value: string) {
    if (operationLocked.current) return;

    const normalizedCode = value.trim();

    if (!normalizedCode) {
      setError('Vnesi prevzemno kodo.');
      return;
    }

    operationLocked.current = true;
    setOperation('verifying');
    setError('');
    setReservation(null);
    setCompleted(false);

    try {
      const result =
        await providerPickupRepository.verify(
          normalizedCode,
          businessId
        );

      setReservation(result);
      setCode('');
    } catch (error) {
      setError(getPickupErrorMessage(error));
    } finally {
      operationLocked.current = false;
      setOperation(null);
    }
  }

  // Prevzem potrdimo šele po plačilu in izročitvi izdelkov.
  async function confirmPickup() {
    if (
      !reservation ||
      !canConfirm ||
      error ||
      operationLocked.current
    ) {
      return;
    }

    operationLocked.current = true;
    setOperation('confirming');
    setError('');

    try {
      await providerPickupRepository.confirm(
        reservation.id
      );

      setReservation({
        ...reservation,
        status: 'COMPLETED',
        canConfirm: false,
      });

      setCompleted(true);
    } catch (error) {
      setError(getPickupErrorMessage(error));
    } finally {
      operationLocked.current = false;
      setOperation(null);
    }
  }

  // Priprava zaslona za obdelavo naslednjega kupca.
  function resetPickup() {
    if (operationLocked.current) return;

    setCode('');
    setReservation(null);
    setCompleted(false);
    setError('');
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel="Nazaj na pregled podjetja"
          onPress={onBack}
          disabled={busy}
        />

        <View style={styles.headerContent}>
          <Text style={styles.title}>
            Preveri prevzem
          </Text>

          <Text style={styles.businessName}>
            {businessName}
          </Text>
        </View>
      </View>

      {reservation === null ? (
        <>
          <PickupScanner
            onScan={verifyCode}
            disabled={busy}
          />

          <View style={styles.divider} />

          <View style={styles.manualEntry}>
            <Text style={styles.sectionTitle}>
              Ročni vnos kode
            </Text>

            <AppInput
              accessibilityLabel="Prevzemna koda"
              placeholder="BD-XXXXXX"
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!busy}
              returnKeyType="go"
              onSubmitEditing={() => verifyCode(code)}
            />

            {error !== '' && (
              <FormMessage
                type="error"
                message={error}
              />
            )}

            <PrimaryButton
              title="Preveri kodo"
              onPress={() => verifyCode(code)}
              disabled={busy || code.trim().length === 0}
              loading={operation === 'verifying'}
              fullWidth
            />
          </View>
        </>
      ) : completed ? (
        <>
          <View style={styles.successHeader}>
            <View style={styles.successIcon}>
              <AppIcon
                name="check"
                size={40}
                color={colors.primary}
              />
            </View>

            <Text style={styles.successTitle}>
              Prevzem potrjen!
            </Text>

            <Text style={styles.description}>
              Rezervacija je uspešno zaključena.
            </Text>
          </View>

          <PickupDetailsCard reservation={reservation} />

          <PrimaryButton
            title="Naslednji prevzem"
            onPress={resetPickup}
            fullWidth
          />

          <SecondaryButton
            title="Nazaj"
            onPress={onBack}
            fullWidth
          />
        </>
      ) : (
        <>
          {canConfirm ? (
            <FormMessage
              type="success"
              message="Veljavna rezervacija"
            />
          ) : (
            <FormMessage
              type="info"
              message={getUnavailableMessage(reservation)}
            />
          )}

          <PickupDetailsCard reservation={reservation} />

          {error !== '' && (
            <FormMessage
              type="error"
              message={error}
            />
          )}

          {canConfirm && error === '' && (
            <>
              <Text style={styles.description}>
                Prevzem potrdi po plačilu in izročitvi
                izdelkov kupcu.
              </Text>

              <PrimaryButton
                title="Potrdi prevzem"
                onPress={confirmPickup}
                loading={operation === 'confirming'}
                disabled={busy}
                fullWidth
              />
            </>
          )}

          {error !== '' && (
            <PrimaryButton
              title="Ponovno preveri rezervacijo"
              onPress={() =>
                verifyCode(reservation.reservationCode)
              }
              disabled={busy}
              fullWidth
            />
          )}

          <SecondaryButton
            title="Preveri drugo kodo"
            onPress={resetPickup}
            disabled={busy}
            fullWidth
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  headerContent: {
    flex: 1,
    gap: spacing.xs,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  businessName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  manualEntry: {
    gap: spacing.md,
  },

  sectionTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },

  successHeader: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },

  successIcon: {
    width: 80,
    height: 80,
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
});