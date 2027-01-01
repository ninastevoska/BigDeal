import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { PrimaryButton } from "./PrimaryButton";

type EmptyStateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState(
  { title, description, actionLabel, onAction }: EmptyStateProps,
) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {description
        ? <Text style={styles.description}>{description}</Text>
        : null}
      {actionLabel && onAction
        ? (
          <PrimaryButton
            title={actionLabel}
            onPress={onAction}
            size="compact"
            style={styles.action}
          />
        )
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  title: {
    ...typography.sectionTitle,
    color: colors.text,
    textAlign: "center",
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: "center",
  },
  action: {
    alignSelf: "center",
  },
});
