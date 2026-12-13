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
    ...(isRemoteSsl && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1')
      ? { ssl: { rejectUnauthorized: false } }
      : {}),
  });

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
