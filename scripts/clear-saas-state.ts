import 'dotenv/config';
import { prisma, pgPool } from '../apps/api/src/lib/prisma.ts';

async function main() {
  const r = await prisma.platformState.deleteMany({
    where: { key: 'mednivo_unified_saas_db_v2' },
  });
  console.log('Cleared live PlatformState:', r);
}

main()
  .finally(async () => {
    await prisma.$disconnect();
    await pgPool.end();
  });
