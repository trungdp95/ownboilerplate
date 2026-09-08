import pool from '../../../core/database/connection.js';

export async function resolveUser(identifier) {
  const numericId = /^\d+$/.test(String(identifier));
  const result = await pool.query(
    `SELECT id FROM users
     WHERE ${numericId ? 'id = $1' : 'slug = $1'} AND deleted_at IS NULL`,
    [numericId ? Number(identifier) : identifier]
  );
  return result.rows[0]?.id ?? null;
}

export async function fetchPublicProfile(userId) {
  const result = await pool.query(
    `SELECT u.id, u.username, u.slug, u.created_at,
            p.full_name, p.avatar_url, p.bio, p.is_verified, p.extra
     FROM users u
     JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = $1 AND u.deleted_at IS NULL AND u.status = 'ACTIVE'`,
    [userId]
  );
  return result.rows[0] ?? null;
}

export async function fetchPrivateProfile(userId) {
  const result = await pool.query(
    `SELECT u.id, u.email, u.username, u.slug, u.phone, u.status,
            u.email_verified, u.created_at,
            p.full_name, p.avatar_url, p.bio, p.language, p.extra
     FROM users u
     JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = $1 AND u.deleted_at IS NULL`,
    [userId]
  );
  return result.rows[0] ?? null;
}

export async function updateProfile(userId, fields, phoneUpdate) {
  const allowed = ['full_name', 'bio', 'avatar_url', 'extra'];
  const entries = Object.entries(fields).filter(([key, value]) => allowed.includes(key) && value !== undefined);
  if (!entries.length && !phoneUpdate?.provided) return fetchPrivateProfile(userId);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (phoneUpdate?.provided) {
      await client.query('UPDATE users SET phone = $1, updated_at = now() WHERE id = $2', [phoneUpdate.value, userId]);
    }
    if (entries.length || phoneUpdate?.provided) {
      const profileEntries = phoneUpdate?.provided ? [...entries, ['phone', phoneUpdate.value]] : entries;
      const assignments = profileEntries.map(([key], index) => `${key} = $${index + 1}`);
      const values = profileEntries.map(([, value]) => value);
      values.push(userId);
      await client.query(
        `UPDATE user_profiles SET ${assignments.join(', ')}, updated_at = now()
         WHERE user_id = $${values.length}`,
        values
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  return fetchPrivateProfile(userId);
}

export async function fetchPasswordHash(userId) {
  const result = await pool.query(
    'SELECT password_hash FROM users WHERE id = $1 AND deleted_at IS NULL',
    [userId]
  );
  return result.rows[0]?.password_hash ?? null;
}

export async function changePassword(userId, passwordHash) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2', [passwordHash, userId]);
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL',
      [userId]
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function emailExists(email, excludeUserId) {
  const result = await pool.query(
    'SELECT 1 FROM users WHERE lower(email) = lower($1) AND id <> $2 AND deleted_at IS NULL',
    [email, excludeUserId]
  );
  return result.rowCount > 0;
}

export async function changeEmail(userId, email, token) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE users SET email = $1, email_verified = false,
       email_verified_at = NULL, updated_at = now() WHERE id = $2`,
      [email, userId]
    );
    await client.query('DELETE FROM email_verification_tokens WHERE user_id = $1', [userId]);
    await client.query(
      `INSERT INTO email_verification_tokens (user_id, token, expires_at)
       VALUES ($1, $2, now() + interval '24 hours')`,
      [userId, token]
    );
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL',
      [userId]
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function revokeCurrentAccessToken(userId, jti, expiresAt) {
  if (!jti || !expiresAt) return;
  await pool.query('DELETE FROM revoked_access_tokens WHERE expires_at < now()');
  await pool.query(
    `INSERT INTO revoked_access_tokens (user_id, jti, expires_at)
     VALUES ($1, $2, $3) ON CONFLICT (jti) DO NOTHING`,
    [userId, jti, expiresAt]
  );
}

export async function deactivateAccount(userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE users SET status = 'DEACTIVATED', deleted_at = now(), updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL`,
      [userId]
    );
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL',
      [userId]
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
