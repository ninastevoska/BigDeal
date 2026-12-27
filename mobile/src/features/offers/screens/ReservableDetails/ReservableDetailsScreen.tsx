import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { supabase } from '@/data/supabase/client';
import {
  publicCatalogRepository,
  type OfferDetails,
} from '@/data/repositories/publicCatalogRepository';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';
import { AppIcon } from '@/shared/components/AppIcon';
import { ImageGallery } from '@/shared/components/ImageGallery';

type Props = {
  offerId: string;
  onBack: () => void;
  // kasneje priključi svoj zaslon rezervacije na ta callback.
  onReserve?: (offerId: string) => void;
};

function formatPrice(price: number | null, currency: string) {
  if (price === null) return 'Cena ni na voljo';
  return `${price.toFixed(2).replace('.', ',')} ${currency === 'EUR' ? '€' : currency}`;
}

function formatPickupTime(date: string) {
  return new Date(date).toLocaleString('sl-SI', {
    day: 'numeric', month: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function ReservableDetailsScreen({ offerId, onBack, onReserve }: Props) {
  const [offer, setOffer] = useState<OfferDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [following, setFollowing] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(false);
      setOffer(null);
      setSaved(false);
      setFollowing(false);
      setMessage('');

      try {
        const details = await publicCatalogRepository.getById(offerId);
        if (!active) return;

        // Ta zaslon je namenjen samo rezervacijskim ponudbam.
        if (!details || details.type !== 'RESERVABLE') {
          setOffer(null);
          return;
        }

        setOffer(details);

        // Javne ponudbe so vidne tudi gostom. Priljubljene zahtevajo prijavo.
        try {
          const { data: { user } } = await supabase.auth.getUser();

          if (active && user) { //ali je trenutni useEffect se aktiven in ali je uporabnik prijavljen
            //promise all izvede dve neodvisni poizvedbi vzporedno
            const [favorite, business] = await Promise.all([
              supabase.from('saved_offers')
                .select('offer_id')
                .eq('user_id', user.id)
                .eq('offer_id', details.id)
                .maybeSingle(),
              supabase.from('favorite_businesses')
                .select('business_id')
                .eq('user_id', user.id)
                .eq('business_id', details.businessId)
                .maybeSingle(),
            ]);

            if (active) {
              setSaved(Boolean(favorite.data));
              setFollowing(Boolean(business.data));
            }
          }
        } catch {
          // Napaka pri prijavi ne sme preprečiti prikaza javne ponudbe.
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => { active = false; };
  }, [offerId]);

  async function toggleSaved() {
    if (!offer) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setMessage('Za shranjevanje ponudbe se prijavi.');
        return;
      }

      const result = saved
        ? await supabase.from('saved_offers').delete()
          .eq('user_id', user.id).eq('offer_id', offer.id)
        : await supabase.from('saved_offers').insert({
          user_id: user.id, offer_id: offer.id,
        });

      if (result.error) throw result.error;

      setSaved(!saved);
      setMessage(saved ? 'Ponudba je odstranjena iz shranjenih.' : 'Ponudba je shranjena.');
    } catch {
      setMessage('Ponudbe ni bilo mogoče shraniti.');
    }
  }

  async function toggleFollowing() {
    if (!offer) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setMessage('Za sledenje ponudniku se prijavi.');
        return;
      }

      const result = following
        ? await supabase.from('favorite_businesses').delete()
          .eq('user_id', user.id).eq('business_id', offer.businessId)
        : await supabase.from('favorite_businesses').insert({
          user_id: user.id, business_id: offer.businessId,
        });

      if (result.error) throw result.error;

      setFollowing(!following);
      setMessage(following ? 'Ponudniku ne slediš več.' : 'Zdaj slediš ponudniku.');
    } catch {
      setMessage('Sledenja ni bilo mogoče spremeniti.');
    }
  }

  async function shareOffer() {
    if (!offer) return;

    if (Platform.OS === 'web') {
      setMessage('Deljenje preveri v mobilni različici aplikacije.');
      return;
    }

    try {
      await Share.share({ message: `${offer.title} – ${offer.businessName}` });
    } catch {
      setMessage('Deljenje trenutno ni na voljo.');
    }
  }

  // Gumb samo preda ID ponudbe; rezervacije v tem featurju ni
  function startReservation() {
    if (!offer || (offer.availableQuantity ?? 0) <= 0 || !offer.pickupSlots.length || offer.discountedPrice === null) return;

    if (onReserve) {
      onReserve(offer.id);
    } else {
      setMessage('Ponudba je izbrana. Postopek rezervacije bo dodan pri integraciji.');
      console.log('Rezervacija – izbrani offerId:', offer.id);// za test
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable onPress={onBack} style={styles.loadingBack}>
          <Text style={styles.backText}>‹ Nazaj na ponudbe</Text>
        </Pressable>
        <LoadingState message="Nalaganje podrobnosti..." />
      </SafeAreaView>
    );
  }

  if (error || !offer) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable onPress={onBack} style={styles.loadingBack}>
          <Text style={styles.backText}>‹ Nazaj na ponudbe</Text>
        </Pressable>
        <EmptyState
          title="Ponudba ni na voljo"
          description="Rezervacijska ponudba morda ni več aktivna."
        />
      </SafeAreaView>
    );
  }

  const fullAddress = [offer.streetAddress, offer.postalCode, offer.city, offer.countryCode]
    .filter(Boolean).join(', ');

  const saving = offer.originalPrice !== null && offer.discountedPrice !== null
    ? Math.max(0, offer.originalPrice - offer.discountedPrice)
    : null;

  const nextSlot = offer.pickupSlots[0]; //pickup slots je seznam terminov, pridobimo prvi element seznama

  const canReserve = (offer.availableQuantity ?? 0) > 0
    && offer.discountedPrice !== null
    && offer.pickupSlots.length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.hero}>
          <View style={styles.topRow}>
            <Pressable style={styles.roundButton} onPress={onBack} accessibilityLabel="Nazaj">
              <AppIcon name="chevron-left" color={colors.primary} />
            </Pressable>

            <View style={styles.topActions}>
              <Pressable style={styles.roundButton} onPress={shareOffer} accessibilityLabel="Deli ponudbo">
                <AppIcon name="share" color={colors.primary} size={22} />
              </Pressable>

              <Pressable style={styles.roundButton} onPress={toggleSaved} accessibilityLabel="Shrani ponudbo" accessibilityState={{ selected: saved }}>
                <AppIcon
                  name="heart"
                  size={23}
                  color={colors.primary}
                  fill={saved ? colors.primary : 'none'}
                />
              </Pressable>
            </View>
          </View>

          {offer.imageUrls?.length || offer.imageUrl ? (
            <ImageGallery
              key={offer.id}
              imageUrls={
                offer.imageUrls?.length
                  ? offer.imageUrls
                  : [offer.imageUrl]
              }
              title={offer.title}
            />
          ) : (
            <View testID="offer-details-placeholder">
              <AppIcon
                name="shopping-bag"
                size={76}
                color={colors.primary}
              />
            </View>
          )}

          {offer.discountPercentage !== null && (
            <Text style={styles.heroDiscount}>
              −{offer.discountPercentage.toLocaleString('sl-SI')} %
            </Text>
          )}
        </View>

        <View style={styles.content}>
          <Text style={styles.badge}>Za prevzem v trgovini</Text>
          <Text style={styles.title}>{offer.title}</Text>

          <View style={styles.businessCard}>
            <AppIcon name="store" size={26} color={colors.primary} />
            <View style={styles.businessInfo}>
              <Text style={styles.businessName}>{offer.businessName}</Text>
              <Text style={styles.locationName}>{offer.locationName}</Text>
            </View>

            <Pressable style={styles.followButton} onPress={toggleFollowing}>
              <Text style={styles.followText}>{following ? 'Slediš' : 'Sledi'}</Text>
            </Pressable>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(offer.discountedPrice, offer.currency)}</Text>

            {offer.originalPrice !== null && (
              <Text style={styles.oldPrice}>{formatPrice(offer.originalPrice, offer.currency)}</Text>
            )}

            {saving !== null && saving > 0 && (
              <Text style={styles.savings}>Prihraniš {formatPrice(saving, offer.currency)}</Text>
            )}
          </View>

          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <AppIcon name="package" size={22} color={colors.primary} />

              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Na voljo</Text>
                <Text style={styles.detailValue}>
                  {offer.availableQuantity === null
                    ? 'Podatek ni na voljo'
                    : offer.availableQuantity === 0
                      ? 'Razprodano'
                      : `Še ${offer.availableQuantity} kosov`}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <AppIcon name="clock" size={22} color={colors.primary} />

              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Najbližji termin prevzema</Text>
                <Text style={styles.detailValue}>
                  {nextSlot
                    ? `${formatPickupTime(nextSlot.startsAt)} – ${formatPickupTime(nextSlot.endsAt)}`
                    : 'Trenutno ni terminov'}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <AppIcon name="map-pin" size={22} color={colors.primary} />

              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Naslov</Text>
                <Text style={styles.detailValue}>
                  {fullAddress || 'Naslov ni na voljo'}
                </Text>
              </View>
            </View>
          </View>

          {offer.description ? (
            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionTitle}>Opis ponudbe</Text>
              <Text style={styles.descriptionText}>{offer.description}</Text>
            </View>
          ) : null}

          {offer.terms ? (
            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionTitle}>Pogoji ponudbe</Text>
              <Text style={styles.descriptionText}>{offer.terms}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {message !== '' && <Text style={styles.message}>{message}</Text>}

      <View style={styles.bottomBar}>
        <View style={styles.bottomPrice}>
          <Text style={styles.bottomPriceText}>{formatPrice(offer.discountedPrice, offer.currency)}</Text>
          <Text style={styles.bottomCaption}>plačaš v trgovini</Text>
        </View>

        <Pressable
          style={[styles.reserveButton, !canReserve && styles.disabledButton]}
          disabled={!canReserve}
          onPress={startReservation}
          accessibilityLabel="Rezerviraj ponudbo"
        >
          <Text style={styles.reserveButtonText}>
            {canReserve
              ? 'Rezerviraj'
              : offer.availableQuantity === 0
                ? 'Razprodano'
                : 'Ni na voljo'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  loadingBack: { padding: spacing.lg },

  backText: { color: colors.primary, ...typography.bodySmall },

  scrollContent: { paddingBottom: spacing.xl },

  hero: {
    minHeight: 245,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    alignItems: 'center',
  },

  topRow: {
    width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },

  topActions: { flexDirection: 'row', gap: spacing.sm },

  roundButton: {
    backgroundColor: colors.surface, borderRadius: radius.full,
    width: 42, height: 42, alignItems: 'center', justifyContent: 'center',
  },

  roundText: { fontSize: 28, color: colors.primary, lineHeight: 34 },

  basketIcon: { fontSize: 87, marginTop: spacing.md },

  heroDiscount: {
    alignSelf: 'flex-start', marginTop: 'auto', marginBottom: spacing.sm,
    backgroundColor: colors.accent, borderRadius: radius.sm,
    color: colors.primary, fontWeight: '700', paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs, fontSize: 15,
  },

  content: { padding: spacing.lg, gap: spacing.md },

  badge: {
    alignSelf: 'flex-start', backgroundColor: colors.primary, color: colors.textInverse,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm,
    fontSize: 12, fontWeight: '700',
  },

  title: { ...typography.screenTitle, color: colors.text },

  businessCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm,
  },

  storeIcon: { fontSize: 26 },

  businessInfo: { flex: 1 },

  businessName: { ...typography.cardTitle, color: colors.text },

  locationName: { ...typography.caption, color: colors.textSecondary },

  followButton: {
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderRadius: radius.full, borderWidth: 1, borderColor: colors.primary,
  },

  followText: { color: colors.primary, fontWeight: '600' },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  price: { ...typography.price, color: colors.primary },

  oldPrice: {
    ...typography.caption,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
  },

  savings: {
    backgroundColor: colors.accentSoft,
    color: colors.primary,
    padding: spacing.xs,
    borderRadius: radius.sm,
    fontSize: 12,
    fontWeight: '700',
  },

  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },

  detailRow: {
    flexDirection: 'row', padding: spacing.md, gap: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },

  detailIcon: { fontSize: 20 },

  detailContent: { flex: 1 },

  detailLabel: { ...typography.caption, color: colors.textSecondary },

  detailValue: {
    ...typography.bodySmall,
    color: colors.text,
    fontWeight: '600',
  },

  descriptionCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
  },

  descriptionTitle: {
    ...typography.cardTitle,
    color: colors.text,
    marginBottom: spacing.sm,
  },

  descriptionText: { ...typography.bodySmall, color: colors.text },

  message: {
    ...typography.bodySmall,
    color: colors.primary,
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },

  bottomBar: {
    flexDirection: 'row', padding: spacing.md, backgroundColor: colors.surface,
    borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.sm,
    alignItems: 'center',
  },

  bottomPrice: { minWidth: 92 },

  bottomPriceText: { ...typography.cardTitle, color: colors.primary },

  bottomCaption: { ...typography.caption, color: colors.textSecondary },

  reserveButton: {
    flex: 1, backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: spacing.md, alignItems: 'center', justifyContent: 'center',
  },

  reserveButtonText: { ...typography.button, color: colors.textInverse },

  disabledButton: { backgroundColor: colors.disabled },
});