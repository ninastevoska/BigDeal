
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


import type { Offer } from '@/models/Offer';
import type { Business } from '@/models/Business';

import { offerRepository } from '@/data/repositories/offerRepository';
import { businessRepository } from '@/data/repositories/businessRepository';
import { categoryRepository } from '@/data/repositories/categoryRepository';

import { OfferCard } from '../../components/OfferCard';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  categoryId: number;
  onBack: () => void;
};

export default function OfferListScreen({ categoryId, onBack }: Props) {

  

  const [offers, setOffers] = useState<Offer[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categoryName, setCategoryName] = useState('Vse ponudbe');
  const [selectedOffer, setSelectedOffer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {

    async function loadOffers() {
      setLoading(true);
      setError(false);
      setSelectedOffer('');

      try {
        

        const categories = await categoryRepository.getAll();
        const data = await offerRepository.getAll({
          categoryId: categoryId,
        });
        const businessData = await businessRepository.getAll();

        setOffers(data);
        setBusinesses(businessData);

        const category = categories.find(item => item.id === categoryId);

        setCategoryName(category ? category.name : 'Vse ponudbe');

      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    loadOffers();

  }, [categoryId]);

  // Ponudbe ločimo glede na vrsto.
  const reservableOffers = offers.filter(
    offer => offer.type === 'RESERVABLE'
  );

  const promotionOffers = offers.filter(
    offer => offer.type === 'PROMOTION'
  );

  // Poiščemo ime ponudnika za posamezno ponudbo.
  function getBusinessName(businessId: number) {
    const business = businesses.find(
      item => item.id === businessId
    );

    return business ? business.name : 'Neznan ponudnik';
  }

  if (loading) {
    return <LoadingState message="Nalaganje ponudb..." fullScreen />;
  }

  if (error) {
    return (
      <EmptyState
        title="Napaka"
        description="Ponudb ni bilo mogoče naložiti."
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>

      <ScrollView contentContainerStyle={styles.content}>

        <Pressable style={styles.backButton} onPress={onBack}>
            <Text style={styles.back}>‹ Nazaj na kategorije</Text>
        </Pressable>

        <Text style={styles.heading}>
          {categoryName}
        </Text>

        <Text style={styles.demoInfo}>
          Demonstracijske ponudbe – datumi veljavnosti morda niso aktualni.
        </Text>

        {offers.length === 0 ? (

          <EmptyState
            title="Ni ponudb"
            description="V tej kategoriji trenutno ni testnih ponudb."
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
                    businessName={getBusinessName(offer.businessId)}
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
                  businessName={getBusinessName(offer.businessId)}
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

  demoInfo: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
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
