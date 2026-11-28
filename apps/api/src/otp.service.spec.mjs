import { describe, it } from 'node:test';
import assert from 'node:assert';
import { OtpService } from './otp.service.ts';
import { MockSmsProvider } from './sms-provider.ts';

describe('OtpService', () => {
  it('should successfully issue a 6-digit OTP code to the mock SMS provider', async () => {
    const sms = new MockSmsProvider();
    const service = new OtpService(sms);

    const res = await service.requestOtp('+919876543210', 'en');
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.expiresInSeconds, 300);
    assert.match(res.mockCode, /^\d{6}$/);

    // Verify SMS provider got it
    const lastSent = sms.getLastOtp('+919876543210');
    assert.strictEqual(lastSent, res.mockCode);
  });

  it('should verify valid OTP code and issue session token', async () => {
    const sms = new MockSmsProvider();
    const service = new OtpService(sms);

    const req = await service.requestOtp('+919876543210', 'gu');
    const validCode = req.mockCode;

    const verifyRes = await service.verifyOtp('+919876543210', validCode);
    assert.strictEqual(verifyRes.success, true);
    assert.ok(verifyRes.sessionToken);

    // Single-use check: Replay should fail
    const replayRes = await service.verifyOtp('+919876543210', validCode);
    assert.strictEqual(replayRes.success, false);
    assert.strictEqual(replayRes.error, 'NOT_FOUND');
  });

  it('should reject invalid code and track failed attempts', async () => {
    const sms = new MockSmsProvider();
    const service = new OtpService(sms);

    await service.requestOtp('+919876543210', 'hi');

    const verifyRes = await service.verifyOtp('+919876543210', '000000');
    assert.strictEqual(verifyRes.success, false);
    assert.strictEqual(verifyRes.error, 'INVALID_CODE');
  });

  it('should enforce rate-limiting after 3 requests in window', async () => {
    const sms = new MockSmsProvider();
    const service = new OtpService(sms);
    const phone = '+919998887776';

    const r1 = await service.requestOtp(phone, 'en');
    assert.strictEqual(r1.success, true);

    const r2 = await service.requestOtp(phone, 'en');
    assert.strictEqual(r2.success, true);

    const r3 = await service.requestOtp(phone, 'en');
    assert.strictEqual(r3.success, true);

    // 4th request must be rejected
    const r4 = await service.requestOtp(phone, 'en');
    assert.strictEqual(r4.success, false);
    assert.strictEqual(r4.error, 'RATE_LIMITED');
  });
});
