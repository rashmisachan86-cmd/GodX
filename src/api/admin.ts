import express from 'express';
import bodyParser from 'body-parser';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.PGHOST || '127.0.0.1',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE || 'postgres',
  port: Number(process.env.PGPORT || 5432),
  max: 5,
});

const app = express();
app.use(bodyParser.json());

// Simple admin auth via ENV token. Replace with real auth.
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = req.header('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token || token !== process.env.ADMIN_TOKEN) return res.status(401).json({ error: 'unauthorized' });
  next();
}

app.post('/admin/delete-user', requireAdmin, async (req, res) => {
  const { userId, reason } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // admin_vault.wipe_recipient_messages is idempotent
    await client.query('SELECT admin_vault.wipe_recipient_messages($1)', [String(userId)]);
    await client.query(
      `INSERT INTO admin_audit (admin_id, action, target, created_at)
       VALUES ($1, $2, $3, now())`,
      [null, 'manual_delete', JSON.stringify({ userId, reason })]
    );
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('admin delete error', err);
    res.status(500).json({ error: 'internal' });
  } finally {
    client.release();
  }
});

const port = Number(process.env.ADMIN_API_PORT || 3001);
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Admin API listening on ${port}`);
  });
}

export default app;