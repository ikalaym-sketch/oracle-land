// 共用：開瀏覽器、進遊戲、跳到第六章測試點；回傳 {b,p,ERR}
const { chromium } = require('playwright');
const NOISE = /ERR_TUNNEL|GL Driver|GPU stall|favicon|net::ERR_|Failed to load resource/;
const TAGS = /tp rework|tpmv|slashfx|ymrw|ring clone|hitfeel|kf teppo|wskill|rune hit|foe |tp |rework/i;
/* 測試用伺服器沒開就自動開（python3 -m http.server 8777，倉庫根目錄） */
async function ensureServer() { const http = require('http'), path = require('path'); const ok = () => new Promise(r => { const q = http.get('http://localhost:8777/test.html', x => { x.resume(); r(true); }); q.on('error', () => r(false)); q.setTimeout(3000, () => { q.destroy(); r(false); }); });
  if (await ok()) return; require('child_process').spawn('python3', ['-m', 'http.server', '8777'], { cwd: path.join(__dirname, '..'), detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 200)); if (await ok()) return; } }
module.exports = async function boot(page) { await ensureServer();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +(process.env.VW || 844), height: +(process.env.VH || 390) } }); const ERR = [];
  p.on('pageerror', e => ERR.push('pageerror: ' + e.message.slice(0, 200) + ' @ ' + String(e.stack || '').split('\n').slice(1, 12).map(x => x.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ')));
  p.on('console', m => { const t = m.text(); if (NOISE.test(t)) return; if (m.type() === 'error' || (m.type() === 'warning' && TAGS.test(t))) ERR.push(m.type() + ': ' + t.slice(0, 200)); });
  await p.goto('http://localhost:8777/' + (page || 'test.html')); await p.waitForFunction(() => window.G && G.mode === 'title', null, { timeout: 180000 });
  await p.evaluate(() => { localStorage.clear(); G.SAVE.load(); G.MAIN.tap(null); window.AUTO = 1; setInterval(() => { if (window.AUTO && G.DLG.active() && !G.DLG.choice) { G.DLG.shown = 999; G.DLG.advance(); } }, 50); });
  await p.waitForTimeout(3000);
  if (await p.evaluate(() => !!(G.TESTUI && G.QST))) { await p.evaluate(() => { document.querySelectorAll('body > div').forEach(d => { if (d.style.zIndex === '60') d.remove(); }); G.TESTUI.jump(G.QST.by['c6_m1'], -1); }); await p.waitForTimeout(4500); }
  return { b, p, ERR };
};
