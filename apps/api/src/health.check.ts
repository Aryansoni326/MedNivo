import { buildServer } from './server.ts';
import { prisma, pgPool } from './lib/prisma.ts';

async function main() {
  const app = buildServer();
  const address = await app.listen({ port: 0, host: '127.0.0.1' });
  const res = await fetch(`${address}/health`);
  const json = await res.json();
  console.log(`GET ${address}/health -> HTTP ${res.status}`);
  console.log(JSON.stringify(json, null, 2));
  await app.close();
  await prisma.$disconnect();
  if (res.status !== 200 || json.database !== 'connected') {
    process.exit(1);
  }
}

main().catch(async err => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
