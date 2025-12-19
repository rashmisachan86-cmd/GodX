import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.PGHOST || '127.0.0.1',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE || 'postgres',
  port: Number(process.env.PGPORT || 5432),
  max: 5
});

// advisory lock helpers (64-bit key can be hashed from uuid as needed)
async function withAdvisoryLock(client: any, lockKey: number, fn: () => Promise<void>) {
  const got = (await client.query('SELECT pg_try_advisory_lock($1) as ok', [lockKey])).rows[0].ok;
  if (!got) return; // another worker holds lock
  try {
    await fn();
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [lockKey]);
  }
}

// convert UUID to bigint-ish lock key (simple hash)
function lockKeyFromUuid(uuid: string) {
  // naive: use lower 32 bits of uuid hash
  const hash = Array.from(uuid).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);
  return hash;
}

async function handleInactivityCutoff(hours = 48) {
  const client = await pool.connect();
  try {
    const q = await client.query(
      `SELECT id FROM users WHERE last_active_at IS NOT NULL AND last_active_at < now() - ($1::interval)`
      , [`${hours} hours`]
    );
    for (const row of q.rows) {
      const userId: string = row.id;
      const lockKey = lockKeyFromUuid(userId);
      await withAdvisoryLock(client, lockKey, async () => {
        // call DB-side wipe function (idempotent)
        await client.query('SELECT admin_vault.wipe_recipient_messages($1::uuid)', [userId]);
        await client.query('SELECT admin_vault.invalidate_user_sessions($1::uuid)', [userId]);

        await client.query(
          `INSERT INTO admin_audit (admin_id, action, target, created_at)
           VALUES (NULL, 'inactivity_wipe', jsonb_build_object('user_id', $1), now())`,
          [userId]
        );
      });
    }
  } finally {
    client.release();
  }
}

async function handleScreenshotTriggeredDeletes() {
  // Example: immediate deletes are triggered elsewhere; this worker can sweep pending screenshot events flagged for delete
  const client = await pool.connect();
  try {
    const pending = await client.query(`SELECT id, session_id, target_user FROM screenshot_events WHERE handled = false AND score > 0.9`);
    for (const ev of pending.rows) {
      const targetUser: string = ev.target_user || ev.session_id; // adapt as needed
      const lockKey = lockKeyFromUuid(targetUser);
      await withAdvisoryLock(client, lockKey, async () => {
        await client.query('SELECT admin_vault.wipe_recipient_messages($1::uuid)', [targetUser]);
        await client.query(`UPDATE screenshot_events SET handled = true WHERE id = $1`, [ev.id]);
        await client.query(
          `INSERT INTO admin_audit (admin_id, action, target, created_at)
           VALUES (NULL, 'screenshot_wipe', jsonb_build_object('event_id', $1, 'target', $2), now())`,
          [ev.id, targetUser]
        );
      });
    }
  } finally {
    client.release();
  }
}

async function mainLoop() {
  try {
    // run cleanup once per minute (example)
    await handleInactivityCutoff(48);
    await handleScreenshotTriggeredDeletes();
  } catch (err) {
    console.error('Deletion worker error', err);
  } finally {
    // if running as a one-shot job, end; if continuous, setTimeout and loop.
    await pool.end();
  }
}

if (require.main === module) {
  mainLoop().catch(err => {
    console.error(err);
    process.exit(1);
  });
}

/*
Usage:
- Add a scheduled task / systemd timer / Kubernetes CronJob to run this worker periodically.
- Ensure environment variables for PG* are set in the worker environment.
- Keep worker instances limited; advisory locks prevent concurrent wipes for same user.
- Adjust audit payloads to include admin IDs when action is initiated by an authenticated admin.
*/