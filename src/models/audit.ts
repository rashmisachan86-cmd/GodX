import { Model } from 'objection';

class Audit extends Model {
  static get tableName() {
    return 'audit_logs';
  }

  static get idColumn() {
    return 'id';
  }

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['action', 'table_name', 'record_id', 'timestamp'],

      properties: {
        id: { type: 'integer' },
        action: { type: 'string' },
        table_name: { type: 'string' },
        record_id: { type: 'integer' },
        timestamp: { type: 'string', format: 'date-time' },
        user_id: { type: 'integer' },
        changes: { type: 'object' },
      },
    };
  }
}

export default Audit;