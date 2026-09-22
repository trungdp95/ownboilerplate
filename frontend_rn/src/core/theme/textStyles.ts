import type { TextStyle } from 'react-native';
import { colors } from './colors';

/** Ported 1:1 from frontend_flutter/lib/core/theme/app_text_styles.dart. */
export const textStyles: Record<string, TextStyle> = {
  headlineLarge: { fontSize: 28, fontWeight: '700', color: colors.textPrimary },
  headlineMedium: { fontSize: 22, fontWeight: '600', color: colors.textPrimary },
  titleLarge: { fontSize: 18, fontWeight: '600', color: colors.textPrimary },
  titleMedium: { fontSize: 16, fontWeight: '500', color: colors.textPrimary },
  bodyLarge: { fontSize: 16, fontWeight: '400', color: colors.textPrimary },
  bodyMedium: { fontSize: 14, fontWeight: '400', color: colors.textPrimary },
  bodySmall: { fontSize: 12, fontWeight: '400', color: colors.textSecondary },
  label: { fontSize: 14, fontWeight: '500', color: colors.textSecondary },
  button: { fontSize: 16, fontWeight: '600', color: colors.white },
  caption: { fontSize: 12, fontWeight: '400', color: colors.textHint },
};
