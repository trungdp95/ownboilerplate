import React from 'react';
import { useResetPassword, UseResetPasswordOptions } from '../hooks/useResetPassword';
import ResetPasswordUI from './ui/ResetPasswordUI';

export type ResetPasswordFormProps = UseResetPasswordOptions;

export default function ResetPasswordForm(options: ResetPasswordFormProps) {
  const hook = useResetPassword(options);
  return <ResetPasswordUI {...hook} onSubmit={hook.submit} />;
}
