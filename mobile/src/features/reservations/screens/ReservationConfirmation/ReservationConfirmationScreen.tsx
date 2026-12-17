import { useEffect, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';

import type { OfferDetails } from '@/data/repositories/publicCatalogRepository';

import {
  buyerReservationRepository,
  getReservationErrorMessage,
  type BuyerReservation,
} from '@/data/repositories/buyerReservationRepository';

import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import {
  formatPrice,
  formatQuantity,
  formatPickupDate,
  formatPickupInterval,
} from '../../reservationFormatters';
import { AppIcon } from '@/shared/components/AppIcon';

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
  const { width } = useWindowDimensions();

  const [qrToken, setQrToken] = useState(reservation.qrToken);
  const [qrError, setQrError] = useState('');
  const [loadingQr, setLoadingQr] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [reservationUnavailable, setReservationUnavailable] =
    useState(false);

  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);
  const qrSize = Math.min(220, Math.max(100, width - 112));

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
      const result =
        await buyerReservationRepository.getQr(reservation.id);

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
          <AppIcon name="arrow-left" color={colors.primary} />
        </Pressable>

        <Text style={styles.headerTitle}>
          Potrditev rezervacije
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.successSection}>
          <View style={styles.successIcon}>
            <AppIcon name="check" size={48} color={colors.primary} />
          </View>

          <Text style={styles.successTitle}>
            Rezervacija uspešna!
          </Text>

          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>
              {isActive ? 'Potrjena' : 'Ni več aktivna'}
            </Text>
          </View>
        </View>

        {isActive && (
          <View style={styles.qrCard}>
            <Text style={styles.sectionTitle}>
              Tvoja koda za prevzem
            </Text>

            {qrToken ? (
              <View
                style={styles.qrContainer}
                accessible
                accessibilityLabel="QR-koda za prevzem rezervacije"
              >
                <QRCode
                  value={qrToken}
                  size={qrSize}
                  color={colors.text}
                  backgroundColor={colors.surface}
                  quietZone={12}
                  ecl="M"
                  onError={() => {
                    setQrToken(null);
                    setQrError(
                      'QR-kode ni bilo mogoče prikazati.'
                    );
                  }}
                />
              </View>
            ) : (
              <View style={styles.qrFallback}>
                <Text style={styles.secondaryText}>
                  {loadingQr
                    ? 'Nalaganje QR-kode...'
                    : 'QR-koda trenutno ni na voljo.'}
                </Text>

                {qrError !== '' && (
                  <Text style={styles.errorText}>
                    {qrError}
                  </Text>
                )}

                <PrimaryButton
                  title="Pridobi QR-kodo"
                  onPress={refreshQr}
                  loading={loadingQr}
                  size="compact"
                />
              </View>
            )}

            <Text style={styles.reservationCode}>
              {reservation.reservationCode}
            </Text>

            <Text style={styles.qrDescription}>
              Ob prevzemu pokaži QR-kodo ali povej
              prevzemno kodo ponudniku.
            </Text>
          </View>
        )}

        {!isActive && (
          <View style={styles.card}>
            <Text style={styles.errorText}>
              {qrError || 'Prevzemna koda ni več veljavna.'}
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Podrobnosti rezervacije
          </Text>

          <View style={styles.card}>
            <View style={styles.offerRow}>
              {offer.imageUrl && !imageFailed ? (
                <Image
                  source={{ uri: offer.imageUrl }}
                  style={styles.offerImage}
                  resizeMode="cover"
                  onError={() => setImageFailed(true)}
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <AppIcon name="shopping-bag" size={30} color={colors.primary} />
                </View>
              )}

              <View style={styles.detailInfo}>
                <Text style={styles.offerTitle}>
                  {offer.title}
                </Text>

                <Text style={styles.secondaryText}>
                  {formatQuantity(reservation.quantity)}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <AppIcon name="calendar-days" size={20} color={colors.primary} />
              </View>

              <View style={styles.detailInfo}>
                <Text style={styles.caption}>
                  Termin prevzema
                </Text>

                <Text style={styles.detailValue}>
                  {formatPickupDate(
                    reservation.pickupStartsAt
                  )}
                </Text>

                <Text style={styles.secondaryText}>
                  {formatPickupInterval(
                    reservation.pickupStartsAt,
                    reservation.pickupEndsAt
                  )}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <AppIcon name="map-pin" size={20} color={colors.primary} />
              </View>

              <View style={styles.detailInfo}>
                <Text style={styles.caption}>
                  Lokacija prevzema
                </Text>

                <Text style={styles.detailValue}>
                  {offer.businessName}
                </Text>

                {offer.locationName !== offer.businessName && (
                  <Text style={styles.secondaryText}>
                    {offer.locationName}
                  </Text>
                )}

                <Text style={styles.secondaryText}>
                  {address || 'Naslov ni na voljo'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <View style={styles.detailInfo}>
                <Text style={styles.detailValue}>
                  Skupaj za plačilo
                </Text>

                <Text style={styles.caption}>
                  Plačilo ob osebnem prevzemu
                </Text>
              </View>

              <Text style={styles.totalPrice}>
                {formatPrice(
                  reservation.totalPrice,
                  offer.currency
                )}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          {onOpenReservations && (
            <PrimaryButton
              title="Moje rezervacije"
              onPress={onOpenReservations}
              fullWidth
            />
          )}

          {onOpenReservations ? (
            <SecondaryButton
              title="Nazaj na ponudbe"
              onPress={onBackToOffers}
              fullWidth
            />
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'web' ? 64 : spacing.sm,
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

  backIcon: {
    fontSize: 24,
    color: colors.primary,
  },

  headerTitle: {
    ...typography.screenTitle,
    color: colors.text,
    flex: 1,
  },

  content: {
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

  checkmark: {
    fontSize: 38,
    fontWeight: '700',
    color: colors.success,
  },

  successTitle: {
    ...typography.screenTitle,
    color: colors.primary,
    textAlign: 'center',
  },

  statusBadge: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },

  statusText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },

  qrCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },

  qrContainer: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },

  qrFallback: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },

  reservationCode: {
    ...typography.sectionTitle,
    color: colors.primary,
    letterSpacing: 1.2,
    textAlign: 'center',
  },

  qrDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  section: {
    gap: spacing.sm,
  },

  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
  },

  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  offerImage: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
  },

  imagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  placeholderIcon: {
    fontSize: 28,
  },

  offerTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },

  detailIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  detailInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  detailValue: {
    ...typography.cardTitle,
    color: colors.text,
  },

  secondaryText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  totalPrice: {
    ...typography.price,
    color: colors.primary,
  },

  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    textAlign: 'center',
  },

  actions: {
    gap: spacing.sm,
  },
});
