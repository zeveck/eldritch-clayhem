// server/index.js: Eldritch Clayhem's online server: gamegen's (worker.js, never
// edited here) with a little around it. wrangler.jsonc starts from this file.
//   - Messages that make no sense are dropped before worker.js reads them (guard.js).
//   - After a match, each player hears whether the other is still in the room:
//     { t: 'friend', here }. Someone who left has no rematch pending any more.
//   - { t: 'leave' } ends a running match at once, also while it's paused: a
//     forfeit, for the one who stays.
//   - A player whose presses stop, or barely come, while their page still says
//     it's there counts as gone, as a silent one does.
// Browsers with an older copy of the game ignore the new message, and the game
// works without it, against a plain worker.js.
import server, { Match as Room } from './worker.js';
import { framesIn, readMessage } from './guard.js';

// Far longer than any lag: a page that says nothing at all is gone after 3 s
// (worker.js), and one that is running always sends presses, "none" included, 60 a second.
const WINDOW = 10 * 1000;
const NOTHING = '{}'; // to worker.js, in place of a dropped message: counted, otherwise ignored

export default server;

export class Match extends Room {
  async fetch(request) {
    const token = new URL(request.url).searchParams.get('token');
    const res = await super.fetch(request);
    const meta = await this.meta();
    const p = token && meta ? meta.tokens.indexOf(token) : -1;
    if (p < 0) return res;
    if (this.m) { this.m.pressed = null; if (this.m.stuck === p) this.m.stuck = null; } // back in: both start counting afresh
    if (meta.status === 'over') {
      this.sendTo(1 - p, { t: 'friend', here: true });
      this.sendTo(p, { t: 'friend', here: this.here(1 - p) });
      if (meta.again[1 - p]) this.sendTo(p, { t: 'again', p: 1 - p }); // asked while they were away
    }
    return res;
  }

  here(p) { return this.socketsOf(p).length > 0; }

  async webSocketMessage(ws, raw) {
    // (not text, or too long: worker.js closes the connection)
    const msg = typeof raw === 'string' && raw.length <= 4096 ? readMessage(raw) : undefined;
    const meta = await this.meta();
    const { p } = ws.deserializeAttachment();
    const playing = this.m && meta?.status === 'playing';
    if (playing && msg?.t === 'leave') {
      await super.webSocketMessage(ws, NOTHING);
      if (this.m) { this.leaver = p; await this.end(1 - p, 'forfeit'); this.leaver = null; }
      return;
    }
    // Gone for want of presses: only new ones bring them back, not a word that they're here.
    if (playing && this.m.stuck === p && msg !== undefined && !(msg?.t === 'in' && msg.f + framesIn(msg.i) > this.m.log[p].length)) {
      if (++this.m.ignored > 200) ws.close(1008, 'too many messages');
      return;
    }
    await super.webSocketMessage(ws, msg === null ? NOTHING : raw);
    if (this.m && meta?.status === 'playing') await this.watchPresses(meta, p);
  }

  // p has just been heard from. Has either one been holding the match up for ten seconds:
  // the one whose presses are fewer for most of that time, with none, or in a fight under a
  // third of the clock's? Three times running, and the match is over, as after 30 s away.
  async watchPresses(meta, p) {
    const m = this.m, now = Date.now(), sizes = m.log.map((l) => l.length), fight = m.state.phase === 'fight';
    if (m.stuck === p && !meta.gone[p]) m.stuck = null;
    m.strikes ??= [0, 0];
    // (a paused match has no presses, and the fight counts from its own start)
    if (!m.pressed || m.pressed.fight !== fight || meta.gone[0] || meta.gone[1]) { m.pressed = { fight, seen: [{ now, sizes, behind: [0, 0] }] }; return; }
    const { seen } = m.pressed, last = seen.at(-1);
    if (now - last.now < 250) return; // (often enough, whoever it was heard from)
    seen.push({ now, sizes, behind: last.behind.map((ms, i) => ms + (sizes[i] < sizes[1 - i] ? now - last.now : 0)) });
    while (seen.length > 1 && now - seen[1].now >= WINDOW) seen.shift();
    const from = seen[0], ms = now - from.now;
    if (ms < WINDOW) return;
    for (const q of [0, 1]) {
      const frames = sizes[q] - from.sizes[q];
      if (fight ? frames >= ms * 0.06 / 3 : frames) { m.strikes[q] = 0; continue; }
      if (seen.at(-1).behind[q] - from.behind[q] < ms / 2) continue;
      if (++m.strikes[q] >= 3) { await this.end(1 - q, 'forfeit'); return; }
      m.stuck = q; m.ignored = 0;
      meta.gone[q] = now;
      this.sendTo(1 - q, { t: 'gone', seconds: 30 }); // worker.js's own wait: its alarm ends the match
      await this.save();
      await this.schedule();
      return;
    }
  }

  async end(...how) {
    await super.end(...how);
    for (const p of [0, 1]) this.sendTo(p, { t: 'friend', here: this.leaver !== 1 - p && this.here(1 - p) });
  }

  async dropped(ws) {
    const { p } = ws.deserializeAttachment();
    const meta = await this.meta();
    const really = !this.socketsOf(p).some((s) => s !== ws); // (not replaced by a newer connection)
    if (really && meta?.status === 'over') meta.again[p] = false;
    await super.dropped(ws);
    if (really && meta?.status === 'over') this.sendTo(1 - p, { t: 'friend', here: false });
  }
}
