import React from 'react';
import {
  ActivityIndicator,
  GestureResponderEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from 'react-native';
import { colors } from '../../core/theme/colors';
import { radius, spacing } from '../../core/theme/spacing';

type Variant = 'primary' | 'outline' | 'ghost' | 'danger';

export interface ButtonProps extends Omit<TouchableOpacityProps, 'onPress'> {
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
}

const variantStyles: Record<Variant, { bg: string; text: string; border?: string }> = {
  primary: { bg: colors.primary, text: colors.white },
  outline: { bg: colors.surface, text: colors.textSecondary, border: colors.border },
  ghost: { bg: 'transparent', text: colors.primary },
  danger: { bg: colors.danger, text: colors.white },
};

export default function Button({
  variant = 'primary',
  loading,
  fullWidth,
  disabled,
  children,
  style,
  ...props
}: ButtonProps) {
  const { bg, text, border } = variantStyles[variant];
  const isDisabled = disabled || loading;

  const containerStyle: ViewStyle = {
    backgroundColor: bg,
    borderColor: border,
    borderWidth: border ? 1 : 0,
    opacity: isDisabled ? 0.6 : 1,
    alignSelf: fullWidth ? 'stretch' : 'flex-start',
  };

  return (
    <TouchableOpacity
      disabled={isDisabled}
      style={[styles.base, containerStyle, style]}
      {...props}
    >
      {loading && <ActivityIndicator size="small" color={text} style={styles.spinner} />}
      {typeof children === 'string' ? <Text style={[styles.label, { color: text }]}>{children}</Text> : children}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  spinner: {
    marginRight: spacing.xs,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
});
