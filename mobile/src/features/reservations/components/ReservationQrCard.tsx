import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import QRCode from 'react-native-qrcode-svg';

import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  reservationCode: string;
  qrToken: string | null;
  loading: boolean;
  error?: string;
  onRetry: () => void;
  onQrError: () => void;
};

export function ReservationQrCard({
  reservationCode,
  qrToken,
  loading,
  error,
  onRetry,
  onQrError,
}: Props) {
  const { width } = useWindowDimensions();

  const qrSize = Math.min(220, Math.max(100, width - 112));

  return (
    <View style={styles.card}>
      <Text style={styles.title}>
        Tvoja koda za prevzem
      </Text>

      {qrToken ? (
        <View
          style={styles.qrContainer}
          accessible
          accessibilityLabel="QR-koda za prevzem rezervacije"
        >
          <QRCode
            value={qrToken}
            size={qrSize}
            color={colors.text}
            backgroundColor={colors.surface}
            quietZone={12}
            ecl="M"
            onError={onQrError}
          />
        </View>
      ) : (
        <View style={styles.fallback}>
          <Text style={styles.description}>
            {loading
              ? 'Nalaganje QR-kode ...'
              : 'QR-koda trenutno ni na voljo.'}
          </Text>

          {error ? (
            <Text style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          {!loading && (
            <PrimaryButton
              title="Pridobi QR-kodo"
              onPress={onRetry}
              size="compact"
            />
          )}
        </View>
      )}

      <Text style={styles.code}>
        {reservationCode}
      </Text>

      <Text style={styles.description}>
        Ob prevzemu pokaži QR-kodo ali povej
        prevzemno kodo ponudniku.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
    textAlign: 'center',
  },

  qrContainer: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fallback: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },

  code: {
    ...typography.sectionTitle,
    color: colors.primary,
    letterSpacing: 1.2,
    textAlign: 'center',
  },

  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    textAlign: 'center',
  },
});