import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../../core/theme/colors';
import { radius, spacing } from '../../core/theme/spacing';

export interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  prefixText?: string;
  required?: boolean;
}

export default function FormField({
  label,
  error,
  hint,
  leading,
  trailing,
  prefixText,
  required,
  style,
  ...props
}: FormFieldProps) {
  return (
    <View>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
      </Text>
      <View style={[styles.inputRow, error && styles.inputRowError]}>
        {leading}
        {prefixText && <Text style={styles.prefixText}>{prefixText}</Text>}
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.textHint}
          {...props}
        />
        {trailing}
      </View>
      {(error || hint) && <Text style={[styles.footer, error ? styles.errorText : styles.hintText]}>{error || hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  required: {
    color: colors.error,
  },
  inputRow: {
    marginTop: spacing.xs + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm + 4,
  },
  inputRowError: {
    borderColor: colors.error,
  },
  prefixText: {
    color: colors.textHint,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontWeight: '400',
    color: colors.textPrimary,
    fontSize: 14,
  },
  footer: {
    marginTop: spacing.xs / 2,
    fontSize: 12,
  },
  errorText: {
    color: colors.error,
  },
  hintText: {
    color: colors.textHint,
  },
});
