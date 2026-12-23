/* ==========================================================================
 * 神諭之地 重製版 — 306_nod_rework.js
 * Version : r3.835.1  (2026-12-24)　弓和鐵砲：子彈與箭變形修正、特效配色統一跟武器與屬性（不再冒藍光）、直線招式出手前對準敵人那一排、爆炸跟屬性變色、折返擊 Lv3 暈眩 1 秒；槍點星舊紫色閃電換新
 * 舊版    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.739.0  (2026-12-13)　野太刀招式／技能／秘傳／奧義／分支刀光照交接外形（大車輪、鬼斬車、天斷保留原本），出刀時機與屬性畫法照原本；不放白色斬擊圖；斬鐵拿掉白線
 * 舊版    : r3.716.0  (2026-12-13)　戰鬥可讀性：落脊向前躍斬＋落點碎石預示、天弓引導光、焙烙火星、傷害數字合併外飄避鍵、位移殘影塵、多段命中分級、槍口火星、準星合攏
 * 舊版    : r3.605.0  (2026-12-09)　打刀／野太刀刀光：每刀間距（打刀短、野太刀長）、一刀一刀收、每刀輕微變化、迴旋不在腳下
 *           ・移除四個特技（轉背截路、蓄勢破守、拔刀貫線、長刃離陣）；舊存檔裝在技能欄的特技自動換成已學會的技。
 *           ・12 招重做＋招式 Lv3／Lv5 效果＋說明；擊退整體加大；「震飛」＝打上天同時往後飛。
 *           ・特效：刀光一律走 304 的新刀光；燃燒／火焰改用火焰元件（sx_nd_*）多層疊（焦痕→外焰→內焰→火星→煙）；
 *                   黃色塵圈、舊火焰爆炸、程式畫的環一律換成地裂＋碎石＋揚塵。
 * 依賴    : 304_slashfx（G.SLASHFX）、109_katana（G.KT.ST）、110（G.KT.lift）、298_ndheavy（G.NDHEAVY.KB）、13_weapons、88_rune（G.AFX）、76_vfx
 * ========================================================================== */
