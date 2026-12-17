import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppIcon, type AppIconName } from './AppIcon';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';

type IconButtonVariant = 'surface' | 'primary' | 'ghost';

type Props = {
  icon: AppIconName;
  accessibilityLabel: string;
  onPress: () => void;
  variant?: IconButtonVariant;
  iconSize?: number;
  disabled?: boolean;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'surface',
  iconSize = 22,
  disabled = false,
  selected,
  style,
}: Props) {
  const iconColor = variant === 'primary'
    ? colors.textInverse
    : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected }}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        style,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <AppIcon
        name={icon}
        size={iconSize}
        color={iconColor}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },

  surface: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  primary: {
    backgroundColor: colors.primary,
  },

  ghost: {
    backgroundColor: 'transparent',
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.45,
  },
});
