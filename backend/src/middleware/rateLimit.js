const attempts = new Map();

export function createRateLimiter({ windowMs, max, keyPrefix = "rate" }) {
  return (req, res, next) => {
    const now = Date.now();
    const key = `${keyPrefix}:${req.ip}`;
    for (const [attemptKey, attempt] of attempts) {
      if (attempt.resetAt <= now) attempts.delete(attemptKey);
    }

    const current = attempts.get(key);

    if (!current || current.resetAt <= now) {
      attempts.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    current.count += 1;
    if (current.count > max) {
      res.set("Retry-After", String(Math.ceil((current.resetAt - now) / 1000)));
      return res.status(429).json({ error: "Too many attempts. Try again later." });
    }

    next();
  };
}

export function createPersistentLoginLimiter({ pool, windowMs, max, keyPrefix = "login" }) {
  return async (req, res, next) => {
    const key = `${keyPrefix}:${req.ip}`;
    const now = new Date();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        "SELECT attempts,locked_until,last_attempt_at FROM failed_login_attempts WHERE attempt_key=$1 FOR UPDATE",
        [key]
      );
      const row = result.rows[0];
      if (row?.locked_until && new Date(row.locked_until) > now) {
        const retrySeconds = Math.ceil((new Date(row.locked_until) - now) / 1000);
        await client.query("ROLLBACK");
        res.set("Retry-After", String(retrySeconds));
        return res.status(429).json({ error: "Too many login attempts. Try again later." });
      }
      if (!row || new Date(row.last_attempt_at) < new Date(now.getTime() - windowMs)) {
        await client.query(`
          INSERT INTO failed_login_attempts(attempt_key,attempts,first_attempt_at,last_attempt_at,locked_until,updated_at)
          VALUES ($1,0,NOW(),NOW(),NULL,NOW())
          ON CONFLICT(attempt_key) DO UPDATE SET attempts=0,first_attempt_at=NOW(),last_attempt_at=NOW(),locked_until=NULL,updated_at=NOW()
        `, [key]);
      }
      await client.query("COMMIT");
      next();
    } catch (error) {
      await client.query("ROLLBACK");
      next(error);
    } finally {
      client.release();
    }
  };
}

export async function recordFailedLogin({ pool, req, windowMs, max, keyPrefix = "login" }) {
  const key = `${keyPrefix}:${req.ip}`;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      "SELECT attempts,last_attempt_at FROM failed_login_attempts WHERE attempt_key=$1 FOR UPDATE",
      [key]
    );
    const row = result.rows[0];
    const expired = !row || new Date(row.last_attempt_at) < new Date(Date.now() - windowMs);
    const attempts = expired ? 1 : Number(row.attempts) + 1;
    const lockedUntil = attempts >= max ? new Date(Date.now() + windowMs) : null;
    await client.query(`
      INSERT INTO failed_login_attempts(attempt_key,attempts,first_attempt_at,last_attempt_at,locked_until,updated_at)
      VALUES ($1,$2,NOW(),NOW(),$3,NOW())
      ON CONFLICT(attempt_key) DO UPDATE SET
        attempts=EXCLUDED.attempts,
        first_attempt_at=CASE WHEN $4 THEN NOW() ELSE failed_login_attempts.first_attempt_at END,
        last_attempt_at=NOW(),
        locked_until=EXCLUDED.locked_until,
        updated_at=NOW()
    `, [key, attempts, lockedUntil, expired]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function clearFailedLogin({ pool, req, keyPrefix = "login" }) {
  await pool.query(
    "DELETE FROM failed_login_attempts WHERE attempt_key=$1",
    [`${keyPrefix}:${req.ip}`]
  );
}