'use strict';
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a), TAU = 6.2832, PI = Math.PI, TK = 1000 / 60;
  const DROP = new Set(['special_backline', 'special_break', 'special_drawline', 'special_leave']);
  const MVD = {
    advancing_weight: '壓低重心往前衝，一刀把敵人遠遠擊退；招式 Lv3 衝刺距離 +30%、Lv5 衝刺中不會被打斷',
    side_path: '往側邊踏一步再橫斬，閃開正面攻擊（推搖桿上下決定方向）；招式 Lv3 側移後多斬一刀、Lv5 斬完留下一道火痕',
    dawn_draw: '蓄力後拔刀劈地，地面裂開往前竄，碎石飛濺；招式 Lv3 裂地距離變長、Lv5 被打中的敵人擊昏',
    dragging_line: '刀拖地往前劃，留下燃燒的刀痕；招式 Lv3 燃燒時間加倍、Lv5 火痕變寬',
    low_ridge: '刀身貼地一揮，掀起往前推的火浪，敵人被緩速；招式 Lv3 火浪變兩道、Lv5 打中直接倒地',
    back_turn: '轉身大迴旋，一刀掃過前後兩邊；招式 Lv3 迴旋範圍更大、Lv5 多轉一圈',
    retreat_peak: '邊退邊連砍三刀，最後一刀把敵人挑上空；招式 Lv3 挑得更高、Lv5 最後一刀把敵人砸回地面',
    planted_break: '把刀砸進地面，碎石震飛，敵人防禦下降；招式 Lv3 防禦再降 15、Lv5 打中的敵人暈眩',
    falling_ridge: '高高躍起往下劈，落地炸開火焰；招式 Lv3 落地多一圈火焰震波、Lv5 落地爆炸並把敵人震飛',
    sinking_charge: '按下後不按其他鍵、不移動就沉身蓄力，放開（按其他鍵或移動）就重斬；蓄滿 0.75 秒刀光變大並把敵人震飛；招式 Lv3 蓄力時不會被打斷、Lv5 斬兩刀',
    long_line: '往前直刺，打出一道長長的刺擊刀氣，命中第一個敵人；招式 Lv3 射程 +30%、Lv5 穿透所有敵人',
    opening_brace: '按下後不按其他鍵、不移動就一直架著刀；被打中往前突刺反擊並大幅擊退；招式 Lv3 進入架勢時減傷 +15%（30 秒）、Lv5 架勢中可移動' };
  /* 擊退（kb）表：298 命中後套用；野太刀整體加大。震飛另外處理（這裡不放 up） */
  const KB = { advancing_weight: { kb: 3.4, hs: 8, sh: 4 }, side_path: { kb: 2.2, hs: 6, sh: 3 }, dawn_draw: { kb: 1.4, hs: 8, sh: 4 }, dragging_line: { kb: 1.8, hs: 6, sh: 3 },
    low_ridge: { kb: 1.4, hs: 7, sh: 3 }, back_turn: { kb: 2.8, hs: 8, sh: 4 }, retreat_peak: { kb: 0.4, hs: 7, sh: 3 }, planted_break: { kb: 2.8, hs: 9, sh: 5 },
    falling_ridge: { kb: 1.4, hs: 9, sh: 5 }, sinking_charge: { kb: 3.0, hs: 10, sh: 5 }, long_line: { kb: 2.4, hs: 7, sh: 3 }, opening_brace: { kb: 3.4, hs: 10, sh: 6 } };

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, VX = G.VX;
    if (!W || !W.BY || !W.BY.nodachi || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.nodachi || !KT || !KT.ST || !SF || !SF.free || !G.KF || !G.AFX || !VX || !VX.s2 || !G.NDHEAVY || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1);
    const ndOn = () => { const A = H.act; return W.curId() === 'nodachi' && A && !(A.mvx && A.mvx.norm); };
    const stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const alive = e => e && e.st !== 'dead' && e.hp > 0;

    /* ================= 特效元件 ================= */
    const U = y => SF.uAt(y), sc2s = (img, px, y) => px / Math.max(1, SF.imW(img) * U(y));   /* 想要的寬度（px）→ RS 的 s */
    const F_OUT = '#ff5a18', F_MID = '#ffa040', F_CORE = '#fff0c8';
    /* 一團火：外焰＋內焰（錨在腳下），帶一點墨底 */
    function flame(x, y, wpx, o) { o = o || {}; const s = sc2s('nd_flame', wpx, y), h = SF.imH('nd_flame') * s * U(y), fl = Math.random() < 0.5, life = o.life || rnd(420, 620), t0 = o.t || 0;
      SF.RS('nd_flame', x, y - h * 0.42, { s, life, t: t0, col: F_OUT, mode: 'lighter', a: 0.95, ink: 0.28, rise: 10, grow: 0.15, fl, fi: 0.15 });
      SF.RS('nd_flame', x, y - h * 0.3, { s: s * 0.62, life: life * 0.8, t: t0 - 40, col: F_CORE, mode: 'lighter', a: 0.85, ink: 0, rise: 14, grow: 0.1, fl: !fl, fi: 0.2 }); }
    function embers(x, y, k, n, sp) { for (let j = 0; j < n; j++) { const a = -PI / 2 + rnd(-0.9, 0.9), v = rnd(1.5, sp || 4) * k / 100; SF.sprP(Math.random() < 0.25 ? 'fire_flame' : 'fire_ember', x + rnd(-0.3, 0.3) * k, y - rnd(0, 0.3) * k, Math.cos(a) * v, Math.sin(a) * v, { big: rnd(0.7, 1.3) }); } }
    function smoke(x, y, k, sc, t) { const s = sc2s('nd_smoke', 1.6 * k * sc, y); SF.RS('nd_smoke', x, y - 0.55 * k * sc, { s, life: 1100, t: t || -120, col: '#5c4c42', mode: 'source-over', a: 0.4, ink: 0, rise: 34, grow: 0.45, fl: Math.random() < 0.5, fi: 0.25 }); }
    function scorch(x, y, k, sc, life) { const s = sc2s('nd_scorch', 1.8 * k * sc, y); SF.RS('nd_scorch', x, y - 0.05 * k, { s, sy: 0.45, life: life || 1600, col: '#24120a', mode: 'source-over', a: 0.55, ink: 0, fi: 0.05, fp: 3 }); }
    /* 爆炸：焦痕→外焰→內焰→火星→煙→火舌 */
    function burst(x, y, k, sc) { sc = sc || 1; scorch(x, y, k, sc * 1.2); flame(x, y, 1.5 * k * sc, { life: 560 }); flame(x + rnd(-0.3, 0.3) * k * sc, y + 0.05 * k, 1.0 * k * sc, { t: -70, life: 480 });
      const s = sc2s('nd_wisp', 1.2 * k * sc, y); SF.RS('nd_wisp', x, y - 0.7 * k * sc, { s, life: 520, col: F_MID, mode: 'lighter', a: 0.9, ink: 0.2, rise: 30, grow: 0.3, fl: Math.random() < 0.5 });
      const s2 = sc2s('nd_spark', 1.3 * k * sc, y); SF.RS('nd_spark', x, y - 0.6 * k * sc, { s: s2, life: 600, t: -60, col: '#ffd08a', mode: 'lighter', a: 1, ink: 0, rise: 26, grow: 0.4 });
      embers(x, y, k, Math.round(10 * sc), 6 * sc); smoke(x, y, k, sc); }
    /* 揚塵（取代黃色塵圈） */
    function dust(x, y, k, sc) { sc = sc || 1; G.SLASHFX.fxSpr('ng_D2', x, y - 0.12 * k * sc, { f: Math.random() < 0.5 ? 1 : -1, life: 640, s: 0.42 * sc, grow: 0.45, rise: 8, mode: 'source-over', col: '#b5a27c', a: 0.5, ink: 0 });
      G.SLASHFX.fxSpr('ng_D2', x, y - 0.1 * k * sc, { f: Math.random() < 0.5 ? 1 : -1, t: -60, life: 560, s: 0.3 * sc, grow: 0.35, rise: 5, mode: 'source-over', col: '#8f8066', a: 0.4, ink: 0 }); }
    /* 碎石：元件＋飛散的碎塊 */
    function chips(x, y, k, sc) { sc = sc || 1; const s = sc2s('nd_chips', 1.1 * k * sc, y); SF.RS('nd_chips', x, y - 0.45 * k * sc, { s, life: 520, col: '#d8ccb4', mode: 'source-over', a: 0.95, ink: 0.5, rise: 22, grow: 0.5, fl: Math.random() < 0.5, fp: 2 });
      if (VX.debris2) VX.debris2({ x, y, n: Math.round(5 * sc), spd: 1.1 * sc, up: 1.4 }); }
    /* 裂地：地裂元件（亮裂縫）＋碎石＋揚塵 */
    function split(x, y, k, sc) { sc = sc || 1; const z = sc >= 1.3 ? 'l' : sc >= 0.9 ? 'm' : 's'; VX.s2('fx_crack_' + z, { x, y, k: 0.95 * sc, sy: 0.5, l: 'g', life: 90, a: 0.95, _nd: 1 }); VX.s2('fx_crack_glow_' + z, { x, y, k: 0.95 * sc, sy: 0.5, l: 'g', life: 30, a: 0.8, _nd: 1 });
      chips(x, y, k, sc); dust(x, y, k, sc * 0.9); }
    /* 燃燒地帶：期間內一直冒出大小不一的火、火星、煙（只有特效；傷害由呼叫端判定） */
    function field(x, y, k, R, life, d0) { d0 = d0 || 0; let nx = d0, nsm = d0 + 10; const T = d0 + life;
      G.KF.add(T + 2, 'g', (ctx, u) => { if (u < d0) return; if (u >= nx && u < T - 12) { nx = u + rnd(5, 9); const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R * 0.85 * k, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.35;
          flame(px, py, k * rnd(0.45, 0.85) * Math.min(1.4, 0.6 + R * 0.35), { life: rnd(420, 650) }); if (Math.random() < 0.6) embers(px, py, k, 2, 3); }
        if (u >= nsm && u < T - 20) { nsm = u + 26; smoke(x + rnd(-0.5, 0.5) * R * k, y, k, 0.6 + R * 0.2, 0); } });
      for (let i = 0, n = Math.max(1, Math.round(R * 1.6)); i < n; i++) scorch(x + rnd(-0.6, 0.6) * R * k, y + rnd(-0.2, 0.2) * R * k, k, Math.min(1.6, 0.5 + R * 0.45), (T + 30) * TK); }
    /* 跟屬性走的爆炸：無屬性、火＝火焰爆炸；水、雷、冰、風＝該屬性顏色的炸裂＋屬性粒子（水花、電光、冰晶、葉片） */
    function blast(x, y, k, sc) { sc = sc || 1; const el = SF.curEl(); if (el === 'none' || el === 'fire') return burst(x, y, k, sc); const cy = y - 0.42 * k * sc;
      SF.fxSpr('fx_burst', x, cy, { life: 460, s: 0.68 * sc, rot: rnd(0, 3), sx0: 0.4, sx1: 1.15, mode: 'lighter', a: 0.95, ink: 0.5 }); SF.fxSpr('fx_burst', x, cy, { life: 280, s: 0.38 * sc, rot: rnd(0, 3), col: '#ffffff', mode: 'lighter', a: 0.85, ink: 0 });
      SF.burst(x, cy, 2.4 * sc); SF.burst(x + rnd(-0.35, 0.35) * k * sc, y - 0.2 * k * sc, 1.6 * sc); chips(x, y, k, sc); dust(x, y, k, 1.1 * sc); }
    G.NDFX = { field, burst, blast, split, dust, chips, flame, embers };

    /* ================= 舊特效攔截（只在野太刀非普攻時） ================= */
    { const A0 = G.AFX.play; G.AFX.play = function (u, c, o) { if (ndOn() && o) { const x = o.x, y = o.y, k = K(y), sz = (o.size || k * 2) / k;
          try { if (c === 'fx_dust' || c === 'fx_slam_dust') { dust(x, y, k, Math.min(1.8, sz / 2.6)); return true; }
            if (c === 'fx_blast') { const d = o.delay || 0; if (d) G.KF.add(d + 1, 'o', (ctx, uu) => { if (uu >= d && !o._b) { o._b = 1; burst(x, y, k, Math.min(2, sz / 2.4)); } }); else burst(x, y, k, Math.min(2, sz / 2.4)); return true; }
            if (c === 'osakabe_fire_field') { field(x, y, k, sz / 2.3, Math.max(30, (o.loop || 1) * 20), o.delay || 0); return true; }
            if (c === 'oniking_fire') { flame(x, y, k * sz * 0.9, { t: -(o.delay || 0) * TK, life: Math.max(400, (o.loop || 1) * 24 * TK) }); return true; } } catch (e) { console.warn('ndfx', e); } }
        return A0.apply(this, arguments); };
      const S0 = VX.s2; VX.s2 = function (n, o) { if (ndOn() && o && !o._nd && n === 'fx_dust') { try { dust(o.x, o.y, K(o.y), Math.min(1.8, (o.k || 0.6) * 1.3)); return null; } catch (e) { } } return S0.apply(this, arguments); };
      const R0 = VX.ring; VX.ring = function (o) { if (ndOn() && o) { try { dust(o.x, o.y, K(o.y), Math.min(1.6, (o.r1 || 1) * 0.8)); return null; } catch (e) { } } return R0.apply(this, arguments); }; }

    /* ================= 共用 ================= */
    const unitAct = n => { const u = W.unit(); return u && u.act && u.act[n]; };
    /* r3.739.0 o.msk＝交接圖編號：外形照交接圖，其餘照原本這一刀（304 ndShape） */
    const slash = (c, o) => SF.free(Object.assign({ x: H.x, y: H.y, f: c.f, cy: 0.55, sq: 0.35, rot: 0, r: 1.5, w: 0.42, dur: 5, life: 18, trail: 2.6, lv: 'heavy' }, o));
    const hitS = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.6, arc: 2.6, m: 1.0, lv: 'heavy', kind: 'cut' }, o)) || [];
    /* 震飛：打上天，同時往後飛（不是直上直下） */
    const FLY = new Set();
    function fly(e, up, back, f) { if (!alive(e) || e.boss || e.bb || (e.ratio || 1) >= 2.2) return; KT.lift && KT.lift(e, up); e._ndFly = { vx: f * back * K(e.y) / 26, n: 0 }; e.kb = 0; FLY.add(e); }
    { const fs0 = G.fxStep; G.fxStep = function () { const r = fs0 ? fs0.apply(this, arguments) : undefined;
        try { for (const e of FLY) { const q = e._ndFly; if (!q || !alive(e) || q.n++ > 90) { FLY.delete(e); continue; } if ((e.lz || 0) <= 0 && q.n > 3) { e.kb = q.vx * 0.6; FLY.delete(e); dust(e.x, e.y, K(e.y), 0.7); continue; }
            const nx = e.x + q.vx; if (SC.walkable(nx, e.y)) e.x = nx; else q.vx *= -0.3; } } catch (x) { } return r; }; }
    G.NDFX.fly = fly;   /* 長槍等其他武器也用 */
    let OTH = 0; { const hs0 = G.heroStep; G.heroStep = function () { OTH = !!(IN.atk || IN.skA || IN.skB || IN.ult || IN.c1 || IN.c2 || IN.c3 || IN.m1 || IN.m2); return hs0.apply(this, arguments); }; }
    const moving = () => Math.abs(IN.mx || 0) + Math.abs(IN.my || 0) > 0.2;
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffd9a0' });

    /* ================= 特技移除 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'nodachi'), B = W.BY.nodachi;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      const MD = MV2.D.nodachi; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; if (B && B.MV && B.MV[id] && B.MV[id].d !== MVD[id]) B.MV[id].d = MVD[id]; }
      Object.assign(G.NDHEAVY.KB, KB); };
    clean(); setInterval(clean, 2000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'nodachi') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.nodachi, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('ndrw', e); }
        return sl; }; }

    /* ================= 招式 ================= */
    const ST = c => KT.ST(c), S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(ST(c), c.a.T - 3)); return m._s; };   /* 出手格只算一次（之後會改 T、換動作）*/
    const RUN = {
      /* 推進重心：前衝一刀大擊退 */
      advancing_weight(c, t) { const s = S0(c), L = lv(), k = c.hh;
        if (t === 1 && L >= 5) G.BUFF.add('armor', 1, c.a.T);
        if (t < s) { c.move(0.07 * (L >= 3 ? 1.3 : 1), 0); if (t % 2) c.ghost(10); if (t % 4 === 1) dust(H.x - c.f * 0.2 * k, H.y, k, 0.45); }
        if (t === s) { slash(c, { a0: -2.6, a1: 1.0, r: 1.55, sq: 0.34, msk: 'M01' }); hitS(c, { r: 1.65, m: 1.2 }); dust(H.x + c.f * 0.9 * k, H.y, k, 0.8); } },
      /* 側路：側移橫斬；Lv3 多一刀；Lv5 留火痕 */
      side_path(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        if (t === 1) { m.dy = (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 3) c.a.T = Math.max(c.a.T, s + 14); }
        if (t < s) { c.move(0, m.dy * 0.055); if (t % 2) c.ghost(10); }
        if (t === s) { slash(c, { a0: -2.6, a1: 1.0, r: 1.45, sq: 0.36, msk: 'M02' }); hitS(c, { r: 1.5, m: 0.95 });
          if (L >= 5) { const x = H.x + c.f * 1.0 * k, y = H.y; field(x, y, k, 0.9, 150, 0); for (let q = 1; q <= 5; q++) c.later(q * 30, () => c.hit({ shape: 'circle', x, y, r: 0.9, m: 0.15, lv: 'light', kind: 'cut' })); } }
        if (L >= 3 && t === s + 8) { slash(c, { a0: 1.0, a1: -2.6, r: 1.45, sq: 0.3, rot: 0.08, msk: 'A04' }); hitS(c, { r: 1.5, m: 0.7 }); } },
      /* 黎明拔刀：蓄力→拔刀劈地，裂地往前竄＋碎石；Lv3 更長、Lv5 擊昏 */
      dawn_draw(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, N = 20;
        if (m.s0 === undefined) { m.s0 = ST(c); m.T0 = c.a.T; c.a.T = m.T0 + N; }
        const pre = Math.max(1, m.s0 - 3); if (t <= N) { c.a.animMs = t / N * pre * TK; if (t % 3 === 0) embers(H.x + c.f * 0.4 * k, H.y - 0.3 * k, k, 2, 2.5); if (t % 8 === 0) dust(H.x, H.y, k, 0.35 + t / N * 0.3); return; }
        c.a.animMs = (t - N + pre) * TK; const s = N + 3;
        if (t === s) { slash(c, { a0: -1.95, a1: 1.15, r: 1.6, sq: 0.9, rot: -0.1, w: 0.5, dur: 4, msk: 'M03' }); shake(5); stop(6);
          const x0 = H.x, y = H.y, f = c.f, n = L >= 3 ? 8 : 5, sk = [];
          for (let i = 0; i < n; i++) c.later(i * 3, () => { const x = x0 + f * (0.9 + i * 0.62) * k; split(x, y, k, 0.75 + i * 0.06); for (const e of c.hit({ shape: 'circle', x, y, r: 0.75, m: i === n - 1 ? 0.9 : 0.55, lv: 'heavy', kind: 'blunt', stun: L >= 5 ? 75 : 0, skip: sk })) sk.push(e); if (i % 2 === 0) shake(3); }); } },
      /* 拖線：拖刀留下燃燒刀痕；Lv3 燒更久、Lv5 更寬 */
      dragging_line(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        m.pts = m.pts || [];
        if (t < s) { c.move(0.05, 0); if (t % 4 === 0) { const x = H.x + c.f * 0.85 * k; m.pts.push([x, H.y]); VX.s2('fx_crack_s', { x, y: H.y, k: 0.7, sy: 0.5, l: 'g', life: 50, a: 0.8, _nd: 1 }); embers(x, H.y, k, 3, 3); } }
        if (t === s) { slash(c, { a0: -2.4, a1: 1.05, r: 1.5, sq: 0.42, msk: 'M04' }); hitS(c, { r: 1.55, m: 1.0 }); const life = L >= 3 ? 240 : 120, R = L >= 5 ? 0.75 : 0.5;
          for (const [x, y] of m.pts) { field(x, y, k, R, life, 0); for (let q = 1; q * 20 <= life; q++) c.later(q * 20, () => c.hit({ shape: 'circle', x, y, r: R, m: 0.2, lv: 'light', kind: 'cut' })); } } },
      /* 低脊：貼地火浪；Lv3 兩道、Lv5 倒地 */
      low_ridge(c, t) { const s = S0(c), L = lv(), k = c.hh;
        if (t === 1 && L >= 3) c.a.T = Math.max(c.a.T, s + 14);
        const wave = (dy) => { const y = H.y + dy * k, x0 = H.x + c.f * 0.2 * k, f = c.f, sw = sc2s('nd_streak', 2.6 * k, y);
          SF.RS('nd_streak', x0, y - 0.18 * k, { f, s: sw, sy: 0.8, life: 520, col: F_MID, mode: 'lighter', a: 1, ink: 0.4, sx0: 0.25, sx1: 1.1, ax: 0 });
          for (let i = 0; i < 6; i++) c.later(i * 2, () => { const x = x0 + f * (0.4 + i * 0.4) * k; flame(x, y, k * (0.5 + i * 0.05), { life: 460 }); embers(x, y, k, 2, 3); if (i % 2) dust(x, y, k, 0.45); });
          const hs = c.hit({ shape: 'line', y, len: 2.6, w: 0.45, m: 1.1, slow: 40, lv: 'mid', kind: 'cut' }) || []; if (L >= 5) for (const e of hs) { e.stun = Math.max(e.stun || 0, 70); KT.lift && KT.lift(e, 0.25); KT.tag && KT.tag(e, '倒地', '#ffb070'); } };
        if (t === s) { slash(c, { a0: -2.8, a1: 0.85, r: 1.45, sq: 0.24, cy: 0.28, msk: 'M05' }); wave(0); }
        if (L >= 3 && t === s + 10) { slash(c, { a0: 0.85, a1: -2.8, r: 1.45, sq: 0.22, cy: 0.26, msk: 'A07' }); wave(0.12); } },
      /* 回身：轉身大迴旋（前後兩邊）；Lv3 範圍更大、Lv5 多一圈 */
      back_turn(c, t) { if (!c.a.mvx._r) { c.a.mvx._r = 1; const r = unitAct('sweep'); if (r) c.a.r = r; } const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx, R = L >= 3 ? 2.05 : 1.65;
        if (t === 1) { m.f0 = H.face; if (L >= 5) c.a.T = Math.max(c.a.T, s + 14); }   /* r3.605.0：拿掉腳下光圈 */
        if (t > 1 && t < s && t % 3 === 0) { H.face = -H.face; c.a.face0 = H.face; }
        const spin = (mm) => { H.face = m.f0; c.a.face0 = m.f0; slash(c, { a0: PI, a1: -PI * 1.02, r: R * 0.95, sq: 0.38, dur: 7, life: 20, trail: 3.8, msk: (m.spn = (m.spn || 0) + 1) > 1 ? 'A05' : 'M06' }); c.hit({ shape: 'circle', r: R, m: mm, lv: 'heavy', kind: 'cut' });
          dust(H.x, H.y, k, R / 1.4); shake(4); };
        if (t === s) spin(1.3); if (L >= 5 && t === s + 10) spin(0.9); },
      /* 退峰：邊退邊三刀，最後挑空；Lv3 更高、Lv5 砸回地面 */
      retreat_peak(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx, B = Math.max(4, s - 4);
        if (t === 1) { m.up = []; if (L >= 5) c.a.T = Math.max(c.a.T, s + 22); }
        if (t < B) { c.move(-0.8 / B, 0); H.hop = Math.sin(t / B * PI) * 0.35 * k; } if (t === B) H.hop = 0;
        if (t === s - 8) { slash(c, { a0: -2.5, a1: 0.9, r: 1.35, sq: 0.5, rot: -0.2, lv: 'mid', msk: 'A09' }); hitS(c, { r: 1.45, m: 0.5, lv: 'mid' }); }
        if (t === s - 4) { slash(c, { a0: 0.9, a1: -2.5, r: 1.35, sq: 0.45, rot: 0.15, lv: 'mid', msk: 'A06' }); hitS(c, { r: 1.45, m: 0.5, lv: 'mid' }); }
        if (t === s) { slash(c, { a0: 1.25, a1: -1.45, r: 1.55, sq: 0.9, rot: -0.3, w: 0.48, msk: 'M07' }); m.up = hitS(c, { r: 1.6, m: 1.0 }); for (const e of m.up) KT.lift && KT.lift(e, L >= 3 ? 1.5 : 1.0); G.SLASHFX.fxSpr('ng_E3', H.x + c.f * 1.0 * k, H.y - 0.6 * k, { life: 420, s: 0.4, mode: 'lighter', a: 0.9, ink: 0.4 }); }
        if (L >= 5 && t === s + 16) { slash(c, { a0: -1.9, a1: 1.15, r: 1.6, sq: 0.9, rot: -0.1, w: 0.5, msk: 'A06' }); stop(7); shake(6);
          for (const e of m.up) if (alive(e)) { e.lzv = -Math.abs(e.lzv || 0) - 26; G.hitN(c.a, () => G.damageOni(e, 0.9 * c.mul, true, false)); c.later(4, () => { split(e.x, e.y, K(e.y), 0.9); e.stun = Math.max(e.stun || 0, 40); }); } } },
      /* 定地破：刀砸地，碎石震飛、降防；Lv3 再降、Lv5 暈眩 */
      planted_break(c, t) { if (!c.a.mvx._r) { c.a.mvx._r = 1; const r = unitAct('slam'); if (r) c.a.r = r; } const s = S0(c), L = lv(), k = c.hh;
        if (t === s) { const x = H.x + c.f * 0.75 * k, y = H.y; slash(c, { a0: -1.95, a1: 1.1, r: 1.5, sq: 0.95, rot: -0.05, w: 0.5, dur: 4, msk: 'M08' }); split(x, y, k, 1.35); chips(x, y, k, 1.2); stop(8); shake(6);
          c.hit({ shape: 'circle', x, y, r: 1.35, m: 1.4, lv: 'heavy', kind: 'blunt', def: L >= 3 ? 25 : 10, stun: L >= 5 ? 60 : 0 }); } },
      /* 落脊：躍起下劈，落地火焰；Lv3 火焰震波、Lv5 爆炸震飛 */
      falling_ridge(c, t) { const m = c.a.mvx; if (m._s === undefined) { m._o = Math.max(2, Math.min(ST(c), c.a.T - 3)); m._s = Math.max(m._o, 22); c.a.T += m._s - m._o; }   /* r3.716.0：躍起需要時間——出手格延後到 22 格，動作圖照比例放慢 */
        const s = S0(c), L = lv(), k = c.hh; c.a.animMs = (t < s ? t * m._o / s : m._o + (t - s)) * TK;
        if (t === 1 && L >= 3) c.a.T = Math.max(c.a.T, s + (L >= 5 ? 20 : 12));
        /* r3.716.0：向前躍斬——往前跳約一個身長，最高點停一下再劈落；起跳時落點地面先浮出淡淡裂紋與小塵 */
        if (t === 1) { let best = null, bd = 1e9; for (const e of G.E) { if (!e || e.st === 'dead' || e.ally) continue; const rel = (e.x - H.x) * c.f / k, dy = Math.abs(e.y - H.y) / k; if (rel > -0.2 && rel < 3.4 && dy < 0.9 && rel < bd) { bd = rel; best = e; } }
          m._D = best ? Math.max(0, Math.min(1.25, bd - 1.0)) : 1.25; }   /* 前方有敵人：跳到剛好劈中的位置，不越過頭 */
        { const D = m._D != null ? m._D : 1.25, up = 0.62, s1 = Math.max(2, Math.round(s * 0.55)), s2 = Math.max(s1 + 1, s - 3);
          if (t === 1) { m._lx = H.x + c.f * (D + 1.1) * k; m._ly = H.y; if (G.FXREAD && G.FXREAD.landPrev) G.FXREAD.landPrev(m._lx, m._ly, s); }
          if (t >= 1 && t < s) { c.move(D / (s - 1), 0); H.hop = t <= s1 ? Math.sin(t / s1 * PI / 2) * up * k : t <= s2 ? up * k * (1 - 0.06 * (t - s1) / Math.max(1, s2 - s1)) : up * k * 0.94 * Math.cos((t - s2) / Math.max(1, s - s2) * PI / 2); if (t === s1) c.ghost(10); }
          if (t === s) H.hop = 0; }
        if (t === s) { const x = H.x + c.f * 1.1 * k, y = H.y, f = c.f; slash(c, { a0: -2.0, a1: 1.15, r: 1.7, sq: 0.95, rot: -0.08, w: 0.52, dur: 4, msk: 'M09' }); stop(8); shake(6);
          c.later(2, () => { split(x, y, k, 1.4); burst(x, y, k, 1.0); }); c.hit({ shape: 'line', len: 2.3, w: 0.55, m: 1.6, lv: 'heavy', kind: 'cut' });
          if (L >= 3) c.later(9, () => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; flame(x + Math.cos(a) * 1.3 * k, y + Math.sin(a) * 0.45 * k, k * 0.6, { life: 480 }); } embers(x, y, k, 10, 6); dust(x, y, k, 1.4); c.hit({ shape: 'circle', x, y, r: 1.6, m: 0.6, lv: 'heavy', kind: 'blunt' }); shake(4); });
          if (L >= 5) c.later(17, () => { burst(x, y, k, 1.9); split(x, y, k, 1.5); stop(6); shake(8); for (const e of c.hit({ shape: 'circle', x, y, r: 2.3, m: 1.2, lv: 'heavy', kind: 'blunt' })) fly(e, 1.3, 2.6, Math.sign(e.x - x) || f); }); } },
      /* 沉蓄：蓄力（不按鍵不移動）→放開重斬；蓄滿 0.75 秒刀光變大、震飛；Lv3 蓄力霸體、Lv5 兩刀 */
      sinking_charge(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, FULL = 45;
        if (!m.mode) { m.mode = 'ch'; m.ch = 0; m.s0 = ST(c); m.T0 = c.a.T; }
        const pre = Math.max(1, m.s0 - 3);
        if (m.mode === 'ch') { if (t > 4 && (OTH || moving()) || m.ch >= FULL) { m.mode = 'go'; m.g0 = t; m.full = m.ch >= FULL; c.a.T = t + (m.T0 - m.s0) + 3 + (L >= 5 ? 12 : 0); }
          else { m.ch++; c.a.T = t + 30; c.a.animMs = Math.min(1, m.ch / 24) * pre * TK; if (L >= 3) G.BUFF.add('armor', 1, 4);
            if (m.ch % 4 === 0) { const a = rnd(0, TAU), r = rnd(0.9, 1.4) * k; SF.sprP('fire_ember', H.x + Math.cos(a) * r, H.y - 0.4 * k + Math.sin(a) * r * 0.5, -Math.cos(a) * r / 18, -Math.sin(a) * r * 0.5 / 18, { big: rnd(0.8, 1.3) }); }
            if (m.ch % 12 === 0) dust(H.x, H.y, k, 0.3 + m.ch / FULL * 0.5);
            if (m.ch === FULL - 1) { tag('蓄滿！', '#ffcf7a'); G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 16, 0.5, 0.5)); }
            return; } }
        const u = t - m.g0; c.a.animMs = (u + pre) * TK; const big = m.full ? 1.5 : 1;
        const cut = (rev, mm) => { slash(c, rev ? { a0: 1.0, a1: -2.6, r: 1.55 * big, sq: 0.42, w: 0.5 * big, rot: 0.06, msk: 'A01' } : { a0: -2.7, a1: 1.0, r: 1.6 * big, sq: 0.4, w: 0.52 * big, dur: 6, msk: 'A01' });
          const hs = hitS(c, { r: 1.7 * (m.full ? 1.4 : 1), arc: 2.8, m: mm * (m.full ? 1.6 : 1) }); if (m.full) for (const e of hs) fly(e, 1.4, 3.0, c.f); dust(H.x + c.f * 1.0 * k, H.y, k, 0.8 * big); stop(m.full ? 10 : 7); shake(m.full ? 8 : 5); };
        if (u === 3) cut(0, 2.0); if (L >= 5 && u === 14) cut(1, 1.2); },
      /* 長線：探海長刺（放大）；Lv3 射程 +30%、Lv5 穿透 */
      long_line(c, t) { if (!c.a.mvx._r) { c.a.mvx._r = 1; const r = unitAct('thrust'); if (r) c.a.r = r; } const s = S0(c), L = lv(), k = c.hh;
        if (t === s) { const len = 3.3 * (L >= 3 ? 1.3 : 1), y = H.y, x0 = H.x + c.f * 0.25 * k, sw = sc2s('ng_C1', len * k, y);
          let ln = len; if (L < 5) { let best = 1e9; for (const e of G.E) { if (!alive(e) || e.delay > 0) continue; const dx = (e.x - H.x) * c.f; if (dx > 0 && dx < len * k && Math.abs(e.y - y) < 0.5 * k && dx < best) best = dx; } if (best < 1e9) ln = Math.min(len, best / k + 0.1); }   /* Lv5 以前只打到第一個 */
          SF.stab('ng_C1', x0, y - 0.55 * k, c.f, ln * k, 0, { big: 1.2, life: 480 });   /* r3.528.0：跟刀光同一套上色 */
          G.SLASHFX.fxSpr('ng_E3', x0 + c.f * ln * k, y - 0.55 * k, { life: 380, s: 0.35, mode: 'lighter', a: 0.9, ink: 0.4 }); stop(6); shake(4);
          c.hit({ shape: 'line', len: ln, w: 0.42, m: 1.6, lv: 'heavy', kind: 'cut' }); } } };
    /* 92／112 會重設招式物件：每格檢查一次，被換掉就寫回 */
    const GRUN = function (c, t) { const m = c.a.mvx, L = lv(); m.t = t;
          if (!m.mode) { m.mode = 'hold'; const r = unitAct('guard'); if (r) c.a.r = r; if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%', '#ffd9a0'); } }
          if (m.mode === 'hold') { const mv = moving(); if (t > 4 && (OTH || (mv && L < 5))) { c.a.T = t; c.a.animMs = undefined; return; }
            c.a.T = t + 12; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 600; c.a.animMs = Math.min(nat - 1, t * TK);
            if (mv && L >= 5) { const sp = K(H.y) * 0.025, nx = H.x + (IN.mx || 0) * sp, ny = H.y + (IN.my || 0) * sp * 0.6; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (Math.abs(IN.mx || 0) > 0.2) { H.face = Math.sign(IN.mx); c.a.face0 = H.face; } }
            if (t % 20 === 1) embers(H.x + c.f * 0.5 * c.hh, H.y - 0.5 * c.hh, c.hh, 2, 2); return; }
          if (m.mode === 'ctr') { const u = t - m.c0; c.a.animMs = u * TK;
            if (u === 8) { const k = c.hh, y = H.y, x0 = H.x + c.f * 0.2 * k, sw = sc2s('ng_C1', 2.3 * k, y); SF.stab('ng_C1', x0, y - 0.55 * k, c.f, 2.3 * k, 0, { big: 1.3, life: 380 });
              slash(c, { a0: -2.9, a1: 0.35, r: 1.4, sq: 0.18, w: 0.45, dur: 3, msk: 'A03' }); c.hit({ shape: 'line', len: 2.3, w: 0.5, m: 1.7, lv: 'heavy', kind: 'cut', stun: 30 }); stop(8); shake(5); } } };
    G.NDRW = Object.assign({ opening_brace: 1 }, RUN);
    const GCTR = function (c, e) { const m = c.a.mvx; if (m.mode === 'ctr') return; m.mode = 'ctr'; m.c0 = m.t || 1; const r = unitAct('counter'); if (r) c.a.r = r; c.a.T = m.c0 + 30; KT.tag && KT.tag(e, '返', '#ffd9a0'); };
    const apply = () => { const D = MV2.D && MV2.D.nodachi; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
      const g = D.opening_brace; if (g && g.run !== GRUN) { g.run = GRUN; g.counter = GCTR; g.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'nodachi') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
