"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const body_parser_1 = __importDefault(require("body-parser"));
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const pool = new pg_1.Pool({
    host: process.env.PGHOST || '127.0.0.1',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE || 'postgres',
    port: Number(process.env.PGPORT || 5432),
    max: 5,
});
const app = (0, express_1.default)();
app.use(body_parser_1.default.json());
// Simple admin auth via ENV token. Replace with real auth.
function requireAdmin(req, res, next) {
    var _a;
    const token = (_a = req.header('Authorization')) === null || _a === void 0 ? void 0 : _a.replace(/^Bearer\s+/i, '');
    if (!token || token !== process.env.ADMIN_TOKEN)
        return res.status(401).json({ error: 'unauthorized' });
    next();
}
app.post('/admin/delete-user', requireAdmin, async (req, res) => {
    const { userId, reason } = req.body;
    if (!userId)
        return res.status(400).json({ error: 'userId required' });
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        // admin_vault.wipe_recipient_messages is idempotent
        await client.query('SELECT admin_vault.wipe_recipient_messages($1)', [String(userId)]);
        await client.query(`INSERT INTO admin_audit (admin_id, action, target, created_at)
       VALUES ($1, $2, $3, now())`, [null, 'manual_delete', JSON.stringify({ userId, reason })]);
        await client.query('COMMIT');
        res.json({ ok: true });
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('admin delete error', err);
        res.status(500).json({ error: 'internal' });
    }
    finally {
        client.release();
    }
});
const port = Number(process.env.ADMIN_API_PORT || 3001);
if (require.main === module) {
    app.listen(port, () => {
        console.log(`Admin API listening on ${port}`);
    });
}
exports.default = app;
