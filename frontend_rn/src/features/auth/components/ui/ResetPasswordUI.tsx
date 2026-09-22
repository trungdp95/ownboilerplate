import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../../../shared/components/Button';
import FormField from '../../../../shared/components/FormField';
import OtpInput from '../../../../shared/components/OtpInput';
import { colors } from '../../../../core/theme/colors';
import { spacing } from '../../../../core/theme/spacing';

export interface ResetPasswordUIProps {
  email: string;
  setEmail: (value: string) => void;
  otp: string;
  setOtp: (value: string) => void;
  newPassword: string;
  setNewPassword: (value: string) => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  onSubmit: () => void;
}

export default function ResetPasswordUI(props: ResetPasswordUIProps) {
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

      <Text style={styles.label}>Mã OTP</Text>
      <OtpInput value={props.otp} onChange={props.setOtp} error={!!props.error} />

      <FormField
        label="Mật khẩu mới"
        value={props.newPassword}
        onChangeText={props.setNewPassword}
        secureTextEntry
        required
      />

      {props.error && <Text style={styles.errorText}>{props.error}</Text>}
      {props.success && <Text style={styles.successText}>{props.success}</Text>}

      <Button onPress={props.onSubmit} loading={props.loading} fullWidth>
        Đặt lại mật khẩu
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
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
