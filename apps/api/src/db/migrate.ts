import 'dotenv/config';
import db from './connection';

async function main() {
  console.log('Running migrations...');
  await db.migrate.latest();
  console.log('✅ Migrations complete');
  await db.destroy();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
