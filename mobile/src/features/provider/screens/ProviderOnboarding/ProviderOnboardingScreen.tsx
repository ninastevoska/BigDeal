import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { FormMessage } from '@/shared/components/FormMessage';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import RegisterBusinessScreen from '../RegisterBusiness/RegisterBusinessScreen';

type Props = {
  // Podjetje je ustvarjeno: odpremo izbiro podjetja v ponudnikovem delu.
  onCreated: (businessId: string) => void;
  onSkip: () => void;
};

// Po registraciji z izbiro »Želim postati ponudnik« uporabnik takoj
// ustvari podjetje. Ponudnik postane šele, ko ga ustvari; korak lahko
// preskoči in podjetje doda pozneje v profilu.
export default function ProviderOnboardingScreen({ onCreated, onSkip }: Props) {
  const [skipping, setSkipping] = useState(false);
  const [notice, setNotice] = useState('');

  async function clearIntent() {
    try {
      await authRepository.clearBusinessIntent();
    } catch {
      // Če se želja ne izbriše, se korak prikaže ob naslednji prijavi.
      setNotice('Nastavitve ni bilo mogoče shraniti. Korak se lahko prikaže znova.');
    }
  }

  async function skip() {
    if (skipping) return;

    setSkipping(true);
    await clearIntent();
    setSkipping(false);
    onSkip();
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title} accessibilityRole="header">
        Ustvari svoje podjetje
      </Text>
      <Text style={styles.description}>
        Ob registraciji si izbral, da želiš postati ponudnik. Izpolni podatke o podjetju in prvi
        poslovalnici.
      </Text>

      {notice ? <FormMessage type="info" message={notice} /> : null}

      <RegisterBusinessScreen
        onRegistered={async (businessId) => {
          await clearIntent();
          onCreated(businessId);
        }}
      />

      <Pressable
        onPress={skip}
        disabled={skipping}
        accessibilityRole="button"
        style={styles.skip}
      >
        <Text style={styles.skipText}>Preskoči, podjetje dodam pozneje v profilu</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  title: { ...typography.screenTitle, color: colors.text },
  description: { ...typography.bodySmall, color: colors.textSecondary },
  skip: { alignSelf: 'center', paddingVertical: spacing.sm },
  skipText: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
});
