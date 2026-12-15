// Fix It Now — sirve el juego y sus páginas públicas desde la rama pública de GitHub y guarda partidas en KV (enlace SAVES).
// Esta es la copia del Worker «fix-it-now» desplegado en Cloudflare: si cambias una, cambia la otra.
const BASE = 'https://raw.githubusercontent.com/siblingsthree/Fix-it-now/claude/repair-shop-mobile-game-xjoff0';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const ALLOW = /^\/(index\.html|privacy\.html|support\.html|delete-account\.html|app-ads\.txt|sw\.js|manifest\.webmanifest|css\/[\w.-]+\.css|js\/[\w.-]+\.js|icons\/[\w.-]+\.png|img\/cast\/[\w-]+\.webp)$/;
// direcciones cortas para las fichas de las tiendas
const ALIAS = { '/': '/index.html', '/privacy': '/privacy.html', '/privacidad': '/privacy.html', '/support': '/support.html', '/ayuda': '/support.html', '/delete-account': '/delete-account.html', '/borrar-cuenta': '/delete-account.html' };
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function pbkdf(pass, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: 100000 }, key, 256));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const USER = /^[a-z0-9_.-]{3,20}$/;
// la app nativa (Capacitor) llama desde estos orígenes; la web usa el mismo dominio y no necesita CORS
const APP_ORIGINS = ['capacitor://localhost', 'ionic://localhost', 'https://localhost', 'http://localhost'];
const cors = (req, res) => {
  const o = req.headers.get('Origin');
  if (o && APP_ORIGINS.includes(o)) { res.headers.set('Access-Control-Allow-Origin', o); res.headers.set('Vary', 'Origin'); res.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.headers.set('Access-Control-Allow-Headers', 'Content-Type'); res.headers.set('Access-Control-Max-Age', '86400'); }
  return res;
};
const okSave = (s) => s && typeof s === 'object' && !Array.isArray(s) && JSON.stringify(s).length <= 24000;
async function bump(kv, key, ttl) { const n = (parseInt(await kv.get(key), 10) || 0) + 1; await kv.put(key, String(n), { expirationTtl: ttl }); return n; }

async function api(req, env, path) {
  const kv = env.SAVES;
  if (!kv) return json({ ok: false, error: 'unavailable' }, 503);
  if (req.method !== 'POST') return json({ ok: false, error: 'unavailable' }, 405);
  const raw = await req.text();
  if (raw.length > 64000) return json({ ok: false, error: 'big' }, 413);
  let b; try { b = JSON.parse(raw); } catch (e) { return json({ ok: false, error: 'server' }, 400); }
  if (!b || typeof b !== 'object') return json({ ok: false, error: 'server' }, 400);
  const user = String(b.user || '').trim().toLowerCase();
  if (!USER.test(user)) return json({ ok: false, error: 'user' }, 400);
  const ukey = 'u:' + user;

  if (path === '/api/register') {
    const pass = String(b.pass || '');
    if (pass.length < 6 || pass.length > 64) return json({ ok: false, error: 'pass' }, 400);
    if (b.save != null && !okSave(b.save)) return json({ ok: false, error: 'big' }, 413);
    const ip = await sha('ip:' + (req.headers.get('CF-Connecting-IP') || ''));
    if ((parseInt(await kv.get('r:' + ip), 10) || 0) >= 5) return json({ ok: false, error: 'locked' }, 429);
    if (await kv.get(ukey)) return json({ ok: false, error: 'taken' }, 409);
    await bump(kv, 'r:' + ip, 3600);
    const salt = rand(16), token = rand(32);
    await kv.put(ukey, JSON.stringify({ salt, hash: await pbkdf(pass, salt), toks: [await sha(token)], save: b.save || null, at: Date.now() }));
    return json({ ok: true, user, token });
  }
  if (path === '/api/login') {
    const pass = String(b.pass || '');
    if ((parseInt(await kv.get('f:' + user), 10) || 0) >= 8) return json({ ok: false, error: 'locked' }, 429);
    const rec = await kv.get(ukey, 'json');
    const good = rec ? same(await pbkdf(pass, rec.salt), rec.hash) : (await pbkdf(pass, '00000000000000000000000000000000'), false);
    if (!good) { await bump(kv, 'f:' + user, 900); return json({ ok: false, error: 'auth' }, 401); }
    const token = rand(32);
    rec.toks = (rec.toks || []).concat([await sha(token)]).slice(-3); // hasta tres dispositivos a la vez
    await kv.put(ukey, JSON.stringify(rec));
    return json({ ok: true, user, token, save: rec.save || null, at: rec.at || 0 });
  }
  if (path === '/api/save') {
    if (!okSave(b.save)) return json({ ok: false, error: 'big' }, 413);
    const rec = await kv.get(ukey, 'json'), th = await sha(String(b.token || ''));
    if (!rec || !(rec.toks || []).some((t) => same(t, th))) return json({ ok: false, error: 'session' }, 401);
    rec.save = b.save; rec.at = Date.now();
    await kv.put(ukey, JSON.stringify(rec));
    return json({ ok: true, at: rec.at });
  }
  if (path === '/api/delete') { // exige la contraseña: borra la cuenta y la partida
    const pass = String(b.pass || '');
    if ((parseInt(await kv.get('f:' + user), 10) || 0) >= 8) return json({ ok: false, error: 'locked' }, 429);
    const rec = await kv.get(ukey, 'json');
    const good = rec ? same(await pbkdf(pass, rec.salt), rec.hash) : (await pbkdf(pass, '00000000000000000000000000000000'), false);
    if (!good) { await bump(kv, 'f:' + user, 900); return json({ ok: false, error: 'auth' }, 401); }
    await kv.delete(ukey);
    return json({ ok: true });
  }
  return json({ ok: false, error: 'unavailable' }, 404);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') return cors(req, new Response(null, { status: 204 }));
      let res; try { res = await api(req, env, url.pathname); } catch (e) { res = json({ ok: false, error: 'server' }, 500); }
      return cors(req, res);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const p = ALIAS[url.pathname] || url.pathname;
    if (!ALLOW.test(p)) return new Response('Not found', { status: 404 });
    const cache = caches.default, key = new Request(url.origin + p);
    const hit = await cache.match(key);
    if (hit) return hit;
    const r = await fetch(BASE + p, { cf: { cacheTtl: 120 } });
    if (!r.ok) return new Response('Not found', { status: 404 });
    const res = new Response(r.body, { headers: {
      'Content-Type': TYPES[p.slice(p.lastIndexOf('.'))],
      'Cache-Control': 'public, max-age=120',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    } });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  }
};
