import React from 'react';
import { useRegister, UseRegisterOptions } from '../hooks/useRegister';
import RegisterFormUI from './ui/RegisterFormUI';

export type RegisterFormProps = UseRegisterOptions;

export default function RegisterForm(options: RegisterFormProps) {
  const hook = useRegister(options);
  return <RegisterFormUI {...hook} onSubmit={hook.submit} />;
}
