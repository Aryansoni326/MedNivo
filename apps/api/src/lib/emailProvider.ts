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
  const greeting = userName ? `Hi ${userName},` : 'Hello,';
  const subject = `Your MedNivo 4-Digit Verification OTP: ${otp}`;
  const textBody = `${greeting}\n\nYour 4-digit MedNivo verification code is: ${otp}\n\nValid for 5 minutes. Do not share this code with anyone.\n\n- MedNivo Team`;
  const htmlBody = `
      <div style="font-family:Arial,sans-serif;max-width:460px;margin:0 auto;padding:24px;border:1px solid #e9d5ff;border-radius:16px;background:#faf8ff;">
        <h2 style="margin:0 0 8px;color:#6d28d9;">MedNivo Verification</h2>
        <p style="margin:0 0 16px;color:#334155;font-size:14px;">${greeting} use this 4-digit OTP to verify your email:</p>
        <div style="font-size:32px;font-weight:900;letter-spacing:10px;text-align:center;padding:14px;background:#ffffff;border:2px solid #9333ea;border-radius:12px;color:#1e1b2e;">
          ${otp}
        </div>
        <p style="margin:16px 0 0;color:#64748b;font-size:12px;">Valid for 5 minutes. Never share your OTP with anyone.</p>
      </div>
    `;

  // 1. Prefer HTTPS Email APIs (Render Free Tier blocks outbound SMTP ports 25/465/587)
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  if (brevoKey && brevoKey !== 'pending') {
    const senderMatch = emailFrom.match(/^(.*)<([^>]+)>$/);
    const senderName = senderMatch ? senderMatch[1].trim() : 'MedNivo';
    const senderEmail = senderMatch ? senderMatch[2].trim() : (smtpUser || 'no-reply@mednivo.com');
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: toEmail, name: userName || toEmail }],
        subject,
        htmlContent: htmlBody,
        textContent: textBody,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw Object.assign(new Error(`Brevo email delivery failed (${res.status}): ${errText}`), {
        statusCode: 502,
        code: 'BREVO_SEND_FAILED',
      });
    }
    return { sent: true, deliveryMode: 'smtp' };
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey && resendKey !== 'pending') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [toEmail],
        subject,
        html: htmlBody,
        text: textBody,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw Object.assign(new Error(`Resend email delivery failed (${res.status}): ${errText}`), {
        statusCode: 502,
        code: 'RESEND_SEND_FAILED',
      });
    }
    return { sent: true, deliveryMode: 'smtp' };
  }

  const isPlaceholder = !smtpUser || !smtpPass || smtpUser === 'pending' || smtpPass === 'pending';
  const isDemoMode = process.env.DEMO_MODE === 'true';
  if (isPlaceholder) {
    if (process.env.NODE_ENV === 'production' && !isDemoMode) {
      throw Object.assign(
        new Error('Email OTP is not configured. Add BREVO_API_KEY (recommended for Render free tier) or SMTP_USER/SMTP_PASS.'),
        { statusCode: 503, code: 'SMTP_NOT_CONFIGURED' }
      );
    }
    console.log(`[MedNivo Email OTP - PREVIEW] To: ${toEmail} | 4-Digit OTP: ${otp}`);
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

  try {
    await transporter.sendMail({
      from: emailFrom,
      to: toEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });
  } catch (err: any) {
    if (isDemoMode) {
      console.warn(`[MedNivo Email OTP - DEMO PREVIEW FALLBACK] SMTP failed (${err?.message}); showing OTP preview.`);
      return { sent: false, deliveryMode: 'preview' };
    }
    throw Object.assign(
      new Error(`SMTP delivery failed (${err?.message || 'timeout'}). Note: Render Free Tier blocks outbound SMTP ports — add BREVO_API_KEY for HTTPS email delivery.`),
      { statusCode: 502, code: 'SMTP_SEND_FAILED' }
    );
  }

  return { sent: true, deliveryMode: 'smtp' };
}
