import { Request, Response, NextFunction } from 'express';
import pool from '../db/connection';
import crypto from 'crypto';

// Extend Express Request to include user
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: number;
                username: string;
            };
        }
    }
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.header('Authorization');
    if (!authHeader) {
        return res.status(401).json({ error: 'Missing Authorization header' });
    }

    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) {
        return res.status(401).json({ error: 'Invalid token format' });
    }

    // Hash the token to find in DB
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const client = await pool.connect();
    try {
        const result = await client.query(
            `SELECT u.id, u.username
       FROM sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.refresh_token_hash = $1
         AND s.expires_at > NOW()`,
            [tokenHash]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid or expired session' });
        }

        req.user = result.rows[0];
        next();
    } catch (err) {
        console.error('Auth Middleware Error:', err);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        client.release();
    }
};
