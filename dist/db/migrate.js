"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const pg_1 = require("pg");
const MIGRATIONS_DIR = path_1.default.resolve(process.cwd(), 'migrations');
function checksum(content) {
    return crypto_1.default.createHash('sha256').update(content, 'utf8').digest('hex');
}
async function ensureMigrationsTable(client) {
    await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}
async function listMigrationFiles() {
    const files = await fs_1.promises.readdir(MIGRATIONS_DIR);
    return files
        .filter(f => f.toLowerCase().endsWith('.sql') && !f.endsWith('.down.sql'))
        .sort((a, b) => a.localeCompare(b));
}
async function getApplied(client) {
    const res = await client.query('SELECT filename, checksum, applied_at FROM schema_migrations ORDER BY filename');
    return res.rows;
}
function extractSnippet(sql, posStr, radius = 200) {
    if (!posStr)
        return sql.slice(0, Math.min(sql.length, 1000));
    const pos = parseInt(posStr, 10);
    if (isNaN(pos))
        return sql.slice(0, Math.min(sql.length, 1000));
    const start = Math.max(0, pos - radius - 1);
    const end = Math.min(sql.length, pos + radius);
    const prefix = start > 0 ? '... ' : '';
    const suffix = end < sql.length ? ' ...' : '';
    // display with line numbers
    const snippet = sql.slice(start, end);
    const before = sql.slice(0, start);
    const lineNum = (before.match(/\n/g) || []).length + 1;
    const numbered = snippet.split('\n').map((l, i) => `${lineNum + i}: ${l}`).join('\n');
    return `${prefix}${numbered}${suffix}`;
}
async function applyMigration(client, filename) {
    const filePath = path_1.default.join(MIGRATIONS_DIR, filename);
    const sql = await fs_1.promises.readFile(filePath, 'utf8');
    const sha = checksum(sql);
    await client.query('BEGIN');
    try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2) ON CONFLICT (filename) DO NOTHING', [filename, sha]);
        await client.query('COMMIT');
        console.log(`Applied: ${filename}`);
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error(`Migration error in ${filename}: ${err.message || err}`);
        // try to include position info and snippet for easier debugging
        const position = err.position || err.position === 0 ? String(err.position) : undefined;
        console.error('Error code:', err.code);
        console.error('SQL snippet around error:\n');
        console.error(extractSnippet(sql, position));
        throw err;
    }
}
async function rollbackMigration(client, filename) {
    const downName = filename.replace(/\.sql$/i, '.down.sql');
    const downPath = path_1.default.join(MIGRATIONS_DIR, downName);
    try {
        const downSql = await fs_1.promises.readFile(downPath, 'utf8');
        await client.query('BEGIN');
        try {
            await client.query(downSql);
            await client.query('DELETE FROM schema_migrations WHERE filename = $1', [filename]);
            await client.query('COMMIT');
            console.log(`Rolled back: ${filename}`);
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
    }
    catch (e) {
        throw new Error(`No companion down file found for ${filename} (${downName}). Create it to support rollback.`);
    }
}
async function run() {
    const cmd = process.argv[2] || 'up';
    const client = new pg_1.Client(); // uses PG* env vars
    await client.connect();
    try {
        await ensureMigrationsTable(client);
        const files = await listMigrationFiles();
        const applied = await getApplied(client);
        const appliedSet = new Set(applied.map(r => r.filename));
        if (cmd === 'status') {
            console.log('Migrations directory:', MIGRATIONS_DIR);
            console.log('All migrations:');
            for (const f of files) {
                const row = applied.find(r => r.filename === f);
                console.log(`  ${f}  ${row ? `APPLIED at ${row.applied_at}` : 'PENDING'}`);
            }
            return;
        }
        if (cmd === 'up') {
            for (const f of files) {
                if (!appliedSet.has(f)) {
                    await applyMigration(client, f);
                }
                else {
                    const sql = await fs_1.promises.readFile(path_1.default.join(MIGRATIONS_DIR, f), 'utf8');
                    const sha = checksum(sql);
                    const row = applied.find(r => r.filename === f);
                    if (row && row.checksum !== sha) {
                        console.warn(`Checksum mismatch for ${f}. DB:${row.checksum} FS:${sha}`);
                    }
                }
            }
            console.log('Migrations complete.');
            return;
        }
        if (cmd === 'down') {
            const last = applied.length ? applied[applied.length - 1].filename : null;
            if (!last) {
                console.log('No applied migrations to rollback.');
                return;
            }
            await rollbackMigration(client, last);
            return;
        }
        console.error('Unknown command. Use: up | down | status');
        process.exit(2);
    }
    finally {
        await client.end();
    }
}
run().catch(err => {
    console.error('Migration error:', err);
    process.exit(1);
});
