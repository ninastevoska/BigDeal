import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

// Skupni slogi obrazcev za prijavo, registracijo in profil.
export const authStyles = StyleSheet.create({
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  rowItem: { flex: 1 },
  title: { ...typography.sectionTitle, color: colors.text },
  description: { ...typography.bodySmall, color: colors.textSecondary },
  link: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
  linkButton: { alignSelf: 'flex-start', paddingVertical: spacing.sm },
});
