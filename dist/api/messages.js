"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const connection_1 = __importDefault(require("../db/connection"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply auth middleware to all routes
router.use(auth_1.requireAuth);
// GET /messages
// Returns messages where user is sender or recipient
router.get('/', async (req, res) => {
    const userId = req.user.id; // Guaranteed by requireAuth
    const client = await connection_1.default.connect();
    try {
        const result = await client.query(`SELECT m.*, 
              sender.username as sender_username, 
              recipient.username as recipient_username
       FROM messages m
       JOIN users sender ON m.sender_id = sender.id
       JOIN users recipient ON m.recipient_id = recipient.id
       WHERE (m.sender_id = $1 AND m.sender_deleted_at IS NULL)
          OR (m.recipient_id = $1 AND m.recipient_deleted_at IS NULL)
       ORDER BY m.created_at DESC`, [userId]);
        // Convert buffers to base64 for JSON response
        const messages = result.rows.map(msg => ({
            ...msg,
            encrypted_payload: msg.encrypted_payload.toString('base64'),
            admin_encrypted_copy: msg.admin_encrypted_copy.toString('base64')
        }));
        res.json(messages);
    }
    catch (err) {
        console.error('Get Messages Error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
    finally {
        client.release();
    }
});
// POST /messages
// Sends a message. Automatically creates conversation if needed.
// Body: { recipientId, encryptedPayload (base64 string), dataKeyId }
// Note: encryptedPayload is just what the client sent (pass-through)
router.post('/', async (req, res) => {
    const senderId = req.user.id;
    const { recipientId, encryptedPayload, dataKeyId } = req.body;
    if (!recipientId || !encryptedPayload || !dataKeyId) {
        return res.status(400).json({ error: 'recipientId, encryptedPayload, and dataKeyId are required' });
    }
    // Self-message check (optional, but good practice)
    if (Number(recipientId) === senderId) {
        return res.status(400).json({ error: 'Cannot message yourself' });
    }
    const client = await connection_1.default.connect();
    try {
        await client.query('BEGIN');
        // 1. Check if conversation exists (Assuming 1:1 for now based on simplicity)
        // We look for a conversation where both are members
        let conversationId = null;
        const convResult = await client.query(`SELECT cm1.conversation_id
       FROM conversation_members cm1
       JOIN conversation_members cm2 ON cm1.conversation_id = cm2.conversation_id
       WHERE cm1.user_id = $1 AND cm2.user_id = $2
       LIMIT 1`, [senderId, recipientId]);
        if (convResult.rows.length > 0) {
            conversationId = convResult.rows[0].conversation_id;
        }
        else {
            // Create new conversation
            const newConv = await client.query('INSERT INTO conversations (created_by) VALUES ($1) RETURNING id', [senderId]);
            conversationId = newConv.rows[0].id;
            // Add members
            await client.query('INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)', [conversationId, senderId, recipientId]);
        }
        // 2. Insert Message
        // Treat payload as BYTEA. Input is base64 string -> Buffer.
        const payloadBuffer = Buffer.from(encryptedPayload, 'base64');
        // Admin copy: duplicate payload per constraints
        const adminCopy = payloadBuffer;
        const msgResult = await client.query(`INSERT INTO messages 
       (conversation_id, sender_id, recipient_id, encrypted_payload, admin_encrypted_copy, data_key_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, created_at`, [conversationId, senderId, recipientId, payloadBuffer, adminCopy, dataKeyId]);
        await client.query('COMMIT');
        res.status(201).json({
            messageId: msgResult.rows[0].id,
            conversationId,
            createdAt: msgResult.rows[0].created_at
        });
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('Send Message Error:', err);
        res.status(500).json({ error: 'Internal server error. User might not exist or invalid data.' });
    }
    finally {
        client.release();
    }
});
// DELETE /messages/:id
// Soft delete. Only sender can delete (per requirement: "Only sender can delete their message")
// Actually, usually recipient can also delete (hide) msg. 
// But "Only sender can delete *their* message" implies sender functionality.
// I'll implement soft delete for sender.
router.delete('/:id', async (req, res) => {
    const userId = req.user.id;
    const messageId = req.params.id;
    const client = await connection_1.default.connect();
    try {
        const result = await client.query(`UPDATE messages 
       SET sender_deleted_at = NOW()
       WHERE id = $1 AND sender_id = $2 AND sender_deleted_at IS NULL
       RETURNING id`, [messageId, userId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Message not found or unauthorized' });
        }
        res.json({ ok: true });
    }
    catch (err) {
        console.error('Delete Message Error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
    finally {
        client.release();
    }
});
exports.default = router;
