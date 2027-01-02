import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { User } from '@supabase/supabase-js';

import { AppIcon } from '@/shared/components/AppIcon';
import { useAuthSession } from '@/shared/hooks/useAuthSession';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

// Začetnice iz podatkov ob registraciji (e-pošta ali Google).
export function getUserInitials(user: User): string {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const read = (key: string) => (typeof meta[key] === 'string' ? (meta[key] as string).trim() : '');

  const first = read('first_name') || read('given_name');
  const last = read('last_name') || read('family_name');
  const full = read('full_name') || read('name');

  let initials = `${first.charAt(0)}${last.charAt(0)}`;

  if (!initials && full) {
    const parts = full.split(/\s+/);
    initials = `${parts[0]?.charAt(0) ?? ''}${parts[1]?.charAt(0) ?? ''}`;
  }

  return (initials || user.email?.charAt(0) || '?').toUpperCase();
}

// Zgornji del kupčevih zaslonov. Gost vidi »Prijavi se«, prijavljen
// uporabnik pa svoje začetnice. Oboje odpre zavihek Profil, kjer so
// prijava, registracija in tudi vstop v ponudnikov del (Moja podjetja).
export default function BuyerHeader() {
  const router = useRouter();
  const { user, loading } = useAuthSession();

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.brand}>BigDeal.</Text>

        {loading ? null : user ? (
          <Pressable
            style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            onPress={() => router.navigate('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Odpri moj profil"
          >
            <Text style={styles.avatarText}>{getUserInitials(user)}</Text>
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [styles.signInButton, pressed && styles.pressed]}
            onPress={() => router.navigate('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Prijavi se"
          >
            <AppIcon name="user-round" size={18} color={colors.primary} />
            <Text style={styles.signInLabel}>Prijavi se</Text>
          </Pressable>
        )}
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
  signInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  signInLabel: { fontSize: 15, fontWeight: '600', color: colors.primary },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  pressed: { opacity: 0.7 },
});
