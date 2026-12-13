import 'dotenv/config';
import db from './connection';

async function main() {
  console.log('Running seed...');
  await db.seed.run();
  console.log('✅ Seed complete');
  await db.destroy();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
