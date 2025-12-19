import { createConnection } from './connection';
import { Client } from 'pg';

const dbClient: Client = createConnection();

export default dbClient;