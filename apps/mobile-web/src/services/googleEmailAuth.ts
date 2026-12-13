import { mednivoApi } from '../api-client/mednivoApi';

export const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ||
  '1030431519067-rdq8i5afd1h23v2vn93jff05jq9onjeo.apps.googleusercontent.com';

export function signInWithGooglePopup(): Promise<{ email: string; name: string }> {
  return new Promise((resolve, reject) => {
    const oauth2 = (window as any).google?.accounts?.oauth2;
    if (!oauth2 || typeof oauth2.initTokenClient !== 'function') {
      reject(new Error('Google Sign-In script is still loading. Please try again in a moment.'));
      return;
    }

    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'openid email profile',
        callback: async (tokenResponse: any) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            reject(new Error(tokenResponse?.error_description || 'Google Sign-In was cancelled or failed.'));
            return;
          }
          try {
            const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
            });
            if (!res.ok) throw new Error('Failed to load Google profile');
            const profile = await res.json();
            const email = String(profile?.email || '').trim();
            if (!email) throw new Error('Google account email not available');
            resolve({
              email,
              name: String(profile?.name || email.split('@')[0] || 'MedNivo User').trim(),
            });
          } catch (err: any) {
            reject(new Error(err?.message || 'Could not fetch your Google profile.'));
          }
        },
        error_callback: () => {
          reject(new Error('Google Sign-In popup was closed or blocked.'));
        },
      });
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch {
      reject(new Error('Unable to start Google Sign-In. Check Authorized JavaScript origins.'));
    }
  });
}

export async function sendEmailFourDigitOtp(
  email: string,
  name?: string
): Promise<{ ok: boolean; email?: string; deliveryMode?: 'smtp' | 'preview'; previewOtp?: string; error?: string }> {
  try {
    return await mednivoApi.sendEmailOtp(email, name);
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Failed to send OTP' };
  }
}

export async function verifyEmailFourDigitOtp(
  email: string,
  otp: string
): Promise<{ ok: boolean; email?: string; name?: string; error?: string }> {
  try {
    const data = await mednivoApi.verifyEmailOtp(email, otp);
    if (data.accessToken) {
      mednivoApi.setAccessToken(data.accessToken);
    }
    return data;
  } catch (err: any) {
    return { ok: false, error: err?.message || 'OTP verification failed' };
  }
}
