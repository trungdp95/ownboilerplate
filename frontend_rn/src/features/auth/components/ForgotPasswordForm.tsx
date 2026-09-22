import React from 'react';
import { useForgotPassword, UseForgotPasswordOptions } from '../hooks/useForgotPassword';
import ForgotPasswordUI from './ui/ForgotPasswordUI';

export type ForgotPasswordFormProps = UseForgotPasswordOptions;

export default function ForgotPasswordForm(options: ForgotPasswordFormProps) {
  const hook = useForgotPassword(options);
  return <ForgotPasswordUI {...hook} onSubmit={hook.submit} />;
}
