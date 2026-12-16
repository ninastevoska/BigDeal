import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { BuyerCategory, BuyerOffer } from '@/data/repositories/publicCatalogRepository';
import { publicCatalogRepository } from '@/data/repositories/publicCatalogRepository';

import { OfferCard } from '../../components/OfferCard';
import PromotionDetailsScreen from '../PromotionDetails/PromotionDetailsScreen';
import ReservableDetailsScreen from '../ReservableDetails/ReservableDetailsScreen';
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
  onStartReservation?: (offerId: string) => void; // tu se priključi rezervacija
};

type OfferFilter = 'ALL' | 'RESERVABLE' | 'PROMOTION';

export default function OfferListScreen({ category, onBack,onStartReservation }: Props) {
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [search, setSearch] = useState('');
  const [offerType, setOfferType] = useState<OfferFilter>('ALL');
  const [selectedPromotion, setSelectedPromotion] = useState<BuyerOffer | null>(null);
  const [selectedReservable, setSelectedReservable] = useState<BuyerOffer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Ko se spremeni iskanje ali filter, znova pridobimo ponudbe.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    

    // Kratek zamik: Supabase ne kličemo za vsako vtipkano črko.
    const timer = setTimeout(async () => {
      try {
        const type = offerType === 'ALL' ? undefined : offerType;
        const data = await publicCatalogRepository.getOffers(
          category.slug,
          search,
          type
        );
        // ce zahteva ni bila preklicana
        if (!cancelled) setOffers(data);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search.trim() ? 400 : 0); //ob iskanju 400 sicer nic

    // Če uporabnik medtem tipka naprej, starega rezultata ne uporabimo.
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [category.slug, search, offerType]);

  const reservableOffers = offers.filter(offer => offer.type === 'RESERVABLE');
  const promotionOffers = offers.filter(offer => offer.type === 'PROMOTION');

  // Podrobnosti pokažemo znotraj istega zaslona; iskanje in filtri ostanejo ohranjeni.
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
        onBack={() => setSelectedReservable(null)}
        onReserve={onStartReservation}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.back}>‹ Nazaj na kategorije</Text>
        </Pressable>

        <Text style={styles.heading}>{category.name}</Text>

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
            label="Promocijske"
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
            <Text style={styles.count}>Najdenih ponudb: {offers.length}</Text>

            {offerType !== 'PROMOTION' && (
              <>
                <Text style={styles.sectionTitle}>
                  Rezervacijske ponudbe ({reservableOffers.length})
                </Text>

                <ScrollView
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
                      horizontal
                      onPress={() => setSelectedReservable(offer)}
                    />
                  ))}
                </ScrollView>
              </>
            )}

            {offerType !== 'RESERVABLE' && (
              <>
                <Text style={styles.sectionTitle}>
                  Promocijske ponudbe ({promotionOffers.length})
                </Text>

                <View style={styles.grid}>
                  {promotionOffers.map(offer => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      businessName={offer.businessName}
                      onPress={() => setSelectedPromotion(offer)}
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
    // Začasni odmik zaradi naslova Expo Starter iz trenutne predloge.
    marginTop: 60,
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
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
});
