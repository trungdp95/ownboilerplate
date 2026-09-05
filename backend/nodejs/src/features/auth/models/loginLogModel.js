// NOTE: These functions need to be adapted to your database setup
// Replace pool.query with your ORM/database client

export async function recordLogin(userId, req, method = 'password') {
  // const ip = req.ip || req.socket?.remoteAddress || null;
  // const ua = req.headers?.['user-agent']?.slice(0, 255) || null;
  // await pool.query(
  //   'INSERT INTO login_logs (user_id, ip, user_agent, method) VALUES ($1, $2, $3, $4)',
  //   [userId, ip, ua, method]
  // );
  throw new Error('TODO: Implement with your database client');
}

export async function getLoginFrequency(periodDays = 30, limit = 20) {
  // const r = await pool.query(
  //   `SELECT up.full_name, up.avatar_url, ll.user_id,
  //           COUNT(*)::int AS login_count,
  //           MAX(ll.created_at) AS last_login
  //    FROM login_logs ll
  //    JOIN user_profiles up ON up.user_id = ll.user_id
  //    WHERE ll.created_at >= NOW() - ($1 || ' days')::INTERVAL
  //    GROUP BY ll.user_id, up.full_name, up.avatar_url
  //    ORDER BY login_count DESC
  //    LIMIT $2`,
  //   [periodDays, limit]
  // );
  // return r.rows;
  throw new Error('TODO: Implement with your database client');
}

export async function getLoginChart(periodDays = 30) {
  // const r = await pool.query(
  //   `SELECT d::date AS day, COALESCE(v.c, 0) AS count
  //    FROM generate_series(
  //      CURRENT_DATE - $1::int + 1,
  //      CURRENT_DATE,
  //      '1 day'::interval
  //    ) d
  //    LEFT JOIN (
  //      SELECT created_at::date AS day, COUNT(*)::int AS c
  //      FROM login_logs
  //      WHERE created_at >= CURRENT_DATE - $1::int + 1
  //      GROUP BY day
  //    ) v ON v.day = d::date
  //    ORDER BY d`,
  //   [periodDays]
  // );
  // return r.rows;
  throw new Error('TODO: Implement with your database client');
}

export async function getNewUsersChart(periodDays = 30) {
  // const r = await pool.query(
  //   `SELECT d::date AS day, COALESCE(v.c, 0) AS count
  //    FROM generate_series(
  //      CURRENT_DATE - $1::int + 1,
  //      CURRENT_DATE,
  //      '1 day'::interval
  //    ) d
  //    LEFT JOIN (
  //      SELECT u.created_at::date AS day, COUNT(*)::int AS c
  //      FROM users u
  //      WHERE u.created_at >= CURRENT_DATE - $1::int + 1
  //      GROUP BY day
  //    ) v ON v.day = d::date
  //    ORDER BY d`,
  //   [periodDays]
  // );
  // return r.rows;
  throw new Error('TODO: Implement with your database client');
}

export async function getNewUsersStats() {
  // const r = await pool.query(`
  //   SELECT
  //     COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)::int AS today,
  //     COUNT(*) FILTER (WHERE created_at >= date_trunc('week', CURRENT_DATE))::int AS this_week,
  //     COUNT(*) FILTER (WHERE created_at >= date_trunc('month', CURRENT_DATE))::int AS this_month,
  //     COUNT(*)::int AS total
  //   FROM users
  // `);
  // return r.rows[0];
  throw new Error('TODO: Implement with your database client');
}
