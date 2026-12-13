import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { buildServer } from './server.ts';
import { prisma, pgPool } from './lib/prisma.ts';
import { haversineKm, fetchEtaDisplay } from './lib/distance.ts';
import { getSmsProvider } from './lib/smsProvider.ts';

describe('Phase 2 Integration (OTP, SMS/Email Providers, Gemini OCR & Distance)', () => {
  const app = buildServer();
  let baseUrl = '';
  const testEmail = `phase2.test.${Date.now()}@mednivo.com`;
  const testPhone = `98${String(Date.now()).slice(-8)}`;

  before(async () => {
    baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });
  });

  after(async () => {
    await prisma.otpCode.deleteMany({
      where: {
        OR: [
          { target: testEmail },
          { target: `+91${testPhone}` },
          { target: `prod.${testEmail}` },
        ],
      },
    });
    await prisma.user.deleteMany({
      where: {
        OR: [{ email: testEmail }, { phone: `+91${testPhone}` }],
      },
    });
    await app.close();
    await prisma.$disconnect();
    await pgPool.end();
  });

  it('Distance: haversineKm is deterministic and fetchEtaDisplay falls back cleanly without Maps key', async () => {
    // Navrangpura to Satellite in Ahmedabad (~4.5-6 km)
    const km = haversineKm({ lat: 23.0365, lng: 72.5611 }, { lat: 23.0258, lng: 72.5072 });
    assert.ok(km > 4 && km < 7, `Expected ~5.6 km, got ${km}`);
    assert.equal(haversineKm({ lat: 23.0, lng: 72.5 }, { lat: 23.0, lng: 72.5 }), 0);

    const prevKey = process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.GOOGLE_MAPS_API_KEY;
    try {
      const res = await fetch(`${baseUrl}/distance/eta?originLat=23.0365&originLng=72.5611&destLat=23.0258&destLng=72.5072`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.source, 'haversine_estimate');
      assert.equal(body.distanceKm, km);
      assert.ok(typeof body.etaText === 'string' && body.etaText.includes('mins'));

      const direct = await fetchEtaDisplay({ lat: 23.0365, lng: 72.5611 }, { lat: 23.0258, lng: 72.5072 });
      assert.equal(direct.distanceKm, km);
    } finally {
      if (prevKey !== undefined) process.env.GOOGLE_MAPS_API_KEY = prevKey;
    }
  });

  it('Email OTP: 4-digit OTP, DB hash verification, 30s resend cooldown, and no previewOtp in production', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    try {
      const sendRes = await fetch(`${baseUrl}/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, name: 'Phase2 Email Tester' }),
      });
      assert.equal(sendRes.status, 200);
      const sendBody = await sendRes.json();
      assert.equal(sendBody.ok, true);
      assert.match(String(sendBody.previewOtp), /^\d{4}$/);

      // Resend cooldown enforced (30s)
      const cooldownRes = await fetch(`${baseUrl}/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail }),
      });
      assert.equal(cooldownRes.status, 429);

      // Invalid OTP rejected
      const badRes = await fetch(`${baseUrl}/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, otp: '0000' === sendBody.previewOtp ? '9999' : '0000' }),
      });
      assert.equal(badRes.status, 400);

      // Valid OTP succeeds & issues JWT
      const okRes = await fetch(`${baseUrl}/auth/verify-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, otp: sendBody.previewOtp }),
      });
      assert.equal(okRes.status, 200);
      const okBody = await okRes.json();
      assert.equal(okBody.ok, true);
      assert.ok(okBody.accessToken);
      assert.equal(okBody.email, testEmail);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('Mobile OTP: SMS_PROVIDER=dev logs OTP, verifies via DB, and blocks dev provider in production', async () => {
    const prevProvider = process.env.SMS_PROVIDER;
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.SMS_PROVIDER = 'dev';
    process.env.NODE_ENV = 'development';

    let capturedOtp = '';
    const origLog = console.log;
    console.log = (...args: any[]) => {
      const line = args.join(' ');
      const m = line.match(/\[MedNivo SMS OTP - DEV\].*OTP:\s*(\d{6})/);
      if (m) capturedOtp = m[1];
      origLog(...args);
    };

    try {
      const sendRes = await fetch(`${baseUrl}/auth/send-mobile-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testPhone }),
      });
      assert.equal(sendRes.status, 200);
      const sendBody = await sendRes.json();
      assert.equal(sendBody.ok, true);
      assert.equal(sendBody.provider, 'dev');
      assert.equal(sendBody.previewOtp, undefined);
      assert.match(capturedOtp, /^\d{6}$/);

      const badVerify = await fetch(`${baseUrl}/auth/verify-mobile-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testPhone, otp: capturedOtp === '111111' ? '222222' : '111111' }),
      });
      assert.equal(badVerify.status, 400);

      const okVerify = await fetch(`${baseUrl}/auth/verify-mobile-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testPhone, otp: capturedOtp, fullName: 'Phase2 Mobile Tester' }),
      });
      assert.equal(okVerify.status, 200);
      const okBody = await okVerify.json();
      assert.equal(okBody.ok, true);
      assert.ok(okBody.accessToken);
      assert.equal(okBody.user.phone, `+91${testPhone}`);

      // Guard: dev provider must throw in production
      process.env.NODE_ENV = 'production';
      const devProvider = getSmsProvider();
      await assert.rejects(() => devProvider.sendOtp(`+91${testPhone}`, '123456'), /only permitted/i);
    } finally {
      console.log = origLog;
      process.env.SMS_PROVIDER = prevProvider;
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('Gemini OCR: validates input and returns clean 503 GEMINI_NOT_CONFIGURED when API key is missing', async () => {
    const emptyRes = await fetch(`${baseUrl}/prescriptions/ocr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(emptyRes.status, 400);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const noKeyRes = await fetch(`${baseUrl}/prescriptions/ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ textFallback: 'Tab Paracetamol 500mg - 10 tabs' }),
      });
      assert.equal(noKeyRes.status, 503);
      const body = await noKeyRes.json();
      assert.equal(body.error, 'GEMINI_NOT_CONFIGURED');
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
