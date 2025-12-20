"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const connection_1 = __importDefault(require("../db/connection"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const crypto_1 = __importDefault(require("crypto"));
const router = (0, express_1.Router)();
// Signup
router.post('/signup', async (req, res) => {
    const { username, password, email } = req.body;
    if (!username || !password || !email) {
        return res.status(400).json({ error: 'Username, password, and email are required' });
    }
    const client = await connection_1.default.connect();
    try {
        // Check existing
        const existing = await client.query('SELECT id FROM users WHERE username = $1 OR email = $2', [username, email]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'Username or email already exists' });
        }
        // Hash password
        const passwordHash = await bcrypt_1.default.hash(password, 10);
        // Insert user
        // Note: encrypted_field/email/phone are NULL initially as we don't handle encryption here per rules
        const result = await client.query(`INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`, [username, email, Buffer.from(passwordHash)] // Store hash as BYTEA if schema requires it? 
        // Schema says: password_hash BYTEA NOT NULL
        // bcrypt.hash returns string. We buffer it.
        );
        const newUser = result.rows[0];
        res.status(201).json({ user: newUser });
    }
    catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
    finally {
        client.release();
    }
});
// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
    }
    const client = await connection_1.default.connect();
    try {
        const userRes = await client.query('SELECT id, password_hash FROM users WHERE username = $1', [username]);
        if (userRes.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const user = userRes.rows[0];
        // Hash usage: bcrypt.compare needs string. Convert BYTEA back to string?
        // user.password_hash is Buffer. 
        const hashString = user.password_hash.toString();
        const match = await bcrypt_1.default.compare(password, hashString);
        if (!match) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        // Create session
        // Generate random token
        const token = crypto_1.default.randomBytes(32).toString('hex');
        // Hash token for storage
        const tokenHash = crypto_1.default.createHash('sha256').update(token).digest('hex');
        // Expires in 7 days
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        // Schema: user_id is now INTEGER per migration fix
        await client.query(`INSERT INTO sessions (user_id, refresh_token_hash, expires_at)
       VALUES ($1, $2, $3)`, [user.id, tokenHash, expiresAt]);
        res.json({ token }); // Return plain token to user
    }
    catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
    finally {
        client.release();
    }
});
exports.default = router;
