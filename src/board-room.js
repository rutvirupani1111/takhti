// One Durable Object per board. It keeps everything that shows on the board's TVs (notes, reminders,
// photos, slides, the token number, the big message, the drawing and the TV list) in its own SQLite
// storage, and holds the live WebSockets of TVs and phones using the hibernation API.
// Only the Worker can reach it; the Worker checks who the caller is and passes that in x-actor.
import {
  APP_VERSION, MODES, LANGS, ApiError, text, oneOf, int, hhmm, ymd, randomId, randomToken,
  sha256hex, hmac, safeEqual, tzOffsetMinutes, deviceLabel,
} from './util.js';
import { qrPath } from './qr.js';
import { demoSeed } from './demo.js';

export const LIMITS = {
  notes: 50, reminders: 30, slides: 30, photos: 60, screens: 10,
  photoBytes: 1500000, totalPhotoBytes: 40000000,
  strokes: 300, strokePoints: 1500, totalPoints: 60000,
};
// Changes a board may make per hour and per day (UTC). Every saved change, stroke and photo counts.
// This keeps one board, or one abusive demo visitor, from using up the free plan's daily writes for everyone.
export const BUDGET = { board: { hour: 600, day: 4000 }, demo: { hour: 150, day: 400 } };
const PER_ACTOR_MINUTE = 60; // saved changes per person per minute
const SOCKETS_PER_USER = 12; // open phone or preview connections per person per board
const SOCKETS_PER_SCREEN = 3;
const SOCKET_HOURS = 2; // phone connections are re-checked against the database at least this often
const SEEN_WRITE_MS = 5 * 60 * 1000; // a TV's "last seen" time is saved at most this often
const DEDUPE_MS = 15000; // the same note, reminder or slide added again this soon is a double tap
export const NOTE_COLORS = ['yellow', 'green', 'blue', 'pink', 'white'];
export const SLIDE_COLORS = ['slate', 'turmeric', 'red', 'green', 'blue', 'white'];
export const INK = ['#F4F1E8', '#F5C542', '#FF8A80', '#7FC8F8', '#9BE08F', '#FFB74D'];
export const WIDTHS = [4, 8, 16];
export const MSG_MINUTES = [1, 5, 15, 60, 240, 0];
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY, type TEXT NOT NULL, pos REAL NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS items_type_pos ON items (type, pos)',
  'CREATE TABLE IF NOT EXISTS strokes (id TEXT PRIMARY KEY, seq INTEGER NOT NULL, uid TEXT, points INTEGER NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS blobs (id TEXT PRIMARY KEY, mime TEXT NOT NULL, size INTEGER NOT NULL, bytes BLOB NOT NULL)',
  'CREATE TABLE IF NOT EXISTS screens (id TEXT PRIMARY KEY, name TEXT NOT NULL, token_hash TEXT NOT NULL, mode TEXT NOT NULL, lang TEXT NOT NULL, opts TEXT NOT NULL, device TEXT, created INTEGER NOT NULL, seen INTEGER, by_name TEXT)',
];

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
}

function tooMany(wait, message) {
  return new ApiError(429, 'slow_down', message || `Too many changes on this board. Please wait ${Math.max(1, Math.ceil(wait / 60))} minutes and try again.`, { wait });
}

function decodeHeader(request, name) {
  const raw = request.headers.get(name);
  if (!raw) return null;
  try { return JSON.parse(decodeURIComponent(raw)); } catch { return null; }
}

function magicOk(b, mime) {
  if (mime === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mime === 'image/png') return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (mime === 'image/webp') return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  return false;
}

function cleanOpts(o, prev) {
  const base = prev || { token: true, upi: true, sound: true };
  const out = { token: base.token !== false, upi: base.upi !== false, sound: base.sound !== false };
  if (o && typeof o === 'object') {
    for (const k of ['token', 'upi', 'sound']) if (typeof o[k] === 'boolean') out[k] = o[k];
  }
  return out;
}

export function cleanStroke(s, final) {
  if (!s || typeof s !== 'object') return null;
  const id = typeof s.id === 'string' && /^[A-Za-z0-9]{6,24}$/.test(s.id) ? s.id : null;
  const c = INK.includes(s.c) ? s.c : null;
  const w = WIDTHS.includes(s.w) ? s.w : null;
  const p = Array.isArray(s.p) ? s.p : null;
  if (!id || !c || !w || !p || p.length % 2 || p.length < (final ? 2 : 2) || p.length > LIMITS.strokePoints * 2) return null;
  for (let i = 0; i < p.length; i++) {
    const v = p[i];
    if (!Number.isInteger(v) || v < 0 || v > (i % 2 ? 900 : 1600)) return null;
  }
  return { id, c, w, p };
}

