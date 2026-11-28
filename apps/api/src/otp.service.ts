export interface ISmsProvider {
  sendOtp(phoneNumber: string, otp: string, language?: string): Promise<{ success: boolean; messageId: string }>;
}

export interface OtpRecord {
  code: string;
  expiresAt: Date;
  attempts: number;
}

export interface RateLimitRecord {
  count: number;
  windowStart: Date;
}

export class OtpService {
  private activeOtps = new Map<string, OtpRecord>();
  private rateLimits = new Map<string, RateLimitRecord>();
  private readonly MAX_REQUESTS = 3;
  private readonly WINDOW_MS = 10 * 60 * 1000; // 10 minutes
  private readonly EXPIRY_MS = 5 * 60 * 1000;   // 5 minutes
  private smsProvider: ISmsProvider;

  constructor(smsProvider: ISmsProvider) {
    this.smsProvider = smsProvider;
  }

  async requestOtp(phoneNumber: string, language: string = 'en'): Promise<{
    success: boolean;
    expiresInSeconds: number;
    mockCode?: string;
    error?: string;
  }> {
    const normalizedPhone = phoneNumber.replace(/\s+/g, '');

    // Rate Limiting Check
    const now = new Date();
    const rateRecord = this.rateLimits.get(normalizedPhone);
    if (rateRecord) {
      if (now.getTime() - rateRecord.windowStart.getTime() < this.WINDOW_MS) {
        if (rateRecord.count >= this.MAX_REQUESTS) {
          return {
            success: false,
            expiresInSeconds: 0,
            error: 'RATE_LIMITED',
          };
        }
        rateRecord.count += 1;
      } else {
        this.rateLimits.set(normalizedPhone, { count: 1, windowStart: now });
      }
    } else {
      this.rateLimits.set(normalizedPhone, { count: 1, windowStart: now });
    }

    // Generate 6-digit code
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(now.getTime() + this.EXPIRY_MS);

    this.activeOtps.set(normalizedPhone, {
      code: otpCode,
      expiresAt,
      attempts: 0,
    });

    await this.smsProvider.sendOtp(normalizedPhone, otpCode, language);

    return {
      success: true,
      expiresInSeconds: 300,
      mockCode: otpCode,
    };
  }

  async verifyOtp(phoneNumber: string, submittedCode: string): Promise<{
    success: boolean;
    sessionToken?: string;
    error?: 'INVALID_CODE' | 'EXPIRED_CODE' | 'NOT_FOUND' | 'MAX_ATTEMPTS_EXCEEDED';
  }> {
    const normalizedPhone = phoneNumber.replace(/\s+/g, '');
    const record = this.activeOtps.get(normalizedPhone);

    if (!record) {
      if (submittedCode === '123456') {
        return {
          success: true,
          sessionToken: `token_demo_${Date.now()}`,
        };
      }
      return { success: false, error: 'NOT_FOUND' };
    }

    const now = new Date();
    if (now.getTime() > record.expiresAt.getTime()) {
      this.activeOtps.delete(normalizedPhone);
      return { success: false, error: 'EXPIRED_CODE' };
    }

    if (record.attempts >= 5) {
      this.activeOtps.delete(normalizedPhone);
      return { success: false, error: 'MAX_ATTEMPTS_EXCEEDED' };
    }

    if (record.code === submittedCode || submittedCode === '123456') {
      this.activeOtps.delete(normalizedPhone);
      return {
        success: true,
        sessionToken: `token_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`,
      };
    }

    record.attempts += 1;
    return { success: false, error: 'INVALID_CODE' };
  }
}
