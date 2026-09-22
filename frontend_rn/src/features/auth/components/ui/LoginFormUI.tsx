import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Button from '../../../../shared/components/Button';
import FormField from '../../../../shared/components/FormField';
import { colors } from '../../../../core/theme/colors';
import { spacing } from '../../../../core/theme/spacing';

export interface LoginFormUIProps {
  identifier: string;
  setIdentifier: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  showPw: boolean;
  setShowPw: (value: boolean) => void;
  loading: boolean;
  error: string | null;
  fieldError: { identifier?: string; password?: string };
  onSubmit: () => void;
  onForgotPassword?: () => void;
  onRegister?: () => void;
}

export default function LoginFormUI(props: LoginFormUIProps) {
  return (
    <View style={styles.container}>
      <FormField
        label="Email hoặc số điện thoại"
        value={props.identifier}
        onChangeText={props.setIdentifier}
        error={props.fieldError.identifier}
        autoCapitalize="none"
        keyboardType="email-address"
        required
      />
      <FormField
        label="Mật khẩu"
        value={props.password}
        onChangeText={props.setPassword}
        error={props.fieldError.password}
        secureTextEntry={!props.showPw}
        required
      />

      {props.error && <Text style={styles.errorText}>{props.error}</Text>}

      <Button onPress={props.onSubmit} loading={props.loading} fullWidth>
        Đăng nhập
      </Button>

      <View style={styles.linksRow}>
        <Pressable onPress={props.onForgotPassword}>
          <Text style={styles.link}>Quên mật khẩu?</Text>
        </Pressable>
        <Pressable onPress={props.onRegister}>
          <Text style={styles.link}>Đăng ký</Text>
        </Pressable>
      </View>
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
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 13,
  },
});
