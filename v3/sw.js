// 마음대로마을2: 한 번 받은 파일을 휴대폰에 넣어 두고 다음부터 바로 꺼내 써요.
// - 페이지(html): 인터넷에서 먼저 받아요 (새로 고친 게임이 바로 보이게). 3초 안에 안 오거나 인터넷이 없으면 넣어 둔 것.
// - 그림·음악·글꼴: 넣어 둔 것을 바로 쓰고, 뒤에서 새것을 받아 바꿔 둬요 (그림을 고치면 그다음 켤 때 보여요).
// 그림을 고쳤는데 바로 보여야 하면 아래 VER 숫자를 올려요 → 넣어 둔 것을 다 비우고 새로 받아요.
const VER = 'v3-20261205a';
const CACHE = 'mdm2-' + VER;

self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mdm2-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isPage = req => req.mode === 'navigate' || /\.html?(\?|$)/.test(new URL(req.url).pathname) || new URL(req.url).pathname.endsWith('/');

async function pageFirst(req) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; });
  net.catch(() => {});
  const late = new Promise(ok => setTimeout(ok, 3000)).then(() => c.match(req));
  try {
    const r = await Promise.race([net, late.then(m => m || net)]);
    return r || await net;
  } catch (e) {
    const m = await c.match(req); if (m) return m; throw e;
  }
}

async function cacheFirst(req, ev) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; });
  if (hit) { ev.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  const font = u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !font) return;
  if (u.origin === location.origin && !u.pathname.includes('/v3/')) return;   // 이 게임(v3) 파일만
  e.respondWith(!font && isPage(req) ? pageFirst(req) : cacheFirst(req, e));
});
