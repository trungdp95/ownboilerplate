export interface AuthUser {
  id:          string;
  email?:      string;
  full_name?:  string;
  username?:   string;
  avatar_url?: string;
  role?:       string;
  status?:     string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  role: string;
  username?: string;
  phone?: string;
  province_code?: string;
}

export interface AuthResponse {
  token: string;
  refresh_token: string;
  user: AuthUser;
}

export interface GoogleSignupPayload {
  pending_token: string;
  full_name: string;
  phone: string;
  role: string;
  username?: string;
  province_code?: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  new_password: string;
}
