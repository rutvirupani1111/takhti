// One Durable Object per 6-digit pairing code. It holds the waiting TV's secret, tells the TV
// over a WebSocket the moment a phone uses the code, and hands the TV its screen token once.
import { safeEqual } from './util.js';

const WAIT_MS = 10 * 60 * 1000;
const TAKE_MS = 10 * 60 * 1000;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

export class PairRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    if (typeof WebSocketRequestResponsePair !== 'undefined') {
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    }
  }

  async rec() {
    return (await this.ctx.storage.get('rec')) || null;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const now = Date.now();
    let rec = await this.rec();
    const live = rec && (rec.status === 'paired' ? rec.takeBy > now : rec.expiresAt > now);
    if (rec && !live) {
      await this.wipe('expired');
      rec = null;
    }

    if (path === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'upgrade' }, 426);
      if (!rec || !safeEqual(rec.secretHash, url.searchParams.get('h') || '')) return json({ error: 'unknown' }, 404);
      if (this.ctx.getWebSockets('tv').length >= 4) return json({ error: 'busy' }, 429);
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ['tv']);
      if (rec.status === 'paired') server.send(JSON.stringify({ t: 'paired' }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (path === '/status') {
      if (!rec) return json({ status: 'expired' });
      if (!safeEqual(rec.secretHash, url.searchParams.get('h') || '')) return json({ status: 'expired' });
      return json({ status: rec.status === 'paired' ? 'paired' : 'waiting', expiresAt: rec.expiresAt });
    }

    let body = {};
    try { body = await request.json(); } catch { /* empty body */ }

    if (path === '/reserve') {
      if (!/^[0-9a-f]{64}$/.test(String(body.secretHash || ''))) return json({ error: 'bad' }, 400);
      if (rec) return json({ error: 'busy' }, 409);
      rec = { secretHash: String(body.secretHash), expiresAt: now + WAIT_MS, status: 'waiting', ua: String(body.ua || '').slice(0, 200) };
      await this.ctx.storage.put('rec', rec);
      await this.ctx.storage.setAlarm(rec.expiresAt + 60000);
      return json({ ok: true, expiresAt: rec.expiresAt });
    }

    if (path === '/claim') {
      if (!rec) return json({ error: 'code_expired' }, 404);
      if (rec.status === 'paired') return json({ error: 'code_used' }, 409);
      // A claim left half-done for more than 20 seconds (the phone lost its connection) can be retried.
      if (rec.status === 'claiming' && now - rec.claimedAt < 20000) return json({ error: 'code_busy' }, 409);
      rec.status = 'claiming';
      rec.claimedAt = now;
      await this.ctx.storage.put('rec', rec);
      return json({ ok: true, ua: rec.ua || '' });
    }

    if (path === '/release') {
      if (rec && rec.status === 'claiming') {
        rec.status = 'waiting';
        await this.ctx.storage.put('rec', rec);
      }
      return json({ ok: true });
    }

    if (path === '/deliver') {
      if (typeof body.token !== 'string' || body.token.length > 200) return json({ error: 'bad' }, 400);
      if (!rec || rec.status !== 'claiming') return json({ error: 'code_expired' }, 404);
      rec.status = 'paired';
      rec.token = String(body.token);
      rec.board = String(body.board || '');
      rec.takeBy = now + TAKE_MS;
      await this.ctx.storage.put('rec', rec);
      await this.ctx.storage.setAlarm(rec.takeBy + 60000);
      const msg = JSON.stringify({ t: 'paired' });
      for (const ws of this.ctx.getWebSockets('tv')) { try { ws.send(msg); } catch { /* closed */ } }
      return json({ ok: true });
    }

    if (path === '/take') {
      if (!rec || rec.status !== 'paired' || !safeEqual(rec.secretHash, String(body.secretHash || ''))) {
        return json({ error: 'not_paired' }, 404);
      }
      const out = { token: rec.token, board: rec.board };
      await this.wipe('done');
      return json(out);
    }

    return json({ error: 'not found' }, 404);
  }

  async wipe(reason) {
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(4000, reason); } catch { /* closed */ } }
    await this.ctx.storage.deleteAll();
  }

  async alarm() {
    const rec = await this.rec();
    const now = Date.now();
    if (!rec) return;
    const live = rec.status === 'paired' ? rec.takeBy > now : rec.expiresAt > now;
    if (!live) await this.wipe('expired');
    else await this.ctx.storage.setAlarm((rec.status === 'paired' ? rec.takeBy : rec.expiresAt) + 60000);
  }

  webSocketMessage(ws, message) {
    // The TV only listens; anything other than the automatic ping is ignored.
  }

  webSocketClose(ws, code) {
    try { ws.close(1000, 'bye'); } catch { /* already closed */ }
  }

  webSocketError() {}
}
