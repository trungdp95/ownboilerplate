import React, { useRef } from 'react';
import { NativeSyntheticEvent, StyleSheet, TextInput, TextInputKeyPressEventData, View } from 'react-native';
import { colors } from '../../core/theme/colors';
import { radius, spacing } from '../../core/theme/spacing';

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: boolean;
}

export default function OtpInput({ value, onChange, length = 6, error }: OtpInputProps) {
  const refs = useRef<(TextInput | null)[]>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');

  function setDigit(index: number, input: string) {
    const digit = input.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    onChange(next.join('').slice(0, length));
    if (digit) refs.current[Math.min(index + 1, length - 1)]?.focus();
  }

  function handleKeyPress(index: number, event: NativeSyntheticEvent<TextInputKeyPressEventData>) {
    if (event.nativeEvent.key === 'Backspace' && !digits[index] && index) {
      refs.current[index - 1]?.focus();
    }
  }

  return (
    <View style={styles.row}>
      {digits.map((digit, index) => (
        <TextInput
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          value={digit}
          keyboardType="number-pad"
          maxLength={1}
          accessibilityLabel={`Digit ${index + 1}`}
          onChangeText={(text) => setDigit(index, text)}
          onKeyPress={(event) => handleKeyPress(index, event)}
          style={[styles.box, error && styles.boxError]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  box: {
    flex: 1,
    height: 44,
    minWidth: 0,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  boxError: {
    borderColor: colors.error,
  },
});
