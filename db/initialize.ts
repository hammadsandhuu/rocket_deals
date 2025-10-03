import dotenv from 'dotenv';
import pg from 'pg';
import PgBoss from 'pg-boss';

dotenv.config();

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
  ssl:
    process.env.ENVIRONMENT !== 'local'
      ? {
          rejectUnauthorized: true,
          ca: Buffer.from(
            process.env.DATABASE_CRT as string,
            'base64',
          ).toString('utf-8'),
        }
      : undefined,
});

export const pgBoss = new PgBoss({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.ENVIRONMENT !== 'local'
      ? {
          rejectUnauthorized: true,
          ca: Buffer.from(
            process.env.DATABASE_CRT as string,
            'base64',
          ).toString('utf-8'),
        }
      : undefined,
});
