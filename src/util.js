// Small helpers shared by the Worker and the Durable Objects. No dependencies.

export const APP_VERSION = '1.0.5';
export const LANGS = ['en', 'hi', 'gu'];
export const KINDS = ['home', 'shop'];
export const MODES = ['board', 'photos', 'slides', 'token'];
export const TIMEZONES = [
  'Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Dhaka', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo',
  'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
  'America/Toronto', 'Australia/Sydney', 'Pacific/Auckland', 'Africa/Nairobi', 'UTC',
];

const enc = new TextEncoder();

// ---------- ids and tokens ----------

const B32 = 'abcdefghjkmnpqrstuvwxyz23456789'; // 31 symbols with no 0/o, 1/l/i look-alikes

export function randomId(prefix, length = 15) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = prefix;
  for (let i = 0; i < length; i++) out += B32[bytes[i] % B32.length];
  return out;
}

export function randomToken(bytes = 32) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

// 6 digits for TV pairing. Rejection sampling keeps every code equally likely.
export function randomDigits(n) {
  let out = '';
  while (out.length < n) {
    const b = crypto.getRandomValues(new Uint8Array(1))[0];
    if (b < 250) out += String(b % 10);
  }
  return out;
}

// Recovery code: 16 letters and digits in 4 groups, about 79 bits.
export function recoveryCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let s = '';
  for (let i = 0; i < 16; i++) {
    s += alphabet[bytes[i] % 32];
    if (i % 4 === 3 && i < 15) s += '-';
  }
  return s;
}

export function normaliseRecovery(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').slice(0, 32);
}

export function b64url(bytes) {
  let s = '';
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256hex(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hmac(key, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(text));
  return b64url(new Uint8Array(sig)).slice(0, 22);
}

export function safeEqual(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ---------- text validation ----------

// Control characters and bidi overrides are removed. ZWJ and ZWNJ stay: Hindi and Gujarati need them.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export function charCount(s) {
  let n = 0;
  for (const _ of s) n++; // code points, so a Hindi letter with a matra counts as written
  return n;
}

// Returns the cleaned string, or throws a 400 with the field name and limits.
export function text(value, field, { min = 0, max, lines = false } = {}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw badInput(field, 'type');
  let s = value.normalize('NFC').replace(CONTROL, '').replace(/\r\n?/g, '\n');
  s = lines ? s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ');
  s = s.trim();
  // Text made only of invisible joiners or spaces counts as empty.
  if (!/[^\s\u200B-\u200D\u2060\u00AD\u034F]/.test(s)) s = '';
  const n = charCount(s);
  if (n < min) throw badInput(field, min <= 1 ? 'required' : 'short', { min, max });
  if (max !== undefined && n > max) throw badInput(field, 'long', { min, max });
  return s;
}

export function oneOf(value, field, list, fallback) {
  if (value === undefined && fallback !== undefined) return fallback;
  if (!list.includes(value)) throw badInput(field, 'choice');
  return value;
}

export function int(value, field, min, max) {
  const n = typeof value === 'number' ? value : (typeof value === 'string' && /^-?\d{1,6}$/.test(value.trim()) ? Number(value.trim()) : NaN);
  if (!Number.isInteger(n) || n < min || n > max) throw badInput(field, 'number', { min, max });
  return n;
}

export function bool(value, field) {
  if (typeof value !== 'boolean') throw badInput(field, 'type');
  return value;
}

export function email(value) {
  const s = text(value, 'email', { min: 3, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw badInput('email', 'email');
  return s;
}

export function password(value, field = 'password') {
  if (typeof value !== 'string') throw badInput(field, 'required');
  const n = charCount(value);
  if (n < 8) throw badInput(field, 'short', { min: 8 });
  if (n > 200) throw badInput(field, 'long', { max: 200 });
  return value;
}

export function upiId(value) {
  const s = text(value, 'upiId', { max: 100 }).replace(/\s/g, '');
  if (!s) return '';
  if (!/^[A-Za-z0-9._-]{2,80}@[A-Za-z][A-Za-z0-9.-]{1,40}$/.test(s)) throw badInput('upiId', 'upi');
  return s;
}

export function hhmm(value, field = 'time') {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw badInput(field, 'time');
  return value;
}

export function ymd(value, field = 'date') {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw badInput(field, 'date');
  const d = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw badInput(field, 'date');
  return value;
}

// ---------- errors ----------

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const FIELD_MESSAGES = {
  required: (f) => `Please fill in ${f}.`,
  short: (f, x) => `${f} needs at least ${x.min} characters.`,
  long: (f, x) => `${f} can have up to ${x.max} characters.`,
  type: (f) => `${f} is not in the right form.`,
  choice: (f) => `Pick one of the options for ${f}.`,
  number: (f, x) => `${f} must be a whole number from ${x.min} to ${x.max}.`,
  email: () => 'Enter a full email address, like name@example.com.',
  upi: () => 'Enter a UPI ID like shopname@okhdfcbank.',
  time: () => 'Enter a time like 21:00.',
  date: () => 'Enter a real date.',
};

export function badInput(field, reason, limits = {}) {
  const msg = (FIELD_MESSAGES[reason] || FIELD_MESSAGES.type)(field, limits);
  return new ApiError(400, 'invalid', msg, { field, reason, ...limits });
}

// ---------- time ----------

// Minutes east of UTC for a time zone at a moment, for TVs whose own clock or zone may be wrong.
export function tzOffsetMinutes(tz, at = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(at);
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
    return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
  } catch {
    return 330;
  }
}

export function indiaDay(at = new Date()) {
  return new Date(at.getTime() + 330 * 60000).toISOString().slice(0, 10);
}

// ---------- user agent ----------

export function deviceLabel(ua) {
  ua = String(ua || '');
  if (/Tizen/i.test(ua)) return 'Samsung TV';
  if (/Web0S|webOS|NetCast/i.test(ua)) return 'LG TV';
  if (/AFT[A-Z0-9]|Silk/i.test(ua)) return 'Fire TV';
  if (/BRAVIA/i.test(ua)) return 'Sony TV';
  if (/Android TV|GoogleTV|\bTV\b.*Android|Android.*\bTV\b|SMART-TV|SmartTV|HbbTV|VIDAA/i.test(ua)) return 'Smart TV';
  if (/CrKey/i.test(ua)) return 'Chromecast';
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'Tablet';
  if (/iPhone|Android.*Mobile/i.test(ua)) return 'Phone';
  if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return 'Computer';
  return 'Browser';
}
