export type SmsProviderName = 'twilio_verify' | 'msg91' | 'fast2sms' | 'dev';

export interface SmsSendResult {
  provider: SmsProviderName;
  delivered: boolean;
  externalVerificationHandled?: boolean;
}

export interface SmsProvider {
  readonly name: SmsProviderName;
  sendOtp(phoneE164: string, otp: string): Promise<SmsSendResult>;
  verifyExternalOtp?(phoneE164: string, otp: string): Promise<boolean>;
}

class DevConsoleSmsProvider implements SmsProvider {
  public readonly name = 'dev' as const;

  async sendOtp(phoneE164: string, otp: string): Promise<SmsSendResult> {
    if (process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'test') {
      throw new Error('SMS_PROVIDER=dev is only permitted when NODE_ENV=development or test');
    }
    console.log(`[MedNivo SMS OTP - DEV] To: ${phoneE164} | OTP: ${otp}`);
    return { provider: 'dev', delivered: true };
  }
}

class TwilioVerifySmsProvider implements SmsProvider {
  public readonly name = 'twilio_verify' as const;

  private getConfig() {
    const accountSid = process.env.SMS_API_KEY?.trim();
    const authToken = process.env.SMS_API_SECRET?.trim();
    const serviceSid = process.env.SMS_SENDER_ID?.trim();
    if (!accountSid || !authToken || !serviceSid) {
      throw new Error('Twilio Verify requires SMS_API_KEY (Account SID), SMS_API_SECRET (Auth Token), and SMS_SENDER_ID (Verify Service SID)');
    }
    return { accountSid, authToken, serviceSid };
  }

  async sendOtp(phoneE164: string): Promise<SmsSendResult> {
    const { accountSid, authToken, serviceSid } = this.getConfig();
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const body = new URLSearchParams({ To: phoneE164, Channel: 'sms' });
    const res = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Twilio Verify send failed (${res.status}): ${text}`);
    }
    return { provider: 'twilio_verify', delivered: true, externalVerificationHandled: true };
  }

  async verifyExternalOtp(phoneE164: string, otp: string): Promise<boolean> {
    const { accountSid, authToken, serviceSid } = this.getConfig();
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const body = new URLSearchParams({ To: phoneE164, Code: otp });
    const res = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { status?: string };
    return data.status === 'approved';
  }
}

class Msg91SmsProvider implements SmsProvider {
  public readonly name = 'msg91' as const;

  async sendOtp(phoneE164: string, otp: string): Promise<SmsSendResult> {
    const authKey = process.env.SMS_API_KEY?.trim();
    const templateId = process.env.SMS_API_SECRET?.trim();
    const senderId = process.env.SMS_SENDER_ID?.trim() || 'MEDNVO';
    if (!authKey || !templateId) {
      throw new Error('MSG91 requires SMS_API_KEY (authkey) and SMS_API_SECRET (DLT template_id)');
    }
    const mobile = phoneE164.replace(/\+/g, '');
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: authKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile,
        sender: senderId,
        otp,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`MSG91 send failed (${res.status}): ${text}`);
    }
    return { provider: 'msg91', delivered: true };
  }
}

class Fast2SmsProvider implements SmsProvider {
  public readonly name = 'fast2sms' as const;

  async sendOtp(phoneE164: string, otp: string): Promise<SmsSendResult> {
    const apiKey = process.env.SMS_API_KEY?.trim();
    const senderId = process.env.SMS_SENDER_ID?.trim() || 'MEDNVO';
    if (!apiKey) {
      throw new Error('Fast2SMS requires SMS_API_KEY');
    }
    const localNumber = phoneE164.replace(/^\+91/, '').replace(/\D/g, '');
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: otp,
        numbers: localNumber,
        sender_id: senderId,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Fast2SMS send failed (${res.status}): ${text}`);
    }
    return { provider: 'fast2sms', delivered: true };
  }
}

export function getSmsProvider(): SmsProvider {
  const raw = (process.env.SMS_PROVIDER || 'dev').trim().toLowerCase() as SmsProviderName;
  switch (raw) {
    case 'twilio_verify':
      return new TwilioVerifySmsProvider();
    case 'msg91':
      return new Msg91SmsProvider();
    case 'fast2sms':
      return new Fast2SmsProvider();
    case 'dev':
      return new DevConsoleSmsProvider();
    default:
      throw new Error(`Unsupported SMS_PROVIDER: ${raw}`);
  }
}
