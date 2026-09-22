import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../../../shared/components/Button';
import FormField from '../../../../shared/components/FormField';
import { colors } from '../../../../core/theme/colors';
import { spacing } from '../../../../core/theme/spacing';

export interface ForgotPasswordUIProps {
  email: string;
  setEmail: (value: string) => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  onSubmit: () => void;
}

export default function ForgotPasswordUI(props: ForgotPasswordUIProps) {
  return (
    <View style={styles.container}>
      <FormField
        label="Email"
        value={props.email}
        onChangeText={props.setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        required
      />

      {props.error && <Text style={styles.errorText}>{props.error}</Text>}
      {props.success && <Text style={styles.successText}>{props.success}</Text>}

      <Button onPress={props.onSubmit} loading={props.loading} fullWidth>
        Gửi mã OTP
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
  },
  successText: {
    color: colors.success,
    fontSize: 13,
  },
});
