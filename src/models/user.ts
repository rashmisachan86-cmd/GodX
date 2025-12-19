import { Model } from 'objection';
import { encryptField, decryptField } from '../db/hooks/field-encryption';

class User extends Model {
  static get tableName() {
    return 'users';
  }

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['username', 'password'],

      properties: {
        id: { type: 'integer' },
        username: { type: 'string', minLength: 1, maxLength: 255 },
        password: { type: 'string', minLength: 1, maxLength: 255 },
        email: { type: 'string', format: 'email' },
        encrypted_field: { type: 'string' },
      },
    };
  }

  $beforeInsert() {
    this.encrypted_field = encryptField(this.encrypted_field);
  }

  $afterGet() {
    this.encrypted_field = decryptField(this.encrypted_field);
  }
}

export default User;