export class BoardRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.recent = new Map(); // x-request-id -> { at, status, body } so a retried request is not applied twice
    this.limits = new Map(); // actor -> { start, n }
    this.sockLimits = new Map(); // connection id -> { start, n }
    this.urls = new Map(); // photo id -> signed url
    this.seenWrites = new Map(); // screen id -> when its "last seen" was last saved
    this.budgetState = null;
    this.budgetDirty = 0;
    this.qr = null;
    // A board's tables are made only by /init. A request for an id that was never a board (or was
    // deleted) finds no tables and gets a 404, without creating anything.
    try { this.sql.exec('SELECT 1 FROM meta LIMIT 1'); this.ready = true; } catch { this.ready = false; }
    if (typeof WebSocketRequestResponsePair !== 'undefined') {
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    }
  }

  schema() { for (const s of SCHEMA) this.sql.exec(s); this.ready = true; }
  q(sql, ...args) { return this.sql.exec(sql, ...args).toArray(); }

  meta(k, fallback = null) {
    if (!this.ready) return fallback;
    const r = this.q('SELECT v FROM meta WHERE k = ?', k)[0];
    if (!r) return fallback;
    try { return JSON.parse(r.v); } catch { return fallback; }
  }

  setMeta(k, v) {
    this.sql.exec('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v));
  }

  bump() {
    const v = (this.meta('ver', 0) || 0) + 1;
    this.setMeta('ver', v);
    return v;
  }

  board() { return this.meta('board', null); }

  // ---------- reads ----------

  items(type, order = 'pos') {
    const dir = order === 'pos desc' ? 'DESC' : 'ASC';
    return this.q(`SELECT id, pos, data, created FROM items WHERE type = ? ORDER BY pos ${dir}, id ${dir}`, type)
      .map((r) => Object.assign(JSON.parse(r.data), { id: r.id, at: r.created }));
  }

  notes() { return this.items('note', 'pos desc'); }

  reminders() {
    return this.items('reminder').sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
  }

  slides() { return this.items('slide'); }

  async photoUrl(p) {
    if (p.src) return p.src;
    let u = this.urls.get(p.id);
    if (!u) {
      let key = this.meta('photoKey', null);
      if (!key) { key = randomToken(24); this.setMeta('photoKey', key); }
      u = `/api/photo/${this.board().id}/${p.id}?k=${await hmac(key, p.id)}`;
      this.urls.set(p.id, u);
    }
    return u;
  }

  async photos() {
    const list = this.items('photo', 'pos desc');
    const out = [];
    for (const p of list) out.push({ id: p.id, cap: p.cap || '', by: p.by || '', at: p.at, url: await this.photoUrl(p) });
    return out;
  }

  strokes() {
    return this.q('SELECT data FROM strokes ORDER BY seq').map((r) => JSON.parse(r.data));
  }

  msg() {
    const m = this.meta('msg', null);
    if (m && m.until && m.until <= Date.now()) return null;
    return m;
  }

  token() { return this.meta('token', { n: 0, label: '', at: 0, seq: 0 }); }

  screenRow(id) { return this.q('SELECT * FROM screens WHERE id = ?', id)[0] || null; }

  screenOut(r) {
    return { id: r.id, name: r.name, mode: r.mode, lang: r.lang, opts: JSON.parse(r.opts) };
  }

  online(sid, except) {
    return this.ctx.getWebSockets('scr:' + sid).some((w) => w !== except && w.readyState === 1);
  }

  screens(except) {
    return this.q('SELECT * FROM screens ORDER BY created').map((r) => Object.assign(this.screenOut(r), {
      device: r.device || '', created: r.created, seen: r.seen || null, by: r.by_name || '', online: this.online(r.id, except),
    }));
  }

  boardOut() {
    const b = this.board();
    const demo = this.meta('demo', null);
    let upi = null;
    const origin = this.env.APP_ORIGIN || 'https://takhti.rutvi-rupani-2024.workers.dev';
    const upiText = b.upi && b.upi.id
      ? `upi://pay?pa=${b.upi.id}&pn=${encodeURIComponent(b.upi.name || b.name)}&cu=INR`
      : demo ? `${origin}/help#upi` : '';
    if (upiText) {
      if (!this.qr || this.qr.text !== upiText) this.qr = { text: upiText, qr: qrPath(upiText) };
      upi = b.upi && b.upi.id ? { id: b.upi.id, name: b.upi.name || b.name, qr: this.qr.qr } : { id: '', name: '', sample: true, qr: this.qr.qr };
    }
    return {
      id: b.id, name: b.name, kind: b.kind, lang: b.lang, tz: b.tz, tzMin: tzOffsetMinutes(b.tz),
      upi, demo: demo ? { expiresAt: demo.expiresAt } : null,
    };
  }

  async state(att) {
    const s = {
      t: 'state', v: this.meta('ver', 0), now: Date.now(), app: APP_VERSION, board: this.boardOut(),
      notes: this.notes(), reminders: this.reminders(), photos: await this.photos(), slides: this.slides(),
      slideSec: this.meta('slideSec', 8), token: this.token(), msg: this.msg(), strokes: this.strokes(),
    };
    if (att.role === 'member') {
      s.screens = this.screens();
    } else if (att.role === 'screen') {
      const r = this.screenRow(att.sid);
      s.screen = r ? this.screenOut(r) : null;
    } else {
      s.screen = { id: 'preview', name: 'Preview', mode: att.mode, lang: att.lang, opts: att.opts };
    }
    return s;
  }

  // ---------- sending ----------

  send(ws, obj) {
    try { ws.send(typeof obj === 'string' ? obj : JSON.stringify(obj)); } catch { /* closed */ }
  }

  broadcast(obj, tag, except) {
    const msg = JSON.stringify(obj);
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets(tag)) {
      if (ws === except) continue;
      if (this.expired(ws, now)) continue;
      this.send(ws, msg);
    }
  }

  // A phone connection older than SOCKET_HOURS is closed; the phone reconnects and its access is checked again.
  expired(ws, now = Date.now()) {
    const att = ws.deserializeAttachment() || {};
    if (!att.exp || att.exp > now) return false;
    try { ws.close(4401, 'check again'); } catch { /* closed */ }
    return true;
  }

  // The reply for a change that did not need saving: the board as it is now, without a new version.
  current(fields) {
    return Object.assign({ t: 'patch', v: this.meta('ver', 0), now: Date.now() }, fields);
  }

  // Counts saved changes against the board's hourly and daily budget. Throws 429 when one is used up.
  spend(n = 1) {
    const now = Date.now();
    const h = Math.floor(now / 3600000);
    const d = Math.floor(now / 86400000);
    const b = this.budgetState || (this.budgetState = this.meta('budget', null) || { h, hn: 0, d, dn: 0 });
    if (b.h !== h) { b.h = h; b.hn = 0; }
    if (b.d !== d) { b.d = d; b.dn = 0; }
    const lim = this.meta('demo', null) ? BUDGET.demo : BUDGET.board;
    if (b.hn + n > lim.hour) throw tooMany(Math.ceil(((h + 1) * 3600000 - now) / 1000));
    if (b.dn + n > lim.day) throw tooMany(Math.ceil(((d + 1) * 86400000 - now) / 1000));
    b.hn += n;
    b.dn += n;
    this.budgetDirty += n;
    if (this.budgetDirty >= 10) { this.setMeta('budget', b); this.budgetDirty = 0; }
  }

  patch(fields) {
    const v = this.bump();
    const body = Object.assign({ t: 'patch', v, now: Date.now() }, fields);
    this.broadcast(body);
    return body;
  }

  pushScreens(except) {
    this.broadcast({ t: 'screens', screens: this.screens(except) }, 'member');
  }

  // ---------- HTTP from the Worker ----------

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (path === '/init') return await this.init(await request.json());
      // Board-wide calls from the Worker. They also succeed on an empty board, so a retry is always safe.
      if (path === '/wipe') { if (this.ready) await this.wipeAll(4004, 'board_deleted'); return json({ ok: true }); }
      const board = this.board();
      if (!board) {
        if (path === '/kick' || path === '/drop') return json({ ok: true });
        return json({ error: 'no_board', message: 'This board no longer exists.' }, 404);
      }

      // Demo boards check the visitor's secret here, since the Worker keeps no record of them.
      const demo = this.meta('demo', null);
      if (demo) {
        if (demo.expiresAt <= Date.now()) { await this.wipeAll(4004, 'demo_expired'); return json({ error: 'no_board', message: 'This demo has ended.' }, 404); }
        const isScreenPath = path === '/ws' && request.headers.get('x-role') === 'screen';
        // TVs and photo links carry their own proof (screen token, signed address); everything else is the visitor.
        const open = isScreenPath || path.startsWith('/photo/') || path === '/screen/auth' || path === '/screen/forget';
        if (!open) {
          const secret = request.headers.get('x-demo-secret') || '';
          if (!secret || !safeEqual(await sha256hex(secret), demo.secretHash)) return json({ error: 'forbidden', message: 'This demo belongs to another visitor.' }, 403);
        }
      }

      // The board's name, kind and UPI ID come only from the Worker's own signed-in calls (they carry
      // x-actor too). A TV connection never carries x-actor, so it can never change them.
      const sync = decodeHeader(request, 'x-board');
      if (sync && sync.id === board.id && request.headers.get('x-actor') && request.headers.get('x-role') !== 'screen') this.syncBoard(sync);

      if (path === '/ws') return await this.upgrade(request, url);
      if (path.startsWith('/photo/') && request.method === 'GET') return await this.servePhoto(path.slice(7), url.searchParams.get('k') || '');
      if (path === '/screen/auth') return await this.screenAuth((await this.body(request)).token);
      if (path === '/screen/forget') return await this.screenForget((await this.body(request)).token);
      if (path === '/state') return json(await this.state({ role: 'member' }));
      if (path === '/screens' && request.method === 'GET') return json({ screens: this.screens() });
      if (path === '/photos' && request.method === 'GET') return json(await this.photoPage(url));
      if (path === '/sync') return json({ ok: true, board: this.boardOut() });
      if (path === '/kick') return json(await this.kick((await this.body(request)).userId));
      if (path === '/drop') return json(this.drop((await this.body(request)).userId));
      if (path === '/demo/reset' && demo) return json(await this.demoReset());
      if (path === '/demo/end' && demo) { await this.wipeAll(4004, 'demo_ended'); return json({ ok: true }); }

      const actor = decodeHeader(request, 'x-actor');
      if (!actor || !actor.id) return json({ error: 'forbidden', message: 'Sign in again.' }, 403);
      if (!this.allow(actor.id)) throw tooMany(60, 'Too many changes at once. Wait a minute and try again.');

      // A retried request (same x-request-id from the same person) gets the first answer, not a second change.
      const rid = request.headers.get('x-request-id');
      const key = rid ? actor.id + '|' + rid : '';
      if (key) {
        const seen = this.recent.get(key);
        if (seen && Date.now() - seen.at < 600000) return json(seen.body, seen.status, { 'x-replayed': '1' });
      }
      let result;
      if (path === '/photos' && request.method === 'POST') result = await this.addPhoto(request, actor);
      else result = await this.op(path, request.method === 'POST' ? await this.body(request) : {}, actor);
      const out = json(result.body, result.status || 200);
      if (key) this.remember(key, result.status || 200, result.body);
      return out;
    } catch (err) {
      if (err instanceof ApiError) {
        const headers = err.extra && err.extra.wait ? { 'Retry-After': String(err.extra.wait) } : {};
        return json({ error: err.code, message: err.message, ...err.extra }, err.status, headers);
      }
      // Storage limits or a storage fault: say so plainly; the change was not saved.
      console.error('board room error', path, err && err.stack);
      return json({ error: 'db', message: 'We could not save this just now. Please try again.', wait: 5 }, 503, { 'Retry-After': '5' });
    }
  }

  async body(request) {
    const raw = await request.text();
    if (!raw) return {};
    try {
      const b = JSON.parse(raw);
      if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Error('not an object');
      return b;
    } catch { throw new ApiError(400, 'bad_body', 'The request was not in the right form.'); }
  }

  allow(actorId) {
    const now = Date.now();
    const e = this.limits.get(actorId);
    if (!e || now - e.start > 60000) {
      if (this.limits.size > 500) this.limits.clear();
      this.limits.set(actorId, { start: now, n: 1 });
      return true;
    }
    e.n++;
    return e.n <= PER_ACTOR_MINUTE;
  }

  remember(key, status, body) {
    const now = Date.now();
    this.recent.set(key, { at: now, status, body });
    if (this.recent.size > 300) {
      for (const [k, v] of this.recent) { if (now - v.at > 600000 || this.recent.size > 300) this.recent.delete(k); else break; }
    }
  }

  syncBoard(b) {
    const cur = this.board();
    const next = {
      id: cur.id, name: b.name, kind: b.kind, lang: b.lang, tz: b.tz,
      upi: b.upi_id ? { id: b.upi_id, name: b.upi_name || '' } : (b.upi && b.upi.id ? b.upi : null),
    };
    if (JSON.stringify(next) !== JSON.stringify(cur)) {
      this.setMeta('board', next);
      this.patch({ board: this.boardOut() });
    }
  }

  async init(body) {
    const b = body.board;
    if (!b || !b.id) return json({ error: 'bad_init' }, 400);
    if (!this.ready) this.schema();
    const existing = this.board();
    if (existing && existing.id !== b.id) return json({ error: 'conflict' }, 409);
    this.setMeta('board', { id: b.id, name: b.name, kind: b.kind, lang: b.lang, tz: b.tz, upi: b.upi || null });
    if (body.demo) this.setMeta('demo', { expiresAt: body.demo.expiresAt, secretHash: body.demo.secretHash });
    if (body.seed && !existing) this.seed();
    if (!this.meta('token', null)) this.setMeta('token', { n: 0, label: '', at: 0, seq: 0 });
    if (!this.meta('photoKey', null)) this.setMeta('photoKey', randomToken(24));
    await this.scheduleAlarm();
    this.patch({ board: this.boardOut() });
    return json({ ok: true });
  }

  seed() {
    const s = demoSeed();
    const now = Date.now();
    s.notes.forEach((n, i) => this.insert('note', now - i * 60000, { text: n.text, color: n.color, by: n.by }));
    s.reminders.forEach((r, i) => this.insert('reminder', i, { text: r.text, time: r.time, date: null, done: null, by: 'Mummy' }));
    s.photos.forEach((p, i) => this.insert('photo', now - i * 60000, { cap: p.cap, by: 'Papa', src: p.src }));
    s.slides.forEach((sl, i) => this.insert('slide', i + 1, { title: sl.title, price: sl.price, body: sl.body, color: sl.color, photo: null, on: true }));
    this.setMeta('token', { n: s.token.n, label: s.token.label, at: now, seq: 1, by: '' });
    this.setMeta('slideSec', s.slideSec);
  }

  // Start the demo over: sample content back, the visitor's own changes gone. Connected TVs stay connected.
  async demoReset() {
    const now = Date.now();
    const day = Math.floor(now / 86400000);
    const r = this.meta('resets', null);
    const resets = r && r.d === day ? r : { d: day, n: 0, at: 0 };
    // A second tap within a few seconds gets the fresh board already made.
    if (now - resets.at < 4000) return { ok: true, board: this.boardOut() };
    if (resets.n >= 30) throw tooMany(Math.ceil(((day + 1) * 86400000 - now) / 1000), 'This demo was started again too many times today. Try again tomorrow.');
    this.spend(10);
    const board = this.board();
    this.sql.exec('DELETE FROM items');
    this.sql.exec('DELETE FROM strokes');
    this.sql.exec('DELETE FROM blobs');
    this.sql.exec("DELETE FROM meta WHERE k NOT IN ('board', 'demo', 'ver', 'photoKey', 'budget')");
    this.urls.clear();
    this.setMeta('resets', { d: day, n: resets.n + 1, at: now });
    this.setMeta('board', Object.assign({}, board, { upi: null }));
    this.seed();
    this.setMeta('msg', null);
    await this.scheduleAlarm();
    this.bump();
    for (const ws of this.ctx.getWebSockets()) this.send(ws, await this.state(ws.deserializeAttachment() || {}));
    return { ok: true, board: this.boardOut() };
  }

  insert(type, pos, data) {
    const id = randomId(type[0], 12);
    this.sql.exec('INSERT INTO items (id, type, pos, data, created) VALUES (?, ?, ?, ?, ?)', id, type, pos, JSON.stringify(data), Date.now());
    return id;
  }

  item(type, id) {
    const r = this.find(type, id);
    if (!r) throw new ApiError(404, 'gone', 'This was already removed. Refresh to see the latest board.');
    return r;
  }

  find(type, id) {
    const r = this.q('SELECT id, pos, data, created FROM items WHERE id = ? AND type = ?', String(id), type)[0];
    return r ? { row: r, data: JSON.parse(r.data) } : null;
  }

  // The newest item of a type if it was added in the last few seconds: used to spot a double tap.
  justAdded(type) {
    const r = this.q('SELECT id, data, created FROM items WHERE type = ? ORDER BY created DESC LIMIT 1', type)[0];
    return r && Date.now() - r.created < DEDUPE_MS ? JSON.parse(r.data) : null;
  }

  save(id, data) {
    this.sql.exec('UPDATE items SET data = ? WHERE id = ?', JSON.stringify(data), id);
  }

  count(type) {
    return this.q('SELECT COUNT(*) AS n FROM items WHERE type = ?', type)[0].n;
  }

  // ---------- content operations ----------

  async op(path, b, actor) {
    const by = actor.name || '';
    const parts = path.split('/').filter(Boolean); // e.g. ['notes', 'n123', 'delete']
    const [kind, id, action] = parts;
    // An action this board does not know is an error, never a silent save.
    const ACTIONS = { notes: ['delete'], reminders: ['delete'], slides: ['delete', 'move'], photos: ['delete'], screens: ['remove', 'refresh'] };
    if (action !== undefined && !(ACTIONS[kind] || []).includes(action)) throw new ApiError(404, 'not_found', 'This action does not exist.');
    const NO_ID = { 'slide-time': [], token: ['label'], message: ['clear'], drawing: ['clear', 'undo'] };
    if (NO_ID[kind] && id !== undefined && !NO_ID[kind].includes(id)) throw new ApiError(404, 'not_found', 'This action does not exist.');

    if (kind === 'notes') {
      if (!id) {
        const data = { text: text(b.text, 'text', { min: 1, max: 200, lines: true }), color: oneOf(b.color, 'color', NOTE_COLORS, 'yellow'), by };
        const last = this.justAdded('note');
        if (last && last.text === data.text && last.color === data.color && last.by === by) return { body: this.current({ notes: this.notes() }) };
        if (this.count('note') >= LIMITS.notes) throw new ApiError(409, 'limit', `A board can have ${LIMITS.notes} notes. Remove an old one first.`);
        this.spend();
        this.insert('note', Date.now(), data);
        return { body: this.patch({ notes: this.notes() }) };
      }
      const it = this.find('note', id);
      if (action === 'delete') {
        if (!it) return { body: this.current({ notes: this.notes() }) }; // already gone: a repeat delete is fine
        this.spend();
        this.sql.exec('DELETE FROM items WHERE id = ?', id);
        return { body: this.patch({ notes: this.notes() }) };
      }
      if (!it) this.item('note', id);
      if (b.text !== undefined) it.data.text = text(b.text, 'text', { min: 1, max: 200, lines: true });
      if (b.color !== undefined) it.data.color = oneOf(b.color, 'color', NOTE_COLORS);
      this.spend();
      this.save(id, it.data);
      return { body: this.patch({ notes: this.notes() }) };
    }

    if (kind === 'reminders') {
      if (!id) {
        const data = { text: text(b.text, 'text', { min: 1, max: 80 }), time: hhmm(b.time), date: ymd(b.date), done: null, by };
        const last = this.justAdded('reminder');
        if (last && last.text === data.text && last.time === data.time && last.date === data.date && last.by === by) return { body: this.current({ reminders: this.reminders() }) };
        if (this.count('reminder') >= LIMITS.reminders) throw new ApiError(409, 'limit', `A board can have ${LIMITS.reminders} reminders. Remove an old one first.`);
        this.spend();
        this.insert('reminder', Date.now(), data);
        return { body: this.patch({ reminders: this.reminders() }) };
      }
      const it = this.find('reminder', id);
      if (action === 'delete') {
        if (!it) return { body: this.current({ reminders: this.reminders() }) };
        this.spend();
        this.sql.exec('DELETE FROM items WHERE id = ?', id);
        return { body: this.patch({ reminders: this.reminders() }) };
      }
      if (!it) this.item('reminder', id);
      if (b.text !== undefined) it.data.text = text(b.text, 'text', { min: 1, max: 80 });
      if (b.time !== undefined) it.data.time = hhmm(b.time);
      if (b.date !== undefined) it.data.date = ymd(b.date);
      if (b.done !== undefined) it.data.done = b.done === null ? null : ymd(b.done, 'done');
      this.spend();
      this.save(id, it.data);
      return { body: this.patch({ reminders: this.reminders() }) };
    }

    if (kind === 'slides') {
      const fields = (data) => {
        if (b.title !== undefined) data.title = text(b.title, 'title', { min: 1, max: 60 });
        if (b.price !== undefined) data.price = text(b.price, 'price', { max: 20 });
        if (b.body !== undefined) data.body = text(b.body, 'body', { max: 200, lines: true });
        if (b.color !== undefined) data.color = oneOf(b.color, 'color', SLIDE_COLORS);
        if (b.on !== undefined) data.on = b.on === true;
        if (b.photo !== undefined) {
          if (b.photo === null || b.photo === '') data.photo = null;
          else { this.item('photo', String(b.photo)); data.photo = String(b.photo); }
        }
        return data;
      };
      if (!id) {
        if (b.title === undefined) b.title = '';
        const data = fields({ title: '', price: '', body: '', color: 'slate', photo: null, on: true });
        const last = this.justAdded('slide');
        if (last && ['title', 'price', 'body', 'color', 'photo'].every((k) => last[k] === data[k])) return { body: this.current({ slides: this.slides() }) };
        if (this.count('slide') >= LIMITS.slides) throw new ApiError(409, 'limit', `A board can have ${LIMITS.slides} slides. Remove an old one first.`);
        this.spend();
        const max = this.q("SELECT MAX(pos) AS m FROM items WHERE type = 'slide'")[0].m || 0;
        this.insert('slide', max + 1, data);
        return { body: this.patch({ slides: this.slides() }) };
      }
      const it = this.find('slide', id);
      if (action === 'delete') {
        if (!it) return { body: this.current({ slides: this.slides() }) };
        this.spend();
        this.sql.exec('DELETE FROM items WHERE id = ?', id);
        return { body: this.patch({ slides: this.slides() }) };
      }
      if (!it) this.item('slide', id);
      this.spend();
      if (action === 'move') {
        const dir = int(b.dir, 'dir', -1, 1);
        const list = this.q("SELECT id, pos FROM items WHERE type = 'slide' ORDER BY pos, id");
        const i = list.findIndex((r) => r.id === id);
        const j = i + dir;
        if (dir !== 0 && j >= 0 && j < list.length) {
          this.sql.exec('UPDATE items SET pos = ? WHERE id = ?', list[j].pos, list[i].id);
          this.sql.exec('UPDATE items SET pos = ? WHERE id = ?', list[i].pos, list[j].id);
          if (list[i].pos === list[j].pos) list.forEach((r, k) => this.sql.exec('UPDATE items SET pos = ? WHERE id = ?', k === i ? j + 1 : k === j ? i + 1 : k + 1, r.id));
        }
      } else this.save(id, fields(it.data));
      return { body: this.patch({ slides: this.slides() }) };
    }

    if (kind === 'slide-time') {
      const sec = int(b.sec, 'sec', 4, 60);
      if (sec === this.meta('slideSec', 8)) return { body: this.current({ slideSec: sec }) };
      this.spend();
      this.setMeta('slideSec', sec);
      return { body: this.patch({ slideSec: sec }) };
    }

    if (kind === 'photos' && id) {
      const it = this.find('photo', id);
      if (action === 'delete') {
        if (!it) return { body: this.current({ photos: await this.photos() }) };
        this.spend();
        this.sql.exec('DELETE FROM items WHERE id = ?', id);
        this.sql.exec('DELETE FROM blobs WHERE id = ?', id);
        this.urls.delete(id);
        let slidesChanged = false;
        for (const s of this.items('slide')) {
          if (s.photo === id) {
            const sd = this.item('slide', s.id).data;
            sd.photo = null;
            this.save(s.id, sd);
            slidesChanged = true;
          }
        }
        const fields = { photos: await this.photos() };
        if (slidesChanged) fields.slides = this.slides();
        return { body: this.patch(fields) };
      }
      if (!it) this.item('photo', id);
      it.data.cap = text(b.cap, 'cap', { max: 80 });
      this.spend();
      this.save(id, it.data);
      return { body: this.patch({ photos: await this.photos() }) };
    }

    if (kind === 'token') {
      const t = this.token();
      if (id === 'label') {
        t.label = text(b.label, 'label', { max: 30 });
        this.spend();
        this.setMeta('token', t);
        return { body: this.patch({ token: t }) };
      }
      const a = oneOf(b.action, 'action', ['next', 'back', 'set', 'reset', 'again']);
      // Next or Call again pressed twice within a moment is one press: no customer is skipped by a double tap.
      if ((a === 'next' || a === 'again') && t.last === a && Date.now() - (t.at || 0) < 1500) return { body: this.current({ token: t }) };
      if (a === 'next') {
        if (t.n >= 9999) throw new ApiError(409, 'token_max', 'The token number cannot go above 9999. Start again from 1.');
        t.n += 1;
      } else if (a === 'back') t.n = Math.max(0, t.n - 1);
      else if (a === 'set') t.n = int(b.n, 'n', 0, 9999);
      else if (a === 'reset') t.n = 0;
      this.spend();
      t.at = Date.now();
      t.by = by;
      t.last = a;
      t.seq = (t.seq || 0) + 1;
      t.call = a !== 'back' && a !== 'reset' && t.n > 0; // the TV chimes for a call, not for a correction
      this.setMeta('token', t);
      return { body: this.patch({ token: t }) };
    }

    if (kind === 'message') {
      if (id === 'clear') {
        if (!this.msg()) return { body: this.current({ msg: null }) };
        this.spend();
        this.setMeta('msg', null);
        await this.scheduleAlarm();
        return { body: this.patch({ msg: null }) };
      }
      const minutes = int(b.minutes, 'minutes', 0, 240);
      if (!MSG_MINUTES.includes(minutes)) throw new ApiError(400, 'invalid', 'Pick how long to show the message.', { field: 'minutes' });
      const msgText = text(b.text, 'text', { min: 1, max: 140, lines: true });
      const cur = this.msg();
      if (cur && cur.kind === 'msg' && cur.text === msgText && cur.by === by && Date.now() - cur.at < DEDUPE_MS) return { body: this.current({ msg: cur }) };
      this.spend();
      const m = { id: randomId('m', 8), kind: 'msg', text: msgText, by, at: Date.now(), until: minutes ? Date.now() + minutes * 60000 : null };
      this.setMeta('msg', m);
      await this.scheduleAlarm();
      return { body: this.patch({ msg: m }) };
    }

    if (kind === 'ai-card') {
      const lines = Array.isArray(b.lines) ? b.lines.slice(0, 8).map((l) => text(String(l), 'lines', { max: 160 })).filter(Boolean) : [];
      const m = {
        id: randomId('m', 8), kind: 'ai', q: text(b.q, 'q', { max: 300 }), title: text(b.title, 'title', { max: 90 }),
        lines, by, at: Date.now(), until: Date.now() + 30 * 60000,
      };
      this.spend();
      this.setMeta('msg', m);
      await this.scheduleAlarm();
      return { body: this.patch({ msg: m }) };
    }

    if (kind === 'drawing') {
      if (id === 'clear') {
        if (!this.q('SELECT 1 AS x FROM strokes LIMIT 1').length) return { body: this.current({ strokes: [] }) };
        this.spend();
        this.sql.exec('DELETE FROM strokes');
        return { body: this.patch({ strokes: [] }) };
      }
      if (id === 'undo') {
        const last = this.q('SELECT id FROM strokes WHERE uid = ? ORDER BY seq DESC LIMIT 1', actor.id)[0];
        if (!last) throw new ApiError(409, 'nothing', 'There is nothing of yours to undo.');
        this.spend();
        this.sql.exec('DELETE FROM strokes WHERE id = ?', last.id);
        const v = this.bump();
        this.broadcast({ t: 'unstroke', v, id: last.id });
        return { body: { ok: true, v, id: last.id } };
      }
    }

    if (kind === 'screens') {
      if (id === 'create') return { body: await this.createScreen(b), status: 201 };
      const r = this.screenRow(id);
      if (action === 'remove') {
        if (!r) return { body: { ok: true, screens: this.screens() } }; // already removed
        this.spend();
        this.sql.exec('DELETE FROM screens WHERE id = ?', id);
        for (const ws of this.ctx.getWebSockets('scr:' + id)) {
          this.send(ws, { t: 'removed' });
          try { ws.close(4001, 'removed'); } catch { /* closed */ }
        }
        this.pushScreens();
        return { body: { ok: true, screens: this.screens() } };
      }
      if (!r) throw new ApiError(404, 'gone', 'This TV was already removed.');
      if (action === 'refresh') {
        for (const ws of this.ctx.getWebSockets('scr:' + id)) this.send(ws, { t: 'reload' });
        return { body: { ok: true, online: this.online(id) } };
      }
      const name = b.name !== undefined ? text(b.name, 'name', { min: 1, max: 40 }) : r.name;
      const mode = b.mode !== undefined ? oneOf(b.mode, 'mode', MODES) : r.mode;
      const lang = b.lang !== undefined ? oneOf(b.lang, 'lang', LANGS) : r.lang;
      const opts = cleanOpts(b.opts, JSON.parse(r.opts));
      this.spend();
      this.sql.exec('UPDATE screens SET name = ?, mode = ?, lang = ?, opts = ? WHERE id = ?', name, mode, lang, JSON.stringify(opts), id);
      const out = this.screenOut(this.screenRow(id));
      for (const ws of this.ctx.getWebSockets('scr:' + id)) this.send(ws, { t: 'screen', screen: out });
      this.pushScreens();
      return { body: { ok: true, screen: out, screens: this.screens() } };
    }

    throw new ApiError(404, 'not_found', 'This action does not exist.');
  }

  async createScreen(b) {
    const n = this.q('SELECT COUNT(*) AS n FROM screens')[0].n;
    if (n >= LIMITS.screens) throw new ApiError(409, 'limit', `A board can have ${LIMITS.screens} TVs. Remove one you no longer use.`);
    this.spend();
    const id = randomId('s', 11);
    const secret = randomToken(32);
    const name = text(b.name, 'name', { min: 1, max: 40 });
    const mode = oneOf(b.mode, 'mode', MODES);
    const lang = oneOf(b.lang, 'lang', LANGS, this.board().lang);
    const opts = cleanOpts(b.opts);
    this.sql.exec(
      'INSERT INTO screens (id, name, token_hash, mode, lang, opts, device, created, seen, by_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, name, await sha256hex(secret), mode, lang, JSON.stringify(opts), deviceLabel(b.ua), Date.now(), null, String(b.by || '').slice(0, 60),
    );
    this.pushScreens();
    return { ok: true, screen: this.screenOut(this.screenRow(id)), token: `${this.board().id}.${id}.${secret}`, screens: this.screens() };
  }

  async checkToken(token) {
    const parts = String(token || '').split('.');
    if (parts.length !== 3 || parts[0] !== this.board().id) return null;
    const r = this.screenRow(parts[1]);
    if (!r) return null;
    if (!safeEqual(await sha256hex(parts[2]), r.token_hash)) return null;
    return r;
  }

  async screenAuth(token) {
    const r = await this.checkToken(token);
    if (!r) return json({ error: 'unpaired' }, 401);
    const b = this.board();
    return json({ ok: true, screen: this.screenOut(r), board: { id: b.id, name: b.name, kind: b.kind } });
  }

  async screenForget(token) {
    const r = await this.checkToken(token);
    if (!r) return json({ ok: true });
    this.sql.exec('DELETE FROM screens WHERE id = ?', r.id);
    for (const ws of this.ctx.getWebSockets('scr:' + r.id)) { try { ws.close(4001, 'removed'); } catch { /* closed */ } }
    this.pushScreens();
    return json({ ok: true });
  }

  async kick(userId) {
    if (typeof userId !== 'string' || !userId) return { ok: true };
    for (const ws of this.ctx.getWebSockets('u:' + userId)) { try { ws.close(4003, 'removed'); } catch { /* closed */ } }
    // New photo addresses, so a removed member's copies of the old ones stop working.
    this.setMeta('photoKey', randomToken(24));
    this.urls.clear();
    this.patch({ photos: await this.photos() });
    return { ok: true };
  }

  // Closes a person's live connections after their password changed or was reset. They reconnect and
  // are checked again, so an old session that was signed out cannot keep watching or drawing.
  drop(userId) {
    if (typeof userId !== 'string' || !userId) return { ok: true };
    for (const ws of this.ctx.getWebSockets('u:' + userId)) { try { ws.close(4401, 'check again'); } catch { /* closed */ } }
    return { ok: true };
  }

  async wipeAll(code, reason) {
    for (const ws of this.ctx.getWebSockets()) {
      this.send(ws, { t: 'removed', reason });
      try { ws.close(code, reason); } catch { /* closed */ }
    }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.urls.clear();
    this.recent.clear();
    this.seenWrites.clear();
    this.budgetState = null;
    this.budgetDirty = 0;
    this.qr = null;
    this.ready = false; // no tables are made again: the object stays empty until a new /init
  }

  async scheduleAlarm() {
    const times = [];
    const demo = this.meta('demo', null);
    if (demo) times.push(demo.expiresAt);
    const m = this.meta('msg', null);
    if (m && m.until) times.push(m.until);
    if (times.length) await this.ctx.storage.setAlarm(Math.min(...times));
    else await this.ctx.storage.deleteAlarm();
  }

  async alarm() {
    if (!this.ready || !this.board()) return;
    const now = Date.now();
    const demo = this.meta('demo', null);
    if (demo && demo.expiresAt <= now + 1000) { await this.wipeAll(4004, 'demo_expired'); return; }
    const m = this.meta('msg', null);
    if (m && m.until && m.until <= now + 1000) {
      this.setMeta('msg', null);
      this.patch({ msg: null });
    }
    await this.scheduleAlarm();
  }

  // ---------- photos ----------

  async addPhoto(request, actor) {
    const mime = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!PHOTO_TYPES.includes(mime)) throw new ApiError(415, 'photo_type', 'Use a JPG, PNG or WebP picture.');
    const buf = await request.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes.length > LIMITS.photoBytes) throw new ApiError(413, 'photo_big', 'This picture is too big. Use one under 1.5 MB.');
    if (bytes.length < 100 || !magicOk(bytes, mime)) throw new ApiError(415, 'photo_type', 'This file is not a picture we can show.');
    // The same picture sent twice (a double tap, or picked again) is kept once.
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((x) => x.toString(16).padStart(2, '0')).join('');
    const same = this.q("SELECT id FROM items WHERE type = 'photo' AND json_extract(data, '$.h') = ? LIMIT 1", digest)[0];
    if (same) {
      const body = this.current({ photos: await this.photos() });
      body.photo = body.photos.find((p) => p.id === same.id);
      body.again = true;
      return { body, status: 200 };
    }
    if (this.count('photo') >= LIMITS.photos) throw new ApiError(409, 'limit', `A board can have ${LIMITS.photos} photos. Remove an old one first.`);
    const demo = this.meta('demo', null);
    if (demo && this.q('SELECT COUNT(*) AS n FROM blobs')[0].n >= 3) throw new ApiError(409, 'limit', 'The demo takes up to 3 of your own photos. Make your own board to add more.');
    const total = this.q('SELECT COALESCE(SUM(size), 0) AS s FROM blobs')[0].s;
    if (total + bytes.length > LIMITS.totalPhotoBytes) throw new ApiError(409, 'limit', 'This board is out of photo space. Remove some photos first.');
    let cap = '';
    try { cap = decodeURIComponent(request.headers.get('x-caption') || ''); } catch { cap = ''; }
    cap = text(cap, 'cap', { max: 80 });
    this.spend();
    const id = randomId('p', 14);
    const now = Date.now();
    this.sql.exec('INSERT INTO blobs (id, mime, size, bytes) VALUES (?, ?, ?, ?)', id, mime, bytes.length, buf);
    this.sql.exec('INSERT INTO items (id, type, pos, data, created) VALUES (?, ?, ?, ?, ?)', id, 'photo', now, JSON.stringify({ cap, by: actor.name || '', mime, size: bytes.length, h: digest }), now);
    const body = this.patch({ photos: await this.photos() });
    body.photo = body.photos.find((p) => p.id === id);
    return { body, status: 201 };
  }

  async photoPage(url) {
    const limit = Math.min(Math.max(Number.parseInt(url.searchParams.get('limit'), 10) || 12, 1), 48);
    const cursor = url.searchParams.get('cursor') || '';
    let rows;
    const m = /^(\d+(?:\.\d+)?)_([a-z0-9]+)$/.exec(cursor);
    if (m) {
      rows = this.q("SELECT id, pos, data, created FROM items WHERE type = 'photo' AND (pos < ? OR (pos = ? AND id < ?)) ORDER BY pos DESC, id DESC LIMIT ?", Number(m[1]), Number(m[1]), m[2], limit + 1);
    } else {
      rows = this.q("SELECT id, pos, data, created FROM items WHERE type = 'photo' ORDER BY pos DESC, id DESC LIMIT ?", limit + 1);
    }
    const more = rows.length > limit;
    rows = rows.slice(0, limit);
    const photos = [];
    for (const r of rows) {
      const d = JSON.parse(r.data);
      photos.push({ id: r.id, cap: d.cap || '', by: d.by || '', at: r.created, url: await this.photoUrl(Object.assign(d, { id: r.id })) });
    }
    const last = rows[rows.length - 1];
    return { photos, next: more && last ? `${last.pos}_${last.id}` : null, total: this.count('photo') };
  }

  async servePhoto(id, k) {
    if (!/^[a-z0-9]{6,24}$/.test(id)) return new Response('Not found', { status: 404 });
    const key = this.meta('photoKey', null);
    if (!key || !safeEqual(await hmac(key, id), k)) return new Response('Not found', { status: 404 });
    const r = this.q('SELECT mime, bytes FROM blobs WHERE id = ?', id)[0];
    if (!r) return new Response('Not found', { status: 404 });
    return new Response(r.bytes, {
      headers: {
        'Content-Type': r.mime, 'Cache-Control': 'private, max-age=2592000, immutable',
        'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline',
        'Content-Security-Policy': "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy': 'same-origin',
      },
    });
  }

  // ---------- WebSockets ----------

  async upgrade(request, url) {
    if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'upgrade' }, 426);
    const role = request.headers.get('x-role');
    let att;
    const tags = [];
    const cid = randomId('c', 8);
    const now = Date.now();
    if (role === 'screen') {
      const r = await this.checkToken(request.headers.get('x-screen-token'));
      if (!r) return json({ error: 'unpaired' }, 401);
      if (this.ctx.getWebSockets('scr:' + r.id).length >= SOCKETS_PER_SCREEN) return json({ error: 'slow_down', message: 'This TV is already connected.' }, 429);
      att = { role: 'screen', sid: r.id, cid };
      tags.push('screen', 'scr:' + r.id);
      const device = deviceLabel(request.headers.get('user-agent'));
      if (device !== r.device || now - (this.seenWrites.get(r.id) || 0) > SEEN_WRITE_MS) {
        this.sql.exec('UPDATE screens SET seen = ?, device = ? WHERE id = ?', now, device, r.id);
        this.seenWrites.set(r.id, now);
      }
    } else if (role === 'member' || role === 'preview') {
      const actor = decodeHeader(request, 'x-actor');
      if (!actor || !actor.id) return json({ error: 'forbidden' }, 403);
      if (this.ctx.getWebSockets('u:' + actor.id).length >= SOCKETS_PER_USER) return json({ error: 'slow_down', message: 'Too many open windows for this board. Close some and try again.' }, 429);
      const exp = now + SOCKET_HOURS * 3600000;
      if (role === 'member') {
        att = { role: 'member', uid: actor.id, name: actor.name || '', cid, exp };
        tags.push('member', 'u:' + actor.id);
      } else {
        att = {
          role: 'preview', uid: actor.id, cid, exp,
          mode: MODES.includes(url.searchParams.get('mode')) ? url.searchParams.get('mode') : (this.board().kind === 'shop' ? 'slides' : 'board'),
          lang: LANGS.includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : this.board().lang,
          opts: { token: true, upi: true, sound: false },
        };
        tags.push('preview', 'u:' + actor.id);
      }
    } else return json({ error: 'forbidden' }, 403);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, tags);
    server.serializeAttachment(att);
    this.send(server, await this.state(att));
    if (role === 'screen') this.pushScreens();
    return new Response(null, { status: 101, webSocket: client });
  }

  // Per-connection limits, kept in memory. Returns 1 to handle a message, 0 to skip it, -1 to close.
  sockAllow(att, type) {
    const now = Date.now();
    let e = this.sockLimits.get(att.cid);
    if (!e) {
      if (this.sockLimits.size > 1000) this.sockLimits.clear();
      e = { start: now, n: 0, syncs: [], sAt: now, s: 0 };
      this.sockLimits.set(att.cid, e);
    }
    if (now - e.start > 1000) { e.start = now; e.n = 0; }
    e.n++;
    if (e.n > 200) return -1;
    if (e.n > 40) return 0;
    if (type === 'sync') {
      // A full board on every request is costly to read; 6 in 30 seconds is far more than a phone or TV needs.
      e.syncs = e.syncs.filter((t) => now - t < 30000);
      e.syncs.push(now);
      if (e.syncs.length > 6) return -1;
    }
    if (type === 'stroke') {
      if (now - e.sAt > 1000) { e.sAt = now; e.s = 0; }
      if (++e.s > 8) return 0; // nobody finishes more than 8 lines a second by hand
    }
    return 1;
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message.length > 64000) return;
    if (!this.ready || !this.board()) return;
    if (this.expired(ws)) return;
    const att = ws.deserializeAttachment() || {};
    let m;
    try { m = JSON.parse(message); } catch { m = null; }
    const type = m && typeof m === 'object' && typeof m.t === 'string' ? m.t : '';
    const allowed = this.sockAllow(att, type);
    if (allowed < 0) { try { ws.close(1008, 'too many messages'); } catch { /* closed */ } return; }
    if (!type) return;
    if (allowed === 0) {
      if (type === 'stroke' && att.role === 'member') { this.send(ws, { t: 'error', code: 'slow_down', id: m.id }); this.broadcast({ t: 'unstroke', id: m.id }); }
      return;
    }

    if (type === 'sync') { this.send(ws, await this.state(att)); return; }
    if (type === 'hello' && att.role === 'screen') {
      const now = Date.now();
      if (now - (this.seenWrites.get(att.sid) || 0) > SEEN_WRITE_MS) {
        this.sql.exec('UPDATE screens SET seen = ? WHERE id = ?', now, att.sid);
        this.seenWrites.set(att.sid, now);
      }
      return;
    }
    if (att.role !== 'member') return;

    if (type === 'ink') {
      const s = cleanStroke(m, false);
      if (!s) return;
      this.broadcast({ t: 'ink', id: s.id, c: s.c, w: s.w, p: s.p, u: att.uid }, undefined, ws);
      return;
    }
    if (type === 'stroke') {
      const s = cleanStroke(m, true);
      if (!s) { this.send(ws, { t: 'error', code: 'bad_stroke', id: m.id }); return; }
      if (this.q('SELECT 1 AS x FROM strokes WHERE id = ?', s.id).length) return; // already saved
      const tot = this.q('SELECT COUNT(*) AS n, COALESCE(SUM(points), 0) AS p, COALESCE(MAX(seq), 0) AS seq FROM strokes')[0];
      if (tot.n >= LIMITS.strokes || tot.p + s.p.length / 2 > LIMITS.totalPoints) {
        this.send(ws, { t: 'error', code: 'drawing_full', id: s.id });
        this.broadcast({ t: 'unstroke', id: s.id });
        return;
      }
      try { this.spend(); } catch (err) {
        this.send(ws, { t: 'error', code: 'slow_down', id: s.id, wait: err.extra && err.extra.wait });
        this.broadcast({ t: 'unstroke', id: s.id });
        return;
      }
      this.sql.exec('INSERT INTO strokes (id, seq, uid, points, data) VALUES (?, ?, ?, ?, ?)', s.id, tot.seq + 1, att.uid, s.p.length / 2, JSON.stringify(s));
      const v = this.bump();
      this.broadcast({ t: 'stroke', v, s });
    }
  }

  async webSocketClose(ws, code, reason) {
    const att = ws.deserializeAttachment() || {};
    this.sockLimits.delete(att.cid);
    try { ws.close(1000, 'bye'); } catch { /* already closed */ }
    if (att.role === 'screen' && this.ready && this.board()) {
      const now = Date.now();
      // Saved so the phone can show when the TV was last on, but not more than once a minute.
      if (now - (this.seenWrites.get(att.sid) || 0) > 60000 && this.screenRow(att.sid)) {
        this.sql.exec('UPDATE screens SET seen = ? WHERE id = ?', now, att.sid);
        this.seenWrites.set(att.sid, now);
      }
      this.pushScreens(ws);
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws, 1011, 'error');
  }
}
