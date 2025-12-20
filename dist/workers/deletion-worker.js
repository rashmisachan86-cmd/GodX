"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const connection_1 = __importDefault(require("../db/connection"));
async function runCleanup() {
    const client = await connection_1.default.connect();
    console.log('Running Deletion Worker...');
    try {
        // Hard delete messages where:
        // sender_deleted_at is NOT NULL AND older than X days
        // OR recipient_deleted_at is NOT NULL...
        // Requirement: "Periodically scan DB... Permanently wipe soft-deleted messages"
        // I'll wipe if deleted > 30 days ago.
        // Idempotent DELETE
        const result = await client.query(`DELETE FROM messages 
       WHERE (sender_deleted_at < NOW() - INTERVAL '30 days')
          OR (recipient_deleted_at < NOW() - INTERVAL '30 days')`);
        if (result.rowCount && result.rowCount > 0) {
            console.log(`Cleanup: Deleted ${result.rowCount} old messages.`);
        }
    }
    catch (err) {
        console.error('Deletion Worker Error:', err);
    }
    finally {
        client.release();
    }
}
// Run immediately then every hour
if (require.main === module) {
    runCleanup();
    setInterval(runCleanup, 1000 * 60 * 60); // 1 hour
}
exports.default = runCleanup;
