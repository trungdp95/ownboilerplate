import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import pool from '../../../core/database/connection.js';

function generateVerificationToken() {
  return crypto.randomBytes(32).toString('hex');
}

export async function findUserByEmail(email) {
  const r = await pool.query('SELECT id, is_virtual FROM users WHERE email = $1', [email]);
  return r.rows[0] ?? null;
}

export async function findUserByUsername(username) {
  const r = await pool.query('SELECT id, is_virtual FROM users WHERE username = $1', [username]);
  return r.rows[0] ?? null;
}

export async function findUserByPhone(phone) {
  const r = await pool.query('SELECT id, is_virtual FROM users WHERE phone = $1', [phone]);
  return r.rows[0] ?? null;
}

export async function findRealUserByEmail(email) {
  const r = await pool.query('SELECT id FROM users WHERE email = $1 AND is_virtual = false', [email]);
  return r.rows[0] ?? null;
}

export async function findRealUserByPhone(phone) {
  const r = await pool.query('SELECT id FROM users WHERE phone = $1 AND is_virtual = false', [phone]);
  return r.rows[0] ?? null;
}

export async function findRealUserByUsername(username) {
  const r = await pool.query('SELECT id FROM users WHERE username = $1 AND is_virtual = false', [username]);
  return r.rows[0] ?? null;
}

export async function createUserWithVerification({ email, password_hash, role, username, phone, full_name, province_code }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const phoneValue = phone ? Number(String(phone).replace(/\D/g, '')) : null;
    const userResult = await client.query(
      `INSERT INTO users (email, username, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'BUYER'))
       RETURNING id, email, username, phone, role, status, email_verified, created_at`,
      [email, username || null, phoneValue, password_hash, role || null]
    );
    const user = userResult.rows[0];

    await client.query(
      `INSERT INTO user_profiles (user_id, full_name, phone, account_type, province_code)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, full_name, phoneValue, (role || 'buyer').toLowerCase(), province_code || null]
    );

    const verifyToken = generateVerificationToken();
    await client.query(
      `INSERT INTO email_verification_tokens (user_id, token, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '24 hours')`,
      [user.id, verifyToken]
    );

    await client.query('COMMIT');
    return { user, verifyToken };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function findUserForLogin(identifier) {
  const BASE = `SELECT u.id, u.email, u.role, u.username, u.status, u.password_hash,
                       p.full_name, p.phone, p.avatar_url
                FROM users u
                LEFT JOIN user_profiles p ON p.user_id = u.id
                WHERE u.deleted_at IS NULL AND `;
  let sql, param;
  const digits = identifier.replace(/\D/g, '');
  if (identifier.includes('@')) {
    sql = BASE + 'u.email = $1'; param = identifier;
  } else if (digits.length >= 9 && digits === identifier.replace(/[\s\-\.]/g, '')) {
    sql = BASE + 'u.phone = $1'; param = Number(digits);
  } else {
    sql = BASE + 'u.username = $1'; param = identifier;
  }
  const result = await pool.query(sql, [param]);
  return result.rows[0] ?? null;
}

export async function isEmailVerified(userId) {
  const r = await pool.query('SELECT email_verified FROM users WHERE id = $1', [userId]);
  return r.rows[0]?.email_verified ?? false;
}

export async function touchUserUpdatedAt(userId) {
  await pool.query('UPDATE users SET updated_at = NOW() WHERE id = $1', [userId]);
}

export async function findGoogleLoginUser(email, picture) {
  const r = await pool.query(
    `SELECT u.id, u.email, u.role, u.username, u.status, p.full_name, p.phone, p.avatar_url
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.email = $1 AND u.deleted_at IS NULL`,
    [email]
  );
  return r.rows[0] ?? null;
}

export async function createGoogleUser({ email, full_name, avatar_url, phone, role, username, province_code }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const phoneValue = phone ? Number(String(phone).replace(/\D/g, '')) : null;
    const userResult = await client.query(
      `INSERT INTO users (email, username, phone, role, email_verified, email_verified_at)
       VALUES ($1, $2, $3, COALESCE($4, 'BUYER'), true, NOW())
       RETURNING id, email, username, phone, role, status`,
      [email, username || null, phoneValue, role || null]
    );
    const user = userResult.rows[0];
    await client.query(
      `INSERT INTO user_profiles (user_id, full_name, phone, avatar_url, account_type, province_code)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, full_name, phoneValue, avatar_url || null, (role || 'buyer').toLowerCase(), province_code || null]
    );
    await client.query('COMMIT');
    return user;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function createPasswordResetOtp(userId, otp) {
  await pool.query('DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL', [userId]);
  await pool.query(
    `INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '15 minutes')`,
    [userId, otp]
  );
}

export async function findValidOtp(email, otp) {
  const result = await pool.query(
    `SELECT prt.id, prt.user_id
     FROM password_reset_tokens prt
     JOIN users u ON u.id = prt.user_id
     WHERE u.email = $1 AND prt.token = $2 AND prt.used_at IS NULL AND prt.expires_at > NOW()`,
    [email, otp]
  );
  return result.rows[0] ?? null;
}

export async function updatePassword(userId, newPasswordHash) {
  await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newPasswordHash, userId]);
}

export async function markOtpUsed(tokenId) {
  await pool.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [tokenId]);
}

export async function findValidEmailToken(token) {
  const result = await pool.query(
    `SELECT user_id FROM email_verification_tokens WHERE token = $1 AND expires_at > NOW()`,
    [token]
  );
  return result.rows[0] ?? null;
}

export async function markEmailVerified(userId, token) {
  await pool.query(`UPDATE users SET email_verified = true, email_verified_at = NOW() WHERE id = $1`, [userId]);
  await pool.query(`DELETE FROM email_verification_tokens WHERE token = $1`, [token]);
}

export async function findUserForResend(email) {
  const result = await pool.query(
    'SELECT u.id, u.email_verified, p.full_name FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.email = $1 AND u.deleted_at IS NULL',
    [email]
  );
  return result.rows[0] ?? null;
}

export async function replaceVerificationToken(userId) {
  await pool.query('DELETE FROM email_verification_tokens WHERE user_id = $1', [userId]);
  const token = generateVerificationToken();
  await pool.query(
    `INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '24 hours')`,
    [userId, token]
  );
  return token;
}

export async function fetchCurrentUser(userId) {
  const result = await pool.query(
    `SELECT u.id, u.email, u.role, u.username, u.status, u.email_verified, u.created_at,
            p.full_name, p.phone, p.avatar_url, p.bio, p.reputation_score, p.is_verified
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = $1 AND u.deleted_at IS NULL`,
    [userId]
  );
  return result.rows[0] ?? null;
}

// ── Refresh tokens ────────────────────────────────────────────────────────────
export async function saveRefreshToken(userId, tokenHash, expiresAt) {
  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );
}

export async function findRefreshToken(tokenHash) {
  const r = await pool.query(
    `SELECT id, user_id, expires_at, revoked_at
     FROM refresh_tokens
     WHERE token_hash = $1`,
    [tokenHash]
  );
  return r.rows[0] ?? null;
}

export async function revokeRefreshToken(tokenHash) {
  await pool.query(
    `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`,
    [tokenHash]
  );
}

export async function revokeAllUserRefreshTokens(userId) {
  await pool.query(
    `UPDATE refresh_tokens SET revoked_at = NOW()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId]
  );
}
