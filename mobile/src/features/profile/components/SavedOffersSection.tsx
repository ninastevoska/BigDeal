import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { savedOffersRepository, type SavedOffer } from '@/data/repositories/savedOffersRepository';
import { OfferCard } from '@/features/offers/components/OfferCard';
import { FormMessage } from '@/shared/components/FormMessage';
import { LoadingState } from '@/shared/components/LoadingState';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { ProfileSection } from './ProfileSection';

type Props = {
  onOpenOffer: (offer: { id: string; type: SavedOffer['type'] }) => void;
};

// Shranjene (priljubljene) ponudbe v profilu. Aktualne odpremo s klikom,
// potekle so v ločenem razdelku, dokler jih uporabnik ne odstrani.
// Seznam osvežimo vsakič, ko se uporabnik vrne na zavihek Profil.
export function SavedOffersSection({ onOpenOffer }: Props) {
  const [offers, setOffers] = useState<SavedOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const loadedOnce = useRef(false);

  const load = useCallback(() => {
    let active = true;

    if (!loadedOnce.current) setLoading(true);

    savedOffersRepository
      .getSavedOffers()
      .then((nextOffers) => {
        if (!active) return;

        setOffers(nextOffers);
        setError('');
      })
      .catch(() => {
        if (active) setError('Shranjenih ponudb ni bilo mogoče naložiti.');
      })
      .finally(() => {
        if (!active) return;

        loadedOnce.current = true;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(load);

  async function remove(offer: SavedOffer) {
    if (removing) return;

    setRemoving(offer.id);
    setError('');

    try {
      await savedOffersRepository.toggle(offer.id, true);
      setOffers((current) => current.filter((item) => item.id !== offer.id));
    } catch {
      setError('Ponudbe ni bilo mogoče odstraniti. Poskusi znova.');
    } finally {
      setRemoving(null);
    }
  }

  const available = offers.filter((offer) => offer.isAvailable);
  const unavailable = offers.filter((offer) => !offer.isAvailable);

  return (
    <ProfileSection
      title="Shranjene ponudbe"
      description="Shranjena ponudba ni rezervacija in ne zagotavlja zaloge."
    >
      {loading ? <LoadingState message="Nalaganje shranjenih ponudb ..." /> : null}

      {error ? <FormMessage type="error" message={error} /> : null}

      {!loading && offers.length === 0 && !error ? (
        <Text style={styles.empty}>
          Še nimaš shranjenih ponudb. Ponudbo shraniš s srčkom na seznamu ponudb ali pri
          podrobnostih ponudbe.
        </Text>
      ) : null}

      {available.length > 0 ? (
        <View style={styles.list}>
          {available.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              businessName={offer.businessName}
              layout="list"
              isFavorite
              favoriteDisabled={removing === offer.id}
              onToggleFavorite={() => remove(offer)}
              onPress={() => onOpenOffer({ id: offer.id, type: offer.type })}
            />
          ))}
        </View>
      ) : null}

      {unavailable.length > 0 ? (
        <View style={styles.list}>
          <Text style={styles.subtitle} accessibilityRole="header">
            Ni več na voljo
          </Text>

          {unavailable.map((offer) => (
            <View key={offer.id} style={styles.expiredRow}>
              <View style={styles.expiredText}>
                <Text style={styles.expiredTitle}>{offer.title}</Text>
                <Text style={styles.expiredMeta}>
                  {offer.businessName}
                  {offer.city ? `, ${offer.city}` : ''}
                </Text>
              </View>

              <Pressable
                onPress={() => remove(offer)}
                disabled={removing === offer.id}
                accessibilityRole="button"
                accessibilityLabel={`Odstrani ${offer.title} iz shranjenih`}
                style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
              >
                <Text style={styles.removeText}>Odstrani</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  empty: { ...typography.bodySmall, color: colors.textSecondary },
  subtitle: { ...typography.bodySmall, color: colors.textSecondary, fontWeight: '700' },
  expiredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
  },
  expiredText: { flex: 1, gap: 2 },
  expiredTitle: { ...typography.body, color: colors.textSecondary },
  expiredMeta: { ...typography.caption, color: colors.textSecondary },
  removeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.7 },
  removeText: { ...typography.bodySmall, color: colors.error, fontWeight: '600' },
});
