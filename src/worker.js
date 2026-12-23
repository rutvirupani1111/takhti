// Takhti Worker: the API, sign-in and tenancy. Pages and images in public/ are static assets and
// never run this code (see wrangler.jsonc). Board content lives in one BoardRoom Durable Object per
// board; accounts, boards and members live in Neon Postgres.
import {
  APP_VERSION, LANGS, KINDS, MODES, TIMEZONES, ApiError, text, oneOf, email as cleanEmail, password as cleanPassword,
  upiId as cleanUpi, randomId, randomToken, randomDigits, recoveryCode, normaliseRecovery, sha256hex, safeEqual, indiaDay,
} from './util.js';
import { makeDb, rateLimit, DbError } from './db.js';
import { qrPath } from './qr.js';
import { ask } from './ai.js';
import { DEMO_HOURS } from './demo.js';

export { BoardRoom } from './board-room.js';
export { PairRoom } from './pair-room.js';
export { Hasher } from './hasher.js';

const SESSION_DAYS = 30;
const TV_COOKIE_DAYS = 400;
const LIMITS = { boardsOwned: 10, members: 20, invites: 5, inviteDays: 7, inviteUses: 10 };
const AI_DAILY = 20;
const AI_DAILY_DEMO = 5;
const MAX_JSON = 20000;
const MAX_PHOTO = 1600000;

const API_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

// ---------- small helpers ----------

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...API_HEADERS, ...headers } });
}

