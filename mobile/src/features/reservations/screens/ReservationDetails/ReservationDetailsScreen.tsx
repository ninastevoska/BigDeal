import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
} from 'expo-router';

import {
  buyerReservationRepository,
  getReservationErrorMessage,
  type MyReservation,
} from '@/data/repositories/buyerReservationRepository';

import { IconButton } from '@/shared/components/IconButton';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';
import { FormMessage } from '@/shared/components/FormMessage';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import { ReservationStatusBadge } from '../../components/ReservationStatusBadge';
import { ReservationQrCard } from '../../components/ReservationQrCard';
import { ReservationDetailsCard } from '../../components/ReservationDetailsCard';

type Props = {
  reservationId: string;
  onBack: () => void;
  onCancelled: () => void;
};

export default function ReservationDetailsScreen({
  reservationId,
  onBack,
  onCancelled,
}: Props) {
  const router = useRouter();

  const [reservation, setReservation] =
    useState<MyReservation | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState('');
  const [qrUnavailable, setQrUnavailable] = useState(false);

  const [confirmVisible, setConfirmVisible] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState('');

  const [currentTime, setCurrentTime] = useState(Date.now);

  // Preklic in QR-koda morata upoštevati tudi potek časa.
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Ob odprtju preverimo trenutno stanje rezervacije.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadReservation() {
        setLoading(true);
        setLoadError('');

        setQrToken(null);
        setQrError('');
        setQrUnavailable(false);
        setQrLoading(false);
        setCurrentTime(Date.now());

        try {
          const reservations =
            await buyerReservationRepository.getMyReservations();

          if (!active) return;

          const result = reservations.find(
            item => item.id === reservationId
          );

          if (!result) {
            setReservation(null);
            setLoadError('Rezervacija ni več na voljo.');
            return;
          }

          setReservation(result);
          setLoading(false);

          if (
            result.status !== 'CONFIRMED' ||
            new Date(result.expiresAt).getTime() <= Date.now()
          ) {
            return;
          }

          // Prevzemni žeton pridobimo samo za izbrano aktivno rezervacijo.
          setQrLoading(true);

          try {
            const qr = await buyerReservationRepository.getQr(
              reservationId
            );

            if (active) {
              setQrToken(qr.qrToken);
            }
          } catch (error) {
            if (!active) return;

            const message = (error as { message?: string })?.message;

            if (
              message === 'RESERVATION_NOT_FOUND' ||
              message === 'RESERVATION_NOT_ACTIVE' ||
              message === 'RESERVATION_EXPIRED'
            ) {
              setQrUnavailable(true);
            }

            setQrError(getReservationErrorMessage(error));
          } finally {
            if (active) {
              setQrLoading(false);
            }
          }
        } catch {
          if (active) {
            setLoadError('Rezervacije ni bilo mogoče naložiti.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      void loadReservation();

      return () => {
        active = false;
      };
    }, [reservationId, reloadKey])
  );

  function reload() {
    setReloadKey(key => key + 1);
  }

  const isActive =
    reservation?.status === 'CONFIRMED' &&
    new Date(reservation.expiresAt).getTime() > currentTime;

  const canCancel = Boolean(
    isActive &&
    reservation?.canCancel &&
    !qrUnavailable &&
    new Date(reservation.pickupStartsAt).getTime() > currentTime
  );

  const address = reservation
    ? [reservation.streetAddress, reservation.city]
        .filter(Boolean)
        .join(', ')
    : '';

  const hasDestination = Boolean(
    reservation &&
    reservation.latitude !== null &&
    reservation.longitude !== null &&
    Number.isFinite(reservation.latitude) &&
    Number.isFinite(reservation.longitude) &&
    address
  );

  function openDirections() {
    if (!reservation || !hasDestination) return;

    try {
      router.push({
        pathname: '/route',
        params: {
          latitude: String(reservation.latitude),
          longitude: String(reservation.longitude),
          businessName: reservation.businessName,
          address,
          offerKind: 'RESERVABLE',
        },
      });
    } catch {
      setActionError('Prikaza poti ni bilo mogoče odpreti.');
    }
  }

  async function cancelReservation() {
    if (!reservation || !canCancel || cancelling) return;

    setCancelling(true);
    setActionError('');

    try {
      await buyerReservationRepository.cancelReservation(
        reservation.id
      );

      setConfirmVisible(false);
      setQrToken(null);

      // Po uspešnem preklicu se vrnemo na seznam rezervacij.
      onCancelled();
    } catch (error) {
      setConfirmVisible(false);
      setActionError(getReservationErrorMessage(error));
      reload();
    } finally {
      setCancelling(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel="Nazaj na rezervacije"
          onPress={onBack}
          disabled={cancelling}
        />

        <Text style={styles.title}>
          Podrobnosti rezervacije
        </Text>
      </View>

      {loading ? (
        <LoadingState message="Nalaganje rezervacije ..." fullScreen />
      ) : loadError || !reservation ? (
        <EmptyState
          title="Rezervacija ni na voljo"
          description={loadError}
          actionLabel="Poskusi znova"
          onAction={reload}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <ReservationStatusBadge
            status={
              reservation.status === 'CONFIRMED' && !isActive
                ? 'EXPIRED'
                : reservation.status
            }
          />

          {isActive && !qrUnavailable && (
            <ReservationQrCard
              reservationCode={reservation.reservationCode}
              qrToken={qrToken}
              loading={qrLoading}
              error={qrError}
              onRetry={reload}
              onQrError={() => {
                setQrToken(null);
                setQrError('QR-kode ni bilo mogoče prikazati.');
              }}
            />
          )}

          {qrUnavailable && (
            <View style={styles.notice}>
              <FormMessage
                type="error"
                message={qrError}
              />

              <SecondaryButton
                title="Osveži rezervacijo"
                onPress={reload}
                size="compact"
              />
            </View>
          )}

          <ReservationDetailsCard
            offerTitle={reservation.offerTitle}
            imageUrl={reservation.imageUrl}
            quantity={reservation.quantity}
            businessName={reservation.businessName}
            locationName={reservation.locationName}
            address={address}
            pickupStartsAt={reservation.pickupStartsAt}
            pickupEndsAt={reservation.pickupEndsAt}
            totalPrice={reservation.totalPrice}
            currency={reservation.currency}
            active={isActive && !qrUnavailable}
            onDirections={
              hasDestination ? openDirections : undefined
            }
          />

          {reservation.cancellationReason && (
            <FormMessage
              type="info"
              message={`Razlog preklica: ${reservation.cancellationReason}`}
            />
          )}

          {actionError !== '' && (
            <FormMessage
              type="error"
              message={actionError}
            />
          )}

          {canCancel && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmVisible(true)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelText}>
                Prekliči rezervacijo
              </Text>
            </Pressable>
          )}
        </ScrollView>
      )}

      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!cancelling) setConfirmVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Prekliči rezervacijo?
            </Text>

            <Text style={styles.modalDescription}>
              Se želiš odpovedati rezerviranim izdelkom?
              Rezervacije po preklicu ni mogoče obnoviti.
            </Text>

            {!canCancel && (
              <FormMessage
                type="info"
                message="Rezervacije ni več mogoče preklicati."
              />
            )}

            <PrimaryButton
              title="Potrdi preklic"
              onPress={cancelReservation}
              loading={cancelling}
              disabled={!canCancel}
              fullWidth
              style={styles.confirmButton}
            />

            <SecondaryButton
              title="Obdrži rezervacijo"
              onPress={() => setConfirmVisible(false)}
              disabled={cancelling}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
    flex: 1,
  },

  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },

  notice: {
    gap: spacing.sm,
  },

  cancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelText: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: '600',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },

  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
  },

  modalTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  modalDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  confirmButton: {
    backgroundColor: colors.error,
  },
});