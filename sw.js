/* ==========================================================================
 * 檔案    : sw.js
 * 版本    : r3.881.0  (2027-01-01)　第三個倉庫 oracle-land-az（顯示卡用的壓縮圖）也走同一套快取
 * 舊版    : r3.830.0  (2026-12-23)　第二個倉庫 oracle-land-assets 的素材也走同一套快取
 * 舊版    : r3.458.0  (2026-12-05)　新增：素材長期快取（Cache Storage）
 * 說明    : ・只管素材：a/ 與 pk/ 底下的圖片、圖集索引、素材包。程式（js、html）、ver.json、音樂（mp3／ogg，會分段下載）一律直接走網路。
 *           ・快取的鑰匙＝路徑＋檔案內容雜湊（a/hash.json，發版時產生）：網址上的 ?v= 每版都變，但檔案沒改就沿用本機那份，不重新下載。
 *           ・檔案改了（雜湊不同）→ 下載新的、刪掉舊的那份。雜湊表沒有的檔案 → 直接走網路、不存。
 *           ・任何錯誤都退回一般下載（快取只是加速，壞了也不影響遊戲）。
 * ========================================================================== */
'use strict';
const CN = 'ol-assets-v1', BASE = new URL('./', self.location).pathname, FAR = new URL('../oracle-land-assets/', self.location).pathname, FAR2 = new URL('../oracle-land-az/', self.location).pathname;
let H = null, HV = null, HP = null;
function ver() { return fetch(BASE + 'ver.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(j => j.v); }
function hashes(v) { if (H && (!v || v === HV)) return Promise.resolve(H); if (HP && HP.v === (v || HP.v)) return HP.p;
  const p = (v ? Promise.resolve(v) : ver()).then(vv => fetch(BASE + 'a/hash.json?v=' + vv, { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { H = j; HV = vv; HP = null; prune(); return H; }));
  HP = { v, p: p.catch(e => { HP = null; throw e; }) }; return HP.p; }
let pruned = null;
function prune() { if (pruned === HV) return; pruned = HV;   /* 雜湊表換版：刪掉內容已經不同的舊檔 */
  caches.open(CN).then(c => c.keys().then(ks => { for (const q of ks) { const u = new URL(q.url), rel = u.pathname.slice(BASE.length), h = u.searchParams.get('h'); if (!H[rel] || H[rel] !== h) c.delete(q); } })).catch(() => {}); }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const q = e.request; if (q.method !== 'GET' || q.headers.has('range')) return; const u = new URL(q.url);
  if (u.origin !== self.location.origin) return; const B = [FAR, FAR2, BASE].find(b => u.pathname.startsWith(b)); if (!B) return; const rel = u.pathname.slice(B.length);   /* 三個倉庫的路徑一樣，雜湊表也同一張：搬家不用重新下載 */
  if (!/^(a|pk)\//.test(rel) || rel === 'a/hash.json' || /\.(mp3|ogg|m4a)$/i.test(rel)) return;
  e.respondWith(serve(q, rel, u.searchParams.get('v'))); });
async function serve(q, rel, v) {
  try { const T = await hashes(v), h = T[rel]; if (!h) return fetch(q);
    const key = BASE + rel + '?h=' + h, c = await caches.open(CN), hit = await c.match(key); if (hit) return hit;
    const r = await fetch(q); if (r.ok && r.status === 200) c.put(key, r.clone()).catch(() => {}); return r;
  } catch (x) { return fetch(q); } }
