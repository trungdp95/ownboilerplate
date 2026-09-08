import pool from '../../../core/database/connection.js';

function canonicalPair(firstId, secondId) {
  return Number(firstId) < Number(secondId) ? [firstId, secondId] : [secondId, firstId];
}

export async function findActiveUser(userId) {
  const result = await pool.query(
    `SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL AND status = 'ACTIVE'`,
    [userId]
  );
  return result.rows[0] ?? null;
}

export async function findConversation(firstId, secondId) {
  const [user1Id, user2Id] = canonicalPair(firstId, secondId);
  const result = await pool.query(
    'SELECT id FROM conversations WHERE user1_id = $1 AND user2_id = $2',
    [user1Id, user2Id]
  );
  return result.rows[0] ?? null;
}

export async function getOrCreateConversation(firstId, secondId) {
  const [user1Id, user2Id] = canonicalPair(firstId, secondId);
  const result = await pool.query(
    `INSERT INTO conversations (user1_id, user2_id)
     VALUES ($1, $2)
     ON CONFLICT (user1_id, user2_id) DO UPDATE SET user1_id = EXCLUDED.user1_id
     RETURNING id`,
    [user1Id, user2Id]
  );
  return result.rows[0].id;
}

export async function fetchConversations(userId, limit, offset) {
  const result = await pool.query(
    `SELECT c.id, c.last_message_at, c.created_at,
            other.id AS other_user_id, other.username, other.slug,
            profile.full_name, profile.avatar_url,
            latest.content AS last_message,
            latest.sender_id AS last_sender_id,
            latest.created_at AS last_message_created_at,
            COUNT(unread.id)::integer AS unread_count
     FROM conversations c
     JOIN users other ON other.id = CASE WHEN c.user1_id = $1 THEN c.user2_id ELSE c.user1_id END
     LEFT JOIN user_profiles profile ON profile.user_id = other.id
     LEFT JOIN LATERAL (
       SELECT content, sender_id, created_at FROM messages
       WHERE conversation_id = c.id ORDER BY created_at DESC, id DESC LIMIT 1
     ) latest ON true
     LEFT JOIN messages unread ON unread.conversation_id = c.id
       AND unread.sender_id <> $1 AND unread.read_at IS NULL
     WHERE (c.user1_id = $1 OR c.user2_id = $1) AND other.deleted_at IS NULL
     GROUP BY c.id, other.id, profile.full_name, profile.avatar_url,
              latest.content, latest.sender_id, latest.created_at
     ORDER BY c.last_message_at DESC NULLS LAST, c.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return result.rows;
}

export async function countConversations(userId) {
  const result = await pool.query(
    `SELECT COUNT(*)::integer AS total
     FROM conversations c
     JOIN users other ON other.id = CASE WHEN c.user1_id = $1 THEN c.user2_id ELSE c.user1_id END
     WHERE (c.user1_id = $1 OR c.user2_id = $1) AND other.deleted_at IS NULL`,
    [userId]
  );
  return result.rows[0].total;
}

export async function fetchMessages(conversationId, limit, offset) {
  const result = await pool.query(
    `SELECT id, conversation_id, sender_id, content, read_at, created_at
     FROM messages WHERE conversation_id = $1
     ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`,
    [conversationId, limit, offset]
  );
  return result.rows;
}

export async function countMessages(conversationId) {
  const result = await pool.query(
    'SELECT COUNT(*)::integer AS total FROM messages WHERE conversation_id = $1',
    [conversationId]
  );
  return result.rows[0].total;
}

export async function markMessagesRead(conversationId, readerId) {
  const result = await pool.query(
    `UPDATE messages SET read_at = now()
     WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL
     RETURNING id, sender_id, read_at`,
    [conversationId, readerId]
  );
  return result.rows;
}

export async function createMessage(senderId, receiverId, content) {
  const conversationId = await getOrCreateConversation(senderId, receiverId);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO messages (conversation_id, sender_id, content)
       VALUES ($1, $2, $3)
       RETURNING id, conversation_id, sender_id, content, read_at, created_at`,
      [conversationId, senderId, content]
    );
    await client.query(
      'UPDATE conversations SET last_message_at = now(), updated_at = now() WHERE id = $1',
      [conversationId]
    );
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteOwnedMessages(ids, senderId) {
  const result = await pool.query(
    `DELETE FROM messages WHERE id = ANY($1::uuid[]) AND sender_id = $2
     RETURNING id, conversation_id`,
    [ids, senderId]
  );
  const conversationIds = [...new Set(result.rows.map((row) => row.conversation_id))];
  if (conversationIds.length) {
    await pool.query(
      `UPDATE conversations c SET
         last_message_at = (SELECT MAX(created_at) FROM messages WHERE conversation_id = c.id),
         updated_at = now()
       WHERE c.id = ANY($1::uuid[])`,
      [conversationIds]
    );
  }
  return result.rows;
}
