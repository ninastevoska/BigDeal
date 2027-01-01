import { useEffect, useState } from 'react';

import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { OfferDetails } from '@/data/repositories/publicCatalogRepository';

import {
  buyerReservationRepository,
  getReservationErrorMessage,
  type BuyerReservation,
} from '@/data/repositories/buyerReservationRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import { ReservationQrCard } from '../../components/ReservationQrCard';
import { ReservationDetailsCard } from '../../components/ReservationDetailsCard';
import { ReservationStatusBadge } from '../../components/ReservationStatusBadge';

type Props = {
  reservation: BuyerReservation;
  offer: OfferDetails;
  onBackToOffers: () => void;
  onOpenReservations?: () => void;
};

export default function ReservationConfirmationScreen({
  reservation,
  offer,
  onBackToOffers,
  onOpenReservations,
}: Props) {
  const [qrToken, setQrToken] = useState(reservation.qrToken);
  const [qrError, setQrError] = useState('');
  const [loadingQr, setLoadingQr] = useState(false);

  const [reservationUnavailable, setReservationUnavailable] =
    useState(false);

  const [currentTime, setCurrentTime] = useState(Date.now);

  // Spremljamo veljavnost rezervacije, dokler je zaslon odprt.
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const address = [
    offer.streetAddress,
    [offer.postalCode, offer.city].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ');

  const isActive =
    reservation.status === 'CONFIRMED' &&
    new Date(reservation.expiresAt).getTime() > currentTime &&
    !reservationUnavailable;

  // Prva potrditev že vsebuje veljaven žeton.
  // Nov žeton pridobimo samo, kadar ga je treba obnoviti.
  async function refreshQr() {
    if (loadingQr || !isActive) return;

    setLoadingQr(true);
    setQrError('');
    setQrToken(null);

    try {
      const result = await buyerReservationRepository.getQr(
        reservation.id
      );

      setQrToken(result.qrToken);
    } catch (error) {
      const message = (error as { message?: string })?.message;

      if (
        message === 'RESERVATION_NOT_FOUND' ||
        message === 'RESERVATION_NOT_ACTIVE' ||
        message === 'RESERVATION_EXPIRED'
      ) {
        setReservationUnavailable(true);
      }

      setQrError(getReservationErrorMessage(error));
    } finally {
      setLoadingQr(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={onBackToOffers}
          accessibilityRole="button"
          accessibilityLabel="Nazaj na ponudbe"
          style={styles.backButton}
        >
          <AppIcon
            name="arrow-left"
            color={colors.primary}
          />
        </Pressable>

        <Text style={styles.headerTitle}>
          Potrditev rezervacije
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.successSection}>
          <View style={styles.successIcon}>
            <AppIcon
              name="check"
              size={48}
              color={colors.primary}
            />
          </View>

          <Text style={styles.successTitle}>
            Rezervacija uspešna!
          </Text>

          {isActive ? (
            <ReservationStatusBadge status="CONFIRMED" />
          ) : (
            <View style={styles.inactiveBadge}>
              <Text style={styles.inactiveText}>
                Ni več aktivna
              </Text>
            </View>
          )}
        </View>

        {isActive ? (
          <ReservationQrCard
            reservationCode={reservation.reservationCode}
            qrToken={qrToken}
            loading={loadingQr}
            error={qrError}
            onRetry={refreshQr}
            onQrError={() => {
              setQrToken(null);
              setQrError('QR-kode ni bilo mogoče prikazati.');
            }}
          />
        ) : (
          <View style={styles.noticeCard}>
            <Text style={styles.errorText}>
              {qrError || 'Prevzemna koda ni več veljavna.'}
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Podrobnosti rezervacije
          </Text>

          <ReservationDetailsCard
            offerTitle={offer.title}
            imageUrl={offer.imageUrl}
            quantity={reservation.quantity}
            businessName={offer.businessName}
            locationName={offer.locationName}
            address={address}
            pickupStartsAt={reservation.pickupStartsAt}
            pickupEndsAt={reservation.pickupEndsAt}
            totalPrice={reservation.totalPrice}
            currency={offer.currency}
            active={isActive}
          />
        </View>

        <View style={styles.actions}>
          {onOpenReservations ? (
            <>
              <PrimaryButton
                title="Moje rezervacije"
                onPress={onOpenReservations}
                fullWidth
              />

              <SecondaryButton
                title="Nazaj na ponudbe"
                onPress={onBackToOffers}
                fullWidth
              />
            </>
          ) : (
            <PrimaryButton
              title="Nazaj na ponudbe"
              onPress={onBackToOffers}
              fullWidth
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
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
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'web'
      ? 64
      : spacing.sm,
    paddingBottom: spacing.md,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    ...typography.screenTitle,
    color: colors.text,
    flex: 1,
  },

  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },

  successSection: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },

  successIcon: {
    width: 76,
    height: 76,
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

  inactiveBadge: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },

  inactiveText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  noticeCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },

  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    textAlign: 'center',
  },

  section: {
    gap: spacing.sm,
  },

  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  actions: {
    gap: spacing.sm,
  },
});