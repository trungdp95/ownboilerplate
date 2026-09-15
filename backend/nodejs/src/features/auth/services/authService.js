import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import {
  findUserByEmail, findUserByUsername, findUserByPhone,
  findRealUserByEmail, findRealUserByUsername, findRealUserByPhone,
  createUserWithVerification,
  findUserForLogin, isEmailVerified, touchUserUpdatedAt,
  findGoogleLoginUser, createGoogleUser,
  createPasswordResetOtp, findValidOtp, updatePassword, markOtpUsed,
  findValidEmailToken, markEmailVerified,
  findUserForResend, replaceVerificationToken,
  fetchCurrentUser,
  saveRefreshToken, findRefreshToken, revokeRefreshToken, revokeAllUserRefreshTokens,
} from '../models/authModel.js';
import { revokeAccessToken } from '../../../core/security/accessTokenRevocation.js';
import { recordLogin } from '../models/loginLogModel.js';
import { JWT_SECRET, JWT_REFRESH_SECRET, JWT_EXPIRES, JWT_REFRESH_EXPIRES, REFRESH_TOKEN_TTL_MS } from '../../../core/config/jwt.js';
import { BadRequestError, UnauthorizedError, ForbiddenError, ConflictError, NotFoundError } from '../../../shared/helpers/errors.js';

// NOTE: Email service needs to be implemented
// import { sendVerificationEmail } from '../../core/services/email.js';
// import { sendOtpEmail } from '../../core/services/mailer.js';

// ── Token helpers ─────────────────────────────────────────────────────────────
function signAccessToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, type: 'access', jti: crypto.randomBytes(16).toString('hex') },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

async function issueRefreshToken(userId) {
  const raw       = crypto.randomBytes(64).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(raw).digest('hex');
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  await saveRefreshToken(userId, tokenHash, expiresAt);
  return raw; // gửi raw về client; DB chỉ lưu hash
}

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export async function register({ full_name, email, password, role, username, phone, province_code }) {
  // Check if email is used by a REAL user
  if (await findRealUserByEmail(email)) throw new ConflictError('Email đã được sử dụng.');
  
  // Check if username is used by a REAL user
  if (username && await findRealUserByUsername(username)) throw new ConflictError('Tên người dùng đã tồn tại.');
  
  // Check if phone is used by a REAL user
  if (phone) {
    const phoneDigits = Number(phone.replace(/\D/g, ''));
    if (await findRealUserByPhone(phoneDigits)) throw new ConflictError('Số điện thoại đã được sử dụng.');
  }

  const password_hash = await bcrypt.hash(password, 12);
  const { user, verifyToken } = await createUserWithVerification({ email, password_hash, role, username, phone, full_name, province_code });
  
  // NOTE: Implement email sending
  // const emailSent = await sendVerificationEmail(email, full_name, verifyToken);
  const emailSent = false;

  return {
    message: 'Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản.',
    user: { ...user, full_name, phone, avatar_url: null },
    email_verification_required: true,
    email_sent: emailSent,
  };
}

export async function login(identifier, password, req) {
  const user = await findUserForLogin(identifier);
  if (!user) throw new UnauthorizedError('Thông tin đăng nhập không đúng.');

  if (!user.password_hash) {
    throw new ForbiddenError('Tài khoản này đăng ký bằng Google. Vui lòng đăng nhập bằng Google.');
  }
  if (!await isEmailVerified(user.id)) {
    const error = new ForbiddenError('Tài khoản chưa được xác nhận. Vui lòng kiểm tra email để xác nhận.');
    error.email_not_verified = true;
    throw error;
  }
  if (!await bcrypt.compare(password, user.password_hash)) {
    throw new UnauthorizedError('Thông tin đăng nhập không đúng.');
  }
  // Kiểm tra status SAU khi đã xác minh mật khẩu và trả lỗi chung giống
  // "sai mật khẩu" — không lộ tài khoản đang bị banned cho kẻ dò password.
  if (user.status !== 'ACTIVE') throw new UnauthorizedError('Thông tin đăng nhập không đúng.');

  await touchUserUpdatedAt(user.id);
  const { password_hash, ...safeUser } = user;
  const accessToken  = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);
  
  // Record login
  recordLogin(user.id, req, 'password').catch(() => {});
  
  return { token: accessToken, refresh_token: refreshToken, user: safeUser };
}

export async function googleAuth(credential) {
  const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
  const { email, name, picture } = ticket.getPayload();
  if (!email) throw new BadRequestError('Không lấy được email từ Google.');

  const user = await findGoogleLoginUser(email, picture);
  if (!user) {
    const pendingToken = jwt.sign({ purpose: 'google_signup', email, name, picture }, JWT_SECRET, { expiresIn: '15m' });
    return { needs_registration: true, pending_token: pendingToken, email, name, picture };
  }
  if (user.status !== 'ACTIVE') throw new ForbiddenError('Tài khoản đã bị vô hiệu hoá.');

  const accessToken  = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);
  return { token: accessToken, refresh_token: refreshToken, user };
}

