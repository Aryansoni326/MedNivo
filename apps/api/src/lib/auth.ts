import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { generateRandomHex, hmacSha256, timingSafeEqual } from '../crypto-utils.ts';
import { prisma } from './prisma.ts';

export type AppUserRole = 'patient' | 'pharmacy_staff' | 'owner' | 'super_staff' | 'super_admin';

export interface AuthTokenPayload {
  sub: string;
  role: AppUserRole;
  fullName: string;
  pharmacyIds: string[];
  type: 'access' | 'refresh';
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthTokenPayload;
  }
}

const getJwtSecret = () =>
  process.env.JWT_SECRET?.trim() || 'dev_only_jwt_secret_change_in_prod_32chars';

const getJwtRefreshSecret = () =>
  process.env.JWT_REFRESH_SECRET?.trim() || 'dev_only_jwt_refresh_change_in_prod_32chars';

export const getQrHmacSecret = () =>
  process.env.QR_HMAC_SECRET?.trim() || 'mednivo-ed25519-secret-seed-key-2026';

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function hashOtpCode(code: string): string {
  return hmacSha256(code, getQrHmacSecret());
}

export function verifyOtpHash(code: string, expectedHash: string): boolean {
  return timingSafeEqual(hashOtpCode(code), expectedHash);
}

export function signAccessToken(payload: Omit<AuthTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, getJwtSecret(), { expiresIn: '2h' });
}

export function signRefreshToken(payload: Omit<AuthTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'refresh' }, getJwtRefreshSecret(), { expiresIn: '7d' });
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
  if (decoded.type !== 'access') {
    throw new Error('Invalid token type');
  }
  return decoded;
}

export function verifyRefreshToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, getJwtRefreshSecret()) as AuthTokenPayload;
  if (decoded.type !== 'refresh') {
    throw new Error('Invalid refresh token type');
  }
  return decoded;
}

export interface QrPayload {
  jti: string;
  reservationId: string;
  pharmacyId: string;
  userId: string;
  exp: number;
}

export function signQrToken(data: Omit<QrPayload, 'jti'>): { token: string; jti: string } {
  const jti = generateRandomHex(16);
  const payload: QrPayload = { ...data, jti };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = hmacSha256(encoded, getQrHmacSecret());
  return { token: `${encoded}.${sig}`, jti };
}

export function verifyQrToken(token: string): { valid: boolean; payload?: QrPayload; error?: string } {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Malformed QR token' };
  }
  const [encoded, sig] = parts;
  const expectedSig = hmacSha256(encoded, getQrHmacSecret());
  if (!timingSafeEqual(sig, expectedSig)) {
    return { valid: false, error: 'QR signature tampering detected' };
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as QrPayload;
    if (Date.now() > payload.exp) {
      return { valid: false, error: 'QR token expired' };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, error: 'Invalid QR payload encoding' };
  }
}

export async function getUserPharmacyIds(userId: string): Promise<string[]> {
  const rows = await prisma.pharmacyStaff.findMany({
    where: { userId, isActive: true },
    select: { pharmacyId: true },
  });
  return rows.map(r => r.pharmacyId);
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  const queryToken = (request.query as Record<string, string> | undefined)?.token;
  const rawToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : queryToken;

  if (!rawToken) {
    return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Authentication token required' });
  }

  try {
    request.authUser = verifyAccessToken(rawToken);
  } catch {
    return reply.status(401).send({ error: 'INVALID_TOKEN', message: 'Invalid or expired access token' });
  }
}

export function requireRole(...roles: AppUserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.authUser) {
      return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Authentication required' });
    }
    if (!roles.includes(request.authUser.role)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: `Role '${request.authUser.role}' is not permitted for this action`,
      });
    }
  };
}

export async function requirePharmacyTenantAccess(request: FastifyRequest, reply: FastifyReply) {
  const user = request.authUser;
  if (!user) {
    return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Authentication required' });
  }
  if (user.role === 'super_admin' || user.role === 'super_staff') {
    return;
  }
  const params = request.params as { pharmacyId?: string } | undefined;
  const targetPharmacyId = params?.pharmacyId;
  if (!targetPharmacyId) {
    return reply.status(400).send({ error: 'BAD_REQUEST', message: 'pharmacyId route parameter is required' });
  }
  if (user.role === 'patient' || !user.pharmacyIds.includes(targetPharmacyId)) {
    return reply.status(403).send({
      error: 'TENANT_ISOLATION_DENIED',
      message: 'You are not authorized to access data for another pharmacy tenant.',
    });
  }
}
