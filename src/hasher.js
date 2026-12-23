// Password hashing with scrypt. It runs in a Durable Object because scrypt needs more CPU time
// than a free-plan Worker request is given (10 ms); a Durable Object request has 30 seconds.
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';

const N = 16384, R = 8, P = 1, KEYLEN = 32;
const MAXMEM = 64 * 1024 * 1024;

function derive(password, salt, n, r, p, keylen) {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, keylen, { N: n, r, p, maxmem: MAXMEM }, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P, KEYLEN);
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const n = Number(parts[1]), r = Number(parts[2]), p = Number(parts[3]);
  if (!(n >= 1024 && n <= 1048576 && r >= 1 && r <= 32 && p >= 1 && p <= 4)) return false;
  const salt = Buffer.from(parts[4], 'base64');
  const expected = Buffer.from(parts[5], 'base64');
  const key = await derive(password, salt, n, r, p, expected.length);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// A hash of a random password, used so a sign-in with an unknown email takes as long as a real one.
const DUMMY = 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

export class Hasher {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    let body;
    try { body = await request.json(); } catch { return Response.json({ error: 'bad body' }, { status: 400 }); }
    const pw = typeof body.password === 'string' ? body.password : '';
    if (!pw || pw.length > 1000) return Response.json({ error: 'bad password' }, { status: 400 });
    if (body.op === 'hash') return Response.json({ hash: await hashPassword(pw) });
    if (body.op === 'verify') {
      const ok = await verifyPassword(pw, body.hash || DUMMY);
      return Response.json({ ok: ok && Boolean(body.hash) });
    }
    return Response.json({ error: 'bad op' }, { status: 400 });
  }
}
