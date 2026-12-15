
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


import type { BuyerCategory, BuyerOffer } from '@/data/repositories/publicCatalogRepository';
import { publicCatalogRepository } from '@/data/repositories/publicCatalogRepository';

import { OfferCard } from '../../components/OfferCard';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  category: BuyerCategory;
  onBack: () => void;
};

export default function OfferListScreen({ category, onBack }: Props) {

  

  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [selectedOffer, setSelectedOffer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
// ob spremembi sluga se ponovno poiščejo ponudbe
  useEffect(() => {

    async function loadOffers() {
      setLoading(true);
      setError(false);
      setSelectedOffer('');

      try {
        

        const data = await publicCatalogRepository.getOffers(category.slug);
        setOffers(data);

      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    loadOffers();

  }, [category.slug]);

  // Ponudbe ločimo glede na vrsto.
  const reservableOffers = offers.filter(
    offer => offer.type === 'RESERVABLE'
  );

  const promotionOffers = offers.filter(
    offer => offer.type === 'PROMOTION'
  );

  if (loading) {
    return <LoadingState message="Nalaganje ponudb..." fullScreen />;
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Pressable style={styles.backButton} onPress={onBack}>
            <Text style={styles.back}>‹ Nazaj na kategorije</Text>
          </Pressable>
          <EmptyState
            title="Napaka"
            description="Ponudb ni bilo mogoče naložiti."
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>

      <ScrollView contentContainerStyle={styles.content}>

        <Pressable style={styles.backButton} onPress={onBack}>
            <Text style={styles.back}>‹ Nazaj na kategorije</Text>
        </Pressable>

        <Text style={styles.heading}>
          {category.name}
        </Text>

        {offers.length === 0 ? (

          <EmptyState
            title="Ni ponudb"
            description="V tej kategoriji trenutno ni aktivnih ponudb."
          />

        ) : (

          <View>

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
                    onPress={() => setSelectedOffer(offer.title)}
                    />
                ))}
            </ScrollView>

            <Text style={styles.sectionTitle}>
              Promocijske ponudbe ({promotionOffers.length})
            </Text>

            <View style={styles.grid}>
              {promotionOffers.map(offer => (

                <OfferCard
                  key={offer.id}
                  offer={offer}
                  businessName={offer.businessName}
                  onPress={() => setSelectedOffer(offer.title)}
                />

              ))}
            </View>

            {selectedOffer !== '' && (
              <Text style={styles.info}>
                Izbrana ponudba: {selectedOffer}
                {'\n'}
                Podrobnosti ponudbe dodamo v naslednjem featureju.
              </Text>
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

  back: {
    ...typography.bodySmall,
    color: colors.primary,
    marginBottom: spacing.lg,
  },

  heading: {
    ...typography.screenTitle,
    color: colors.text,
    marginBottom: spacing.md,
  },

  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },

  info: {
    ...typography.bodySmall,
    color: colors.primary,
    marginTop: spacing.xl,
  },
  backButton: {
  marginTop: 60,
  paddingVertical: 12,
  alignSelf: 'flex-start',
    },
carousel: {
  gap: spacing.md,
  paddingBottom: spacing.md,
},
});
