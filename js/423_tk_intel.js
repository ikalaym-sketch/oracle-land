/* ==========================================================================
 * 檔案    : js/423_tk_intel.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.814.0  (2026-12-20)　新增：F 期——情報畫面（勢力一覽、排行、年表、我方總覽）、結局（一統天下、五十年期滿、勢力滅亡）、天下大事年表 S.CH；F期平衡（糧耗1＋超上限、基本產糧、治安上限100、開發減半、研發×2.5、內政經驗、AI 集結／擴大範圍／毀約、援兵接線）；我方總覽加兵餉；天下爭霸字體與按鈕放大重排（按鈕高 30～36、字 12～15、列高 36～58）
 * 說明    : 天下爭霸——情報與結局。
 *           情報：頂列「情報」鈕開 U.ext.intel（4 頁）；迷霧裡的勢力（沒有一區看得到）兵力、金糧顯示「？」。
 *           年表：S.CH＝[{ t, s }]（最多 200 筆）；403 回合結算把戰事（主城失守、滅亡、攻下城）、421 的大事件寫進來（TK.chron）。
 *           結局：TK.INTEL.check() 在回合結束前後檢查——我方據點全失＝滅亡；其他勢力都滅亡＝一統天下；到最後一回合＝五十年期滿（依領地數排名）。
 *             S.end＝{ k, rank }；結局畫面 U.ext.ending：結局圖（依我方文化換 _cn／_west）、結語、統計，回到標題／繼續看地圖。
 * 依賴    : 402、403、406、413（kit、頂列）、417（TK.rel／relOf）、421（大事件）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, IN = TK.INTEL = {}, U = TK.UI, X = U.kit, K = TK.KIT, P = K.P, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, M = () => TK.MAP, ctx = () => G.ctx;
  const fname = f => (f && D().FB[f] ? D().FB[f].n : '野怪');
  const alive = () => D().F.map(f => f.id).filter(f => S().F[f] && S().F[f].alive && TK.sitesOf(f).length);
  const cul = f => { const id = S().F[f] && S().F[f].capId, st = id ? M().rsty(D().S[id].r) : 'jp'; return st === 'jp' || st === 'cn' ? st : 'west'; };

  /* ---------- 年表 ---------- */
  TK.chron = function (e) { const s = S(); if (!s) return; let t = null; const fn = fname;
    if (typeof e === 'string') t = e;
    else if (e.k === 'fall') t = fn(e.f) + ' 滅亡';
    else if (e.k === 'move') t = fn(e.f) + ' 主城失守，遷往 ' + M().siteName(e.to);
    else if (e.k === 'siege' && e.win === e.a && s.X[e.id] && s.X[e.id].city) t = fn(e.a) + ' 攻下 ' + M().siteName(e.id) + (e.b ? '（原屬 ' + fn(e.b) + '）' : '');
    else if (e.k === 'awe' && e.ids.length) t = fn(e.a) + ' 威風大振，' + fn(e.b) + (e.fl ? ' 逃兵 ' + e.fl + ' 隊' : ' 民心動搖');
    if (!t) return; const L = s.CH || (s.CH = []); L.push({ t: s.t, s: t }); if (L.length > 200) L.splice(0, L.length - 200); };

  /* ---------- 統計 ---------- */
  const troops = f => TK.sitesOf(f).reduce((a, id) => a + TK.teams(S().X[id].tr), 0) + S().A.filter(q => q.f === f).reduce((a, q) => a + TK.teams(q.tr), 0);
  const seenF = f => { if (f === pf() || (TK.allied && TK.allied(pf(), f))) return true; if (!TK.visRegs) return true; const V = TK.visRegs(); return TK.sitesOf(f).some(id => V.has(D().S[id].r)); };
  const income = f => TK.factionIncome(f);
  IN.seen = f => seenF(f); IN.alive = alive;   /* r3.826：給 435 v2intel 用 */
  IN.stat = f => ({ city: TK.citiesOf(f).length, site: TK.sitesOf(f).length, tr: troops(f), hero: TK.heroesOf(f).length, gold: Math.floor(S().F[f].res.gold || 0), food: Math.floor(S().F[f].res.food || 0), get inc() { return income(f); } });   /* r3.826 效能：收入要用到才算（原本每格把每家的收入都算一次，後期一格 60 多毫秒） */

  /* ---------- 情報畫面 ---------- */
  const TABS = [['fac', '勢力一覽'], ['rank', '排行'], ['chron', '年表'], ['mine', '我方總覽']];
  U.ext.intel = function (p) { p.tab = p.tab || 'fac'; const f = X.frame('情報', Math.min(800, G.LW - 16), G.LH - 12), x0 = f.x + 16, W = f.w - 32, top = f.y + 40;
    TABS.forEach(([k, t], i) => X.btn(x0 + i * 112, top, 106, 32, t, () => { p.tab = k; U.V.sc = 0; }, { fs: 13, on: p.tab === k }));
    const y = top + 34, bot = f.y + f.h - 14; if (p.tab === 'fac') fac(x0, y, W, bot); else if (p.tab === 'rank') rank(x0, y, W, bot); else if (p.tab === 'chron') chron(x0, y, W, bot); else mine(x0, y, W, bot); };
  function head(x0, y, cols) { const c = ctx(); c.fillStyle = 'rgba(133,79,11,.14)'; c.fillRect(x0, y, cols.W, 20); cols.forEach(([t, x, a]) => G.txt(t, x0 + x, y + 10, 12, P.sub, a || 'left', G.FONT_S, 900)); }
  function fac(x0, y, W, bot) { const L = alive().sort((a, b) => (b === pf()) - (a === pf()) || TK.sitesOf(b).length - TK.sitesOf(a).length);
    const kx = Math.min(1, (W - 210) / 450), cX = v => Math.round(150 + (v - 150) * kx);   /* r3.825：欄位照寬度等比縮 */
    const C = [['勢力', 30], ['城', cX(200), 'center'], ['據點', cX(240), 'center'], ['兵力', cX(296), 'center'], ['武將', cX(350), 'center'], ['金', cX(420), 'center'], ['糧', cX(500), 'center'], ['關係', W - 50, 'center']]; C.W = W; head(x0, y, C); y += 22;
    const RH = 42; X.scrollBox(x0, y, W, bot - y, L.length * RH, oy => { L.forEach((g, i) => { const yy = y + i * RH - oy; if (yy + RH < y || yy > bot) return; const st = IN.stat(g), sn = seenF(g), fb = D().FB[g];
      if (g === pf()) { ctx().fillStyle = 'rgba(201,164,92,.18)'; ctx().fillRect(x0, yy, W, RH - 2); }
      M().crest(x0 + 16, yy + 20, 13, fb.col, M().crestOf(g)); G.txt(fb.n, x0 + 34, yy + 12, 14, P.ink, 'left', G.FONT_S, 900); G.txt(fb.lead || '', x0 + 34, yy + 29, 12, P.sub, 'left', G.FONT_S, 700);
      const v = (q, x) => G.txt(sn ? String(q) : '？', x0 + cX(x), yy + 20, kx < 0.9 ? 12 : 14, P.ink, 'center', G.FONT, 900);
      v(st.city, 200); v(st.site, 240); v(st.tr, 296); v(st.hero, 350); v(st.gold, 420); v(st.food, 500);
      if (g !== pf()) { const r = TK.relOf(pf(), g), fr = Math.round(TK.rel(pf(), g).fr), col = r.k === 'al' ? P.ok : r.k === 'war' ? P.ng : P.ink; G.txt(r.n + '　' + fr, x0 + W - 50, yy + 20, 12, col, 'center', G.FONT_S, 900); } }); }); }
  function rank(x0, y, W, bot) { const L = alive(), cats = [['領地', f => TK.sitesOf(f).length], ['兵力', f => troops(f)], ['收入', f => { const o = income(f); return o.gold + o.food; }], ['武將', f => TK.heroesOf(f).length]], cw = (W - 12) / 2;
    cats.forEach(([n, fn], ci) => { const cx = x0 + (ci % 2) * (cw + 12), cy = y + Math.floor(ci / 2) * ((bot - y) / 2); G.txt(n, cx, cy + 9, 13, P.ink, 'left', G.FONT_S, 900);
      const R = L.map(f => [f, seenF(f) ? fn(f) : null]).filter(q => q[1] !== null).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = Math.max(1, ...R.map(q => q[1]));
      const all = L.map(f => [f, fn(f)]).sort((a, b) => b[1] - a[1]), rk = f => all.findIndex(q => q[0] === f) + 1;   /* r3.825：名次一律用天下名次（原本榜單用已知勢力排、右上用全部勢力排，同一家兩個名次） */
      R.forEach(([f, v], i) => { const yy = cy + 22 + i * 22, fb = D().FB[f], bw = (cw - 130) * v / mx; G.txt(rk(f) + '　' + fb.n, cx, yy + 8, 12, f === pf() ? P.acc : P.ink, 'left', G.FONT_S, 900);
        ctx().fillStyle = M().hexA(fb.col, 0.8); ctx().fillRect(cx + 92, yy + 2, Math.max(2, bw), 12); ctx().strokeStyle = 'rgba(60,40,20,.45)'; ctx().lineWidth = 1; ctx().strokeRect(cx + 92.5, yy + 2.5, Math.max(2, bw) - 1, 11); G.txt(String(Math.round(v)), cx + 98 + bw, yy + 8, 12, P.sub, 'left', G.FONT, 900); });
      const mr = rk(pf()); G.txt('我方　天下第 ' + mr + ' 名　' + Math.round(fn(pf())), cx + cw, cy + 9, 12, P.acc, 'right', G.FONT_S, 900); }); }
  function chron(x0, y, W, bot) { const L = (S().CH || []).slice(-30).reverse(), sea = D().N.seasons; if (!L.length) { G.txt('天下還算太平', x0 + W / 2, y + 40, 13, P.dim, 'center', G.FONT_S, 900); return; }
    const RH = 34; X.scrollBox(x0, y, W, bot - y, L.length * RH, oy => { L.forEach((e, i) => { const yy = y + i * RH - oy; if (yy + RH < y || yy > bot) return; if (i % 2 === 0) { ctx().fillStyle = 'rgba(133,79,11,.07)'; ctx().fillRect(x0, yy, W, RH); }
      G.txt(TK.timeTxt(e.t), x0 + 8, yy + 17, 13, P.sub, 'left', G.FONT, 900); G.txt(X.fit(e.s, W - 140, 14), x0 + 130, yy + 17, 14, P.ink, 'left', G.FONT_S, 900); }); }); }
  function mine(x0, y, W, bot) { const f = pf(), ids = TK.sitesOf(f).sort((a, b) => (S().X[b].city - S().X[a].city) || (S().X[b].cap ? 1 : 0) - (S().X[a].cap ? 1 : 0)), m = D().N.mil, tot = TK.mFac(f), up = TK.mUp(f);
    X.box(x0, y, W, 40, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4); const cw = W / 8, pay = TK.payOf ? TK.payOf(f) : 0, pe = m.payEvery || 3;
    TK.RES.forEach((r, i) => { K.icon({ gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' }[r], x0 + i * cw + cw / 2, y + 12, 16); G.txt('+' + tot[r], x0 + i * cw + cw / 2, y + 30, 12, P.ink, 'center', G.FONT, 900); });
    G.txt('駐軍糧耗', x0 + 5 * cw + cw / 2, y + 12, 12, P.sub, 'center', G.FONT_S, 900); G.txt('−' + up, x0 + 5 * cw + cw / 2, y + 30, 12, P.ng, 'center', G.FONT, 900);
    G.txt('兵餉／月', x0 + 7 * cw + cw / 2, y + 12, 12, P.sub, 'center', G.FONT_S, 900); G.txt('−' + pay, x0 + 7 * cw + cw / 2, y + 30, 12, S().F[f].res.gold < pay ? P.ng : P.ink, 'center', G.FONT, 900);
    const net = tot.food - up; G.txt('糧淨收', x0 + 6 * cw + cw / 2, y + 12, 12, P.sub, 'center', G.FONT_S, 900); G.txt((net >= 0 ? '+' : '') + net, x0 + 6 * cw + cw / 2, y + 30, 12, net >= 0 ? P.ok : P.ng, 'center', G.FONT, 900); y += 48;
    const kx = Math.min(1, (W - 120) / 600), cX = v => Math.round(170 + (v - 170) * kx);   /* r3.825：欄位照寬度等比縮（原本固定座標，窄畫面「治安」疊到「鐵」） */
    const C = [['據點', 8], ['金', cX(260), 'center'], ['糧', cX(330), 'center'], ['木', cX(390), 'center'], ['石', cX(440), 'center'], ['鐵', cX(490), 'center'], ['駐軍', cX(560), 'center'], ['治安', W - 28, 'center']]; C.W = W; head(x0, y, C); y += 22;
    const RH = 32; X.scrollBox(x0, y, W, bot - y, ids.length * RH, oy => { ids.forEach((id, i) => { const yy = y + i * RH - oy; if (yy + RH < y || yy > bot) return; const x = S().X[id], o = TK.mInc(id);
      G.txt(X.fit(M().siteName(id) + (x.cap ? '　主城' : x.city ? '　分城' : ''), cX(260) - 40, 13), x0 + 8, yy + 16, 13, x.city ? P.ink : P.sub, 'left', G.FONT_S, 900);
      [['gold', 260], ['food', 330], ['wood', 390], ['stone', 440], ['iron', 490]].forEach(([r, cx]) => G.txt(o[r] ? String(o[r]) : '—', x0 + cX(cx), yy + 16, 13, o[r] ? P.ink : P.dim, 'center', G.FONT, 900));
      { const n = TK.teams(x.tr), cp = TK.garCap(x); G.txt(n + '／' + cp, x0 + cX(560), yy + 16, 12, n > cp ? P.ng : P.ink, 'center', G.FONT, 900); } if (x.city) G.txt(String(Math.round(x.dev.sec)), x0 + W - 28, yy + 16, 13, x.dev.sec < 30 ? P.ng : P.ink, 'center', G.FONT, 900); }); }); }

  /* ---------- 結局 ---------- */
  IN.check = function () { const s = S(); if (!s || s.end) return false; const f = pf(); let k = null, rank = 0;
    if (!TK.sitesOf(f).length || (s.F[f] && s.F[f].alive === false)) k = 'fall';
    else if (alive().length === 1) k = 'unify';
    else if (s.t >= TK.maxT() - 1) { k = '50y'; const L = alive().sort((a, b) => TK.sitesOf(b).length - TK.sitesOf(a).length); rank = L.indexOf(f) + 1; }
    if (!k) return false; s.end = { k, rank, t: s.t }; U.V.pnl = { k: 'ending' }; return true; };
  const END = { unify: ['天下一統', ['長年的戰火終於熄滅。', '{F}的旗幟插遍了天下每一座城。', '百姓們終於可以安心耕作、過日子了。']],
    '50y': ['五十年', ['五十年過去，天下仍未歸於一家。', '{F}在亂世中撐到了最後，', '{R}']],
    fall: ['落城', ['最後一座城也陷落了。', '{F}的旗幟倒在雨中，', '天下的故事，從此與我們無關了。']] };
  const RK = ['', '領地天下第一，聲名遠播。', '領地天下第二，仍是一方霸主。', '領地天下第三，保住了一席之地。'];
  U.ext.ending = function () { const s = S(), e = s.end; if (!e) { X.back(); return; } const c = ctx(), Wd = G.LW, Hh = G.LH, f = pf(), cu = cul(f), base = 'end_tk_' + (e.k === '50y' ? '50y' : e.k);
    let im = null; for (const n of cu === 'jp' ? [base] : [base + '_' + cu, base]) { const q = M().img(n, 'scene'); if (q && q._bad) continue; if (q && q.complete && q.naturalWidth) { im = q; break; } if (q && !q.complete) break; }
    if (X.reg()) U.V.pnlBox = { x: 0, y: 0, w: Wd, h: Hh }; c.fillStyle = '#0d0a08'; c.fillRect(0, 0, Wd, Hh); if (im) { const k = Math.max(Wd / im.naturalWidth, Hh / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.drawImage(im, (Wd - w) / 2, (Hh - h) / 2, w, h); }
    const g = c.createLinearGradient(0, Hh * 0.35, 0, Hh); g.addColorStop(0, 'rgba(10,6,3,0)'); g.addColorStop(1, 'rgba(10,6,3,.9)'); c.fillStyle = g; c.fillRect(0, 0, Wd, Hh);
    const [title, lines] = END[e.k], v = { F: D().FB[f].n, R: RK[e.rank] || '領地第 ' + e.rank + ' 名，在史書上留下了一筆。' };
    c.font = `900 ${22 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(title).width + 56; X.box(Wd / 2 - tw / 2, G.SAFE.t + 16, tw, 40, 'rgba(26,15,12,.88)', '#c9a45c', 20); G.txt(title, Wd / 2, G.SAFE.t + 36.5, 22, '#f0d896', 'center', G.FONT_S, 900);
    let y = Hh - 150 - G.SAFE.b; { const bw = Math.min(560, Wd - 40), g2 = c.createLinearGradient(Wd / 2 - bw / 2, 0, Wd / 2 + bw / 2, 0); g2.addColorStop(0, 'rgba(8,5,3,0)'); g2.addColorStop(0.15, 'rgba(8,5,3,.72)'); g2.addColorStop(0.85, 'rgba(8,5,3,.72)'); g2.addColorStop(1, 'rgba(8,5,3,0)'); c.fillStyle = g2; c.fillRect(Wd / 2 - bw / 2, y - 18, bw, 23 * lines.length + 36); }
    lines.forEach(t => { G.txt(t.replace(/\{(\w)\}/g, (m, k) => v[k] || ''), Wd / 2, y, 15, '#f6ecd6', 'center', G.FONT_S, 900); y += 23; });
    const wins = (s.LG || []).filter(q => q.k === 'w' && q.e && q.e.win === f).length, st = IN.stat(f);
    y += 6; G.txt('經過 ' + (TK.year(e.t)) + ' 年　城 ' + st.city + '　據點 ' + st.site + '　武將 ' + st.hero + '　勝仗 ' + wins, Wd / 2, y, 12, '#e8c070', 'center', G.FONT_S, 900);
    if (e.pv) { G.txt('結局預覽', Wd - 16 - G.SAFE.r, G.SAFE.t + 36, 13, '#e8806c', 'right', G.FONT_S, 900); X.btn(Wd / 2 - 70, Hh - 46 - G.SAFE.b, 140, 34, '結束預覽', () => { delete s.end; U.V.pnl = null; }, { fs: 13, main: 1 }); return; }   /* r3.825：測試選單的結局只是預覽，不結束遊戲 */
    if (e.k === 'fall') { X.btn(Wd / 2 - 70, Hh - 46 - G.SAFE.b, 140, 34, '回到標題', () => { TK.exit(); }, { fs: 13, main: 1 }); return; }
    X.btn(Wd / 2 - 150, Hh - 46 - G.SAFE.b, 140, 34, '回到標題', () => { TK.exit(); }, { fs: 13 });
    X.btn(Wd / 2 + 10, Hh - 46 - G.SAFE.b, 140, 34, '繼續看地圖', () => { U.V.pnl = null; }, { fs: 13, main: 1 }); };
})();
