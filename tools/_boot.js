// 共用：開瀏覽器、進遊戲、跳到第六章測試點；回傳 {b,p,ERR}
const { chromium } = require('playwright');
const NOISE = /ERR_TUNNEL|GL Driver|GPU stall|favicon|net::ERR_|Failed to load resource/;
const TAGS = /tp rework|tpmv|slashfx|ymrw|ring clone|hitfeel|kf teppo|wskill|rune hit|foe |tp |rework/i;
/* 測試用伺服器沒開就自動開（tools/serve.py：倉庫根目錄＋第二個倉庫） */
async function ensureServer() { const http = require('http'), path = require('path'); const ok = () => new Promise(r => { const q = http.get('http://localhost:8778/test.html', x => { x.resume(); r(true); }); q.on('error', () => r(false)); q.setTimeout(3000, () => { q.destroy(); r(false); }); });
  if (await ok()) return; require('child_process').spawn('python3', [path.join(__dirname, 'serve.py'), '8778'], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 200)); if (await ok()) return; } }
module.exports = async function boot(page) { await ensureServer();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); const PH = process.env.PHONE ? { isMobile: true, hasTouch: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' } : {};   /* PHONE=1：手機模式（觸控、只載需要的人物圖） */ const p = await (await b.newContext(Object.assign({ viewport: { width: +(process.env.VW || (PH.isMobile ? 868 : 844)), height: +(process.env.VH || 390) } }, PH))).newPage(); const ERR = [];
  p.on('pageerror', e => ERR.push('pageerror: ' + e.message.slice(0, 200) + ' @ ' + String(e.stack || '').split('\n').slice(1, 12).map(x => x.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ')));
  p.on('console', m => { const t = m.text(); if (NOISE.test(t)) return; if (m.type() === 'error' || (m.type() === 'warning' && TAGS.test(t))) ERR.push(m.type() + ': ' + t.slice(0, 200)); });
  /* REQLOG=檔案：記下實際載入過的素材（找沒用到的圖用） */ if (process.env.REQLOG) { const S = new Set(); p.on('request', r => { const m = /localhost:\d+\/(?:oracle-land-(?:assets|az)\/)?((?:a|pk)\/[^?#]+)/.exec(r.url()); if (m && !S.has(m[1])) { S.add(m[1]); require('fs').appendFileSync(process.env.REQLOG, decodeURI(m[1]) + '\n'); } }); }
  await p.goto('http://localhost:8778/' + (page || 'test.html')); await p.waitForFunction(() => window.G && G.mode === 'title', null, { timeout: 180000 });
  await p.evaluate(() => { localStorage.clear(); G.SAVE.load(); G.MAIN.tap(null); window.AUTO = 1; setInterval(() => { if (window.AUTO && G.DLG.active() && !G.DLG.choice) { G.DLG.shown = 999; G.DLG.advance(); } }, 50); });
  /* CLKLOG=檔案：記下時鐘什麼時候被劇情推動、提到早晚的台詞說出來時是白天還是晚上 */ if (process.env.CLKLOG) { await p.evaluate(() => { const M = G.MAPFX, L = window.CLK9 = [], cur = () => (window.R9 && R9.cur) || '', D = G.DLG; for (const k of ['go', 'setTod']) { const f0 = M[k]; M[k] = function () { const a = M.clk(); f0.apply(this, arguments); const b = M.clk(); if (a !== b) L.push(['推', cur(), G.SC.id, a.toFixed(1) + '→' + b.toFixed(1), k + ' ' + arguments[0], (D.list && D.list[D.i] && D.list[D.i].text || '').slice(0, 30)].join('|')); }; } const p0 = D.prep; D.prep = function () { p0.apply(this, arguments); const q = this.list && this.list[this.i]; if (q && q.text && /夜|晚|天亮|天黑|早上|清晨|月亮|星星|太陽|傍晚|黃昏|日出/.test(q.text)) L.push([M.can(G.SC.id) ? (M.isNight() ? '夜' : '日') : M.isN(G.SC.id) ? '夜圖' : '不分', cur(), G.SC.id, M.clk().toFixed(1), q.who || '旁白', q.text.slice(0, 60)].join('|')); }; }); setInterval(() => p.evaluate(() => CLK9.splice(0)).then(L => L.length && require('fs').appendFileSync(process.env.CLKLOG, L.join('\n') + '\n')).catch(() => {}), 3000).unref(); }
  await p.waitForTimeout(3000);
  if (await p.evaluate(() => !!(G.TESTUI && G.QST))) { await p.evaluate(() => { document.querySelectorAll('body > div').forEach(d => { if (d.style.zIndex === '60') d.remove(); }); G.TESTUI.jump(G.QST.by['c6_m1'], -1); }); await p.waitForTimeout(4500); }
  return { b, p, ERR };
};
