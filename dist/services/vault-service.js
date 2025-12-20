"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VaultService = void 0;
/**
 * VaultService
 * - Does NOT store plaintext keys.
 * - Unwraps wrapped keys in memory (via KmsUnwrapper) and immediately uses them
 *   in a DB call to admin_vault.encrypt_bytes / decrypt_bytes.
 */
class VaultService {
    constructor(pool, unwrapper) {
        this.pool = pool;
        this.unwrapper = unwrapper;
    }
    // Encrypt a binary payload using the per-conversation wrapped key stored in encryption_keys.encrypted_data_key
    async encryptPayloadWithDataKeyId(dataKeyId, plaintext) {
        const client = await this.pool.connect();
        try {
            const r = await client.query('SELECT encrypted_data_key FROM encryption_keys WHERE id = $1', [dataKeyId]);
            if (r.rowCount === 0)
                throw new Error('data key not found');
            const wrapped = r.rows[0].encrypted_data_key;
            if (!this.unwrapper)
                throw new Error('KMS unwrapper not configured');
            const dataKey = await this.unwrapper.unwrap(wrapped); // plaintext bytes in memory
            const keyText = dataKey.toString('base64'); // pass textual key to pg function
            const q = await client.query('SELECT admin_vault.encrypt_bytes($1::bytea, $2::text) AS out', [plaintext, keyText]);
            return q.rows[0].out;
        }
        finally {
            client.release();
        }
    }
    // Decrypt a binary payload using the per-conversation wrapped key stored in encryption_keys.encrypted_data_key
    async decryptPayloadWithDataKeyId(dataKeyId, cipher) {
        const client = await this.pool.connect();
        try {
            const r = await client.query('SELECT encrypted_data_key FROM encryption_keys WHERE id = $1', [dataKeyId]);
            if (r.rowCount === 0)
                throw new Error('data key not found');
            const wrapped = r.rows[0].encrypted_data_key;
            if (!this.unwrapper)
                throw new Error('KMS unwrapper not configured');
            const dataKey = await this.unwrapper.unwrap(wrapped);
            const keyText = dataKey.toString('base64');
            const q = await client.query('SELECT admin_vault.decrypt_bytes($1::bytea, $2::text) AS out', [cipher, keyText]);
            return q.rows[0].out;
        }
        finally {
            client.release();
        }
    }
    // Helper: produce an "admin copy" of a data key by encrypting the plaintext dataKey with an admin/master key
    // adminMasterKeyPlaintext must be provided by secure KMS unwrap by the caller (kept in memory)
    async adminEncryptDataKey(plainDataKey, adminMasterKeyPlaintext) {
        const client = await this.pool.connect();
        try {
            const q = await client.query('SELECT admin_vault.encrypt_bytes($1::bytea, $2::text) AS out', [plainDataKey, adminMasterKeyPlaintext]);
            return q.rows[0].out;
        }
        finally {
            client.release();
        }
    }
    // ---------------------------
    // Basic admin secret storage API backed by `admin_keys` table (new migration).
    // storeSecret / retrieveSecret use `key_name` column to identify secrets.
    async storeSecret(keyName, value) {
        const client = await this.pool.connect();
        try {
            await client.query(`INSERT INTO admin_keys (key_name, secret_value, created_at)
         VALUES ($1, $2, now())
         ON CONFLICT (key_name) DO UPDATE SET secret_value = EXCLUDED.secret_value, created_at = now()`, [keyName, value]);
        }
        finally {
            client.release();
        }
    }
    async retrieveSecret(keyName) {
        const client = await this.pool.connect();
        try {
            const r = await client.query('SELECT secret_value FROM admin_keys WHERE key_name = $1', [keyName]);
            if (r.rowCount === 0)
                return null;
            return r.rows[0].secret_value;
        }
        finally {
            client.release();
        }
    }
    async deleteSecret(keyName) {
        const client = await this.pool.connect();
        try {
            await client.query('DELETE FROM admin_keys WHERE key_name = $1', [keyName]);
        }
        finally {
            client.release();
        }
    }
    async listSecrets() {
        const client = await this.pool.connect();
        try {
            const r = await client.query('SELECT key_name FROM admin_keys ORDER BY key_name');
            return r.rows.map((row) => row.key_name);
        }
        finally {
            client.release();
        }
    }
}
exports.VaultService = VaultService;
// Example KMS unwrapper implementation for AWS KMS (optional):
// - Install: npm install @aws-sdk/client-kms
// - The unwrap implementation should call KMS Decrypt and return Plaintext as Buffer.
//
// import { KMSClient, DecryptCommand } from '@aws-sdk/client-kms';
//
// export function makeAwsKmsUnwrapper(kmsClient: KMSClient) : KmsUnwrapper {
//   return {
//     unwrap: async (wrappedKey: Buffer) => {
//       const cmd = new DecryptCommand({ CiphertextBlob: wrappedKey });
//       const out = await kmsClient.send(cmd);
//       if (!out.Plaintext) throw new Error('KMS decrypt returned empty plaintext');
//       return Buffer.from(out.Plaintext);
//     }
//   };
// }
