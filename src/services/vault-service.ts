import { Pool } from 'pg';
export type KmsUnwrapper = {
  // takes wrapped bytes and returns plaintext key bytes
  unwrap: (wrappedKey: Buffer) => Promise<Buffer>;
};

/**
 * VaultService
 * - Does NOT store plaintext keys.
 * - Unwraps wrapped keys in memory (via KmsUnwrapper) and immediately uses them
 *   in a DB call to admin_vault.encrypt_bytes / decrypt_bytes.
 */
export class VaultService {
  private pool: Pool;
  private unwrapper?: KmsUnwrapper;

  constructor(pool: Pool, unwrapper?: KmsUnwrapper) {
    this.pool = pool;
    this.unwrapper = unwrapper;
  }

  // Encrypt a binary payload using the per-conversation wrapped key stored in encryption_keys.encrypted_data_key
  async encryptPayloadWithDataKeyId(dataKeyId: string, plaintext: Buffer): Promise<Buffer> {
    const client = await this.pool.connect();
    try {
      const r = await client.query('SELECT encrypted_data_key FROM encryption_keys WHERE id = $1', [dataKeyId]);
      if (r.rowCount === 0) throw new Error('data key not found');
      const wrapped: Buffer = r.rows[0].encrypted_data_key;
      if (!this.unwrapper) throw new Error('KMS unwrapper not configured');
      const dataKey = await this.unwrapper.unwrap(wrapped); // plaintext bytes in memory
      const keyText = dataKey.toString('base64'); // pass textual key to pg function
      const q = await client.query('SELECT admin_vault.encrypt_bytes($1::bytea, $2::text) AS out', [plaintext, keyText]);
      return q.rows[0].out as Buffer;
    } finally {
      client.release();
    }
  }

  // Decrypt a binary payload using the per-conversation wrapped key stored in encryption_keys.encrypted_data_key
  async decryptPayloadWithDataKeyId(dataKeyId: string, cipher: Buffer): Promise<Buffer> {
    const client = await this.pool.connect();
    try {
      const r = await client.query('SELECT encrypted_data_key FROM encryption_keys WHERE id = $1', [dataKeyId]);
      if (r.rowCount === 0) throw new Error('data key not found');
      const wrapped: Buffer = r.rows[0].encrypted_data_key;
      if (!this.unwrapper) throw new Error('KMS unwrapper not configured');
      const dataKey = await this.unwrapper.unwrap(wrapped);
      const keyText = dataKey.toString('base64');
      const q = await client.query('SELECT admin_vault.decrypt_bytes($1::bytea, $2::text) AS out', [cipher, keyText]);
      return q.rows[0].out as Buffer;
    } finally {
      client.release();
    }
  }

  // Helper: produce an "admin copy" of a data key by encrypting the plaintext dataKey with an admin/master key
  // adminMasterKeyPlaintext must be provided by secure KMS unwrap by the caller (kept in memory)
  async adminEncryptDataKey(plainDataKey: Buffer, adminMasterKeyPlaintext: string): Promise<Buffer> {
    const client = await this.pool.connect();
    try {
      const q = await client.query('SELECT admin_vault.encrypt_bytes($1::bytea, $2::text) AS out', [plainDataKey, adminMasterKeyPlaintext]);
      return q.rows[0].out as Buffer;
    } finally {
      client.release();
    }
  }

  // ---------------------------
  // Basic admin secret storage API backed by `admin_keys` table (new migration).
  // storeSecret / retrieveSecret use `key_name` column to identify secrets.
  async storeSecret(keyName: string, value: string): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query(
        `INSERT INTO admin_keys (key_name, secret_value, created_at)
         VALUES ($1, $2, now())
         ON CONFLICT (key_name) DO UPDATE SET secret_value = EXCLUDED.secret_value, created_at = now()`,
        [keyName, value]
      );
    } finally {
      client.release();
    }
  }

  async retrieveSecret(keyName: string): Promise<string | null> {
    const client = await this.pool.connect();
    try {
      const r = await client.query('SELECT secret_value FROM admin_keys WHERE key_name = $1', [keyName]);
      if (r.rowCount === 0) return null;
      return r.rows[0].secret_value;
    } finally {
      client.release();
    }
  }

  async deleteSecret(keyName: string): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('DELETE FROM admin_keys WHERE key_name = $1', [keyName]);
    } finally {
      client.release();
    }
  }

  async listSecrets(): Promise<string[]> {
    const client = await this.pool.connect();
    try {
      const r = await client.query('SELECT key_name FROM admin_keys ORDER BY key_name');
      return r.rows.map((row: any) => row.key_name);
    } finally {
      client.release();
    }
  }
}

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