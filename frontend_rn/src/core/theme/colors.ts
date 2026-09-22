/**
 * Ported 1:1 from frontend_flutter/lib/core/theme/app_colors.dart — same
 * hex values, same naming, so a design change can be applied to both stacks
 * by eye without re-deriving the palette.
 */
export const colors = {
  primary: '#2B7A4B',
  primaryLight: '#4CAF50',
  primaryDark: '#1B5E20',

  accent: '#FF9800',
  accentLight: '#FFB74D',

  background: '#F5F5F5',
  surface: '#FFFFFF',
  error: '#D32F2F',

  textPrimary: '#212121',
  textSecondary: '#757575',
  textHint: '#BDBDBD',

  border: '#E0E0E0',
  divider: '#EEEEEE',

  // Dark theme (deep blue)
  darkBackground: '#1A1D2E',
  darkSurface: '#252839',
  darkTextPrimary: '#F0F0F0',
  darkTextSecondary: '#B0B4C8',
  darkTextHint: '#7B7F92',
  darkBorder: '#4A4D64',
  darkDivider: '#383B50',

  // Dark theme — button/action-card specific (kept separate from
  // darkSurface/darkBorder above on purpose, see Flutter source comment).
  darkBtnPrimaryBg: '#10B981',
  darkBtnPrimaryHover: '#059669',
  darkBtnSecondaryBg: '#1E293B',
  darkBtnSecondaryHover: '#334155',
  darkBtnText: '#F8FAFC',
  darkBtnGhostText: '#9CA3AF',
  darkBtnDestructiveBg: '#7F1D1D',
  darkBtnDestructiveHover: '#991B1B',
  darkBtnDisabledBg: '#1E293B',
  darkBtnDisabledText: '#475569',
  darkActionCardBg: '#111827',
  darkActionCardHoverBg: '#1F2937',
  darkActionCardBorder: '#1F2937',
  darkBtnDisabledBorder: '#334155',
  darkEmeraldMuted: '#065F46',
  darkEmeraldText: '#34D399',

  darkInputPlaceholder: '#64748B',
  darkInputDisabledBg: '#0F172A',
  darkInputErrorBorder: '#EF4444',
  darkInputErrorText: '#FCA5A5',

  darkTableOccupied: '#F59E0B',
  darkTableReserved: '#3B82F6',
  darkTableReservedBorder: '#1D4ED8',

  // Old auth compatibility
  blue: '#2563EB',
  blueHi: '#3B82F6',
  bg2: '#F8FAFC',
  bg3: '#F1F5F9',
  bgBlue: '#EFF6FF',
  danger: '#DC2626',
  success: '#16A34A',
  text0: '#0F172A',
  text3: '#94A3B8',
  border0: '#E2E8F0',
  border1: '#CBD5E1',

  white: '#FFFFFF',
} as const;

export type ColorToken = keyof typeof colors;
