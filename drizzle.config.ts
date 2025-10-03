import dotenv from 'dotenv';
import { defineConfig } from 'drizzle-kit';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL is not set. Ensure the database is provisioned.',
  );
}

export default defineConfig({
  out: './migrations',
  schema: './db/schema.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url:
      process.env.ENVIRONMENT !== 'local'
        ? `${process.env.DATABASE_URL}?sslmode=require`
        : process.env.DATABASE_URL,
  },
});
