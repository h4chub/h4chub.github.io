// Your name and your tips. Both live with the name list on Cloudflare (see /names), so no two people can have the same one.
// All this keeps is a code. If the list can't be reached the game carries on with what it last heard and tries again later.
const Q = new URLSearchParams(location.search), LIST = Q.get('names') ?? 'https://spotless-names.hassanqtr166.workers.dev/', KEY = 'spotless.bank';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const PAINTS = [['RED HOT', 150], ['DEEP BLUE', 250], ['CHROME', 400], ['GOLD', 600], ['RAINBOW', 900]], NAME_COST = 500;
export const tidyCode = s => String(s).toUpperCase().replace(/[^2-9A-HJKMNP-Z]/g, '').slice(0, 12), spacedCode = c => c.replace(/(.{4})(?=.)/g, '$1 ');
export class Bank {
  constructor(want, changed) { Object.assign(this, { code: '', name: '', left: 1, tips: 0, own: [], owed: null }, read()); this.want = want; this.changed = changed; this.up = false; this.busy = null; this.wait = 4000; if (LIST) this.start(); }
  save() { const { code, name, left, tips, own, owed } = this; try { localStorage.setItem(KEY, JSON.stringify({ code, name, left, tips, own, owed })); } catch {} }
  take(r) { for (const k of ['code', 'name', 'left', 'tips', 'own']) if (r[k] !== undefined) this[k] = r[k]; this.save(); this.changed(); return r; }
  async ask(op, body) { // the answer, or an error whose message is the reason
    let r; try { r = await fetch(LIST + op, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(8000) }); r = await r.json(); } catch { this.up = false; throw new Error('away'); } this.up = true; if (r.error) throw new Error(r.error); return r; }
  start() { // say hello, or get a first name. Keeps trying quietly
    if (!LIST || this.up) return Promise.resolve(this.up); return this.busy ??= (async () => {
      try { try { if (!this.code) throw new Error('code'); this.take(await this.ask('me', { code: this.code })); } catch (e) { if (e.message !== 'code') throw e; this.take(await this.ask('new', { want: [this.code && this.name, ...this.want()].filter(Boolean).map(n => n.replace(/[^A-Za-z0-9._-]/g, '').replace(/^[._-]+|[._-]+$/g, '').slice(0, 20)) })); } this.wait = 4000; await this.settle(); return true; }
      catch { this.up = false; clearTimeout(this.timer); this.timer = setTimeout(() => this.start(), this.wait); this.wait = Math.min(120000, this.wait * 2); return false; } finally { this.busy = null; } })(); }
  async check(name) { await this.start(); return this.ask('check', { code: this.code, name }); }
  async rename(name) { return this.take(await this.ask('name', { code: this.code, name })); }
  async buy(item) { await this.start(); return this.take(await this.ask('buy', { code: this.code, item })); }
  async peek(code) { return this.ask('me', { code }); }
  become(code, r) { this.owed = null; this.take({ ...r, code }); }
  // a job is done. What can't be handed in now is handed in next time. Returns the tip, or null for later
  async earn(what, secs, win) { const o = this.owed; this.owed = o ? { what: o.what, secs: o.secs + secs, win: o.win || win } : { what, secs, win }; this.save(); if (!(await this.start())) return null; return this.settle(); }
  async settle() { const o = this.owed; if (!o || !this.code) return 0; this.owed = null; this.save(); try { return this.take(await this.ask('earn', { code: this.code, ...o })).got; } catch (e) { if (e.message === 'away' || e.message === 'slow') { this.owed = o; this.save(); return null; } return 0; } }
}
