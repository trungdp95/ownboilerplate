import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../../../shared/components/Button';
import FormField from '../../../../shared/components/FormField';
import { colors } from '../../../../core/theme/colors';
import { spacing } from '../../../../core/theme/spacing';
import type { RegisterInput } from '../../schema';

export interface RegisterFormUIProps {
  formData: RegisterInput;
  setFormData: (updater: (prev: RegisterInput) => RegisterInput) => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  onSubmit: () => void;
}

export default function RegisterFormUI(props: RegisterFormUIProps) {
  const { formData, setFormData } = props;

  return (
    <View style={styles.container}>
      <FormField
        label="Họ và tên"
        value={formData.full_name}
        onChangeText={(text) => setFormData((prev) => ({ ...prev, full_name: text }))}
        required
      />
      <FormField
        label="Email"
        value={formData.email}
        onChangeText={(text) => setFormData((prev) => ({ ...prev, email: text }))}
        autoCapitalize="none"
        keyboardType="email-address"
        required
      />
      <FormField
        label="Mật khẩu"
        value={formData.password}
        onChangeText={(text) => setFormData((prev) => ({ ...prev, password: text }))}
        secureTextEntry
        required
      />
      <FormField
        label="Số điện thoại"
        value={formData.phone}
        onChangeText={(text) => setFormData((prev) => ({ ...prev, phone: text }))}
        keyboardType="phone-pad"
      />

      {props.error && <Text style={styles.errorText}>{props.error}</Text>}
      {props.success && <Text style={styles.successText}>{props.success}</Text>}

      <Button onPress={props.onSubmit} loading={props.loading} fullWidth>
        Đăng ký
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
