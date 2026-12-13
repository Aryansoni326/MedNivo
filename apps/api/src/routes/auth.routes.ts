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
import { sendEmailOtp } from '../lib/emailProvider.ts';
import { getSmsProvider } from '../lib/smsProvider.ts';
import { prisma } from '../lib/prisma.ts';

const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const OTP_EXPIRY_MS = 5 * 60 * 1000;

function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (raw.trim().startsWith('+')) return raw.trim();
  return `+${digits}`;
}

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

    const latest = await prisma.otpCode.findFirst({
      where: { channel: 'EMAIL', target: email },
      orderBy: { createdAt: 'desc' },
    });
    if (latest && Date.now() - latest.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - latest.createdAt.getTime())) / 1000);
      return reply.status(429).send({
        ok: false,
        error: `Please wait ${waitSec}s before requesting another email OTP.`,
      });
    }

    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    await prisma.otpCode.create({
      data: {
        channel: 'EMAIL',
        target: email,
        codeHash: hashOtpCode(otp),
        expiresAt,
      },
    });

    try {
      const emailRes = await sendEmailOtp(email, otp, parsed.data.name);
      const isProd = process.env.NODE_ENV === 'production';
      const allowDemoPreview = process.env.DEMO_MODE === 'true';
      return reply.status(200).send({
        ok: true,
        email,
        deliveryMode: emailRes.deliveryMode,
        ...((!isProd || allowDemoPreview) && emailRes.deliveryMode === 'preview' ? { previewOtp: otp } : {}),
      });
    } catch (err: any) {
      const status = Number(err?.statusCode) || 502;
      request.log.error({ err: err?.message }, 'Email OTP send failed');
      return reply.status(status).send({
        ok: false,
        error: err?.message || 'Failed to send email OTP.',
      });
    }
  });

  app.post('/auth/verify-email-otp', async (request, reply) => {
    const schema = z.object({
      email: z.string().email(),
      otp: z.string().regex(/^\d{4}$/, '4-digit OTP required'),
      name: z.string().optional(),
    });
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
          fullName: parsed.data.name?.trim() || email.split('@')[0] || 'MedNivo User',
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

  app.post('/auth/send-mobile-otp', async (request, reply) => {
    const schema = z.object({ phone: z.string().min(10).max(20) });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, error: 'Valid 10-digit mobile number is required.' });
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    const latest = await prisma.otpCode.findFirst({
      where: { channel: 'SMS', target: phone },
      orderBy: { createdAt: 'desc' },
    });
    if (latest && Date.now() - latest.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - latest.createdAt.getTime())) / 1000);
      return reply.status(429).send({
        ok: false,
        error: `Please wait ${waitSec}s before requesting another SMS OTP.`,
      });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const sms = getSmsProvider();
    const smsRes = await sms.sendOtp(phone, otp);

    await prisma.otpCode.create({
      data: {
        channel: 'SMS',
        target: phone,
        codeHash: hashOtpCode(smsRes.externalVerificationHandled ? 'EXTERNAL_VERIFY' : otp),
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      },
    });

    return reply.status(200).send({
      ok: true,
      phone,
      provider: smsRes.provider,
    });
  });

  app.post('/auth/verify-mobile-otp', async (request, reply) => {
    const schema = z.object({
      phone: z.string().min(10).max(20),
      otp: z.string().regex(/^\d{4,6}$/, '4-6 digit OTP required'),
      fullName: z.string().optional(),
    });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, error: 'Valid phone and OTP are required.' });
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    const record = await prisma.otpCode.findFirst({
      where: { channel: 'SMS', target: phone, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!record || record.expiresAt < new Date()) {
      return reply.status(400).send({ ok: false, error: 'SMS OTP expired or not found.' });
    }
    if (record.attempts >= record.maxAttempts) {
      return reply.status(429).send({ ok: false, error: 'Maximum OTP attempts exceeded.' });
    }

    const sms = getSmsProvider();
    const valid = sms.verifyExternalOtp
      ? await sms.verifyExternalOtp(phone, parsed.data.otp)
      : verifyOtpHash(parsed.data.otp, record.codeHash);

    if (!valid) {
      await prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return reply.status(400).send({ ok: false, error: 'Invalid mobile OTP.' });
    }

    await prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });

    let user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          phone,
          fullName: parsed.data.fullName?.trim() || 'MedNivo Patient',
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

  // Server-side Google OAuth verification (code exchange, ID token, or access token)
  app.post('/auth/google', async (request, reply) => {
    const schema = z.object({
      idToken: z.string().min(10).optional(),
      code: z.string().min(4).optional(),
      redirectUri: z.string().url().optional(),
      accessToken: z.string().min(10).optional(),
    });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success || (!parsed.data.idToken && !parsed.data.code && !parsed.data.accessToken)) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Provide idToken, authorization code, or accessToken from Google Sign-In',
      });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    let verifiedEmail = '';
    let verifiedName = '';

    if (parsed.data.code) {
      if (!clientId || !clientSecret) {
        return reply.status(503).send({
          error: 'GOOGLE_OAUTH_NOT_CONFIGURED',
          message: 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required on the server',
        });
      }
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: parsed.data.code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: parsed.data.redirectUri || process.env.GOOGLE_REDIRECT_URI || '',
          grant_type: 'authorization_code',
        }).toString(),
      });
      if (!tokenRes.ok) {
        return reply.status(401).send({ error: 'GOOGLE_EXCHANGE_FAILED', message: 'Google code exchange failed' });
      }
      const tokenJson = (await tokenRes.json()) as { id_token?: string };
      if (!tokenJson.id_token) {
        return reply.status(401).send({ error: 'GOOGLE_NO_ID_TOKEN', message: 'Google did not return an id_token' });
      }
      parsed.data.idToken = tokenJson.id_token;
    }

    if (parsed.data.idToken) {
      const infoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(parsed.data.idToken)}`
      );
      if (!infoRes.ok) {
        return reply.status(401).send({ error: 'GOOGLE_INVALID_TOKEN', message: 'Invalid Google ID token' });
      }
      const info = (await infoRes.json()) as { aud?: string; email?: string; name?: string; email_verified?: string };
      if (clientId && info.aud && info.aud !== clientId) {
        return reply.status(401).send({ error: 'GOOGLE_AUD_MISMATCH', message: 'Token audience mismatch' });
      }
      verifiedEmail = String(info.email || '').trim().toLowerCase();
      verifiedName = String(info.name || verifiedEmail.split('@')[0] || 'MedNivo User').trim();
    } else if (parsed.data.accessToken) {
      const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${parsed.data.accessToken}` },
      });
      if (!infoRes.ok) {
        return reply.status(401).send({ error: 'GOOGLE_INVALID_TOKEN', message: 'Invalid Google access token' });
      }
      const info = (await infoRes.json()) as { email?: string; name?: string };
      verifiedEmail = String(info.email || '').trim().toLowerCase();
      verifiedName = String(info.name || verifiedEmail.split('@')[0] || 'MedNivo User').trim();
    }

    if (!verifiedEmail) {
      return reply.status(400).send({ error: 'GOOGLE_NO_EMAIL', message: 'Google account email not available' });
    }

    let user = await prisma.user.findUnique({ where: { email: verifiedEmail } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: verifiedEmail,
          fullName: verifiedName,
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
      email: verifiedEmail,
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
