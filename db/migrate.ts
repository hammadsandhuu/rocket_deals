import fs from 'fs';
import path from 'path';
import { pool } from '@db/initialize';

const main = async () => {
  try {
    console.log('Running migrations...');

    const migrationsFolder = path.join(__dirname, '..', 'migrations');
    const files = fs
      .readdirSync(migrationsFolder)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const migration = fs.readFileSync(
        path.join(migrationsFolder, file),
        'utf8',
      );
      await pool.query(migration);
      console.log(`Executed migration: ${file}`);
    }

    console.log('All migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
  process.exit(0);
};

main();
