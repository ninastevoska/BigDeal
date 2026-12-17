
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Crypto from 'expo-crypto';

import { supabase } from '@/data/supabase/client';

import {
  publicCatalogRepository,
  type OfferDetails,
} from '@/data/repositories/publicCatalogRepository';

import {
  buyerReservationRepository,
  getReservationErrorMessage,
  type BuyerReservation,
  type CreateBuyerReservationInput,
} from '@/data/repositories/buyerReservationRepository';

import { AppInput } from '@/shared/components/AppInput';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import { QuantitySelector } from '../../components/QuantitySelector';
import { PickupSlotSelector } from '../../components/PickupSlotSelector';
import { ReservationSummary } from '../../components/ReservationSummary';

import { formatPrice } from '../../reservationFormatters';
import { AppIcon } from '@/shared/components/AppIcon';

type Props = {
  offerId: string;
  onBack: () => void;
  onSuccess: (
    reservation: BuyerReservation,
    offer: OfferDetails
  ) => void;
};

export default function ReservationScreen({
  offerId,
  onBack,
  onSuccess,
}: Props) {
  const [offer, setOffer] = useState<OfferDetails | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [quantity, setQuantity] = useState(1);
  const [reservedQuantity, setReservedQuantity] = useState(0);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [reservationError, setReservationError] = useState('');
  const [retryPending, setRetryPending] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');

  const submittingRef = useRef(false);

  // Ob ponovitvi iste zahteve ohranimo ključ in izbrane podatke.
  const pendingRequest = useRef<CreateBuyerReservationInput | null>(null);

  useEffect(() => {
    let active = true;

    async function loadReservationDetails() {
      setLoading(true);
      setLoadError(false);
      setImageFailed(false);

      try {
        const [details, authResult] = await Promise.all([
          publicCatalogRepository.getById(offerId),
          supabase.auth.getSession(),
        ]);

        if (!active) return;

        if (authResult.error) throw authResult.error;

        const currentUserId =
          authResult.data.session?.user.id ?? null;

        setUserId(currentUserId);

        if (!details || details.type !== 'RESERVABLE') {
          setOffer(null);
          return;
        }

        let alreadyReserved = 0;

        if (
          currentUserId &&
          details.maxQuantityPerUser !== null
        ) {
          alreadyReserved =
            await buyerReservationRepository.getReservedQuantity(
              offerId
            );
        }

        if (!active) return;

        setOffer(details);
        setReservedQuantity(alreadyReserved);

        const stock = details.availableQuantity ?? 0;

        const userLimit =
          details.maxQuantityPerUser === null
            ? stock
            : Math.max(
                0,
                details.maxQuantityPerUser - alreadyReserved
              );

        const limit = Math.min(stock, userLimit);

        setQuantity(limit > 0 ? 1 : 0);
        setSelectedSlotId(null);
      } catch {
        if (active) {
          setLoadError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReservationDetails();

    return () => {
      active = false;
    };
  }, [offerId, refreshVersion]);

  // Začasna prijava kupca do uvedbe skupnega prijavnega zaslona.
  async function signIn() {
    if (signingIn) return;

    if (!email.trim() || !password) {
      setSignInError('Vnesi e-poštni naslov in geslo.');
      return;
    }

    setSigningIn(true);
    setSignInError('');

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setSignInError(
          error.message.includes('Invalid login credentials')
            ? 'Napačen e-poštni naslov ali geslo.'
            : 'Prijava ni uspela. Poskusi znova.'
        );

        return;
      }

      setPassword('');
      setRefreshVersion(version => version + 1);
    } catch {
      setSignInError('Povezava z zalednim sistemom ni uspela.');
    } finally {
      setSigningIn(false);
    }
  }

  function refreshDetails() {
    if (submitting || retryPending) return;

    setReservationError('');
    setRefreshVersion(version => version + 1);
  }

  const availableQuantity = offer?.availableQuantity ?? 0;

  const maxQuantity =
    offer?.maxQuantityPerUser == null
      ? availableQuantity
      : Math.max(
          0,
          Math.min(
            availableQuantity,
            offer.maxQuantityPerUser - reservedQuantity
          )
        );

  const selectedSlot =
    offer?.pickupSlots.find(slot => slot.id === selectedSlotId)
    ?? null;

  const totalPrice =
    quantity * (offer?.discountedPrice ?? 0);

  const canConfirm =
    Boolean(userId) &&
    Boolean(selectedSlot) &&
    quantity > 0 &&
    quantity <= maxQuantity &&
    offer?.discountedPrice != null &&
    !submitting;

  function changeQuantity(nextQuantity: number) {
    if (submitting || retryPending) return;

    if (nextQuantity >= 1 && nextQuantity <= maxQuantity) {
      setQuantity(nextQuantity);
      setReservationError('');
    }
  }

  function selectSlot(slotId: string) {
    if (submitting || retryPending) return;

    setSelectedSlotId(slotId);
    setReservationError('');
  }

  async function confirmReservation() {
    if (
      !offer ||
      !userId ||
      submittingRef.current ||
      (!canConfirm && !retryPending)
    ) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setReservationError('');

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getSession();

      if (authError) throw authError;

      if (authData.session?.user.id !== userId) {
        setReservationError('Prijava se je spremenila. Najprej preveri svoj račun.');

        if (!pendingRequest.current) {
          setRefreshVersion(version => version + 1);
        }

        return;
      }

      let request = pendingRequest.current;

      if (!request) {
        if (!selectedSlot) return;

        request = {
          offerId: offer.id,
          pickupSlotId: selectedSlot.id,
          quantity,
          idempotencyKey: Crypto.randomUUID(),
        };

        pendingRequest.current = request;
      }

      const reservation =
        await buyerReservationRepository.create(request);

      pendingRequest.current = null;
      setRetryPending(false);

      if (reservation.status !== 'CONFIRMED') {
        setReservationError('Rezervacija ni več aktivna.');
        return;
      }

      onSuccess(reservation, offer);
    } catch (error) {
      const apiError = error as {
        code?: string;
        message?: string;
      };

      // Pri zavrnjeni poslovni zahtevi rezervacija ni bila ustvarjena.
      if (
        apiError.code === 'P0001' ||
        apiError.code === '42501'
      ) {
        pendingRequest.current = null;
        setRetryPending(false);

        setReservationError(
          getReservationErrorMessage(error)
        );
      } else if (pendingRequest.current) {
        // Če rezultata zaradi povezave ne poznamo, ponovimo isto zahtevo.
        setRetryPending(true);

        setReservationError(
          'Potrditve ni bilo mogoče preveriti. Ponovi zahtevo brez spreminjanja rezervacije.'
        );
      } else {
        setReservationError(
          getReservationErrorMessage(error)
        );
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const header = (
    <View style={styles.header}>
      <Pressable
        onPress={onBack}
        disabled={submitting}
        accessibilityRole="button"
        accessibilityLabel="Nazaj"
        style={styles.backButton}
      >
        <AppIcon name="arrow-left" color={colors.primary} />
      </Pressable>

      <Text style={styles.headerTitle}>Rezervacija</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {header}

        <LoadingState
          fullScreen
          message="Nalaganje rezervacije..."
        />
      </SafeAreaView>
    );
  }

  if (
    loadError ||
    !offer ||
    offer.originalPrice === null ||
    offer.discountedPrice === null
  ) {
    return (
      <SafeAreaView style={styles.container}>
        {header}

        <EmptyState
          title="Rezervacija ni mogoča"
          description="Podatkov o ponudbi ni bilo mogoče pridobiti."
          actionLabel="Poskusi znova"
          onAction={refreshDetails}
        />
      </SafeAreaView>
    );
  }

  if (!userId) {
    return (
      <SafeAreaView style={styles.container}>
        {header}

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Prijava
            </Text>

            <Text style={styles.secondaryText}>
              Za rezervacijo izdelka se prijavi v svoj račun.
            </Text>

            <AppInput
              label="E-poštni naslov"
              value={email}
              onChangeText={setEmail}
              placeholder="ime@email.si"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              editable={!signingIn}
            />

            <AppInput
              label="Geslo"
              value={password}
              onChangeText={setPassword}
              placeholder="Geslo"
              secureTextEntry
              autoComplete="password"
              editable={!signingIn}
              onSubmitEditing={signIn}
            />

            {signInError !== '' && (
              <Text
                style={styles.errorText}
                accessibilityRole="alert"
              >
                {signInError}
              </Text>
            )}

            <PrimaryButton
              title="Prijava"
              onPress={signIn}
              loading={signingIn}
              fullWidth
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const address = [
    offer.streetAddress,
    [offer.postalCode, offer.city].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ');

  const controlsDisabled = submitting || retryPending;

  return (
    <SafeAreaView style={styles.container}>
      {header}

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.offerCard}>
          {offer.imageUrl && !imageFailed ? (
            <Image
              source={{ uri: offer.imageUrl }}
              style={styles.offerImage}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <AppIcon name="shopping-bag" size={76} color={colors.primary} />
            </View>
          )}

          <View style={styles.offerInfo}>
            <Text style={styles.offerTitle}>
              {offer.title}
            </Text>

            <Text style={styles.secondaryText}>
              {offer.businessName}
            </Text>

            <View style={styles.offerPriceRow}>
              <Text style={styles.offerPrice}>
                {formatPrice(
                  offer.discountedPrice,
                  offer.currency
                )}
              </Text>

              <Text style={styles.originalPrice}>
                {formatPrice(
                  offer.originalPrice,
                  offer.currency
                )}
              </Text>
            </View>

            <Text style={styles.caption}>
              Cena na kos
            </Text>
          </View>
        </View>

        <QuantitySelector
          quantity={quantity}
          availableQuantity={availableQuantity}
          maxQuantity={maxQuantity}
          onQuantityChange={changeQuantity}
          disabled={controlsDisabled}
        />

        <PickupSlotSelector
          slots={offer.pickupSlots}
          selectedSlotId={selectedSlotId}
          onSelectSlot={selectSlot}
          disabled={controlsDisabled}
        />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Lokacija prevzema
          </Text>

          <View style={styles.locationCard}>
            <View style={styles.locationIcon}>
             <AppIcon name="map-pin" size={22} color={colors.primary} />
            </View>

            <View style={styles.locationInfo}>
              <Text style={styles.offerTitle}>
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
        </View>

        <ReservationSummary
          quantity={quantity}
          originalPrice={offer.originalPrice}
          discountedPrice={offer.discountedPrice}
          currency={offer.currency}
          selectedSlot={selectedSlot}
        />

        {reservationError !== '' && (
          <View style={styles.errorCard}>
            <Text
              style={styles.errorText}
              accessibilityRole="alert"
            >
              {reservationError}
            </Text>

            {!retryPending && (
              <SecondaryButton
                title="Osveži podatke"
                onPress={refreshDetails}
                disabled={submitting}
                size="compact"
              />
            )}
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.paymentInfo}>
          <Text style={styles.caption}>
            Plačilo ob osebnem prevzemu.
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.totalInfo}>
            <Text style={styles.caption}>Skupaj</Text>

            <Text style={styles.totalPrice}>
              {formatPrice(totalPrice, offer.currency)}
            </Text>
          </View>

          <PrimaryButton
            title={
              retryPending
                ? 'Ponovi potrditev'
                : 'Potrdi rezervacijo'
            }
            onPress={confirmReservation}
            disabled={!retryPending && !canConfirm}
            loading={submitting}
            style={styles.confirmButton}
          />
        </View>
      </View>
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
  },

  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },

  offerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },

  offerImage: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
  },

  imagePlaceholder: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  placeholderIcon: {
    fontSize: 38,
  },

  offerInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  offerTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },

  offerPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  offerPrice: {
    ...typography.price,
    color: colors.primary,
  },

  originalPrice: {
    ...typography.caption,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
  },

  secondaryText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  section: {
    gap: spacing.sm,
  },

  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },

  locationIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  locationIconText: {
    fontSize: 22,
  },

  locationInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  errorCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.error,
    padding: spacing.md,
    gap: spacing.sm,
  },

  errorText: {
    ...typography.bodySmall,
    color: colors.error,
  },

  bottomBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },

  paymentInfo: {
    alignItems: 'center',
  },

  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },

  totalInfo: {
    minWidth: 90,
    gap: spacing.xs,
  },

  totalPrice: {
    ...typography.price,
    color: colors.primary,
  },

  confirmButton: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
});
