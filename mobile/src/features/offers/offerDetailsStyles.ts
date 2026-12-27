import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

export const offerDetailsStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },

    scrollContent: {
        width: '100%',
        maxWidth: 560,
        alignSelf: 'center',
        padding: spacing.lg,
        paddingBottom: spacing.xxl,
        gap: spacing.lg,
    },

    loadingBack: {
        padding: spacing.lg,
    },

    backText: {
        ...typography.bodySmall,
        color: colors.primary,
    },

    titleGroup: {
        gap: spacing.xs,
    },

    title: {
        ...typography.screenTitle,
        color: colors.text,
    },

    businessRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },

    businessInfo: {
        flex: 1,
    },

    businessName: {
        ...typography.bodySmall,
        fontWeight: '500',
        color: colors.textSecondary,
    },

    locationName: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    followButton: {
        minHeight: 40,
        paddingHorizontal: spacing.sm,
        justifyContent: 'center',
    },

    followText: {
        ...typography.bodySmall,
        fontWeight: '500',
        color: colors.primary,
    },

    priceGroup: {
        gap: spacing.xs,
    },

    priceRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacing.md,
    },

    price: {
        ...typography.screenTitle,
        color: colors.offerReservable,
    },

    oldPrice: {
        ...typography.bodySmall,
        textDecorationLine: 'line-through',
        color: colors.textSecondary,
    },

    savings: {
        ...typography.bodySmall,
        color: colors.offerReservable,
    },

    promotionDiscount: {
        ...typography.screenTitle,
        color: colors.offerPromotion,
    },

    informationGroup: {
        gap: spacing.md,
    },

    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },

    infoContent: {
        flex: 1,
    },

    infoLabel: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    infoText: {
        ...typography.bodySmall,
        color: colors.text,
    },

    availableText: {
        color: colors.offerReservable,
    },

    actionGroup: {
        gap: spacing.xs,
    },

    actionButton: {
        minHeight: 44,
        borderRadius: radius.sm,
        padding: spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: spacing.sm,
    },

    reserveButton: {
        backgroundColor: colors.offerReservableAction,
    },

    promotionButton: {
        backgroundColor: colors.offerPromotionAction,
    },

    actionText: {
        ...typography.body,
        fontWeight: '500',
        color: colors.textInverse,
    },

    actionCaption: {
        ...typography.caption,
        color: colors.textSecondary,
        textAlign: 'center',
    },

    disabledButton: {
        backgroundColor: colors.disabled,
    },

    pressed: {
        opacity: 0.8,
    },

    divider: {
        height: 1,
        backgroundColor: colors.border,
    },

    description: {
        ...typography.body,
        color: colors.text,
    },

    message: {
        ...typography.bodySmall,
        color: colors.primary,
        backgroundColor: colors.surface,
        padding: spacing.md,
    },

    reservationCard: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.lg,
        gap: spacing.lg,
    },
});