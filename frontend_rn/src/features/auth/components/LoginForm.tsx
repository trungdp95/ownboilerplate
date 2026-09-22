import React from 'react';
import { useLogin, UseLoginOptions } from '../hooks/useLogin';
import LoginFormUI from './ui/LoginFormUI';

export interface LoginFormProps extends UseLoginOptions {
  onForgotPassword?: () => void;
  onRegister?: () => void;
}

export default function LoginForm({ onForgotPassword, onRegister, ...options }: LoginFormProps) {
  const hook = useLogin(options);
  return (
    <LoginFormUI
      {...hook}
      onSubmit={hook.submit}
      onForgotPassword={onForgotPassword}
      onRegister={onRegister}
    />
  );
}
