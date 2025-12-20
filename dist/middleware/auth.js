"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const crypto_1 = __importDefault(require("crypto"));
const requireAuth = async (req, res, next) => {
    const authHeader = req.header('Authorization');
    if (!authHeader) {
        return res.status(401).json({ error: 'Missing Authorization header' });
    }
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) {
        return res.status(401).json({ error: 'Invalid token format' });
    }
    // Hash the token to find in DB
    const tokenHash = crypto_1.default.createHash('sha256').update(token).digest('hex');
    const client = await connection_1.default.connect();
    try {
        const result = await client.query(`SELECT u.id, u.username
       FROM sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.refresh_token_hash = $1
         AND s.expires_at > NOW()`, [tokenHash]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid or expired session' });
        }
        req.user = result.rows[0];
        next();
    }
    catch (err) {
        console.error('Auth Middleware Error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
    finally {
        client.release();
    }
};
exports.requireAuth = requireAuth;
