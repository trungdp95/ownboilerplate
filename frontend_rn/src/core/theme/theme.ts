import { colors } from './colors';
import { textStyles } from './textStyles';

export type ThemeMode = 'light' | 'dark';

/**
 * Semantic token → hex, picked per mode. Port of the light/dark `ColorScheme` split in
 * `frontend_flutter/lib/core/theme/app_theme.dart` (light/darkTheme getters), flattened
 * into plain objects since RN has no `ThemeData`/`Material3` layer to lean on.
 */
export interface Theme {
  mode: ThemeMode;
  colors: {
    primary: string;
    accent: string;
    background: string;
    surface: string;
    error: string;
    textPrimary: string;
    textSecondary: string;
    textHint: string;
    border: string;
    divider: string;
    inputBg: string;
    inputBorder: string;
    inputFocusBorder: string;
    inputErrorBorder: string;
    inputPlaceholder: string;
  };
  textStyles: typeof textStyles;
}

const lightTheme: Theme = {
  mode: 'light',
  colors: {
    primary: colors.primary,
    accent: colors.accent,
    background: colors.background,
    surface: colors.surface,
    error: colors.error,
    textPrimary: colors.textPrimary,
    textSecondary: colors.textSecondary,
    textHint: colors.textHint,
    border: colors.border,
    divider: colors.divider,
    inputBg: colors.background,
    inputBorder: colors.border,
    inputFocusBorder: colors.primary,
    inputErrorBorder: colors.error,
    inputPlaceholder: colors.textHint,
  },
  textStyles,
};

const darkTextStyles: typeof textStyles = Object.fromEntries(
  Object.entries(textStyles).map(([key, style]) => [
    key,
    { ...style, color: key === 'bodySmall' ? colors.darkTextSecondary : key === 'caption' ? colors.darkTextHint : colors.darkTextPrimary },
  ])
) as typeof textStyles;

const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    primary: colors.primaryLight,
    accent: colors.accentLight,
    background: colors.darkBackground,
    surface: colors.darkSurface,
    error: colors.error,
    textPrimary: colors.darkTextPrimary,
    textSecondary: colors.darkTextSecondary,
    textHint: colors.darkTextHint,
    border: colors.darkBorder,
    divider: colors.darkDivider,
    inputBg: colors.darkBtnSecondaryBg,
    inputBorder: colors.darkBtnSecondaryHover,
    inputFocusBorder: colors.darkBtnPrimaryBg,
    inputErrorBorder: colors.darkInputErrorBorder,
    inputPlaceholder: colors.darkInputPlaceholder,
  },
  textStyles: darkTextStyles,
};

export function buildTheme(mode: ThemeMode): Theme {
  return mode === 'dark' ? darkTheme : lightTheme;
}