export async function completeGoogleSignup({ pending_token, full_name, phone, role, username, province_code }) {
  let payload;
  try {
    payload = jwt.verify(pending_token, JWT_SECRET);
  } catch {
    throw new BadRequestError('Yêu cầu đăng ký đã hết hạn, vui lòng đăng nhập lại với Google.');
  }
  if (payload.purpose !== 'google_signup') throw new BadRequestError('Yêu cầu đăng ký không hợp lệ.');

  if (!phone) throw new BadRequestError('Vui lòng nhập số điện thoại.');
  const phoneDigits = Number(phone.replace(/\D/g, ''));
  if (await findRealUserByPhone(phoneDigits)) throw new ConflictError('Số điện thoại đã được sử dụng.');
  if (username && await findRealUserByUsername(username)) throw new ConflictError('Tên người dùng đã tồn tại.');

  const user = await createGoogleUser({
    email: payload.email, full_name, avatar_url: payload.picture, phone, role, username, province_code,
  });

  const accessToken  = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);
  return { token: accessToken, refresh_token: refreshToken, user };
}

/** Authorization code flow: exchange code for id_token, then authenticate. */
export async function googleAuthCode(code, redirectUri) {
  // Exchange code for tokens at Google's token endpoint
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id:     process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri:  redirectUri,
      grant_type:    'authorization_code',
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.id_token) {
    console.error('[googleAuthCode] token exchange failed:', tokenData);
    throw new BadRequestError('Không thể xác thực với Google. Vui lòng thử lại.');
  }

  // Reuse existing verification logic
  return googleAuth(tokenData.id_token);
}

export async function forgotPassword(email) {
  const user = await findUserByEmail(email);
  if (!user) return; // không tiết lộ email có tồn tại hay không
  const otp = String(crypto.randomInt(100000, 999999));
  await createPasswordResetOtp(user.id, otp);
  // NOTE: Implement email sending
  // await sendOtpEmail(email, otp);
}

export async function resetPassword(email, otp, newPassword) {
  const tokenRow = await findValidOtp(email, otp);
  if (!tokenRow) throw new BadRequestError('Mã OTP không đúng hoặc đã hết hạn.');
  const password_hash = await bcrypt.hash(newPassword, 12);
  await updatePassword(tokenRow.user_id, password_hash);
  await markOtpUsed(tokenRow.id);
  return { message: 'Đặt lại mật khẩu thành công.' };
}

export async function verifyEmail(token) {
  const row = await findValidEmailToken(token);
  if (!row) throw new BadRequestError('Token không hợp lệ hoặc đã hết hạn.');
  await markEmailVerified(row.user_id, token);
  return { message: 'Email đã được xác nhận thành công. Bây giờ bạn có thể đăng nhập.' };
}

export async function resendVerification(email) {
  const user = await findUserForResend(email);
  if (!user) return; // không tiết lộ email có tồn tại hay không
  if (user.email_verified) return { alreadyVerified: true };
  const verifyToken = await replaceVerificationToken(user.id);
  // NOTE: Implement email sending
  // await sendVerificationEmail(email, user.full_name || 'Người dùng', verifyToken);
}

export async function getMe(userId) {
  return fetchCurrentUser(userId);
}

export async function refreshAccessToken(rawRefreshToken) {
  const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
  const row = await findRefreshToken(tokenHash);

  if (!row)                          throw new UnauthorizedError('Refresh token không hợp lệ.');
  if (row.revoked_at)                throw new UnauthorizedError('Refresh token đã bị thu hồi.');
  if (new Date(row.expires_at) < new Date()) throw new UnauthorizedError('Refresh token đã hết hạn.');

  // Rotate: thu hồi token cũ, cấp token mới
  await revokeRefreshToken(tokenHash);
  const user = await fetchCurrentUser(row.user_id);
  if (!user || user.status !== 'ACTIVE') throw new ForbiddenError('Tài khoản không hợp lệ.');

  const accessToken     = signAccessToken(user);
  const newRefreshToken = await issueRefreshToken(user.id);
  return { token: accessToken, refresh_token: newRefreshToken };
}

/** Revoke access token ngay lập tức (jti blacklist) — không để token sống sót
 *  tới hết TTL sau khi user đã logout. Token hết hạn/giả → bỏ qua im lặng. */
async function revokeAccessTokenIfPresent(rawAccessToken) {
  if (!rawAccessToken) return;
  try {
    const payload = jwt.verify(rawAccessToken, JWT_SECRET);
    if (payload?.jti) {
      const expiresAt = payload.exp
        ? new Date(payload.exp * 1000)
        : new Date(Date.now() + 15 * 60 * 1000);
      await revokeAccessToken(payload.id ?? null, payload.jti, expiresAt);
    }
  } catch {
    // access token đã hết hạn/không hợp lệ → không cần thu hồi.
  }
}

export async function logoutUser(rawRefreshToken, rawAccessToken) {
  if (rawRefreshToken) {
    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    await revokeRefreshToken(tokenHash);
  }
  await revokeAccessTokenIfPresent(rawAccessToken);
}

/** Đăng xuất khỏi MỌI thiết bị: thu hồi toàn bộ refresh token + access token
 *  đang được dùng. Các access token đã phát hành trước đó hết hạn trong 15 phút. */
export async function logoutAllUser(userId, rawAccessToken) {
  await revokeAllUserRefreshTokens(userId);
  await revokeAccessTokenIfPresent(rawAccessToken);
}
