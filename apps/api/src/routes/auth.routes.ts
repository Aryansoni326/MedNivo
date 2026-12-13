import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  getUserPharmacyIds,
  hashOtpCode,
  hashPassword,
  requireAuth,
  signAccessToken,
  signRefreshToken,
  verifyOtpHash,
  verifyPassword,
  verifyRefreshToken,
} from '../lib/auth.ts';
import { prisma } from '../lib/prisma.ts';

const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email().optional(),
  phone: z.string().min(10).max(20).optional(),
  password: z.string().min(6).max(128),
  role: z.enum(['patient', 'owner', 'pharmacy_staff']).optional(),
  pharmacyName: z.string().min(2).max(120).optional(),
  city: z.string().min(2).max(80).optional(),
  address: z.string().min(4).max(240).optional(),
});

const loginSchema = z.object({
  identifier: z.string().min(3).max(160), // email or phone
  password: z.string().min(1).max(128),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export async function registerAuthRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }
    const { fullName, email, phone, password, role = 'patient', pharmacyName, city, address } = parsed.data;
    if (!email && !phone) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Email or phone is required' });
    }

    const cleanEmail = email?.trim().toLowerCase();
    const cleanPhone = phone?.trim();

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ...(cleanPhone ? [{ phone: cleanPhone }] : []),
        ],
      },
    });
    if (existing) {
      return reply.status(409).send({ error: 'CONFLICT', message: 'Account with this email or phone already exists' });
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.$transaction(async tx => {
      const user = await tx.user.create({
        data: {
          fullName: fullName.trim(),
          email: cleanEmail || null,
          phone: cleanPhone || null,
          passwordHash,
          role,
        },
      });

      let pharmacyIds: string[] = [];
      if (role === 'owner' && pharmacyName) {
        const pharmacyId = `branch_custom_${Date.now().toString(36)}`;
        await tx.pharmacy.create({
          data: {
            id: pharmacyId,
            legalName: pharmacyName.trim(),
            name: pharmacyName.trim(),
            branchName: `${pharmacyName.trim()} - ${city || 'Ahmedabad'}`,
            city: city || 'Ahmedabad',
            address: address || 'Main Road, Ahmedabad',
            lat: 23.0225,
            lng: 72.5714,
            isVerified: false,
          },
        });
        await tx.pharmacyStaff.create({
          data: {
            pharmacyId,
            userId: user.id,
            staffRole: 'owner',
          },
        });
        pharmacyIds = [pharmacyId];
      }

      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          pharmacyId: pharmacyIds[0] || null,
          action: 'USER_REGISTERED',
          entityType: 'user',
          entityId: user.id,
          metadata: { role },
        },
      });

      return { user, pharmacyIds };
    });

    const tokenPayload = {
      sub: created.user.id,
      role: created.user.role,
      fullName: created.user.fullName,
      pharmacyIds: created.pharmacyIds,
    };
    return reply.status(201).send({
      accessToken: signAccessToken(tokenPayload),
      refreshToken: signRefreshToken(tokenPayload),
      user: {
        id: created.user.id,
        fullName: created.user.fullName,
        email: created.user.email,
        phone: created.user.phone,
        role: created.user.role,
        pharmacyIds: created.pharmacyIds,
      },
    });
  });

  app.post('/auth/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }
    const { identifier, password } = parsed.data;
    const trimmed = identifier.trim();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: trimmed.toLowerCase() }, { phone: trimmed }],
      },
    });

    if (!user || !user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
      return reply.status(401).send({ error: 'INVALID_CREDENTIALS', message: 'Invalid email/phone or password' });
    }
    if (!user.isActive) {
      return reply.status(403).send({ error: 'ACCOUNT_DISABLED', message: 'Account is disabled' });
    }

    const pharmacyIds = await getUserPharmacyIds(user.id);
    const tokenPayload = {
      sub: user.id,
      role: user.role,
      fullName: user.fullName,
      pharmacyIds,
    };

    return reply.status(200).send({
      accessToken: signAccessToken(tokenPayload),
      refreshToken: signRefreshToken(tokenPayload),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        pharmacyIds,
      },
    });
  });

  app.post('/auth/refresh', async (request, reply) => {
    const parsed = refreshSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }
    try {
      const decoded = verifyRefreshToken(parsed.data.refreshToken);
      const pharmacyIds = await getUserPharmacyIds(decoded.sub);
      const nextPayload = {
        sub: decoded.sub,
        role: decoded.role,
        fullName: decoded.fullName,
        pharmacyIds,
      };
      return reply.status(200).send({
        accessToken: signAccessToken(nextPayload),
        refreshToken: signRefreshToken(nextPayload),
      });
    } catch {
      return reply.status(401).send({ error: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token' });
    }
  });

  app.post('/auth/logout', async (_request, reply) => {
    return reply.status(200).send({ ok: true });
  });

  app.post('/auth/send-email-otp', async (request, reply) => {
    const schema = z.object({ email: z.string().email(), name: z.string().optional() });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, error: 'Please enter a valid email address.' });
    }
    const email = parsed.data.email.trim().toLowerCase();
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.otpCode.create({
      data: {
        channel: 'EMAIL',
        target: email,
        codeHash: hashOtpCode(otp),
        expiresAt,
      },
    });

    const isProd = process.env.NODE_ENV === 'production';
    return reply.status(200).send({
      ok: true,
      email,
      deliveryMode: 'preview',
      ...(isProd ? {} : { previewOtp: otp }),
    });
  });

  app.post('/auth/verify-email-otp', async (request, reply) => {
    const schema = z.object({ email: z.string().email(), otp: z.string().length(4) });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, error: 'Valid email and 4-digit OTP are required.' });
    }
    const email = parsed.data.email.trim().toLowerCase();
    const record = await prisma.otpCode.findFirst({
      where: { channel: 'EMAIL', target: email, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!record || record.expiresAt < new Date()) {
      return reply.status(400).send({ ok: false, error: 'OTP expired or not found. Please resend OTP.' });
    }
    if (record.attempts >= record.maxAttempts) {
      return reply.status(429).send({ ok: false, error: 'Maximum OTP attempts exceeded.' });
    }
    if (!verifyOtpHash(parsed.data.otp, record.codeHash)) {
      await prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return reply.status(400).send({ ok: false, error: 'Invalid 4-digit OTP.' });
    }

    await prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          fullName: email.split('@')[0] || 'MedNivo User',
          role: 'patient',
        },
      });
    }
    const pharmacyIds = await getUserPharmacyIds(user.id);
    const tokenPayload = {
      sub: user.id,
      role: user.role,
      fullName: user.fullName,
      pharmacyIds,
    };

    return reply.status(200).send({
      ok: true,
      email,
      name: user.fullName,
      accessToken: signAccessToken(tokenPayload),
      refreshToken: signRefreshToken(tokenPayload),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        pharmacyIds,
      },
    });
  });

  app.get('/auth/me', { preHandler: [requireAuth] }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.authUser!.sub },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        languageCode: true,
        locationText: true,
        staffMemberships: {
          where: { isActive: true },
          select: { pharmacyId: true, staffRole: true },
        },
      },
    });
    if (!user) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'User not found' });
    }
    return reply.status(200).send({ user });
  });
}
