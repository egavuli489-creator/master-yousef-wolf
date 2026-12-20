// MASTER YOUSEF WOLF - safe loader.
// Answers by itself first, then loads the real panel inside the request so any
// startup error is shown as text instead of Cloudflare error 1101.
export class LiveCounter {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch() { return new Response(JSON.stringify({ ok: true, stub: true, c: {}, p: {} }), { headers: { 'content-type': 'application/json' } }); }
}

let core = null;
let coreError = null;
const txt = (s, status) => new Response(s, { status: status || 200, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env, ctx) {
    let path = '/';
    try { path = new URL(request.url).pathname; } catch (e) {}
    if (path === '/__ping') {
      return txt('probe alive\nloaded=' + (core ? 'yes' : 'no') + '\nerror=' + (coreError || 'none') + '\nbindings=' + Object.keys(env || {}).join(', '));
    }
    if (!core && !coreError) {
      try {
        core = await import('./panel-silence-worker.js');
      } catch (e) {
        coreError = String((e && e.message) || e) + '\n' + String((e && e.stack) || '').slice(0, 800);
      }
    }
    if (coreError) return txt('PANEL LOAD ERROR:\n' + coreError, 500);
    try {
      return await core.default.fetch(request, env, ctx);
    } catch (e) {
      return txt('PANEL RUNTIME ERROR:\n' + String((e && e.message) || e) + '\n' + String((e && e.stack) || '').slice(0, 800), 500);
    }
  }
};
