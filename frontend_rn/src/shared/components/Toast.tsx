import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../core/theme/colors';
import { radius, spacing } from '../../core/theme/spacing';

type Tone = 'success' | 'info' | 'danger';

export interface ToastProps {
  open: boolean;
  message: string;
  tone?: Tone;
  duration?: number;
  onClose: () => void;
}

const toneColors: Record<Tone, string> = {
  success: colors.success,
  info: colors.text0,
  danger: colors.danger,
};

/**
 * No portal needed in RN — mount this once near the root and control it with
 * state, same as the web version's `fixed` overlay.
 */
export default function Toast({ open, message, tone = 'success', duration = 2500, onClose }: ToastProps) {
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [open, duration, onClose]);

  if (!open) return null;

  return (
    <View pointerEvents="none" style={styles.wrapper}>
      <View style={[styles.toast, { backgroundColor: toneColors[tone] }]}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.xl,
    alignItems: 'center',
    zIndex: 300,
  },
  toast: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});
