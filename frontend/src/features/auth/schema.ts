import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Vui lòng nhập email hoặc số điện thoại.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

export const registerSchema = z.object({
  full_name: z.string().min(1, 'Vui lòng nhập họ tên.'),
  email: z.string().email('Email không hợp lệ.'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự.'),
  role: z.enum(['BUYER', 'BROKER'], { required_error: 'Vui lòng chọn loại tài khoản.' }),
  username: z.string().optional(),
  phone: z.string().optional(),
  province_code: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
  otp: z.string().length(6, 'Mã OTP phải có 6 chữ số.'),
  new_password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự.'),
});

export const googleSignupSchema = z.object({
  pending_token: z.string().min(1, 'Token không hợp lệ.'),
  full_name: z.string().min(1, 'Vui lòng nhập họ tên.'),
  phone: z.string().min(1, 'Vui lòng nhập số điện thoại.'),
  role: z.enum(['BUYER', 'BROKER'], { required_error: 'Vui lòng chọn loại tài khoản.' }),
  username: z.string().optional(),
  province_code: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type GoogleSignupInput = z.infer<typeof googleSignupSchema>;
