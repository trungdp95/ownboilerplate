import * as authService from '../services/authService.js';
import { getBearerToken } from '../../../shared/helpers/request.js';

export async function login(req, res, next) {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập thông tin đăng nhập và mật khẩu.' });
  }

  try {
    const data = await authService.login(identifier, password, req);
    return res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  try {
    await authService.logoutUser(req.body?.refresh_token, getBearerToken(req));
  } catch { /* Ignore token expired */ }
  return res.json({ message: 'Đăng xuất thành công.' });
}

export async function logoutAll(req, res) {
  try {
    await authService.logoutAllUser(req.user.id, getBearerToken(req));
  } catch { /* Ignore token expired */ }
  return res.json({ message: 'Đã đăng xuất khỏi tất cả các thiết bị.' });
}

export async function register(req, res, next) {
  try {
    const data = await authService.register(req.body);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function verifyEmail(req, res, next) {
  try {
    const data = await authService.verifyEmail(req.body.token);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function forgotPassword(req, res, next) {
  try {
    await authService.forgotPassword(req.body.email);
    return res.json({ message: 'Nếu email tồn tại, bạn sẽ nhận được mã OTP.' });
  } catch (err) { next(err); }
}

export async function resetPassword(req, res, next) {
  try {
    const data = await authService.resetPassword(req.body.email, req.body.otp, req.body.new_password);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function resendVerification(req, res, next) {
  try {
    const result = await authService.resendVerification(req.body.email);
    return res.json({ message: result.alreadyVerified ? 'Email đã được xác nhận.' : 'Đã gửi lại email xác nhận.' });
  } catch (err) { next(err); }
}

export async function googleAuth(req, res, next) {
  try {
    const data = await authService.googleAuth(req.body.credential);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function completeGoogleSignup(req, res, next) {
  try {
    const data = await authService.completeGoogleSignup(req.body);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function googleAuthCode(req, res, next) {
  try {
    const data = await authService.googleAuthCode(req.body.code, req.body.redirectUri);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function refreshAccessToken(req, res, next) {
  try {
    const data = await authService.refreshAccessToken(req.body.refresh_token);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function getMe(req, res, next) {
  try {
    const user = await authService.getMe(req.user.id);
    if (!user) return res.status(404).json({ error: 'Không tìm thấy người dùng.' });
    return res.json({ user });
  } catch (err) { next(err); }
}
