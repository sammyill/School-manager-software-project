import 'dotenv/config';
import { runMigrationsForUrl } from './migrate';

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set to run identity migrations.');
  }

  await runMigrationsForUrl(databaseUrl);
  console.log('Identity database migrations applied successfully.');
}

main().catch((error: unknown) => {
  console.error('Failed to apply identity migrations:', error);
  process.exit(1);
});
