/* ==========================================================================
 * 神諭之地 重製版 — 24_nav.js
 * Version : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.845.0  (2026-12-25)　攻寨 8 場、引導合戰 2 場、26 張半身像
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 變更    : r3.11.1 祈願石兼歸城點：章節第一站（與頭目已擊敗的頭目圖）一律放祈願石，互動多「回兩岸城」；
 *           位置改為固定（依地圖 id 決定，不再每次隨機）、靠路邊但底座完全在可走範圍內、從入口走得到、避開出口／NPC 站位。
 * 變更    : r3.7.0 重寫物件擺放：
 *           ・傳送陣位置改用可走遮罩修正後的出口線，放在離出口最近的寬敞點；陰影用素材附的陰影層。
 *           ・P7 物件依地區成套（村莊／神社／出雲／雪原／火山／天空）：可破壞物、祈願石、告示牌、寶箱、門；城鎮擺設（供桌、藥材架、布匹…）。
 *           ・城鎮與神社依 a/place.json 手工定點；野外自動放在「路邊」（可走且離邊 ≤2 格），2～3 個一組，避開出口與主角。
 *           ・尺寸依素材規格（人物站立約 200px＝主角高度），不再自己估。
 *           ・祈願石：去掉原本的淡藍光暈（看起來像白底），改素材陰影＋頂端微光。
 *           r3.6.0 出口名牌、畫面外出口箭頭、無劇情地圖自動目標（往東）。
 * 依賴    : 12_anim、02_scene、25_walk（SC.snap／room／randSpot）、04_ui、06_story、18_world。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC;
  const U = {}, need = u => U[u] || (U[u] = G.ANIM.load(u).then(x => (U[u] = x)).catch(() => null)), unit = u => (U[u] && U[u].act ? U[u] : null);
  const K = 64 / 200 / 0.5;   // 素材 200px＝主角 64；圖集縮 0.5
  const nm = id => id === 'END' ? '盡頭' : (G.D.scenes[id] || {}).name || id;
  const REG = (d, id) => { d = d || SC.def; id = id || SC.id; if (d.dungeon) return { EZO: 'snow', FUJI: 'volcano', IZUMO: 'izumo', SKY: 'sky' }[d.dungeon] || 'village'; if (id === 'hub_shrine') return 'shrine';
    const c = d.ch || 1; return c === 4 || c === 5 ? 'volcano' : c === 6 || c === 11 ? 'izumo' : c === 3 ? 'shrine' : 'village'; };
  const showable = p => p.to && (G.D.scenes[p.to] || p.to === 'END') && !(G.TK && G.TK.LIVE && G.TK.LIVE.on);   /* 天下爭霸合戰中不畫出入口（出口已封） */
  /* 出口標記點：出口線中點往內 60px，吸附到最近寬敞點（快取） */
  const exitPt = p => { if (p._pt && p._pt.id === SC.id) return p._pt;
    let x, y, dir; if (p.rect) { x = (p.rect[0] + p.rect[2]) / 2; y = p.rect[1] - 16; dir = 0; } else { x = p.line[0][0] + (p.id === 'west' ? 60 : -60); y = (p.line[0][1] + p.line[1][1]) / 2; dir = p.id === 'west' ? -1 : 1; }
    const q = SC.snap ? SC.snap(x, y, 'open', 140) : null; if (q) { x = q[0]; y = q[1]; } return (p._pt = { x, y, dir, id: SC.id }); };
  function tag(o9, y, text, on) { const x = o9.x, w = G.SUMI.wd(text, 11) + 36, p = SC.toScreen(x, y, o9.y), sl = G.SAFE.l || 0, ox = p.y < 260 + G.SAFE.t && p.x - w / 2 < 158 + sl ? 158 + sl - (p.x - w / 2) : p.y > G.LH - 225 && p.x + w / 2 > G.LW - 280 ? (G.LW - 280) - (p.x + w / 2) : 0;   /* r3.21.0：避開左上頭像區與右下按鍵區 */
    SC.over(o9, y, () => G.SUMI.tag(ox, -11 * G.FS(), text, { z: 11, on })); }
  /* 畫一個 P7 物件：k＝動作名，h＝指定高度（0＝依素材規格），陰影層自動找 */
  function drawProp(u, k, x, y, h, alpha) { const rec = u.act[k]; if (!rec) return; const f = rec.f[0], s = SC.depth(y), sc = h ? h * s / f[3] : K * s;
    const sk = k.replace(/_(idle|intact|broken|closed|open|locked|disabled|static)$/, '_shadow'), sh = u.act[sk];
    /* r3.411.0：傳點、祈願石等不再畫地面影子 */
    G.ANIM.draw(u, f, x, y, sc, false, alpha === undefined ? 1 : alpha); return f[3] * sc; }
  /* ---------- 出入口 ---------- */
  SC.drawExits = function () { const Z = this.view().Z, rg = REG(), u = unit(rg === 'village' ? 'pr_shrine' : 'pr_' + rg), wk = 'warp_' + (rg === 'village' ? 'shrine' : rg) + '_disabled';   // 村莊款傳送陣像車輪 → 用神社款
    for (const p of this.def.portals) { if (!showable(p)) continue; const L = this.lock[p.id], pt = exitPt(p), s = this.depth(pt.y), a = 0.35 + 0.25 * Math.sin(G.t * 0.08), nearL = Math.hypot(G.H.x - pt.x, (G.H.y - pt.y) * 1.4) < 220;
      { const c = L ? '230,90,70' : '255,214,140', br = 0.75 + 0.25 * Math.sin(G.t * 0.06), R = 30 * s;   /* r3.43.2：平塗黃橢圓 → 柔光暈＋上升光點 */
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(pt.x, pt.y + 4 * s); ctx.scale(1, 0.32);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${c},${0.5 * br})`); g.addColorStop(0.55, `rgba(${c},${0.2 * br})`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill(); ctx.restore();
        if (!L) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const q = ((G.t + i * 17) % 68) / 68, x = pt.x + Math.sin(i * 2.1 + G.t * 0.02) * 16 * s, y = pt.y - q * 34 * s;
          ctx.fillStyle = `rgba(255,236,190,${0.55 * Math.sin(q * Math.PI)})`; ctx.beginPath(); ctx.arc(x, y, 1.6 * s, 0, 6.283); ctx.fill(); } ctx.restore(); } }
      if (u && u.act[wk]) drawProp(u, wk, pt.x, pt.y + 6 * s, 26, 0.95);
      if (pt.dir) { const y = pt.y - 30 * s, x = pt.x + pt.dir * (18 + Math.sin(G.t * 0.1) * 4) * s; ctx.fillStyle = L ? 'rgba(230,110,100,.85)' : 'rgba(255,236,190,.9)';
        ctx.beginPath(); ctx.moveTo(x + pt.dir * 10 * s, y); ctx.lineTo(x - pt.dir * 4 * s, y - 8 * s); ctx.lineTo(x - pt.dir * 4 * s, y + 8 * s); ctx.fill(); }
      else { const y = pt.y - 26 + Math.sin(G.t * 0.1) * 4; ctx.fillStyle = 'rgba(255,236,190,.9)'; ctx.beginPath(); ctx.moveTo(pt.x, y + 9); ctx.lineTo(pt.x - 8, y - 5); ctx.lineTo(pt.x + 8, y - 5); ctx.fill(); }
      if (L && nearL) tag(pt, pt.y - 46 * s, '封・' + nm(p.to), 1); }
  };
  /* ---------- 沒有劇情的地圖：自動目標＝往東 ---------- */
  const past = () => { const H = G.HUB, c = H && H.chOf && H.chOf(SC.id); return !!(c && c <= 12 && H.cur() > 12); };   /* r3.834.0：本傳都做完了，回舊地圖不再把「往東前進」當目標 */
  const fwd = () => { const d = SC.def; if (!d || d.safe || !G.WORLD.is(SC.id) || past()) return null; const p = d.portals.find(q => q.id === 'east' && showable(q) && q.to !== 'END'); return p && !SC.lock.east ? p : null; };
  const tg0 = G.STORY.target.bind(G.STORY);
  G.STORY.target = function () { const t = tg0(); if (t) return t; const p = fwd(); if (!p) return null; const pt = exitPt(p); return { x: pt.x, y: pt.y, label: nm(p.to) }; };
  const ob0 = G.STORY.objective.bind(G.STORY);
  G.STORY.objective = function () { const o = ob0(); if (o) return o; const p = fwd(); if (p) return '往東前進：' + nm(p.to); if (SC.lock.east && G.WORLD.is(SC.id)) return (G.QST && G.QST.gateText && G.QST.gateText()) || SC.lock.east; return ''; };
  /* ---------- 物件 ---------- */
  const N = G.NAV = { list: [] };
  const BRK = { village: ['break_village_crate', 'break_village_barrel', 'break_village_jar', 'break_village_bamboo_fence'], shrine: ['break_shrine_crate', 'break_shrine_barrel', 'break_shrine_jar', 'break_shrine_bamboo_fence'],
    izumo: ['break_izumo_stone_lantern', 'break_izumo_shimenawa_post'], snow: ['break_snow_ice_pillar', 'break_snow_snow_pile'], volcano: ['break_volcano_dead_wood', 'break_volcano_lava_rock'], sky: ['break_sky_cloud_stone', 'break_sky_damaged_statue'] };
  const BNAME = { crate: '木箱', barrel: '木桶', jar: '陶甕', bamboo_fence: '竹籬', stone_lantern: '石燈籠', shimenawa_post: '注連繩柱', ice_pillar: '冰柱', snow_pile: '雪堆', dead_wood: '枯木', lava_rock: '熔岩石', cloud_stone: '雲石', damaged_statue: '破損石像' };
  const add = o => { N.list.push(o); G.NPC.push(o); };
  N.gone = {};   // r3.100.0：本次遊玩中已打破的定點雜物（換圖回來不再出現）
  function breakable(u, b, x, y) { const key = SC.id + '|' + Math.round(x / 8) + '|' + Math.round(y / 8); if (N.gone[key]) return;
    const o = { nav: 1, u, k: b + '_intact', base: b, x, y, label: BNAME[b.replace(/^break_[a-z]+_/, '')] || '雜物' };
    o.run = () => { if (o.broken) return; o.broken = 1; N.gone[key] = 1; o.k = o.base + '_broken'; SC.shake = 4; G.AU && G.AU.sfx && G.AU.sfx('hit');
      G.STORY.later(60, () => { N.list = N.list.filter(q => q !== o); G.NPC = G.NPC.filter(q => q !== o); G.FX.push({ k: 'dust', x: o.x, y: o.y, t: 0, life: 18 }); });   // r3.100.0：打破、掉落後 1 秒消失
      const d = SC.def, lv = d.lv || 1, R = G.RPG, sp = () => ({ x: o.x + (Math.random() - 0.5) * 30, y: o.y + 6, t: 0 });
      G.LOOT.push(Object.assign(sp(), { kind: 'gold', v: Math.round(3 + lv * 1.5 + Math.random() * 6) }));
      if (Math.random() < 0.35) { const ks = Object.keys(R.MATS); G.LOOT.push(Object.assign(sp(), { kind: 'mat', id: ks[Math.floor(Math.random() * ks.length)], n: 1 })); }
      if (Math.random() < 0.03) G.LOOT.push(Object.assign(sp(), { kind: 'item', it: R.roll(lv, d.region || 'wind') }));
      if (G.BRKFX) G.BRKFX(o); };   // r3.108.0：各種雜物的特殊效果（136_fort）
    add(o); }
  /* r3.393.0：祈願不顯示「回復＋存檔」這類系統字，改成對話框敘述 */
  const PRAY = '你對著祈願石靜靜祈禱。此刻的時空，被輕輕留了下來。身體也慢慢恢復了力氣。';
  const pray = () => { G.H.hp = G.H.hpMax; const S = G.SAVE.data; S.scene = SC.id; S.x = G.H.x; S.y = G.H.y; S.hp = G.H.hp; G.SAVE.markDirty();
    if (!G.SAVE.flush()) G.UI.toast('這一刻沒能留下來'); };
  const homeHere = () => !!(G.HUB && G.HUB.stoneHere && G.HUB.stoneHere(SC.id));
  function saveStone(u, k, x, y) { if (G.D.scenes[SC.id] && G.D.scenes[SC.id].noSave) return; if (SC.id === 'hub_city') return;   /* r3.465.0：兩岸城宮門口不放祈願石 */   /* r3.202.0：場景可標記不放祈願石（神社內殿） */ add({ nav: 1, u, k, x, y, save: 1, get label() { return homeHere() ? '祈願・歸城' : '祈願'; },
    run: () => { if (!homeHere()) { pray(); G.DLG.start([{ who: '', text: PRAY }]); return; }
      G.DLG.start([{ choice: [{ label: '祈願', then: [{ do: pray }, { who: '', text: PRAY }] }, { label: '回兩岸城', then: [{ do: () => G.HUB.goCityAt ? G.HUB.goCityAt('shrine') : G.HUB.goCity() }] }].concat(G.NIGHT && G.NIGHT.ok() ? [G.NIGHT.ch()] : [], G.FORGE ? G.FORGE.stoneCh() : [], [{ label: '離開', then: [] }]) }]); } }); }
  // 固定位置：依地圖 id 取種子；從入口附近往內找「路邊」點，避開出口、NPC 站位與主角
  // 路邊點：有遮罩用 snap('edge')；舊版多邊形地圖（第一章）沿垂直方向找到可走區邊界，再往內退 14px
  // 必須整個底座都在可走範圍內（不是只出現在畫面上）：遮罩地圖取離邊 3～6 格（12～24px），多邊形地圖往內退 24px；
  // 並要求底座四周與正前方都可走、且從入口走得到（reach）
  function edgeAt(d, x, y, dir) { let q = null;
    if (d.mask) { const ok = (xx, yy) => { const r = SC.room(xx, yy); return r >= 3 && r <= 6; };
      if (ok(x, y)) q = [x, y]; else for (let r = 6; r <= 60 && !q; r += 6) for (let a = 0; a < 6.283; a += 6 / r) { const xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r * 0.7; if (ok(xx, yy)) { q = [xx, yy]; break; } } }
    else { if (!SC.walkable(x, y)) return null; let yy = y; while (yy > 4 && yy < d.h - 4 && SC.walkable(x, yy + dir * 4)) yy += dir * 4; q = [x, yy - dir * 24]; }
    if (!q) return null; const [qx, qy] = q;
    for (const [ox, oy] of [[0, 0], [-16, 0], [16, 0], [0, -6], [0, 8], [0, 34], [-30, 30], [30, 30]]) if (!SC.walkable(qx + ox, qy + oy)) return null;
    return q; }
  // 從入口做一次 8px 格點洪水填充，回傳可到達判斷（每張圖只算一次）
  function reachFrom(d, s) { const S = 8, W = Math.ceil(d.w / S), H = Math.ceil(d.h / S), seen = new Uint8Array(W * H), Q = [];
    const at = (x, y) => [Math.min(W - 1, Math.max(0, (x / S) | 0)), Math.min(H - 1, Math.max(0, (y / S) | 0))];
    const [sx, sy] = at(s[0], s[1]); seen[sy * W + sx] = 1; Q.push(sx, sy);
    for (let i = 0; i < Q.length; i += 2) { const cx = Q[i], cy = Q[i + 1];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = ny * W + nx;
        if (seen[k] || !SC.walkable(nx * S + S / 2, ny * S + S / 2)) continue; seen[k] = 1; Q.push(nx, ny); } }
    return (x, y) => { const [cx, cy] = at(x, y); return !!seen[cy * W + cx]; }; }
  function stoneSpot(d, id, avoid) { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
    const s = d.start || [d.w / 2, d.h * 0.7], nodes = Object.values(d.nodes || {}), far = (q, L, r) => L.every(a => Math.hypot(q[0] - a[0], (q[1] - a[1]) * 1.4) >= r);
    const dir = s[0] < d.w / 2 ? 1 : -1, reach = reachFrom(d, s);
    for (let t = 0; t < 160; t++) { const dx = dir * (150 + rnd() * 420), dy = (t < 100 ? -1 : 1) * (40 + rnd() * 120);   // 先找靠房舍那一側（畫面上方），找不到才用下緣
      const q = edgeAt(d, s[0] + dx, s[1] + dy, dy < 0 ? -1 : 1); if (q && reach(q[0], q[1] + 30) && far(q, avoid, 130) && far(q, nodes, 90)) return q; }
    for (let t = 0; t < 300; t++) { const q = SC.randSpot('open', rnd, avoid, 140); if (q && reach(q[0], q[1])) return q; } return null; }
  N.homeHere = homeHere;
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); N.list = []; const d = G.D.scenes[id]; if (!d) return; const rg = REG(d, id), ru = 'pr_' + rg, PL = G.PLACE && G.PLACE[id];
    Promise.all([need(ru), need('pr_deco')]).then(() => { if (SC.id !== id) return; const u = unit(ru), ud = unit('pr_deco'); if (!u) return;
      const avoid = [[G.H.x, G.H.y]].concat(d.portals.map(p => { const q = exitPt(p); return [q.x, q.y]; }));
      if (PL) {   // 手工定點
        if (PL.save) { const q = SC.snap(PL.save[0], PL.save[1], 'open', 80); if (q) saveStone(u, 'save_shrine_' + rg + '_idle', q[0], q[1]); }
        for (const [uu, k, x, y, kind, h] of PL.props || []) { const q = SC.snap(x, y, kind || 'edge', 80), un = uu === 'pr_deco' ? ud : u; if (q && un && un.act[k]) add({ nav: 1, deco: 1, u: un, k, h: h || 0, x: q[0], y: q[1] }); }
        /* r3.107.1：城鎮不放可打破／可撿取的雜物（PL.brk 不再擺） */
        return; }
      if ((d.safe || homeHere() || (d.dungeon && /_01$/.test(id))) && !N.list.some(o => o.save)) { const q = stoneSpot(d, id, avoid); if (q) saveStone(u, 'save_shrine_' + rg + '_idle', q[0], q[1]); }
      if (!d.safe && !d.boss && d.spawn) {   // 野外：路邊 2～3 個一組
        /* r3.107.1：每張地圖最多 2 個、單獨擺放，彼此至少相隔地圖寬 35%（不再 2～3 個擠在一起） */
        const L = BRK[rg] || BRK.village, put = [], MAXB = d.explore ? 3 : 2;   // r3.108.0：探索區 3 個
        for (let k = 0; k < 16 && put.length < MAXB; k++) { const c = SC.randSpot('edge', null, avoid, 160); if (!c) continue; if (put.some(p => Math.abs(p[0] - c[0]) < d.w * 0.35)) continue; put.push(c); avoid.push(c);
          const b = L[Math.floor(Math.random() * L.length)]; if (u.act[b + '_intact']) breakable(u, b, c[0], c[1]); } }
    });
  };
  N.ensureStone = function () { const id = SC.id, d = G.D.scenes[id]; if (!d || N.list.some(o => o.save)) return; const rg = REG(d, id), ru = 'pr_' + rg;
    Promise.resolve(need(ru)).then(() => { const u = unit(ru); if (!u || SC.id !== id || N.list.some(o => o.save)) return;
      const avoid = [[G.H.x, G.H.y]].concat(d.portals.map(p => { const q = exitPt(p); return [q.x, q.y]; })); const q = stoneSpot(d, id, avoid); if (q) saveStone(u, 'save_shrine_' + rg + '_idle', q[0], q[1]); }); };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (N.list.length && !G.NPC.includes(N.list[0])) G.NPC.push(...N.list.filter(o => !G.NPC.includes(o))); };
  const dn0 = G.drawNpc;
  /* 祈願石頂端的微光：柔邊光點（原本是硬邊圓片，晚上看起來像一顆球） */
  const glim = (x, y, a) => { if (!G.AMBX || !G.AMBX.glow) return; const r = 11 + a * 8; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(G.AMBX.glow('255,226,150'), x - r, y - r, r * 2, r * 2); ctx.restore(); };
  G.drawNpc = function (n) { if (!n.nav) return dn0(n); if (n.save && G.OBJIMG) { const id = SC.id || '', pk = /^O\d/.test(id) ? 'obj_pray_greek' : /^E\d/.test(id) && !/無名之島/.test((G.D.scenes[id] || {}).name || '') ? 'obj_pray_west' : null; if (pk) { G.OBJIMG(n, pk); if (n._top) { const a = 0.35 + 0.3 * Math.sin(G.t * 0.07); glim(n.x, n._top + 8, a); } return; } }   /* r3.658.0：外傳祈願臺（港口／希臘） */ if (n.k === 'sign_village_idle' && SC.id === 'hub_city') return;   /* r3.169.0：兩岸城新圖不畫舊像素立牌（城南告示牌換新圖） */ const hh = drawProp(n.u, n.k, n.x, n.y, n.h);
    if (n.save && hh) { const a = 0.35 + 0.3 * Math.sin(G.t * 0.07), y = n.y - hh * 0.92; glim(n.x, y, a); } };
  const st0 = G.STORY.step.bind(G.STORY);
  G.STORY.step = function () { st0(); if (G.UI.near && !G.UI.near.amb) return; let best = 44 * G.SC.depth(G.H.y), pick = null;
    for (const o of N.list) { if (o.broken || o.deco) continue; const d = Math.hypot(G.H.x - o.x, (G.H.y - o.y) * 1.6); if (d < best) { best = d; pick = o; } }
    if (pick) G.UI.near = { label: pick.label, kind: 'look', run: () => pick.run() }; };
  /* 開機先載常用地區包 */
  setTimeout(() => { need('pr_village'); need('pr_shrine'); need('pr_deco'); }, 300);
})();

/* ==========================================================================
 * 堵住路的東西（r3.844.0）：落石、大樹、藤蔓、蛛網、冰牆、淤泥、山賊路障
 *   ・跟地圖上的妖怪一起抽（355 G.MYE.BL），一張圖最多一處；整條路從上緣到下緣封死，沒打開之前走不過去（可走遮罩 25_walk 暫時挖掉一道，收場一定還原）。
 *   ・擺在路最窄的地方（路太寬的圖不會出現）；有任務在進行的圖不會出現（355 okMap）；被困的人、小祠在另一邊。
 *   ・自己打：走到旁邊揮幾下（普攻、招式都算），先裂開再碎；夥伴在隊上時多一個請他幫忙的選項。
 *   ・台詞：2026-12-25_0920_DIALOGUE_B2_BLOCK_KIDS_v1 第一節。圖：a/p/objs/obj_block_*（完整／裂開／碎掉）。
 * ========================================================================== */
(function bootB() {
  if (!G.MYE || !G.MYE.BL || !G.QSTAGE || !G.QST || !G.QST.Lx || !G.WALK) return setTimeout(bootB, 150);
  const SC = G.SC, H = G.H, M = G.MYE, X = M.X, { fin, ask, near, elx, nar, say, 蒼, inP, HK, foes, chest } = X, OBJ = n => 'a/p/objs/obj_block_' + n + '.webp', HM = 350;
  /* wk 寬（身高倍率）、rt 圖的高寬比、step 每排間隔、sl 斜度（牆往後退著接）、hw 擋住的半寬、flat 打開後是平的碎屑（留在地上） */
  const K9 = { rock: { wk: 2.5, rt: 0.68, step: 0.95, sl: 0.12, hw: 0.95, jx: 30, sz: 0.24, flat: 1 }, tree: { wk: 3, rt: 0.44, step: 0.72, sl: 0.1, hw: 1.15, jx: 22 }, vine: { wk: 2.2, rt: 0.92, step: 1.05, sl: 0.5, hw: 0.85, jx: 0 }, web: { wk: 2.2, rt: 0.92, step: 1.05, sl: 0.5, hw: 0.85, jx: 0 },
    ice: { wk: 2.3, rt: 0.83, step: 0.95, sl: 0.3, hw: 0.95, jx: 6, flat: 1 }, mud: { wk: 3.7, one: 1, lh: 1.35, sl: 0, hw: 1.2, flat: 1 }, bandit: { wk: 2.9, rt: 0.5, step: 0.85, sl: 0.3, hw: 1.15, jx: 4 } };
  /* 路每一直條的上緣、下緣（只看中間一段）；存起來，每張圖算一次 */
  const COL = {};
  function cols(id) { if (COL[id]) return COL[id]; const d = G.D.scenes[id], o = { def: d }, L = []; if (!d || !d.w) return L; for (let x = Math.round(d.w * 0.3); x <= d.w * 0.7; x += 12) { let a = null, b = 0, t = 0; for (let y = 200; y < d.h; y += 4) if (SC.walkable.call(o, x, y)) { if (a === null) a = y; b = y; t += 4; } if (a !== null && t > (b - a) * 0.7 && b - a >= 60) L.push([x, a, b]); } return (COL[id] = L); }
  /* 哪種地方會有哪種東西：屋裡、木板地都不擺；冰要在雪地或北歐；山洞、黃泉沒有大樹和山賊；淤泥只在泥土路（場景表 217 MAPFX.TAB：粒子|密度|天色|光|地面|） */
  const can = (id, k) => { try { const T = ((G.MAPFX && G.MAPFX.TAB && G.MAPFX.TAB[id]) || '').split('|'), sky = T[2] || '', gr = T[4] || '', in9 = /interior|cave|under/.test(sky), gd = /^G\d/.test(id); if (gr === 'wood' || gr === 'water' || sky === 'interior') return false;
    if (k === 'ice' && !(gd ? !/sand/.test(gr) && /overcast|cool|night|storm|snow/.test(sky) : gr === 'snow')) return false; if ((k === 'tree' || k === 'bandit') && in9) return false; if (k === 'mud' && !/dirt|mud/.test(gr)) return false; return cols(id).some(c => c[2] - c[1] <= HM); } catch (_) { return false; } };
  /* 封路：回傳 W；沒有合適的地方回 null */
  function wall(S, kind) { const K = K9[kind], id = SC.id, d = G.D.scenes[id], bad = x => (G.NPC || []).some(n => n && n.x > -900 && !n.follow && Math.abs(n.x - x) < 90 && !(G.PARTY && G.PARTY.list.includes(n))) ? 120 : 0;
    const c = cols(id).filter(q => q[2] - q[1] <= HM && Math.abs(q[0] - H.x) >= 290).map(q => [q, q[2] - q[1] + Math.abs(q[0] - H.x) * 0.15 + bad(q[0])]).sort((a, b) => a[1] - b[1])[0]; if (!c) return null;
    const [wx, y0, y1] = c[0], dir = wx > H.x ? 1 : -1, ym = (y0 + y1) / 2, cx = y => wx + (Math.max(y0 - 30, Math.min(y1 + 30, y)) - ym) * K.sl * dir, hw = K.hw * HK(ym);
    const k0 = d.mask, W = { kind, K, x: wx, y: ym, y0, y1, dir, hw, cx, on: 1, items: [] };
    { let b = k0; if (!b) { const w = Math.ceil(d.w / 4), h = Math.ceil(d.h / 4), m = new Uint8Array(w * h), o = { def: d }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = SC.walkable.call(o, x * 4 + 2, y * 4 + 2) ? 1 : 0; b = { w, h, s: 4, m }; }
      const m = b.m.slice(); for (let y = 0; y < b.h; y++) { const q = cx(y * b.s); for (let x = Math.max(0, Math.floor((q - hw) / b.s)); x <= Math.min(b.w - 1, Math.ceil((q + hw) / b.s)); x++) m[y * b.w + x] = 0; } const k1 = Object.assign({}, b, { m, d: G.WALK.dist(m, b.w, b.h) }); d.mask = k1;
      W.free = () => { if (d.mask === k1) { if (k0) d.mask = k0; else delete d.mask; } W.on = 0; }; S.onEnd(W.free); }
    if (K.one) W.items.push(S.prop(OBJ(kind), wx, y0 - 26, { wk: K.wk, base: 0, ah: y1 - y0 + 62, face: Math.random() < 0.5 ? -1 : 1 }));   /* 一整攤：直的一張圖鋪滿整段路，畫在大家腳下 */
    else { const n = Math.max(2, Math.ceil((y1 - y0) / (K.step * G.HERO_H)) + 1); for (let i = 0; i < n; i++) { const y = y0 + 16 + (y1 + 10 - y0 - 16) * i / (n - 1); W.items.push(S.prop(OBJ(kind), cx(y) + (Math.random() - 0.5) * 2 * K.jx, y, { wk: K.wk * (1 + (Math.random() - 0.5) * (K.sz || 0.1)), base: 1, face: K.jx > 5 && i % 2 ? -1 : 1 })); } }
    /* 閃身、瞬步、被打飛也穿不過去；夥伴也一樣 */
    S.every(() => { if (!W.on) return; const f = o => { const q = cx(o.y); if ((o.x - q) * dir > -hw * 0.92) o.x = q - dir * hw; }; f(H); for (const p of (G.PARTY && G.PARTY.list) || []) f(p); });
    W.set = (img, k) => { W.items = W.items.map(b => { const n = S.prop(OBJ(img), b.x, b.y, { wk: b.wk, base: b.base, face: b.face, ah: b.ah }); S.drop(b); if (!K.one) for (const q of [-0.5, 0.5]) S.smoke(b.x + HK(b.y) * q, b.y, k || 1.2); return n; }); SC.shake = 6; };
    W.open = (img, k) => { W.set(img, k); W.free(); if (!K.flat) W.items.forEach((b, i) => { if (i === 0 || i === W.items.length - 1) return; let q = 1; S.later(24, () => { const f = S.every(() => { q -= 1 / 50; b.a = Math.max(0, q); if (q <= 0) { S.off(f); S.drop(b); } }); }); }); };
    /* 推到路的兩邊 */
    W.aside = cb => { const N = W.items.length; let c9 = N; W.items.forEach((b, i) => { const up = i < N / 2; S.later(4 + (up ? i : N - 1 - i) * 10, () => { elx('drop_dust', b.x, b.y, 30); S.go(b, b.x + dir * 30, up ? y0 - 4 + i * 5 : y1 + 26 - (N - 1 - i) * 5, () => { SC.shake = 4; if (--c9 === 0) { W.free(); cb(); } }, 1.8); }); }); };
    W.far = (dx, y) => near([cx(y === undefined ? ym : y) + dir * (hw + dx), y === undefined ? ym : y], 0, 0); S.hush(true); return W; }
  /* 揮一下算一下：站在旁邊、有出手 */
  function chop(S, W, need, on) { let last = null, t = 0, n = 0; const f = S.every(() => { const a = H.act && /^(atk|skill|ult|heavy)$/.test(H.act.kind) ? H.act : null; if (!a || a === last || S.t - t < 12) { if (!a) last = null; return; } const q = W.cx(H.y); if (Math.abs(H.x - q) > W.hw + HK(H.y) * 1.1) return; last = a; t = S.t; n++; const b = W.items.reduce((p, c) => (Math.abs(c.y - H.y) < Math.abs(p.y - H.y) ? c : p));
      S.cut(q - W.dir * W.hw * 0.6, H.y, 0.5); b.jit = 4; S.later(4, () => { b.jit = -3; }); S.later(8, () => { b.jit = 0; }); if (need.includes(n)) on(n); if (n >= need[need.length - 1]) S.off(f); }); return f; }
  const thanks = (S, W, h, L, o) => { const q = near([H.x, H.y], W.dir * 56, 8); S.walk(h, q[0], q[1], () => { S.face(h, -W.dir); S.say(L, () => { S.later(10, () => S.walk(h, H.x - W.dir * 460, h.n ? h.n.y : H.y, () => S.gone(h), 1.5)); fin(S, o.e, { again: 1, gift: o.gift || 2.2, q: 1, wait: 170 }); }); }, 1.9); };
  const who = (S, W, u, name, p) => { p = p || W.far(60); const h = S.who(u, name, p[0], p[1], { face: -W.dir }); S.act(h, n => { n.x = p[0]; n.y = p[1]; }); return h; };
  const add = (id, g, run) => M.BL.push({ id: 'b_' + id, g, can: m => can(m, id), run: (S, e) => { const W = wall(S, id); if (!W) return S.end(); M.ST.wall = W; run(S, e, W); } });
  /* 走近、按下：台詞＋選項；pal＝[夥伴在隊上, 選項字, 做什麼]。互動點跟著主角的高低，走到哪一段都按得到 */
  const talk = (S, W, label, L, self, pal) => { const K = W.K, run = () => { const P = pal.filter(q => q && q[0]); if (!P.length) return S.say(L, self[2]); ask(S, L, [self].concat(P.map(q => [q[1], [], q[2]]))); }, y = () => Math.max(W.y0 + 14, Math.min(W.y1 - 8, H.y)), m = S.pt('blk', W.cx(W.y) - W.dir * (W.hw + 16), W.y, label, () => { S.rm('blk'); run(); }, { obj: null, free: 1, lh: K.lh || K.wk * K.rt + 0.45 });
    const f = S.every(() => { if (!S.has('blk')) return S.off(f); if (Math.abs(H.x - W.x) > 330) return; m.y += (y() - m.y) * 0.2; m.x = W.cx(m.y) - W.dir * (W.hw + 16); }); };
  const hint = S => G.UI.toast('揮刀打開它');

  add('rock', [1, 4, 5, 12, 'gd'], (S, e, W) => { const h = who(S, W, 'n_handcart_porter', '挑夫'), T = [say('挑夫', '得救了！我喊了半天沒人，都開始跟石頭聊天了。')]; S.here('挑夫', '聲音');
    const open = () => { S.rm('blk'); S.off(f); W.open('rock_done', 1.6); thanks(S, W, h, T, { e }); }, f = chop(S, W, [3, 6], n => { S.rm('blk'); if (n === 3) { W.set('rock_crack', 1); S.say([蒼('裂了。再幾下。')]); } else open(); });
    talk(S, W, '落石', [say('聲音', '有人嗎！我的車過不去！')], ['自己打', [], () => hint(S)], [
      inP('ibaraki') && [1, '請茨木搬開', () => S.say([say('ibaraki', '讓開。這點石頭，還不夠我暖手。')], () => { S.off(f); SC.shake = 6; W.aside(() => thanks(S, W, h, T, { e })); })],
      inP('shiro') && [1, '請白丸撞開', () => S.say([say('shiro', '退後。……從哪裡撞會裂，我最清楚。')], () => { W.set('rock_crack', 1); SC.shake = 9; elx('stomp', W.x, W.y, 30); S.later(30, open); })]]); });
  add('tree', [1, 2, 3, 8, 'gd'], (S, e, W) => { const h = who(S, W, 'n_sohachi', '商隊老闆'), T = [say('商隊老闆', '太好了！這個給你們，路上吃。')]; S.here('商隊老闆');
    const f = chop(S, W, [5], () => { S.rm('blk'); W.open('tree_done', 1.3); thanks(S, W, h, T, { e }); });
    talk(S, W, '倒下的大樹', [say('商隊老闆', '這棵樹昨晚倒的！貨再晚一天就要爛了！')], ['自己砍', [], () => hint(S)], [
      inP('hayate') && [1, '請颯推開', () => S.say([say('hayate', '它本來就快滾了，我再幫它一把。')], () => { S.off(f); elx('wing_gust', W.x, W.y - 20, 50); W.aside(() => S.say([nar('（大樹滾到路邊。）'), say('hayate', '看吧，一片葉子都沒掉。')], () => { elx('leaf_smoke', H.x - H.face * 40, H.y - 60, 60); S.later(26, () => S.say([nar('（一堆葉子掉在他頭上。）')], () => thanks(S, W, h, T, { e }))); })); })]]); });
  add('vine', [1, 3, 6, 8, 11], (S, e, W) => { const p = W.far(96, W.y0 + 34), sh = S.prop('a/p/objs/obj_hokora_ts.webp', p[0], p[1], { wk: 0.9 }); void sh;
    const box = () => { S.say([nar('（後面是一座很久沒人來的小祠。供桌上有一個小箱子。）')], () => { const c = chest(S, p[0] + W.dir * 40, p[1] + 14); S.pt('c', c.x, c.y + 16, '小箱子', () => { S.rm('c'); c.open(); fin(S, e, { again: 1, gift: 2.6, q: 2, wait: 120 }); }, { obj: null, free: 1 }); }); };
    const f = chop(S, W, [4], () => { S.rm('blk'); W.open('vine_done', 1.2); S.say([nar('（藤蔓一動，裡面有東西醒了。）')], () => S.fight('藤蔓裡的妖怪', [{ t: foes(), n: 5 }], box)); });
    talk(S, W, '藤蔓牆', [], ['自己砍', [], () => hint(S)], [
      inP('kuzuha') && [1, '請葛葉燒掉', () => S.say([say('kuzuha', '火小一點，牠們就不會醒。')], () => { S.off(f); W.items.forEach((b, j) => S.later(j * 14, () => elx('fire_burst', b.x, b.y - 30, 40))); S.later(56, () => { W.open('vine_done', 0.8); S.say([nar('（藤蔓一條一條安靜地燒光了。）'), say('kuzuha', '……噓。走吧。')], box); }); })]]); });
  add('web', [1, 8, 9, 11], (S, e, W) => { const b = W.items[W.items.length >> 1], h = who(S, W, 'n_jinpei', '採藥人', [b.x, b.y - 5]), T = [say('採藥人', '謝謝！斗笠不要了，送給蜘蛛吧。')]; S.here('採藥人');
    const f = chop(S, W, [4], () => { S.rm('blk'); W.open('web_done', 1); S.say([nar('（網一震，大蜘蛛從上面下來了。）')], () => { S.walk(h, W.far(170)[0], W.y, null, 2.4); S.fight('大蜘蛛', [{ t: ['kogumo', 'kumohei'], n: 4, elite: '大蜘蛛', eliteT: 'jorogumo', eliteK: 3 }], () => thanks(S, W, h, T, { e, gift: 2.6 })); }); });
    talk(S, W, '蛛網牆', [say('採藥人', '救命……別拉我的斗笠，它也黏住了……')], ['自己砍', [], () => hint(S)], [
      inP('kuzuha') && [1, '請葛葉燒掉', () => S.say([say('kuzuha', '別動。燒到頭髮，我可不賠。')], () => { S.off(f); W.items.forEach((q, j) => S.later(j * 12, () => elx('fire_burst', q.x, q.y - 40, 40))); S.later(56, () => { W.open('web_done', 0.7); thanks(S, W, h, T, { e }); }); })]]); });
  add('ice', ['gd', 6], (S, e, W) => { const h = who(S, W, 'n_t_human_carrier', '旅人'), T = [say('旅人', '我躲進來避風雪，睡一覺起來，門口就結冰了。')]; S.here('旅人');
    const f = chop(S, W, [3, 6], n => { S.rm('blk'); if (n === 3) W.set('ice_crack', 0.8); else { W.open('ice_done', 1.2); thanks(S, W, h, T, { e }); } });
    talk(S, W, '冰牆', [], ['自己打', [], () => hint(S)], [
      inP('kuzuha') && [1, '請葛葉融開', () => S.say([say('kuzuha', '這種冰，摸一下就好了。')], () => { S.off(f); W.items.forEach((q, j) => S.later(j * 10, () => elx('fire_burst', q.x, q.y - 40, 50))); S.later(50, () => { W.open('ice_done', 1); S.say([nar('（她把手貼上去。冰從中間化開一個洞。）'), 蒼('手給我看。'), say('kuzuha', '……不冰啦。')], () => thanks(S, W, h, T, { e })); }); })]]); });
  add('mud', [2, 5, 10], (S, e, W) => { const dir = W.dir, h = who(S, W, 'n_old_man', '推車的老伯', W.far(40)), cart = S.prop('a/p/objs/obj_log_cart.webp', W.cx(W.y) - dir * 6, W.y, { wk: 1.5, face: dir }); S.here('推車的老伯');
    const T = [say('推車的老伯', '輪子又會轉了！')], go = L => S.go(cart, W.cx(W.y) + dir * (W.hw + 60), cart.y, () => { S.say(L, () => { S.walk(h, W.x + dir * 480, W.y, () => S.gone(h), 1.3); S.go(cart, W.x + dir * 440, cart.y, () => S.drop(cart), 1.3); fin(S, e, { again: 1, gift: 2.2, q: 1, wait: 190 }); }); }, 1.1);
    const push = () => { W.free(); let n = 0; const one = () => S.pt('p', cart.x - dir * 62, cart.y + 3, '推車', () => { S.rm('p'); n++; SC.shake = 3; elx('drop_dust', cart.x, cart.y, 30); S.go(cart, cart.x + dir * 26, cart.y, () => (n < 3 ? one() : go(T)), 1); }, { obj: null, free: 1 }); one(); };
    talk(S, W, '淤泥', [say('推車的老伯', '別過來！越踩越深！')], ['自己來', [], push], [
      inP('shion') && [1, '請汐音把水引走', () => S.say([say('shion', '水只是找不到路。我帶它走。')], () => { elx('water_jet', W.x, W.y - 10, 60); S.later(50, () => { W.open('mud_done', 0.7); S.say([nar('（她輕輕哼了一小段。水慢慢流進旁邊的溝裡。）')], () => go([say('推車的老伯', '輪子又會轉了！姑娘，妳這首歌，能不能教教我們村的水溝？')])); }); })]]); });
  add('bandit', [1, 2, 7, 8, 12], (S, e, W) => { const h = who(S, W, 'n_sohachi', '被綁的商人'), T = [say('被綁的商人', '他們說這條路要收過路費。我說這條路是我爺爺修的，他們就把我綁起來了。')], men = () => (G.CAMP && G.CAMP.guard(SC.id)) || G.MALLY.list.some(s => s.map === SC.id && s.st !== 'dead' && s.name === '士兵'); S.here('被綁的商人', '山賊', '士兵');
    const f = chop(S, W, [3], () => { S.rm('blk'); S.say([say('山賊', '誰准你動我們的門！')], () => { W.open('bandit_done', 1.3); S.fight('山賊', [{ t: ['bandit_knife', 'bandit_axe', 'sanzoku'], n: 5 }, { t: ['bandit_archer', 'bandit_knife'], n: 3, elite: '山賊小頭目', eliteT: 'bandit_leader', eliteK: 3 }], () => thanks(S, W, h, T, { e, gift: 2.8 })); }); });
    talk(S, W, '山賊的路障', [], ['自己打', [], () => hint(S)], [men() && [1, '請士兵一起推', () => S.say([say('士兵', '一起推！一、二、三！')], () => { S.off(f); W.open('bandit_done', 1.3); S.say([nar('（山賊看到人多，跑了。）')], () => thanks(S, W, h, T, { e })); })]]); });
})();
