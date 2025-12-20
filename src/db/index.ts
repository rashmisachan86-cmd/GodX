import pool from './connection';
import { Pool } from 'pg';

const dbClient: Pool = pool;

export default dbClient;