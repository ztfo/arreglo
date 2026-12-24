import { createHash } from 'node:crypto';
import { Router, Request, Response } from 'express';

export const betaPublicRouter = Router();

const EMAIL = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[A-Za-z]{2,}$/;

function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
  return (first || req.socket.remoteAddress || '').trim();
}

async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
  try {
    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: ip })
    });
    const data = (await resp.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    console.error('Turnstile verification error:', err);
    return false;
  }
}

// Signups are not stored anywhere: each one is emailed to SIGNUP_NOTIFY_EMAIL.
betaPublicRouter.post('/signup', async (req: Request, res: Response) => {
  const { email, source, turnstileToken, company } = req.body || {};
  const thanks = { success: true, message: 'Thanks for signing up! We\'ll be in touch soon.' };

  // Honeypot: humans never see this field, so pretend it worked
  if (typeof company === 'string' && company.trim() !== '') return res.json(thanks);

  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (address.length > 254 || !EMAIL.test(address)) {
    return res.status(400).json({ error: 'Valid email address is required' });
  }

  // The captcha is the only thing between bots and the inbox, so it is required
  const { RESEND_API_KEY, SIGNUP_NOTIFY_EMAIL, SIGNUP_FROM_EMAIL, TURNSTILE_SECRET_KEY } = process.env;
  if (!RESEND_API_KEY || !SIGNUP_NOTIFY_EMAIL || !TURNSTILE_SECRET_KEY) {
    console.error('Signup is not configured: set RESEND_API_KEY, SIGNUP_NOTIFY_EMAIL and TURNSTILE_SECRET_KEY');
    return res.status(500).json({ error: 'Signups are unavailable right now. Please try again later.' });
  }

  if (!(await verifyTurnstile(TURNSTILE_SECRET_KEY, String(turnstileToken || ''), clientIp(req)))) {
    return res.status(400).json({ error: 'Verification failed. Please try again.' });
  }

  try {
    const from = String(source || 'website').slice(0, 40).replace(/[^\w -]/g, '');
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        // The same address signing up twice in a day sends one email
        'Idempotency-Key': `arreglo-beta-${createHash('sha256').update(`${address}|${from}`).digest('hex')}`
      },
      body: JSON.stringify({
        from: SIGNUP_FROM_EMAIL || 'Arreglo <onboarding@resend.dev>',
        to: [SIGNUP_NOTIFY_EMAIL],
        reply_to: address,
        subject: `Arreglo beta signup: ${address}`,
        text: `${address} signed up for the Arreglo beta.\n\nSource: ${from}`
      })
    });
    if (!resp.ok) throw new Error(`Resend returned ${resp.status}`);
    return res.json(thanks);
  } catch (err) {
    console.error('Beta signup error:', err);
    return res.status(500).json({ error: 'Failed to process signup. Please try again.' });
  }
});
