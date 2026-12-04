import crypto from 'crypto';
import type {
  NextFunction,
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';
import {loadStore, saveStore} from './store.ts';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

async function getSessionSecret(): Promise<string> {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;

  try {
    const store = await loadStore();
    if (store.sessionSecret && store.sessionSecret.length >= 32) {
      return store.sessionSecret;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    store.sessionSecret = generated;
    await saveStore(store);
    return generated;
  } catch {
    return EPHEMERAL_SESSION_SECRET;
  }
}

export function getEnvAdminPasscode(): string | null {
  const val = process.env.ADMIN_PASSCODE?.trim();
  return val && val.length > 0 ? val : null;
}

export async function isAdminConfigured(): Promise<{configured: boolean; envManaged: boolean}> {
  if (getEnvAdminPasscode()) {
    return {configured: true, envManaged: true};
  }
  const store = await loadStore();
  return {configured: Boolean(store.adminCredential), envManaged: false};
}

export function hashPasscode(passcode: string, saltHex?: string): {salt: string; hash: string} {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return {salt, hash: derived};
}

export function verifyPasscodeAgainstHash(passcode: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export async function verifyAdminPasscode(candidate: string): Promise<boolean> {
  const envPass = getEnvAdminPasscode();
  if (envPass) {
    const a = Buffer.from(candidate, 'utf-8');
    const b = Buffer.from(envPass, 'utf-8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const store = await loadStore();
  if (!store.adminCredential) return false;
  return verifyPasscodeAgainstHash(
    candidate,
    store.adminCredential.salt,
    store.adminCredential.hash,
  );
}

export async function claimFirstAdminPasscode(passcode: string): Promise<boolean> {
  if (getEnvAdminPasscode()) return false;
  const store = await loadStore();
  if (store.adminCredential) return false;
  const {salt, hash} = hashPasscode(passcode);
  store.adminCredential = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  await saveStore(store);
  return true;
}

interface TokenPayload {
  role: 'admin';
  exp: number;
}

export async function issueSessionToken(): Promise<string> {
  const secret = await getSessionSecret();
  const payload: TokenPayload = {
    role: 'admin',
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(token: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;

  const secret = await getSessionSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export async function verifyBearerAuth(req: globalThis.Request): Promise<globalThis.Response | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return globalThis.Response.json(
      {error: 'Admin sign-in required.'},
      {status: 401, headers: {'Cache-Control': 'no-store'}},
    );
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const valid = await verifySessionToken(token);
    if (!valid) {
      return globalThis.Response.json(
        {error: 'Session expired or invalid. Please sign in again.'},
        {status: 401, headers: {'Cache-Control': 'no-store'}},
      );
    }
    return null;
  } catch {
    return globalThis.Response.json(
      {error: 'Session verification failed.'},
      {status: 401, headers: {'Cache-Control': 'no-store'}},
    );
  }
}

export function requireAdminAuth(
  req: ExpressRequest,
  res: ExpressResponse,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({error: 'Admin sign-in required.'});
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  verifySessionToken(token)
    .then((valid) => {
      if (!valid) {
        res.status(401).json({error: 'Session expired or invalid. Please sign in again.'});
        return;
      }
      next();
    })
    .catch(() => {
      res.status(401).json({error: 'Session verification failed.'});
    });
}
