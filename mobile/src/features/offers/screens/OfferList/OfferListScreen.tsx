
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  BuyerCategory,
  BuyerOffer,
  OfferDetails,
} from '@/data/repositories/publicCatalogRepository';

import { publicCatalogRepository } from '@/data/repositories/publicCatalogRepository';
import type { BuyerReservation } from '@/data/repositories/buyerReservationRepository';

import { OfferCard } from '../../components/OfferCard';
import PromotionDetailsScreen from '../PromotionDetails/PromotionDetailsScreen';
import ReservableDetailsScreen from '../ReservableDetails/ReservableDetailsScreen';

import ReservationScreen from '@/features/reservations/screens/Reservation/ReservationScreen';
import ReservationConfirmationScreen from '@/features/reservations/screens/ReservationConfirmation/ReservationConfirmationScreen';

import { SearchBar } from '@/shared/components/SearchBar';
import { CategoryChip } from '@/shared/components/CategoryChip';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  category: BuyerCategory;
  onBack: () => void;
  onStartReservation?: (offerId: string) => void;
};

type OfferFilter = 'ALL' | 'RESERVABLE' | 'PROMOTION';

type ConfirmedReservation = {
  reservation: BuyerReservation;
  offer: OfferDetails;
};

export default function OfferListScreen({
  category,
  onBack,
  onStartReservation,
}: Props) {
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [search, setSearch] = useState('');
  const [offerType, setOfferType] = useState<OfferFilter>('ALL');
  const [gridWidth, setGridWidth] = useState(0);

  const [selectedPromotion, setSelectedPromotion] =
    useState<BuyerOffer | null>(null);

  const [selectedReservable, setSelectedReservable] =
    useState<BuyerOffer | null>(null);

  const [reservationOfferId, setReservationOfferId] =
    useState<string | null>(null);

  const [confirmedReservation, setConfirmedReservation] =
    useState<ConfirmedReservation | null>(null);

  const [refreshVersion, setRefreshVersion] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Ponudbe znova pridobimo ob spremembi filtrov ali po rezervaciji.
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(false);

    // Kratek zamik prepreči poizvedbo za vsako vtipkano črko.
    const timer = setTimeout(async () => {
      try {
        const type =
          offerType === 'ALL' ? undefined : offerType;

        const data = await publicCatalogRepository.getOffers(
          category.slug,
          search,
          type
        );

        if (!cancelled) setOffers(data);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search.trim() ? 400 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [category.slug, search, offerType, refreshVersion]);

  const reservableOffers = offers.filter(
    offer => offer.type === 'RESERVABLE'
  );

  const promotionOffers = offers.filter(
    offer => offer.type === 'PROMOTION'
  );
  const filteredOffers =
    offerType === 'RESERVABLE'
      ? reservableOffers
      : promotionOffers;

  // Število stolpcev prilagodimo dejanskemu prostoru.
  const columnCount = Math.min(
    4,
    Math.max(
      1,
      Math.floor((gridWidth + spacing.md) / (160 + spacing.md))
    )
  );

  const cardWidth = gridWidth > 0
    ? Math.floor(
      (gridWidth - (columnCount - 1) * spacing.md) / columnCount
    )
    : undefined;

  function handleReservationSuccess(
    reservation: BuyerReservation,
    offer: OfferDetails
  ) {
    setConfirmedReservation({
      reservation,
      offer,
    });

    setReservationOfferId(null);
    setSelectedReservable(null);
  }

  // Po uspešni rezervaciji se ob vrnitvi osveži stanje zaloge.
  function returnToOffers() {
    setConfirmedReservation(null);
    setReservationOfferId(null);
    setSelectedReservable(null);
    setSelectedPromotion(null);
    setRefreshVersion(version => version + 1);
  }

  if (confirmedReservation) {
    return (
      <ReservationConfirmationScreen
        reservation={confirmedReservation.reservation}
        offer={confirmedReservation.offer}
        onBackToOffers={returnToOffers}
      />
    );
  }

  if (reservationOfferId !== null) {
    return (
      <ReservationScreen
        offerId={reservationOfferId}
        onBack={() => setReservationOfferId(null)}
        onSuccess={handleReservationSuccess}
      />
    );
  }

  if (selectedPromotion) {
    return (
      <PromotionDetailsScreen
        offerId={selectedPromotion.id}
        onBack={() => setSelectedPromotion(null)}
      />
    );
  }

  if (selectedReservable) {
    return (
      <ReservableDetailsScreen
        offerId={selectedReservable.id}
        onBack={() => {
          setSelectedReservable(null);
          setRefreshVersion(version => version + 1);
        }}
        onReserve={onStartReservation ?? setReservationOfferId}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          style={styles.backButton}
          onPress={onBack}
        >
          <Text style={styles.back}>
            ‹ Nazaj na kategorije
          </Text>
        </Pressable>

        <Text style={styles.heading}>
          {category.name}
        </Text>

        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={`Išči v kategoriji ${category.name}`}
        />

        <View style={styles.filters}>
          <CategoryChip
            label="Vse"
            selected={offerType === 'ALL'}
            onPress={() => setOfferType('ALL')}
          />

          <CategoryChip
            label="Rezervacijske"
            selected={offerType === 'RESERVABLE'}
            onPress={() => setOfferType('RESERVABLE')}
          />

          <CategoryChip
            label="Akcije"
            selected={offerType === 'PROMOTION'}
            onPress={() => setOfferType('PROMOTION')}
          />
        </View>

        {loading ? (
          <LoadingState message="Iščem ponudbe..." />
        ) : error ? (
          <EmptyState
            title="Napaka pri iskanju"
            description="Ponudb ni bilo mogoče naložiti. Poskusi spremeniti iskanje ali filter."
          />
        ) : offers.length === 0 ? (
          <EmptyState
            title="Ni rezultatov"
            description="Poskusi z drugim iskalnim nizom ali filtrom."
          />
        ) : (
          <View>
            <Text style={styles.count}>
              Najdenih ponudb: {offers.length}
            </Text>

            {offerType === 'ALL' ? (
              <>
                {reservableOffers.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>
                      Rezervacijske ponudbe ({reservableOffers.length})
                    </Text>

                    <ScrollView
                      testID="reservable-carousel"
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.carousel}
                      snapToInterval={220 + spacing.md}
                      decelerationRate="fast"
                    >
                      {reservableOffers.map(offer => (
                        <OfferCard
                          key={offer.id}
                          offer={offer}
                          businessName={offer.businessName}
                          layout="carousel"
                          onPress={() => setSelectedReservable(offer)}
                        />
                      ))}
                    </ScrollView>
                  </>
                )}

                {promotionOffers.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>
                      Akcije ({promotionOffers.length})
                    </Text>

                    <View style={styles.offerList}>
                      {promotionOffers.map(offer => (
                        <OfferCard
                          key={offer.id}
                          offer={offer}
                          businessName={offer.businessName}
                          layout="list"
                          onPress={() => setSelectedPromotion(offer)}
                        />
                      ))}
                    </View>
                  </>
                )}
              </>
            ) : (
              <>
                <Text style={styles.sectionTitle}>
                  {offerType === 'RESERVABLE'
                    ? 'Rezervacijske ponudbe'
                    : 'Akcije'}
                  {' '}({filteredOffers.length})
                </Text>

                <View
                  testID="filtered-offer-grid"
                  style={styles.grid}
                  onLayout={event =>
                    setGridWidth(event.nativeEvent.layout.width)
                  }
                >
                  {filteredOffers.map(offer => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      businessName={offer.businessName}
                      layout="grid"
                      width={cardWidth}
                      onPress={() => {
                        if (offer.type === 'RESERVABLE') {
                          setSelectedReservable(offer);
                        } else {
                          setSelectedPromotion(offer);
                        }
                      }}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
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
  },

  backButton: {
    paddingVertical: 12,
    alignSelf: 'flex-start',
  },

  back: {
    ...typography.bodySmall,
    color: colors.primary,
  },

  heading: {
    ...typography.screenTitle,
    color: colors.text,
    marginBottom: spacing.lg,
  },

  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },

  count: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },

  carousel: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },

  offerList: {
    gap: spacing.md,
  },
});
