import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient } from '../generated/prisma/client.ts';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required');
}

const isRemoteSsl =
  connectionString.includes('supabase.co') ||
  connectionString.includes('supabase.com') ||
  connectionString.includes('sslmode=require') ||
  process.env.NODE_ENV === 'production';

const globalForPrisma = globalThis as unknown as {
  mednivoPool?: pg.Pool;
  mednivoPrisma?: PrismaClient;
};

export const pgPool =
  globalForPrisma.mednivoPool ||
  new pg.Pool({
    connectionString,
    max: Number(process.env.PG_POOL_MAX || 10),
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 10000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    ...(isRemoteSsl && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1')
      ? { ssl: { rejectUnauthorized: false } }
      : {}),
  });

pgPool.on('error', err => {
  console.error('[pgPool] Idle PostgreSQL client error (connection will be recycled):', err.message);
});

const TRANSIENT_PG_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'EPIPE', '57P01', '57P02', '57P03', '08003', '08006']);

export async function withDbRetry<T>(operation: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (err: any) {
      lastErr = err;
      const code = String(err?.code || err?.cause?.code || '');
      const msg = String(err?.message || '').toLowerCase();
      const isTransient =
        TRANSIENT_PG_CODES.has(code) ||
        msg.includes('connection terminated') ||
        msg.includes('econnreset') ||
        msg.includes('socket hang up') ||
        msg.includes('timeout');
      if (!isTransient || attempt >= maxRetries) {
        throw err;
      }
      await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1)));
    }
  }
  throw lastErr;
}

const adapter = new PrismaPg(pgPool);

export const prisma =
  globalForPrisma.mednivoPrisma ||
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.mednivoPool = pgPool;
  globalForPrisma.mednivoPrisma = prisma;
}
