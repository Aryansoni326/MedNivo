import nodemailer from 'nodemailer';

export interface EmailSendResult {
  sent: boolean;
  deliveryMode: 'smtp' | 'preview';
}

export async function sendEmailOtp(
  toEmail: string,
  otp: string,
  userName?: string
): Promise<EmailSendResult> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const emailFrom = process.env.EMAIL_FROM?.trim() || (smtpUser ? `MedNivo Auth <${smtpUser}>` : 'MedNivo Auth <no-reply@mednivo.com>');

  const isPlaceholder = !smtpUser || !smtpPass || smtpUser === 'pending' || smtpPass === 'pending';
  if (isPlaceholder) {
    if (process.env.NODE_ENV === 'production') {
      throw Object.assign(
        new Error('Email OTP SMTP is not configured on the server. Set SMTP_USER and a 16-char Gmail App Password in SMTP_PASS.'),
        { statusCode: 503, code: 'SMTP_NOT_CONFIGURED' }
      );
    }
    console.log(`[MedNivo Email OTP - DEV PREVIEW] To: ${toEmail} | 4-Digit OTP: ${otp}`);
    return { sent: false, deliveryMode: 'preview' };
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const greeting = userName ? `Hi ${userName},` : 'Hello,';
  try {
    await transporter.sendMail({
    from: emailFrom,
    to: toEmail,
    subject: `Your MedNivo 4-Digit Verification OTP: ${otp}`,
    text: `${greeting}\n\nYour 4-digit MedNivo verification code is: ${otp}\n\nValid for 5 minutes. Do not share this code with anyone.\n\n- MedNivo Team`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:460px;margin:0 auto;padding:24px;border:1px solid #e9d5ff;border-radius:16px;background:#faf8ff;">
        <h2 style="margin:0 0 8px;color:#6d28d9;">MedNivo Verification</h2>
        <p style="margin:0 0 16px;color:#334155;font-size:14px;">${greeting} use this 4-digit OTP to verify your email:</p>
        <div style="font-size:32px;font-weight:900;letter-spacing:10px;text-align:center;padding:14px;background:#ffffff;border:2px solid #9333ea;border-radius:12px;color:#1e1b2e;">
          ${otp}
        </div>
        <p style="margin:16px 0 0;color:#64748b;font-size:12px;">Valid for 5 minutes. Never share your OTP with anyone.</p>
      </div>
    `,
    });
  } catch (err: any) {
    throw Object.assign(
      new Error(`SMTP delivery failed: ${err?.message || 'Check Gmail SMTP_USER and 16-char App Password in SMTP_PASS.'}`),
      { statusCode: 502, code: 'SMTP_SEND_FAILED' }
    );
  }

  return { sent: true, deliveryMode: 'smtp' };
}
