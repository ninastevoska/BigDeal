import {
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import type { ProviderPermissions } from '@/data/repositories/providerRepository';
import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import {
  getEnabledTeamPermissions,
  teamPermissions,
  type TeamPermissionKey,
} from '../teamPermissions';

type EditorProps = {
  permissions: ProviderPermissions;
  allowedPermissions: ProviderPermissions;
  onChange: (permissions: ProviderPermissions) => void;
  disabled?: boolean;
};

type SummaryProps = {
  permissions: ProviderPermissions;
};

// Urejanje pooblastil pri povabilu ali obstoječem članu.
export function TeamPermissionsEditor({
  permissions,
  allowedPermissions,
  onChange,
  disabled = false,
}: EditorProps) {
  function changePermission(
    key: TeamPermissionKey,
    value: boolean
  ) {
    if (disabled || !allowedPermissions[key]) {
      return;
    }

    onChange({
      ...permissions,
      [key]: value,
    });
  }

  return (
    <View style={styles.card}>
      {teamPermissions.map((permission, index) => {
        const canGrant = allowedPermissions[permission.key];
        const isDisabled = disabled || !canGrant;

        return (
          <View
            key={permission.key}
            style={[
              styles.permissionRow,
              index > 0 && styles.rowBorder,
            ]}
          >
            <View style={styles.permissionInfo}>
              <Text style={styles.permissionLabel}>
                {permission.label}
              </Text>

              <Text style={styles.description}>
                {permission.description}
              </Text>

              {!canGrant && (
                <Text style={styles.unavailableText}>
                  Tega pooblastila ne moreš dodeliti.
                </Text>
              )}
            </View>

            <Switch
              value={permissions[permission.key]}
              onValueChange={value =>
                changePermission(permission.key, value)
              }
              disabled={isDisabled}
              accessibilityLabel={permission.label}
              trackColor={{
                false: colors.border,
                true: colors.offerReservableAction,
              }}
              thumbColor={colors.textInverse}
            />
          </View>
        );
      })}
    </View>
  );
}

// Prikaz aktivnih pooblastil brez možnosti urejanja.
export function TeamPermissionsSummary({
  permissions,
}: SummaryProps) {
  const enabledPermissions =
    getEnabledTeamPermissions(permissions);

  if (enabledPermissions.length === 0) {
    return (
      <Text style={styles.description}>
        Ni dodeljenih poslovnih pooblastil.
      </Text>
    );
  }

  return (
    <View style={styles.summary}>
      {enabledPermissions.map(permission => (
        <View
          key={permission.key}
          style={styles.summaryRow}
        >
          <AppIcon
            name="check"
            size={17}
            color={colors.offerReservableAction}
          />

          <Text style={styles.summaryLabel}>
            {permission.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },

  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },

  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  permissionInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  permissionLabel: {
    ...typography.cardTitle,
    color: colors.text,
  },

  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  unavailableText: {
    ...typography.caption,
    color: colors.warning,
  },

  summary: {
    gap: spacing.sm,
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  summaryLabel: {
    ...typography.bodySmall,
    color: colors.text,
    flex: 1,
  },
});