import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { shareBigDealOffer } from '@/features/offers/utils/shareOffer';
import { supabase } from '@/data/supabase/client';
import {
  publicCatalogRepository,
  type PromotionDetails,
} from '@/data/repositories/publicCatalogRepository';

import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';
import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';

import { OfferDetailsHeader } from '../../components/OfferDetailsHeader';
import { OfferDetailsLocation } from '../../components/OfferDetailsLocation';
import { OfferTerms } from '../../components/OfferTerms';
import { offerDetailsStyles as styles } from '../../offerDetailsStyles';

import { useRouter } from 'expo-router';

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
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function PromotionDetailsScreen({
  offerId,
  onBack,
}: Props) {

  const router = useRouter();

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

      try {
        const details = await publicCatalogRepository.getById(offerId);

        if (!active) return;

        setOffer(details);

        // Gost lahko vidi ponudbo, priljubljene zahtevajo prijavo.
        if (details) {
          try {
            const {
              data: { user },
            } = await supabase.auth.getUser();

            if (active && user) {
              // Neodvisni poizvedbi izvedemo vzporedno.
              const [favorite, business] = await Promise.all([
                supabase
                  .from('saved_offers')
                  .select('offer_id')
                  .eq('user_id', user.id)
                  .eq('offer_id', details.id)
                  .maybeSingle(),

                supabase
                  .from('favorite_businesses')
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
            // Napaka pri prijavi ne sme preprečiti prikaza ponudbe.
          }
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [offerId]);

  // Shranjevanje in odstranjevanje ponudbe iz priljubljenih.
  async function toggleSaved() {
    if (!offer) return;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setMessage('Za shranjevanje ponudbe se prijavi.');
        return;
      }

      const result = saved
        ? await supabase
          .from('saved_offers')
          .delete()
          .eq('user_id', user.id)
          .eq('offer_id', offer.id)
        : await supabase
          .from('saved_offers')
          .insert({
            user_id: user.id,
            offer_id: offer.id,
          });

      if (result.error) throw result.error;

      setSaved(!saved);

      setMessage(
        saved
          ? 'Ponudba je odstranjena iz shranjenih.'
          : 'Ponudba je shranjena.'
      );
    } catch {
      setMessage('Ponudbe ni bilo mogoče shraniti.');
    }
  }

  // Sledenje ponudniku oziroma prenehanje sledenja.
  async function toggleFollowing() {
    if (!offer) return;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setMessage('Za sledenje trgovini se prijavi.');
        return;
      }

      const result = following
        ? await supabase
          .from('favorite_businesses')
          .delete()
          .eq('user_id', user.id)
          .eq('business_id', offer.businessId)
        : await supabase
          .from('favorite_businesses')
          .insert({
            user_id: user.id,
            business_id: offer.businessId,
          });

      if (result.error) throw result.error;

      setFollowing(!following);

      setMessage(
        following
          ? 'Trgovini ne slediš več.'
          : 'Zdaj slediš trgovini.'
      );
    } catch {
      setMessage('Sledenja trgovini ni bilo mogoče spremeniti.');
    }
  }

  async function shareOffer() {
    if (!offer) return;

    const result = await shareBigDealOffer(offer.title, offer.businessName);

    if (result === 'copied') {
      setMessage('Podatki o ponudbi so kopirani.');
    } else if (result === 'unavailable') {
      setMessage('Deljenje trenutno ni na voljo.');
    }
  }

  const fullAddress = offer
    ? [
      offer.streetAddress,
      offer.postalCode,
      offer.city,
      offer.countryCode,
    ]
      .filter(Boolean)
      .join(', ')
    : '';

  function openDirections() {
  if (!offer || !fullAddress) return;

  setMessage('');

  try {
    router.push({
      pathname: '/route',
      params: {
        offerId: offer.id,
        businessName: offer.businessName,
        address: fullAddress,
        offerKind: 'PROMOTION',
      },
    });
  } catch {
    setMessage(
      'Prikaza poti ni bilo mogoče odpreti.'
    );
  }
}

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable onPress={onBack} style={styles.loadingBack}>
          <Text style={styles.backText}>
            ‹ Nazaj na ponudbe
          </Text>
        </Pressable>

        <LoadingState message="Nalaganje podrobnosti..." />
      </SafeAreaView>
    );
  }

  if (error || !offer) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable onPress={onBack} style={styles.loadingBack}>
          <Text style={styles.backText}>
            ‹ Nazaj na ponudbe
          </Text>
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
        <OfferDetailsHeader
          key={`header-${offer.id}`}
          title={offer.title}
          imageUrls={
            offer.imageUrls?.length
              ? offer.imageUrls
              : [offer.imageUrl]
          }
          saved={saved}
          onBack={onBack}
          onShare={shareOffer}
          onToggleSaved={toggleSaved}
        />

        <View style={styles.titleGroup}>
          <Text style={styles.title}>
            {offer.title}
          </Text>

          <View style={styles.businessRow}>
            <View style={styles.businessInfo}>
              <Text style={styles.businessName}>
                {offer.businessName}
              </Text>

              <Text style={styles.locationName}>
                {offer.locationName}
              </Text>
            </View>

            <Pressable
              style={styles.followButton}
              accessibilityRole="button"
              onPress={toggleFollowing}
            >
              <Text style={styles.followText}>
                {following ? 'Slediš' : 'Sledi'}
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.promotionDiscount}>
          {formatDiscount(offer.discountPercentage)}
        </Text>

        <View style={styles.informationGroup}>
          <View style={styles.infoRow}>
            <AppIcon
              name="calendar-days"
              size={20}
              color={colors.offerPromotion}
            />

            <Text style={styles.infoText}>
              {offer.validUntil
                ? `Do ${formatDate(offer.validUntil)}`
                : 'Veljavnost ni določena'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <AppIcon
              name="circle-check"
              size={20}
              color={colors.offerPromotion}
            />

            <Text style={styles.infoText}>
              Brez rezervacije
            </Text>
          </View>
        </View>

        <View style={styles.actionGroup}>
          <Pressable
            accessibilityRole="button"
            disabled={!fullAddress}
            onPress={openDirections}
            style={({ pressed }) => [
              styles.actionButton,
              styles.promotionButton,
              !fullAddress && styles.disabledButton,
              pressed && styles.pressed,
            ]}
          >
            <AppIcon
              name="navigation"
              size={19}
              color={colors.textInverse}
            />

            <Text style={styles.actionText}>
              Kako do tja?
            </Text>
          </Pressable>

          <Text style={styles.actionCaption}>
            Akcijo izkoristiš v trgovini
          </Text>
        </View>

        <View style={styles.divider} />

        {Boolean(offer.description?.trim()) && (
          <>
            <Text style={styles.description}>
              {offer.description}
            </Text>

            <View style={styles.divider} />
          </>
        )}

        <OfferDetailsLocation
          address={fullAddress}
        />

        <OfferTerms
          key={`terms-${offer.id}`}
          title="Pogoji akcije"
          terms={offer.terms}
        />
      </ScrollView>

      {message !== '' && (
        <Text
          style={styles.message}
          accessibilityLiveRegion="polite"
        >
          {message}
        </Text>
      )}
    </SafeAreaView>
  );
}