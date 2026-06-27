import type { NextFunction, Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { config } from '../config';
import { log } from '../lib/logger';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      actor?: string; // signed-in staff email
    }
  }
}

let oauthClient: OAuth2Client | null = null;
function client(): OAuth2Client {
  if (!oauthClient) oauthClient = new OAuth2Client(config.dashboard.googleClientId);
  return oauthClient;
}

function domainAllowed(email: string, hd?: string): boolean {
  const domain = (hd ?? email.split('@')[1] ?? '').toLowerCase();
  return config.dashboard.allowedDomains.map((d) => d.toLowerCase()).includes(domain);
}

/**
 * Require a signed-in staff member from the brokerage's workspace domain (§6/§8).
 *
 * Prod: verifies the Google ID token in `Authorization: Bearer <id_token>` and
 * enforces the allowed-domain list. DEV_MODE: accepts an `X-Dev-User` header (or
 * a default dev user) so the dashboard is usable without Google setup.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (config.devMode) {
    const devUser = (req.header('x-dev-user') as string) || `dev@${config.dashboard.allowedDomains[0] ?? 'example.com'}`;
    req.actor = devUser;
    next();
    return;
  }

  const authz = req.header('authorization') ?? '';
  const token = authz.startsWith('Bearer ') ? authz.slice(7) : '';
  if (!token) {
    res.status(401).json({ error: 'missing bearer token' });
    return;
  }
  try {
    const ticket = await client().verifyIdToken({
      idToken: token,
      audience: config.dashboard.googleClientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      res.status(401).json({ error: 'unverified account' });
      return;
    }
    if (!domainAllowed(payload.email, payload.hd)) {
      log.warn('Dashboard sign-in rejected: domain not allowed', { email: payload.email });
      res.status(403).json({ error: 'domain not allowed' });
      return;
    }
    req.actor = payload.email;
    next();
  } catch (err) {
    log.warn('Token verification failed', { err: String(err) });
    res.status(401).json({ error: 'invalid token' });
  }
}
