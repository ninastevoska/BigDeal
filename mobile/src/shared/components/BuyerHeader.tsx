import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
//komponenta za "zgornji del aplikacije"
export default function BuyerHeader() {
  const router = useRouter();

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.brand}>BigDeal.</Text>
        <Pressable
          style={styles.providerButton}
          onPress={() => router.push('/provider')}
          accessibilityRole="button"
          accessibilityLabel="Odpri ponudnikov del"
        >
          <Text style={styles.providerLabel}>Ponudnik</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background },
  header: {
    minHeight: 55,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brand: { fontSize: 22, fontWeight: '700', color: colors.primary },
  providerButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
  },
  providerLabel: { fontSize: 14, fontWeight: '600', color: colors.primary },
});
