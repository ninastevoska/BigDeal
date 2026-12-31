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
  type OfferDetails,
} from '@/data/repositories/publicCatalogRepository';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';
import { colors } from '@/theme/colors';
import { AppIcon } from '@/shared/components/AppIcon';
import { OfferDetailsHeader } from '../../components/OfferDetailsHeader';
import { OfferDetailsLocation } from '../../components/OfferDetailsLocation';
import { OfferTerms } from '../../components/OfferTerms';
import { offerDetailsStyles as styles } from '../../offerDetailsStyles';
import { useRouter } from 'expo-router';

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

  const router = useRouter();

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

    const result = await shareBigDealOffer(offer.title, offer.businessName);

    if (result === 'copied') {
      setMessage('Podatki o ponudbi so kopirani.');
    } else if (result === 'unavailable') {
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
          offerKind: 'RESERVABLE',
        },
      });
    } catch {
      setMessage(
        'Prikaza poti ni bilo mogoče odpreti.'
      );
    }
  }

  const saving = offer.originalPrice !== null && offer.discountedPrice !== null
    ? Math.max(0, offer.originalPrice - offer.discountedPrice)
    : null;

  const nextSlot = offer.pickupSlots[0]; //pickup slots je seznam terminov, pridobimo prvi element seznama

  const canReserve =
    (offer.availableQuantity ?? 0) > 0 &&
    offer.discountedPrice !== null &&
    offer.pickupSlots.length > 0;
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
          <Text style={styles.title}>{offer.title}</Text>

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

        <View style={styles.reservationCard}>
          <View style={styles.priceGroup}>
            <View style={styles.priceRow}>
              <Text style={styles.price}>
                {formatPrice(offer.discountedPrice, offer.currency)}
              </Text>

              {saving !== null && saving > 0 && (
                <Text style={styles.oldPrice}>
                  {formatPrice(offer.originalPrice, offer.currency)}
                </Text>
              )}
            </View>

            {saving !== null && saving > 0 && (
              <Text style={styles.savings}>
                Prihraniš {formatPrice(saving, offer.currency)}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.informationGroup}>
          <View style={styles.infoRow}>
            <AppIcon
              name="package"
              size={20}
              color={colors.offerReservable}
            />

            <Text
              style={[
                styles.infoText,
                (offer.availableQuantity ?? 0) > 0 &&
                styles.availableText,
              ]}
            >
              {offer.availableQuantity === null
                ? 'Podatek ni na voljo'
                : offer.availableQuantity === 0
                  ? 'Razprodano'
                  : `Še ${offer.availableQuantity} kosov`}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <AppIcon
              name="clock"
              size={20}
              color={colors.primary}
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>
                Najbližji termin prevzema
              </Text>

              <Text style={styles.infoText}>
                {nextSlot
                  ? `${formatPickupTime(nextSlot.startsAt)} – ${formatPickupTime(nextSlot.endsAt)}`
                  : 'Trenutno ni terminov'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.actionGroup}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Rezerviraj ponudbo"
            disabled={!canReserve}
            onPress={startReservation}
            style={({ pressed }) => [
              styles.actionButton,
              styles.reserveButton,
              !canReserve && styles.disabledButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.actionText}>
              {canReserve
                ? 'Rezerviraj'
                : offer.availableQuantity === 0
                  ? 'Razprodano'
                  : 'Ni na voljo'}
            </Text>
          </Pressable>

          <Text style={styles.actionCaption}>
            Plačilo ob osebnem prevzemu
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
          onDirections={openDirections}
        />

        <OfferTerms
          key={`terms-${offer.id}`}
          title="Pogoji prevzema"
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