function getCookie(request, name) {
  const all = request.headers.get('cookie') || '';
  for (const part of all.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

function cookie(env, name, value, maxAgeSec) {
  const secure = env.DEV === '1' ? '' : '; Secure';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

function room(env, id) { return env.BOARDS.get(env.BOARDS.idFromName(id)); }
function pairRoom(env, code) { return env.PAIRS.get(env.PAIRS.idFromName('pair:' + code)); }

async function hasher(env, payload) {
  const stub = env.HASHER.get(env.HASHER.idFromName('h' + Math.floor(Math.random() * 4)));
  const res = await stub.fetch('https://hasher/', { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } });
  if (!res.ok) throw new ApiError(503, 'busy', 'We could not check the password just now. Please try again.');
  return res.json();
}

const hashPassword = async (env, pw) => (await hasher(env, { op: 'hash', password: pw })).hash;
const checkPassword = async (env, pw, hash) => (await hasher(env, { op: 'verify', password: pw, hash: hash || '' })).ok === true;

function enc(obj) { return encodeURIComponent(JSON.stringify(obj)); }

function boardJson(r) {
  return { id: r.id, name: r.name, kind: r.kind, lang: r.lang, tz: r.tz, upiId: r.upi_id || '', upiName: r.upi_name || '' };
}

function userJson(r) {
  return { id: r.id, name: r.name, email: r.email, lang: r.lang };
}

function slowDown(wait) {
  const mins = Math.max(1, Math.ceil(wait / 60));
  return new ApiError(429, 'slow_down', `Too many tries. Please wait ${mins} minute${mins === 1 ? '' : 's'} and try again.`, { wait });
}

const ID_RE = /^[a-z2-9]{1,40}$/;

// ---------- request context ----------

class Ctx {
  constructor(request, env, ctx, url) {
    this.request = request;
    this.env = env;
    this.ctx = ctx;
    this.url = url;
    this.setCookies = [];
    this._db = null;
    this._session = undefined;
  }

  db() { return this._db || (this._db = makeDb(this.env.DATABASE_URL)); }

  ip() { return this.request.headers.get('cf-connecting-ip') || '127.0.0.1'; }

  async ipKey() {
    if (!this._ipKey) this._ipKey = (await sha256hex((this.env.IP_SALT || 'takhti-dev') + '|' + this.ip())).slice(0, 24);
    return this._ipKey;
  }

  async body() {
    const declared = Number(this.request.headers.get('content-length') || 0);
    if (declared > MAX_JSON) throw new ApiError(413, 'too_big', 'That is too much text at once.');
    const raw = await this.request.text();
    if (raw.length > MAX_JSON) throw new ApiError(413, 'too_big', 'That is too much text at once.');
    if (!raw) return {};
    let b;
    try { b = JSON.parse(raw); } catch { throw new ApiError(400, 'bad_body', 'The request was not in the right form.'); }
    if (!b || typeof b !== 'object' || Array.isArray(b)) throw new ApiError(400, 'bad_body', 'The request was not in the right form.');
    return b;
  }

  async session() {
    if (this._session !== undefined) return this._session;
    const sid = getCookie(this.request, 'tk_sid');
    if (!sid || sid.length > 80) return (this._session = null);
    const th = await sha256hex(sid);
    const row = await this.db().one(
      `select u.id, u.email, u.name, u.lang, (s.seen_at < now() - interval '1 day') as stale
       from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [th]);
    if (!row) return (this._session = null);
    if (row.stale) {
      this.ctx.waitUntil(this.db().query(
        `update sessions set seen_at = now(), expires_at = now() + interval '${SESSION_DAYS} days' where token_hash = $1`, [th]).catch(() => {}));
      this.setCookies.push(cookie(this.env, 'tk_sid', sid, SESSION_DAYS * 86400));
    }
    return (this._session = { user: userJson(row), tokenHash: th });
  }

  async needUser() {
    const s = await this.session();
    if (!s) throw new ApiError(401, 'signin', 'Please sign in again.');
    return s;
  }

  async newSession(userId) {
    const token = randomToken(32);
    await this.db().query(
      `insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`,
      [await sha256hex(token), userId]);
    this.setCookies.push(cookie(this.env, 'tk_sid', token, SESSION_DAYS * 86400));
    if (Math.random() < 0.05) this.ctx.waitUntil(cleanup(this.db()));
  }

  // Who may touch this board, and the headers that tell its Durable Object.
  async access(boardId, { owner = false } = {}) {
    if (!ID_RE.test(boardId)) throw new ApiError(404, 'no_board', 'This board does not exist or you are not in it.');
    if (boardId[0] === 'd') {
      const raw = getCookie(this.request, 'tk_demo');
      const [id, secret] = raw.split('.');
      if (id !== boardId || !secret) throw new ApiError(404, 'no_board', 'This demo has ended. Start a new one.');
      const you = { en: 'You', hi: 'आप', gu: 'તમે' }[(this.request.headers.get('x-lang') || '').slice(0, 2)] || 'You';
      const actor = { id: 'guest', name: you, role: 'owner' };
      return { boardId, demo: true, role: 'owner', user: actor, board: null, headers: { 'x-actor': enc(actor), 'x-demo-secret': secret } };
    }
    if (boardId[0] !== 'b') throw new ApiError(404, 'no_board', 'This board does not exist or you are not in it.');
    const sid = getCookie(this.request, 'tk_sid');
    if (!sid || sid.length > 80) throw new ApiError(401, 'signin', 'Please sign in again.');
    const row = await this.db().one(
      `select u.id as user_id, u.email, u.name as user_name, u.lang as user_lang, m.role,
              b.id, b.name, b.kind, b.lang, b.tz, b.upi_id, b.upi_name
       from sessions s join users u on u.id = s.user_id
       left join members m on m.user_id = u.id and m.board_id = $2
       left join boards b on b.id = m.board_id
       where s.token_hash = $1 and s.expires_at > now()`, [await sha256hex(sid), boardId]);
    if (!row) throw new ApiError(401, 'signin', 'Please sign in again.');
    if (!row.role) throw new ApiError(404, 'no_board', 'This board does not exist or you are not in it.');
    if (owner && row.role !== 'owner') throw new ApiError(403, 'owner_only', 'Only the owner of this board can do this.');
    const user = { id: row.user_id, name: row.user_name, email: row.email, lang: row.user_lang };
    const actor = { id: row.user_id, name: row.user_name, role: row.role };
    const boardRow = { id: row.id, name: row.name, kind: row.kind, lang: row.lang, tz: row.tz, upi_id: row.upi_id, upi_name: row.upi_name };
    return { boardId, demo: false, role: row.role, user, board: boardRow, headers: { 'x-actor': enc(actor), 'x-board': enc(boardRow) } };
  }

  // Call the board's Durable Object with the caller's identity.
  roomFetch(a, path, init = {}) {
    const headers = new Headers(init.headers || {});
    for (const [k, v] of Object.entries(a.headers)) headers.set(k, v);
    const rid = this.request.headers.get('x-request-id');
    if (rid && /^[A-Za-z0-9-]{8,64}$/.test(rid)) headers.set('x-request-id', rid);
    return room(this.env, a.boardId).fetch('https://room' + path, { method: init.method || 'GET', headers, body: init.body });
  }

  async roomJson(a, path, body) {
    const res = await this.roomFetch(a, path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const out = await res.json();
    if (!res.ok) throw new ApiError(res.status, out.error || 'server', out.message || 'Something went wrong.', out);
    return out;
  }
}

async function cleanup(db) {
  try {
    await db.tx([
      ['delete from sessions where expires_at < now()'],
      [`delete from rate_limits where window_start < now() - interval '1 day'`],
      [`delete from invites where expires_at < now() - interval '30 days'`],
      [`delete from ai_usage where day < (now() - interval '40 days')::date`],
    ]);
  } catch (err) { console.error('cleanup failed', err && err.message); }
}

// ---------- routes ----------

const routes = [];
function route(method, pattern, handler, opts = {}) {
  routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), handler, opts });
}

route('GET', '/api/health', async () => json({ ok: true, version: APP_VERSION }));

// ----- accounts -----

route('POST', '/api/signup', async (c) => {
  const b = await c.body();
  const name = text(b.name, 'name', { min: 1, max: 60 });
  const mail = cleanEmail(b.email);
  const pw = cleanPassword(b.password);
  const lang = oneOf(b.lang, 'lang', LANGS, 'en');
  let board = null;
  if (b.board && typeof b.board === 'object') {
    board = { name: text(b.board.name, 'boardName', { min: 1, max: 60 }), kind: oneOf(b.board.kind, 'kind', KINDS, 'home') };
  }
  const db = c.db();
  const wait = await rateLimit(db, [['signup:' + await c.ipKey(), 3600, 20]]);
  if (wait) throw slowDown(wait);
  if (await db.one('select 1 as x from users where email = $1', [mail])) {
    throw new ApiError(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { field: 'email' });
  }
  const hash = await hashPassword(c.env, pw);
  const code = recoveryCode();
  const userId = randomId('u');
  const token = randomToken(32);
  const stmts = [
    ['insert into users (id, email, name, pass_hash, recovery_hash, lang) values ($1, $2, $3, $4, $5, $6)',
      [userId, mail, name, hash, await sha256hex(normaliseRecovery(code)), lang]],
    [`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`, [await sha256hex(token), userId]],
  ];
  let boardRow = null;
  if (board) {
    boardRow = { id: randomId('b'), name: board.name, kind: board.kind, lang, tz: 'Asia/Kolkata', upi_id: null, upi_name: null };
    stmts.push(['insert into boards (id, name, kind, lang, tz, owner_id) values ($1, $2, $3, $4, $5, $6)', [boardRow.id, boardRow.name, boardRow.kind, lang, boardRow.tz, userId]]);
    stmts.push(["insert into members (board_id, user_id, role) values ($1, $2, 'owner')", [boardRow.id, userId]]);
  }
  try {
    await db.tx(stmts);
  } catch (err) {
    if (err instanceof DbError && err.code === '23505') throw new ApiError(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { field: 'email' });
    throw err;
  }
  c.setCookies.push(cookie(c.env, 'tk_sid', token, SESSION_DAYS * 86400));
  if (boardRow) await initRoom(c.env, boardRow);
  return json({ user: { id: userId, name, email: mail, lang }, board: boardRow ? boardJson(boardRow) : null, recoveryCode: code }, 201);
});

async function initRoom(env, boardRow, extra = {}) {
  const res = await room(env, boardRow.id).fetch('https://room/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({
      board: { id: boardRow.id, name: boardRow.name, kind: boardRow.kind, lang: boardRow.lang, tz: boardRow.tz, upi: boardRow.upi_id ? { id: boardRow.upi_id, name: boardRow.upi_name || '' } : null },
    }, extra)),
  });
  if (!res.ok) console.error('room init failed', res.status);
}

route('POST', '/api/signin', async (c) => {
  const b = await c.body();
  const mail = cleanEmail(b.email);
  if (typeof b.password !== 'string' || !b.password || b.password.length > 400) throw new ApiError(400, 'invalid', 'Enter your password.', { field: 'password' });
  const db = c.db();
  const wait = await rateLimit(db, [['signin:' + await c.ipKey(), 900, 60], ['signin:' + await sha256hex(mail), 900, 10]]);
  if (wait) throw slowDown(wait);
  const u = await db.one('select id, email, name, lang, pass_hash from users where email = $1', [mail]);
  const ok = await checkPassword(c.env, b.password, u ? u.pass_hash : '');
  if (!u || !ok) throw new ApiError(401, 'wrong_login', 'The email or password is wrong.');
  await c.newSession(u.id);
  return json({ user: userJson(u) });
});

route('POST', '/api/signout', async (c) => {
  const sid = getCookie(c.request, 'tk_sid');
  if (sid && sid.length <= 80) await c.db().query('delete from sessions where token_hash = $1', [await sha256hex(sid)]);
  c.setCookies.push(cookie(c.env, 'tk_sid', '', 0));
  return json({ ok: true });
});

route('POST', '/api/reset', async (c) => {
  const b = await c.body();
  const mail = cleanEmail(b.email);
  const code = normaliseRecovery(b.code);
  const pw = cleanPassword(b.password);
  const db = c.db();
  const wait = await rateLimit(db, [['reset:' + await c.ipKey(), 3600, 10], ['reset:' + await sha256hex(mail), 3600, 5]]);
  if (wait) throw slowDown(wait);
  const u = await db.one('select id, email, name, lang, recovery_hash from users where email = $1', [mail]);
  if (!u || code.length !== 16 || !safeEqual(await sha256hex(code), u.recovery_hash)) {
    throw new ApiError(400, 'wrong_code', 'The email or recovery code is wrong.', { field: 'code' });
  }
  const hash = await hashPassword(c.env, pw);
  const next = recoveryCode();
  const token = randomToken(32);
  await db.tx([
    ['update users set pass_hash = $2, recovery_hash = $3, updated_at = now() where id = $1', [u.id, hash, await sha256hex(normaliseRecovery(next))]],
    ['delete from sessions where user_id = $1', [u.id]],
    [`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`, [await sha256hex(token), u.id]],
  ]);
  c.setCookies.push(cookie(c.env, 'tk_sid', token, SESSION_DAYS * 86400));
  return json({ user: userJson(u), recoveryCode: next });
});

route('GET', '/api/me', async (c) => {
  const s = await c.session();
  if (!s) return json({ user: null, version: APP_VERSION });
  const boards = await c.db().query(
    `select b.id, b.name, b.kind, m.role from members m join boards b on b.id = m.board_id
     where m.user_id = $1 order by m.joined_at, b.id limit 50`, [s.user.id]);
  return json({ user: s.user, boards, version: APP_VERSION });
});

route('POST', '/api/me', async (c) => {
  const s = await c.needUser();
  const b = await c.body();
  const name = b.name !== undefined ? text(b.name, 'name', { min: 1, max: 60 }) : s.user.name;
  const lang = b.lang !== undefined ? oneOf(b.lang, 'lang', LANGS) : s.user.lang;
  const u = await c.db().one('update users set name = $2, lang = $3, updated_at = now() where id = $1 returning id, email, name, lang', [s.user.id, name, lang]);
  return json({ user: userJson(u) });
});

route('POST', '/api/me/password', async (c) => {
  const s = await c.needUser();
  const b = await c.body();
  const pw = cleanPassword(b.password);
  const db = c.db();
  const wait = await rateLimit(db, [['pwchange:' + s.user.id, 3600, 10]]);
  if (wait) throw slowDown(wait);
  const u = await db.one('select pass_hash from users where id = $1', [s.user.id]);
  if (!(await checkPassword(c.env, String(b.current || ''), u.pass_hash))) throw new ApiError(400, 'wrong_password', 'Your current password is wrong.', { field: 'current' });
  await db.tx([
    ['update users set pass_hash = $2, updated_at = now() where id = $1', [s.user.id, await hashPassword(c.env, pw)]],
    ['delete from sessions where user_id = $1 and token_hash <> $2', [s.user.id, s.tokenHash]],
  ]);
  return json({ ok: true });
});

route('POST', '/api/me/recovery', async (c) => {
  const s = await c.needUser();
  const b = await c.body();
  const db = c.db();
  const wait = await rateLimit(db, [['recovery:' + s.user.id, 3600, 10]]);
  if (wait) throw slowDown(wait);
  const u = await db.one('select pass_hash from users where id = $1', [s.user.id]);
  if (!(await checkPassword(c.env, String(b.password || ''), u.pass_hash))) throw new ApiError(400, 'wrong_password', 'Your password is wrong.', { field: 'password' });
  const next = recoveryCode();
  await db.query('update users set recovery_hash = $2, updated_at = now() where id = $1', [s.user.id, await sha256hex(normaliseRecovery(next))]);
  return json({ recoveryCode: next });
});

route('POST', '/api/me/delete', async (c) => {
  const s = await c.needUser();
  const b = await c.body();
  const db = c.db();
  const u = await db.one('select pass_hash from users where id = $1', [s.user.id]);
  if (!(await checkPassword(c.env, String(b.password || ''), u.pass_hash))) throw new ApiError(400, 'wrong_password', 'Your password is wrong.', { field: 'password' });
  const owned = (await db.query('select id from boards where owner_id = $1', [s.user.id])).map((r) => r.id);
  const joined = (await db.query("select board_id from members where user_id = $1 and role = 'member'", [s.user.id])).map((r) => r.board_id);
  await db.tx([
    ['delete from boards where owner_id = $1', [s.user.id]],
    ['delete from users where id = $1', [s.user.id]],
  ]);
  c.ctx.waitUntil(Promise.all([
    ...owned.map((id) => room(c.env, id).fetch('https://room/wipe', { method: 'POST' }).catch(() => {})),
    ...joined.map((id) => room(c.env, id).fetch('https://room/kick', { method: 'POST', body: JSON.stringify({ userId: s.user.id }) }).catch(() => {})),
  ]));
  c.setCookies.push(cookie(c.env, 'tk_sid', '', 0));
  return json({ ok: true, deletedBoards: owned.length });
});

// ----- boards -----

route('GET', '/api/boards', async (c) => {
  const s = await c.needUser();
  const limit = Math.min(Math.max(Number.parseInt(c.url.searchParams.get('limit'), 10) || 20, 1), 50);
  const cursor = c.url.searchParams.get('cursor') || '';
  const m = /^(\d{10,16})~([a-z2-9]{1,40})$/.exec(cursor);
  const rows = await c.db().query(
    `select b.id, b.name, b.kind, m.role, (extract(epoch from m.joined_at) * 1000)::bigint as joined
     from members m join boards b on b.id = m.board_id
     where m.user_id = $1 and ($2::bigint is null or ((extract(epoch from m.joined_at) * 1000)::bigint, b.id) > ($2::bigint, $3))
     order by m.joined_at, b.id limit $4`, [s.user.id, m ? m[1] : null, m ? m[2] : '', limit + 1]);
  const more = rows.length > limit;
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return json({ boards: page.map((r) => ({ id: r.id, name: r.name, kind: r.kind, role: r.role })), next: more && last ? `${last.joined}~${last.id}` : null });
});

route('POST', '/api/boards', async (c) => {
  const s = await c.needUser();
  const b = await c.body();
  const name = text(b.name, 'boardName', { min: 1, max: 60 });
  const kind = oneOf(b.kind, 'kind', KINDS, 'home');
  const lang = oneOf(b.lang, 'lang', LANGS, s.user.lang);
  const tz = oneOf(b.tz, 'tz', TIMEZONES, 'Asia/Kolkata');
  const db = c.db();
  const owned = await db.one('select count(*)::int as n from boards where owner_id = $1', [s.user.id]);
  if (owned.n >= LIMITS.boardsOwned) throw new ApiError(409, 'limit', `You can own up to ${LIMITS.boardsOwned} boards.`);
  const row = { id: randomId('b'), name, kind, lang, tz, upi_id: null, upi_name: null };
  await db.tx([
    ['insert into boards (id, name, kind, lang, tz, owner_id) values ($1, $2, $3, $4, $5, $6)', [row.id, name, kind, lang, tz, s.user.id]],
    ["insert into members (board_id, user_id, role) values ($1, $2, 'owner')", [row.id, s.user.id]],
  ]);
  await initRoom(c.env, row);
  return json({ board: boardJson(row), role: 'owner' }, 201);
});

route('GET', '/api/boards/:id', async (c, p) => {
  const a = await c.access(p.id);
  if (a.demo) {
    const out = await c.roomJson(a, '/sync');
    const d = out.board;
    return json({ board: { id: d.id, name: d.name, kind: d.kind, lang: d.lang, tz: d.tz, upiId: d.upi && !d.upi.sample ? d.upi.id : '', upiName: d.upi && !d.upi.sample ? d.upi.name : '', demo: d.demo }, role: 'owner', me: a.user });
  }
  return json({ board: boardJson(a.board), role: a.role, me: a.user });
});

route('POST', '/api/boards/:id', async (c, p) => {
  const a = await c.access(p.id, { owner: true });
  const b = await c.body();
  let cur = a.board;
  if (a.demo) {
    const d = (await c.roomJson(a, '/sync')).board;
    cur = { id: d.id, name: d.name, kind: d.kind, lang: d.lang, tz: d.tz, upi_id: d.upi && !d.upi.sample ? d.upi.id : null, upi_name: d.upi && !d.upi.sample ? d.upi.name : null };
  }
  const next = {
    id: cur.id,
    name: b.name !== undefined ? text(b.name, 'boardName', { min: 1, max: 60 }) : cur.name,
    kind: b.kind !== undefined ? oneOf(b.kind, 'kind', KINDS) : cur.kind,
    lang: b.lang !== undefined ? oneOf(b.lang, 'lang', LANGS) : cur.lang,
    tz: b.tz !== undefined ? oneOf(b.tz, 'tz', TIMEZONES) : cur.tz,
    upi_id: b.upiId !== undefined ? (cleanUpi(b.upiId) || null) : cur.upi_id,
    upi_name: b.upiName !== undefined ? (text(b.upiName, 'upiName', { max: 50 }) || null) : cur.upi_name,
  };
  if (!a.demo) {
    await c.db().query(
      'update boards set name = $2, kind = $3, lang = $4, tz = $5, upi_id = $6, upi_name = $7, updated_at = now() where id = $1',
      [next.id, next.name, next.kind, next.lang, next.tz, next.upi_id, next.upi_name]);
  }
  a.headers['x-board'] = enc(next);
  await c.roomJson(a, '/sync');
  return json({ board: boardJson(next) });
});

route('POST', '/api/boards/:id/delete', async (c, p) => {
  const a = await c.access(p.id, { owner: true });
  if (a.demo) throw new ApiError(400, 'demo', 'The demo cannot be deleted. Use Start again instead.');
  const b = await c.body();
  const typed = typeof b.confirm === 'string' ? b.confirm.trim().toLowerCase() : '';
  if (typed !== a.board.name.trim().toLowerCase()) throw new ApiError(400, 'confirm', 'Type the board name exactly to delete it.', { field: 'confirm' });
  await c.db().query('delete from boards where id = $1', [a.boardId]);
  await room(c.env, a.boardId).fetch('https://room/wipe', { method: 'POST' });
  return json({ ok: true });
});

route('POST', '/api/boards/:id/leave', async (c, p) => {
  const a = await c.access(p.id);
  if (a.demo) throw new ApiError(400, 'demo', 'This is a demo board.');
  if (a.role === 'owner') throw new ApiError(409, 'owner_leave', 'You own this board. Make someone else the owner first, or delete the board.');
  await c.db().query('delete from members where board_id = $1 and user_id = $2', [a.boardId, a.user.id]);
  await room(c.env, a.boardId).fetch('https://room/kick', { method: 'POST', body: JSON.stringify({ userId: a.user.id }) });
  return json({ ok: true });
});

route('GET', '/api/boards/:id/members', async (c, p) => {
  const a = await c.access(p.id);
  if (a.demo) return json({ members: [{ id: 'guest', name: 'You', role: 'owner', me: true }], next: null, total: 1 });
  const limit = Math.min(Math.max(Number.parseInt(c.url.searchParams.get('limit'), 10) || 20, 1), 50);
  const cursor = c.url.searchParams.get('cursor') || '';
  const m = /^(\d{10,16})~([a-z2-9]{1,40})$/.exec(cursor);
  const db = c.db();
  const rows = await db.query(
    `select u.id, u.name, u.email, m.role, (extract(epoch from m.joined_at) * 1000)::bigint as joined
     from members m join users u on u.id = m.user_id
     where m.board_id = $1 and ($2::bigint is null or ((extract(epoch from m.joined_at) * 1000)::bigint, u.id) > ($2::bigint, $3))
     order by m.joined_at, u.id limit $4`, [a.boardId, m ? m[1] : null, m ? m[2] : '', limit + 1]);
  const total = await db.one('select count(*)::int as n from members where board_id = $1', [a.boardId]);
  const more = rows.length > limit;
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return json({
    members: page.map((r) => ({ id: r.id, name: r.name, role: r.role, me: r.id === a.user.id, email: a.role === 'owner' ? r.email : undefined, joined: Number(r.joined) })),
    next: more && last ? `${last.joined}~${last.id}` : null,
    total: total.n,
  });
});

route('POST', '/api/boards/:id/members/:uid/remove', async (c, p) => {
  const a = await c.access(p.id, { owner: true });
  if (a.demo) throw new ApiError(400, 'demo', 'This is a demo board.');
  if (p.uid === a.user.id) throw new ApiError(409, 'owner_leave', 'You own this board. Make someone else the owner first, or delete the board.');
  const r = await c.db().one('delete from members where board_id = $1 and user_id = $2 returning user_id', [a.boardId, p.uid]);
  if (!r) throw new ApiError(404, 'gone', 'This person is not in the board any more.');
  await room(c.env, a.boardId).fetch('https://room/kick', { method: 'POST', body: JSON.stringify({ userId: p.uid }) });
  return json({ ok: true });
});

route('POST', '/api/boards/:id/members/:uid/owner', async (c, p) => {
  const a = await c.access(p.id, { owner: true });
  if (a.demo) throw new ApiError(400, 'demo', 'This is a demo board.');
  if (p.uid === a.user.id) return json({ ok: true });
  const db = c.db();
  const target = await db.one('select user_id from members where board_id = $1 and user_id = $2', [a.boardId, p.uid]);
  if (!target) throw new ApiError(404, 'gone', 'This person is not in the board any more.');
  await db.tx([
    ["update members set role = 'member' where board_id = $1 and user_id = $2", [a.boardId, a.user.id]],
    ["update members set role = 'owner' where board_id = $1 and user_id = $2", [a.boardId, p.uid]],
    ['update boards set owner_id = $2, updated_at = now() where id = $1', [a.boardId, p.uid]],
  ]);
  return json({ ok: true });
});

// ----- invites -----

route('GET', '/api/boards/:id/invites', async (c, p) => {
  const a = await c.access(p.id, { owner: true });
  if (a.demo) return json({ invites: [] });
  const rows = await c.db().query(
    `select id, uses, max_uses, (extract(epoch from created_at) * 1000)::bigint as created, (extract(epoch from expires_at) * 1000)::bigint as expires
     from invites where board_id = $1 and revoked_at is null and expires_at > now() and uses < max_uses order by created_at desc limit 20`, [a.boardId]);
  return json({ invites: rows.map((r) => ({ id: r.id, uses: r.uses, max: r.max_uses, created: Number(r.created), expires: Number(r.expires) })) });
});

route('POST', '/api/boards/:id/invites', async (c, p) => {
  const a = await c.access(p.id, { owner: true });
  if (a.demo) throw new ApiError(400, 'demo', 'Make your own board to invite family or staff.');
  const db = c.db();
  const active = await db.one('select count(*)::int as n from invites where board_id = $1 and revoked_at is null and expires_at > now() and uses < max_uses', [a.boardId]);
  if (active.n >= LIMITS.invites) throw new ApiError(409, 'limit', `You can have ${LIMITS.invites} invite links at a time. Cancel an old one first.`);
  const code = randomToken(12);
  const id = randomId('i', 12);
  const row = await db.one(
    `insert into invites (id, code_hash, board_id, created_by, expires_at, max_uses) values ($1, $2, $3, $4, now() + interval '${LIMITS.inviteDays} days', $5)
     returning (extract(epoch from expires_at) * 1000)::bigint as expires`, [id, await sha256hex(code), a.boardId, a.user.id, LIMITS.inviteUses]);
  return json({ invite: { id, url: `${c.url.origin}/j/${code}`, uses: 0, max: LIMITS.inviteUses, expires: Number(row.expires) } }, 201);
});

route('POST', '/api/boards/:id/invites/:iid/cancel', async (c, p) => {
  const a = await c.access(p.id, { owner: true });
  if (a.demo) throw new ApiError(400, 'demo', 'This is a demo board.');
  await c.db().query('update invites set revoked_at = now() where id = $1 and board_id = $2', [p.iid, a.boardId]);
  return json({ ok: true });
});

route('GET', '/api/invites/:code', async (c, p) => {
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(p.code)) throw new ApiError(404, 'invite_invalid', 'This invite link is not valid any more. Ask for a new one.');
  const db = c.db();
  const wait = await rateLimit(db, [['invite:' + await c.ipKey(), 600, 60]]);
  if (wait) throw slowDown(wait);
  const r = await db.one(
    `select b.id, b.name, b.kind, u.name as from_name from invites i join boards b on b.id = i.board_id join users u on u.id = i.created_by
     where i.code_hash = $1 and i.revoked_at is null and i.expires_at > now() and i.uses < i.max_uses`, [await sha256hex(p.code)]);
  if (!r) throw new ApiError(404, 'invite_invalid', 'This invite link is not valid any more. Ask for a new one.');
  return json({ board: { name: r.name, kind: r.kind }, from: r.from_name });
});

route('POST', '/api/invites/:code/accept', async (c, p) => {
  const s = await c.needUser();
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(p.code)) throw new ApiError(404, 'invite_invalid', 'This invite link is not valid any more. Ask for a new one.');
  const db = c.db();
  const wait = await rateLimit(db, [['join:' + s.user.id, 3600, 30]]);
  if (wait) throw slowDown(wait);
  const codeHash = await sha256hex(p.code);
  const info = await db.one(
    `select i.board_id, b.name, b.kind,
            exists (select 1 from members m where m.board_id = i.board_id and m.user_id = $2) as already,
            (select count(*)::int from members m where m.board_id = i.board_id) as n
     from invites i join boards b on b.id = i.board_id
     where i.code_hash = $1 and i.revoked_at is null and i.expires_at > now() and i.uses < i.max_uses`, [codeHash, s.user.id]);
  if (!info) throw new ApiError(404, 'invite_invalid', 'This invite link is not valid any more. Ask for a new one.');
  const board = { id: info.board_id, name: info.name, kind: info.kind };
  if (info.already) return json({ board, already: true });
  if (info.n >= LIMITS.members) throw new ApiError(409, 'limit', `A board can have ${LIMITS.members} people.`);
  const joined = await db.one(
    `with inv as (
       update invites set uses = uses + 1
       where code_hash = $1 and revoked_at is null and expires_at > now() and uses < max_uses
       returning board_id
     )
     insert into members (board_id, user_id, role) select board_id, $2, 'member' from inv
     on conflict do nothing returning board_id`, [codeHash, s.user.id]);
  if (!joined) {
    const again = await db.one('select 1 as x from members where board_id = $1 and user_id = $2', [board.id, s.user.id]);
    if (again) return json({ board, already: true });
    throw new ApiError(404, 'invite_invalid', 'This invite link is not valid any more. Ask for a new one.');
  }
  return json({ board }, 201);
});

// ----- board content (handled by the board's Durable Object) -----

const CONTENT = /^\/(notes|reminders|slides|slide-time|photos\/[a-z0-9]+|token|message|drawing|screens\/[a-z0-9]+)(\/[a-z0-9-]+)?(\/[a-z]+)?$/;

async function contentRoute(c, boardId, rest) {
  if (rest.startsWith('/screens/create')) throw new ApiError(404, 'not_found', 'Connect a TV with the code it shows.');
  const a = await c.access(boardId);
  const res = await c.roomFetch(a, rest, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(await c.body()) });
  return new Response(res.body, { status: res.status, headers: API_HEADERS });
}

route('GET', '/api/boards/:id/state', async (c, p) => {
  const a = await c.access(p.id);
  const res = await c.roomFetch(a, '/state');
  return new Response(res.body, { status: res.status, headers: API_HEADERS });
});

route('GET', '/api/boards/:id/screens', async (c, p) => {
  const a = await c.access(p.id);
  const res = await c.roomFetch(a, '/screens');
  return new Response(res.body, { status: res.status, headers: API_HEADERS });
});

route('GET', '/api/boards/:id/photos', async (c, p) => {
  const a = await c.access(p.id);
  const q = new URLSearchParams();
  for (const k of ['cursor', 'limit']) if (c.url.searchParams.get(k)) q.set(k, c.url.searchParams.get(k).slice(0, 80));
  const res = await c.roomFetch(a, '/photos?' + q.toString());
  return new Response(res.body, { status: res.status, headers: API_HEADERS });
});

route('POST', '/api/boards/:id/photos', async (c, p) => {
  const a = await c.access(p.id);
  const len = Number(c.request.headers.get('content-length') || 0);
  if (!len) throw new ApiError(411, 'photo_empty', 'Choose a picture first.');
  if (len > MAX_PHOTO) throw new ApiError(413, 'photo_big', 'This picture is too big. Use one under 1.5 MB.');
  const wait = await rateLimit(c.db(), [['upload:' + (a.demo ? await c.ipKey() : a.user.id), 3600, a.demo ? 10 : 60]]);
  if (wait) throw slowDown(wait);
  const res = await c.roomFetch(a, '/photos', {
    method: 'POST',
    headers: { 'Content-Type': c.request.headers.get('content-type') || '', 'x-caption': (c.request.headers.get('x-caption') || '').slice(0, 1000) },
    body: await c.request.arrayBuffer(),
  });
  return new Response(res.body, { status: res.status, headers: API_HEADERS });
});

route('GET', '/api/photo/:bid/:pid', async (c, p) => {
  if (!ID_RE.test(p.bid) || !/^[a-z0-9]{6,24}$/.test(p.pid)) return new Response('Not found', { status: 404 });
  const k = (c.url.searchParams.get('k') || '').slice(0, 40);
  const res = await room(c.env, p.bid).fetch(`https://room/photo/${p.pid}?k=${encodeURIComponent(k)}`);
  return new Response(res.body, { status: res.status, headers: res.headers });
}, { raw: true });

// Pairing a TV: the phone gives the code the TV shows.
route('POST', '/api/boards/:id/screens', async (c, p) => {
  const a = await c.access(p.id);
  const b = await c.body();
  const code = String(b.code || '').replace(/\D/g, '');
  if (code.length !== 6) throw new ApiError(400, 'invalid', 'Type the 6 numbers shown on the TV.', { field: 'code' });
  const name = text(b.name, 'name', { min: 1, max: 40 });
  const mode = oneOf(b.mode, 'mode', MODES);
  const lang = oneOf(b.lang, 'lang', LANGS, 'en');
  const wait = await rateLimit(c.db(), [['pair:' + (a.demo ? 'demo' : a.user.id) + ':' + (await c.ipKey()), 600, 10], ['pairip:' + await c.ipKey(), 600, 30]]);
  if (wait) throw slowDown(wait);
  const pr = pairRoom(c.env, code);
  const claim = await pr.fetch('https://pair/claim', { method: 'POST', body: '{}' });
  const claimed = await claim.json();
  if (!claim.ok) {
    const msg = {
      code_expired: 'This code has run out or is not right. Check the TV: it shows a new code every 10 minutes.',
      code_used: 'This code was already used. The TV will show a new one.',
      code_busy: 'Someone is connecting this TV right now. Wait a few seconds and try again.',
    }[claimed.error] || 'This code did not work. Check the numbers on the TV.';
    throw new ApiError(claim.status === 404 ? 404 : 409, claimed.error || 'code_expired', msg, { field: 'code' });
  }
  let made;
  try {
    made = await c.roomJson(a, '/screens/create', { name, mode, lang, opts: b.opts, by: a.user.name, ua: claimed.ua });
  } catch (err) {
    await pr.fetch('https://pair/release', { method: 'POST', body: '{}' });
    throw err;
  }
  const boardName = a.board ? a.board.name : 'Demo board';
  const delivered = await pr.fetch('https://pair/deliver', { method: 'POST', body: JSON.stringify({ token: made.token, board: boardName }) });
  if (!delivered.ok) throw new ApiError(409, 'code_expired', 'The TV stopped waiting. Check the TV for a new code.', { field: 'code' });
  return json({ screen: made.screen, screens: made.screens }, 201);
});

route('POST', '/api/boards/:id/ask', async (c, p) => {
  const a = await c.access(p.id);
  const b = await c.body();
  const q = text(b.q, 'q', { min: 3, max: 300 });
  const show = b.show !== false;
  const db = c.db();
  const ipk = await c.ipKey();
  const wait = await rateLimit(db, a.demo
    ? [['askip:' + ipk, 3600, 8]]
    : [['ask:' + a.user.id, 3600, 12], ['askip:' + ipk, 3600, 40]]);
  if (wait) throw slowDown(wait);
  if (!c.env.GEMINI_API_KEY) throw new ApiError(503, 'ai_off', 'Ask is not available right now. Everything else works as usual.');
  const cap = a.demo ? AI_DAILY_DEMO : AI_DAILY;
  const day = indiaDay();
  const used = await db.one(
    `insert into ai_usage (board_id, day, asks) values ($1, $2, 1)
     on conflict (board_id, day) do update set asks = ai_usage.asks + 1 returning asks`, [a.boardId, day]);
  if (used.asks > cap) throw new ApiError(429, 'ai_daily', `This board has used its ${cap} questions for today. Ask again tomorrow.`, { left: 0 });
  const out = await ask(c.env, q);
  if (out.status === 'busy' || out.status === 'down' || out.status === 'off') {
    await db.query('update ai_usage set asks = greatest(asks - 1, 0) where board_id = $1 and day = $2', [a.boardId, day]);
    if (out.status === 'off') throw new ApiError(503, 'ai_off', 'Ask is not available right now. Everything else works as usual.');
    throw new ApiError(503, 'ai_busy', 'Ask is busy right now. Try again in a few minutes.');
  }
  const left = Math.max(0, cap - used.asks);
  if (out.status !== 'ok') return json({ answer: { ok: false }, left });
  if (show) await c.roomJson(a, '/ai-card', { q, title: out.title, lines: out.lines });
  return json({ answer: { ok: true, title: out.title, lines: out.lines, shown: show }, left });
});

// ----- demo -----

route('POST', '/api/demo', async (c) => {
  const b = await c.body();
  const raw = getCookie(c.request, 'tk_demo');
  const [oldId, oldSecret] = raw.split('.');
  if (oldId && oldSecret && /^d[a-z2-9]{15}$/.test(oldId)) {
    const res = await room(c.env, oldId).fetch('https://room/sync', { method: 'POST', headers: { 'x-demo-secret': oldSecret } });
    if (res.ok) {
      const d = (await res.json()).board;
      return json({ board: { id: d.id, name: d.name, kind: d.kind, demo: d.demo }, resumed: true });
    }
  }
  const wait = await rateLimit(c.db(), [['demo:' + await c.ipKey(), 3600, 30]]);
  if (wait) throw slowDown(wait);
  const kind = oneOf(b.kind, 'kind', KINDS, 'home');
  const lang = oneOf(b.lang, 'lang', LANGS, 'en');
  const id = randomId('d');
  const secret = randomToken(24);
  const expiresAt = Date.now() + DEMO_HOURS * 3600 * 1000;
  await initRoom(c.env, { id, name: 'Demo board', kind, lang, tz: 'Asia/Kolkata', upi_id: null, upi_name: null }, {
    demo: { expiresAt, secretHash: await sha256hex(secret) }, seed: true,
  });
  c.setCookies.push(cookie(c.env, 'tk_demo', `${id}.${secret}`, DEMO_HOURS * 3600));
  return json({ board: { id, name: 'Demo board', kind, demo: { expiresAt } }, resumed: false }, 201);
});

route('POST', '/api/demo/reset', async (c) => {
  const raw = getCookie(c.request, 'tk_demo');
  const [id] = raw.split('.');
  const a = await c.access(id || 'x');
  const out = await c.roomJson(a, '/demo/reset', {});
  return json({ ok: true, board: out.board });
});

// Ends a visitor's demo now instead of waiting for it to expire.
route('POST', '/api/demo/end', async (c) => {
  const raw = getCookie(c.request, 'tk_demo');
  const [id, secret] = raw.split('.');
  if (id && secret && /^d[a-z2-9]{15}$/.test(id)) {
    await room(c.env, id).fetch('https://room/demo/end', { method: 'POST', headers: { 'x-demo-secret': secret } });
  }
  c.setCookies.push(cookie(c.env, 'tk_demo', '', 0));
  return json({ ok: true });
});

// ----- TV side -----

route('POST', '/api/tv/start', async (c) => {
  const wait = await rateLimit(c.db(), [['tvstart:' + await c.ipKey(), 600, 120]]);
  if (wait) throw slowDown(wait);
  const secret = randomToken(24);
  const secretHash = await sha256hex(secret);
  for (let i = 0; i < 8; i++) {
    const code = randomDigits(6);
    const res = await pairRoom(c.env, code).fetch('https://pair/reserve', {
      method: 'POST', body: JSON.stringify({ secretHash, ua: (c.request.headers.get('user-agent') || '').slice(0, 200) }),
    });
    if (res.ok) {
      const r = await res.json();
      const url = `${c.url.origin}/p/${code}`;
      return json({ code, secret, expiresAt: r.expiresAt, now: Date.now(), url, qr: qrPath(url) }, 201);
    }
  }
  throw new ApiError(503, 'busy', 'Could not make a code just now. Trying again.');
});

route('GET', '/api/tv/status', async (c) => {
  const code = (c.url.searchParams.get('code') || '').replace(/\D/g, '').slice(0, 6);
  const s = c.url.searchParams.get('s') || '';
  if (code.length !== 6 || !s) return json({ status: 'expired' });
  const res = await pairRoom(c.env, code).fetch(`https://pair/status?h=${await sha256hex(s)}`);
  return new Response(res.body, { status: res.status, headers: API_HEADERS });
});

route('POST', '/api/tv/claim', async (c) => {
  const b = await c.body();
  const code = String(b.code || '').replace(/\D/g, '').slice(0, 6);
  if (code.length !== 6 || typeof b.secret !== 'string') throw new ApiError(400, 'invalid', 'Bad pairing request.');
  const res = await pairRoom(c.env, code).fetch('https://pair/take', { method: 'POST', body: JSON.stringify({ secretHash: await sha256hex(b.secret) }) });
  if (!res.ok) throw new ApiError(404, 'not_paired', 'Not connected yet.');
  const { token } = await res.json();
  const boardId = token.split('.')[0];
  const auth = await room(c.env, boardId).fetch('https://room/screen/auth', { method: 'POST', body: JSON.stringify({ token }) });
  if (!auth.ok) throw new ApiError(404, 'not_paired', 'Not connected yet.');
  c.setCookies.push(cookie(c.env, 'tk_tv', token, TV_COOKIE_DAYS * 86400));
  const out = await auth.json();
  return json({ paired: true, screen: out.screen, board: out.board });
});

route('GET', '/api/tv/me', async (c) => {
  const token = getCookie(c.request, 'tk_tv');
  const boardId = token.split('.')[0];
  if (!token || token.length > 200 || !ID_RE.test(boardId)) return json({ paired: false });
  const res = await room(c.env, boardId).fetch('https://room/screen/auth', { method: 'POST', body: JSON.stringify({ token }) });
  if (res.status === 401 || res.status === 404) {
    c.setCookies.push(cookie(c.env, 'tk_tv', '', 0));
    return json({ paired: false, removed: true });
  }
  if (!res.ok) throw new ApiError(503, 'busy', 'Could not reach the board. Trying again.');
  const out = await res.json();
  return json({ paired: true, screen: out.screen, board: out.board });
});

route('POST', '/api/tv/forget', async (c) => {
  const token = getCookie(c.request, 'tk_tv');
  const boardId = token.split('.')[0];
  if (token && ID_RE.test(boardId)) {
    await room(c.env, boardId).fetch('https://room/screen/forget', { method: 'POST', body: JSON.stringify({ token }) });
  }
  c.setCookies.push(cookie(c.env, 'tk_tv', '', 0));
  return json({ ok: true });
});

// ----- WebSockets -----

function checkUpgrade(c) {
  if (c.request.headers.get('Upgrade') !== 'websocket') throw new ApiError(426, 'upgrade', 'This address needs a WebSocket.');
  const origin = c.request.headers.get('origin');
  if (origin !== c.url.origin) throw new ApiError(403, 'origin', 'Not allowed from another site.');
}

route('GET', '/api/tv/live', async (c) => {
  checkUpgrade(c);
  const token = getCookie(c.request, 'tk_tv');
  const boardId = token.split('.')[0];
  if (!token || token.length > 200 || !ID_RE.test(boardId)) return json({ error: 'unpaired' }, 401);
  const headers = new Headers(c.request.headers);
  headers.set('x-role', 'screen');
  headers.set('x-screen-token', token);
  headers.delete('cookie');
  return room(c.env, boardId).fetch('https://room/ws', { headers });
}, { ws: true });

route('GET', '/api/tv/wait', async (c) => {
  checkUpgrade(c);
  const code = (c.url.searchParams.get('code') || '').replace(/\D/g, '').slice(0, 6);
  const s = c.url.searchParams.get('s') || '';
  if (code.length !== 6 || !s) return json({ error: 'unknown' }, 404);
  const headers = new Headers(c.request.headers);
  headers.delete('cookie');
  return pairRoom(c.env, code).fetch(`https://pair/ws?h=${await sha256hex(s)}`, { headers });
}, { ws: true });

route('GET', '/api/boards/:id/live', async (c, p) => {
  checkUpgrade(c);
  const a = await c.access(p.id);
  const headers = new Headers(c.request.headers);
  headers.delete('cookie');
  for (const [k, v] of Object.entries(a.headers)) headers.set(k, v);
  const view = c.url.searchParams.get('view') === 'tv';
  headers.set('x-role', view ? 'preview' : 'member');
  const q = new URLSearchParams();
  if (view) {
    const mode = c.url.searchParams.get('mode');
    const lang = c.url.searchParams.get('lang');
    if (MODES.includes(mode)) q.set('mode', mode);
    if (LANGS.includes(lang)) q.set('lang', lang);
  }
  return room(c.env, a.boardId).fetch('https://room/ws?' + q.toString(), { headers });
}, { ws: true });

// ---------- dispatch ----------

async function api(request, env, ctx, url) {
  const c = new Ctx(request, env, ctx, url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  let res;
  try {
    const method = request.method === 'HEAD' ? 'GET' : request.method;
    let found = null;
    let params = {};
    let pathMatched = false;
    for (const r of routes) {
      if (!r.handler) continue;
      const m = r.re.exec(path);
      if (!m) continue;
      pathMatched = true;
      if (r.method !== method) continue;
      found = r;
      params = m.groups || {};
      break;
    }
    // Board content: /api/boards/<id>/<notes|reminders|...>
    if (!found && method === 'POST') {
      const m = /^\/api\/boards\/([a-z2-9]{1,40})(\/.+)$/.exec(path);
      if (m && CONTENT.test(m[2])) {
        if (!csrfOk(c)) throw new ApiError(403, 'origin', 'This request was blocked. Refresh the page and try again.');
        res = await contentRoute(c, m[1], m[2]);
        return finish(c, res);
      }
    }
    if (!found) throw new ApiError(pathMatched ? 405 : 404, pathMatched ? 'method' : 'not_found', pathMatched ? 'This method is not allowed here.' : 'This address does not exist.');
    if (method === 'POST' && !csrfOk(c)) throw new ApiError(403, 'origin', 'This request was blocked. Refresh the page and try again.');
    res = await found.handler(c, params);
    if (found.opts.ws && res.status === 101) return res;
    if (found.opts.raw) return res;
  } catch (err) {
    res = errorResponse(err);
  }
  return finish(c, res);
}

// Browsers send Origin on every POST; the custom header cannot be added by another site without CORS.
function csrfOk(c) {
  if (c.request.headers.get('x-takhti') !== '1') return false;
  const origin = c.request.headers.get('origin');
  return !origin || origin === c.url.origin;
}

function finish(c, res) {
  if (!c.setCookies.length) return res;
  const out = new Response(res.body, res);
  for (const ck of c.setCookies) out.headers.append('Set-Cookie', ck);
  return out;
}

function errorResponse(err) {
  if (err instanceof ApiError) {
    const headers = err.status === 429 && err.extra && err.extra.wait ? { 'Retry-After': String(err.extra.wait) } : {};
    return json({ error: err.code, message: err.message, ...err.extra }, err.status, headers);
  }
  if (err instanceof DbError) {
    console.error('db error', err.message);
    return json({ error: 'db', message: 'We could not reach the server. Please try again.' }, 503, { 'Retry-After': '5' });
  }
  console.error('server error', err && err.stack);
  return json({ error: 'server', message: 'Something went wrong. Please try again.' }, 500);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p.startsWith('/api/')) return api(request, env, ctx, url);
    let m = /^\/p\/(\d{6})\/?$/.exec(p);
    if (m) return Response.redirect(`${url.origin}/app#/pair/${m[1]}`, 302);
    m = /^\/j\/([A-Za-z0-9_-]{10,40})\/?$/.exec(p);
    if (m) return Response.redirect(`${url.origin}/app#/join/${m[1]}`, 302);
    if (p === '/demo' || p === '/demo/') return Response.redirect(`${url.origin}/app#/demo`, 302);
    return env.ASSETS.fetch(request);
  },
};
