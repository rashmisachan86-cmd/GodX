"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const pg_1 = require("pg");
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)();
const pool = new pg_1.Pool({
    user: process.env.PGUSER || process.env.DB_USER,
    host: process.env.PGHOST || process.env.DB_HOST || '127.0.0.1',
    database: process.env.PGDATABASE || process.env.DB_NAME,
    password: process.env.PGPASSWORD || process.env.DB_PASSWORD,
    port: parseInt(process.env.PGPORT || process.env.DB_PORT || '5432', 10),
});
exports.default = pool;
