import pool from '../../../core/database/connection.js';

export async function fetchUserLanguage(userId) {
  const result = await pool.query('SELECT language FROM user_profiles WHERE user_id = $1', [userId]);
  return result.rows[0]?.language ?? null;
}

export async function updateUserLanguage(userId, language) {
  const result = await pool.query(
    'UPDATE user_profiles SET language = $1 WHERE user_id = $2 RETURNING language',
    [language, userId]
  );
  return result.rows[0]?.language ?? null;
}
