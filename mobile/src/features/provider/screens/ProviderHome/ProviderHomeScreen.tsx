import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  type ProviderBusiness,
  providerRepository,
} from "@/data/repositories/providerRepository";
import { AppIcon } from "@/shared/components/AppIcon";
import { colors } from "@/theme/colors";
import { radius } from "@/theme/radius";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import { ProviderActionCard } from "../../components/ProviderActionCard";
import {
  buildProviderActions,
  type ProviderAction,
  type ProviderActionKey,
} from "../../providerActions";
import { getBusinessNotice, getRoleLabel } from "../../providerLabels";

type Props = {
  business: ProviderBusiness;
  firstName: string | null;
  canSwitchBusiness: boolean;
  onSwitchBusiness: () => void;
  onOpenBuyer: () => void;
  onSignOut: () => void;
  onAction?: (key: ProviderActionKey) => boolean | void;
};

export default function ProviderHomeScreen({
  business,
  firstName,
  canSwitchBusiness,
  onSwitchBusiness,
  onOpenBuyer,
  onSignOut,
  onAction,
}: Props) {
  const [todayPickups, setTodayPickups] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const actions = useMemo(() => buildProviderActions(business), [business]);
  const notice = getBusinessNotice(business);
  const canSeePickups = business.permissions.canConfirmPickups ||
    business.permissions.canManageReservations;

  // Število današnjih prevzemov je samo dodatna informacija,
  // zato napaka pri nalaganju ne prepreči prikaza zaslona.
  useEffect(() => {
    let active = true;
    setTodayPickups(null);
    setMessage("");

    if (!canSeePickups) return;

    providerRepository
      .getTodayPickupCount(business.id)
      .then((count) => {
        if (active) setTodayPickups(count);
      })
      .catch(() => {
        if (active) setTodayPickups(null);
      });

    return () => {
      active = false;
    };
  }, [business.id, canSeePickups]);

  function openAction(action: ProviderAction) {
    // Če dejanje še ni implementirano, ohranimo obstoječe obvestilo.
    if (onAction && onAction(action.key) !== false) {
      return;
    }

    setMessage(
      `Zaslon »${action.label}« bo dodan v naslednjem koraku.`,
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>
          {firstName ? `Živjo, ${firstName}!` : "Živjo!"}
        </Text>

        <View style={styles.businessRow}>
          <View style={styles.businessIcon}>
            <AppIcon name="store" color={colors.primary} size={24} />
          </View>
          <Text style={styles.businessName} numberOfLines={1}>
            {business.name}
          </Text>
          <View style={styles.roleChip}>
            <Text style={styles.roleText}>{getRoleLabel(business.role)}</Text>
          </View>
        </View>

        {canSwitchBusiness
          ? (
            <Pressable onPress={onSwitchBusiness} accessibilityRole="button">
              <Text style={styles.link}>Zamenjaj podjetje</Text>
            </Pressable>
          )
          : null}
      </View>

      {notice
        ? (
          <View
            style={[
              styles.notice,
              notice.tone === "error" && styles.noticeError,
            ]}
          >
            <Text
              style={[
                styles.noticeText,
                notice.tone === "error" && styles.noticeErrorText,
              ]}
            >
              {notice.text}
            </Text>
          </View>
        )
        : null}

      {actions.primary.length > 0
        ? (
          <View style={styles.primaryGroup}>
            {actions.primary.map((action) => (
              <ProviderActionCard
                key={action.key}
                label={action.label}
                icon={action.icon}
                variant="primary"
                onPress={() => openAction(action)}
              />
            ))}
          </View>
        )
        : null}

      {actions.secondary.length > 0
        ? (
          <View style={styles.group}>
            {actions.secondary.map((action) => (
              <ProviderActionCard
                key={action.key}
                label={action.label}
                icon={action.icon}
                badge={action.key === "todayPickups" ? todayPickups : null}
                onPress={() => openAction(action)}
              />
            ))}
          </View>
        )
        : null}

      {actions.primary.length === 0 && actions.secondary.length === 0
        ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              Trenutno nimaš dodeljenih poslovnih pooblastil. Za dostop se obrni
              na lastnika podjetja.
            </Text>
          </View>
        )
        : null}

      {message !== "" ? <Text style={styles.message}>{message}</Text> : null}

      <View style={styles.divider} />

      <ProviderActionCard
        label="Odkrij ugodnosti"
        icon="shopping-bag"
        variant="buyer"
        onPress={onOpenBuyer}
      />

      <Pressable
        onPress={onSignOut}
        style={styles.signOut}
        accessibilityRole="button"
      >
        <Text style={styles.signOutText}>Odjava</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  greeting: {
    ...typography.screenTitle,
    color: colors.primary,
  },
  businessRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  businessName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  roleChip: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  roleText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  link: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: "600",
    marginTop: spacing.xs,
  },
  notice: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  noticeError: {
    backgroundColor: "#FBE9E9",
  },
  noticeText: {
    ...typography.bodySmall,
    color: colors.primary,
  },
  noticeErrorText: {
    color: colors.error,
  },
  group: {
    gap: spacing.sm,
  },
  primaryGroup: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  businessIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    ...typography.bodySmall,
    color: colors.primary,
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  signOut: {
    alignSelf: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  signOutText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
