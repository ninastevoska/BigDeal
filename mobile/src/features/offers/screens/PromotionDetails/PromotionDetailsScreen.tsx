import { useEffect, useState } from 'react';
import {
  Linking,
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
  type PromotionDetails,
} from '@/data/repositories/publicCatalogRepository';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';
import { AppIcon } from '@/shared/components/AppIcon';
import { ImageGallery } from '@/shared/components/ImageGallery';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

type Props = {
  offerId: string;
  onBack: () => void;
};

function formatDiscount(discount: number | null) {
  if (discount === null) return 'Akcija';
  return `−${discount.toLocaleString('sl-SI')} %`;
}

function formatDate(date: string | null) {
  if (!date) return 'Ni podatka';
  return new Date(date).toLocaleDateString('sl-SI', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

export default function PromotionDetailsScreen({ offerId, onBack }: Props) {
  const [offer, setOffer] = useState<PromotionDetails | null>(null);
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
      setMessage('');
      setSaved(false);
      setFollowing(false);

      try { //klic publicCatalogRepository
        const details = await publicCatalogRepository.getById(offerId);
        if (!active) return;
        setOffer(details);

        // Gost lahko vidi podrobnosti. Priljubljeni zahtevajo prijavo.
        if (details) {
          // Morebitna napaka prijave ne sme skriti javne ponudbe.
          try {
            const { data: { user } } = await supabase.auth.getUser();
            if (active && user) {
              //promise all izvede dve neodvisni poizvedbi vzporedno
              const [favorite, business] = await Promise.all([
                supabase.from('saved_offers') //ali ima uporabnik ponudbo shranjeno
                  .select('offer_id')
                  .eq('user_id', user.id)
                  .eq('offer_id', details.id)
                  .maybeSingle(),
                supabase.from('favorite_businesses') //ali uporabnik sledi trgovini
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
            // Neprijavljeni uporabniki lahko vseeno gledajo promocije.
          }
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

  // shranjevanje ponudbe in odstranjevanje ponudbe iz shranjenih
  async function toggleSaved() {
    if (!offer) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setMessage('Za shranjevanje ponudbe se prijavi.');
        return;
      }
      //dodajanje ali brisanje zapisa - brisanje povezave med uporabnikom in ponudbo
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
        setMessage('Za sledenje trgovini se prijavi.');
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
      setMessage(following ? 'Trgovini ne slediš več.' : 'Zdaj slediš trgovini.');
    } catch {
      setMessage('Sledenja trgovini ni bilo mogoče spremeniti.');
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

  const fullAddress = offer
    ? [offer.streetAddress, offer.postalCode, offer.city, offer.countryCode]
      .filter(Boolean).join(', ')
    : '';

  async function openDirections() {
    if (!fullAddress) return;

    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`;

    try {
      await Linking.openURL(url);
    } catch {
      setMessage('Zemljevida ni bilo mogoče odpreti.');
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
          description="Ponudba morda ne obstaja več ali pa je potekla."
        />
      </SafeAreaView>
    );
  }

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
                <AppIcon name="share" size={22} color={colors.primary} />
              </Pressable>

              <Pressable style={styles.roundButton} onPress={toggleSaved} accessibilityLabel="Shrani ponudbo" accessibilityState={{ selected: saved }}>
                <AppIcon name="heart" size={23} color={colors.primary} fill={saved ? colors.primary : 'none'} />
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
            <View style={styles.discountBox} testID="offer-details-placeholder">
              <AppIcon name="tag" size={32} color={colors.mapPromotion} />
              <Text style={styles.heroDiscount}>{formatDiscount(offer.discountPercentage)}</Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          <Text style={styles.badge}>Akcija v trgovini · brez rezervacije</Text>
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

          <View style={styles.note}>
            <Text style={styles.noteText}>
              Rezervacija ni potrebna. Akcija velja neposredno v trgovini v času veljavnosti.
            </Text>
          </View>

          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <AppIcon name="tag" size={22} color={colors.primary} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Ugodnost</Text>
                <Text style={styles.detailValue}>Popust {formatDiscount(offer.discountPercentage)}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <AppIcon name="calendar-days" size={22} color={colors.primary} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Veljavnost</Text>
                <Text style={styles.detailValue}>Do {formatDate(offer.validUntil)}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <AppIcon name="map-pin" size={22} color={colors.primary} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Naslov</Text>
                <Text style={styles.detailValue}>{fullAddress || 'Naslov ni na voljo'}</Text>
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

          {message !== '' && <Text style={styles.message}>{message}</Text>}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          style={[styles.directionsButton, !fullAddress && styles.disabledButton]}
          disabled={!fullAddress}
          onPress={openDirections}
        >
          <AppIcon name="navigation" size={20} color={colors.textInverse} />
          <Text style={styles.directionsText}>Kako do tja?</Text>
        </Pressable>

        <Pressable style={styles.bottomFavorite} onPress={toggleSaved} accessibilityLabel="Shrani ponudbo" accessibilityState={{ selected: saved }}>
          <AppIcon name="heart" size={23} color={colors.primary} fill={saved ? colors.primary : 'none'} />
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
    minHeight: 265,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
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

  discountBox: {
    marginTop: spacing.sm, alignItems: 'center', justifyContent: 'center',
    width: 175, height: 130, borderWidth: 2, borderStyle: 'dashed',
    borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.surface,
  },

  heroDiscount: {
    ...typography.screenTitle,
    fontSize: 37,
    color: colors.primary,
    marginTop: spacing.sm,
  },

  content: { padding: spacing.lg, gap: spacing.md },

  badge: {
    alignSelf: 'flex-start', backgroundColor: colors.accent, color: colors.primary,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
    borderRadius: radius.sm, fontSize: 12, fontWeight: '700',
  },

  title: { ...typography.screenTitle, color: colors.text },

  businessCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm,
  },

  businessInfo: { flex: 1 },

  businessName: { ...typography.cardTitle, color: colors.text },

  locationName: { ...typography.caption, color: colors.textSecondary },

  followButton: {
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderRadius: radius.full, borderWidth: 1, borderColor: colors.primary,
  },

  followText: { color: colors.primary, fontWeight: '600' },

  note: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },

  noteText: { ...typography.bodySmall, color: colors.primary },

  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },

  detailRow: {
    flexDirection: 'row', padding: spacing.md, gap: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },

  detailContent: { flex: 1 },

  detailLabel: { ...typography.caption, color: colors.textSecondary },

  detailValue: { ...typography.bodySmall, color: colors.text, fontWeight: '600' },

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

  message: { ...typography.bodySmall, color: colors.primary },

  bottomBar: {
    flexDirection: 'row', padding: spacing.md, backgroundColor: colors.surface,
    borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.sm,
  },

  directionsButton: {
    flex: 1, backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: spacing.md, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center',
  },

  directionsText: { ...typography.button, color: colors.textInverse },

  disabledButton: { backgroundColor: colors.disabled },

  bottomFavorite: {
    width: 46, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: colors.primary, borderRadius: radius.md,
  },
});