/* ==========================================================================
 * 神諭之地 重製版 — 306_nod_rework.js
 * Version : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.835.1  (2026-12-24)　弓和鐵砲：子彈與箭變形修正、特效配色統一跟武器與屬性（不再冒藍光）、直線招式出手前對準敵人那一排、爆炸跟屬性變色、折返擊 Lv3 暈眩 1 秒；槍點星舊紫色閃電換新
 * 舊版    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.739.0  (2026-12-13)　野太刀招式／技能／秘傳／奧義／分支刀光照交接外形（大車輪、鬼斬車、天斷保留原本），出刀時機與屬性畫法照原本；不放白色斬擊圖；斬鐵拿掉白線
 * 舊版    : r3.716.0  (2026-12-13)　戰鬥可讀性：落脊向前躍斬＋落點碎石預示、天弓引導光、焙烙火星、傷害數字合併外飄避鍵、位移殘影塵、多段命中分級、槍口火星、準星合攏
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
    dawn_draw: '刀尖拖著地面往前奔，衝到敵人面前由下往上撩起；招式 Lv3 衝刺距離 +30%、Lv5 打中的敵人暈眩',
    dragging_line: '刀拖地往前劃，留下燃燒的刀痕；招式 Lv3 燃燒時間加倍、Lv5 火痕變寬',
    low_ridge: '矮身蹬步，貼地大掃，火浪往前推，敵人被緩速；招式 Lv3 掃兩次、火浪變兩道、Lv5 打中直接倒地',
    back_turn: '連人帶刀往前翻滾一圈，翻完重重劈下；招式 Lv3 範圍更大、Lv5 多翻一圈',
    retreat_peak: '邊退邊連砍三刀，最後一刀把敵人挑上空；招式 Lv3 挑得更高、Lv5 最後一刀把敵人砸回地面',
    planted_break: '把刀插進地裡往上一掀，岩塊帶著敵人飛起來，防禦下降；招式 Lv3 防禦再降 15、Lv5 打中的敵人暈眩',
    falling_ridge: '高高躍起往下劈，落地炸開火焰；招式 Lv3 落地多一圈火焰震波、Lv5 落地爆炸並把敵人震飛',
    sinking_charge: '一步一步踏地逼近，蓄力 0.6 秒後重斬，把敵人震飛；招式 Lv3 蓄力時不會被打斷、Lv5 斬兩刀',
    long_line: '平舉大刀往前猛衝，貫穿整排敵人，衝到底時全部炸開；招式 Lv3 距離 +30%、Lv5 終點爆炸加大並把敵人震飛',
    opening_brace: '用肩膀頂上去，剛好擋下攻擊就把敵人撞開，再重重劈下；沒擋到也會往前撞出去；招式 Lv3 發動時減傷 +15%（30 秒）、Lv5 反擊多一道地裂' };
  /* 擊退（kb）表：298 命中後套用；野太刀整體加大。震飛另外處理（這裡不放 up） */
  const KB = { advancing_weight: { kb: 3.4, hs: 8, sh: 4 }, side_path: { kb: 2.2, hs: 6, sh: 3 }, dawn_draw: { kb: 1.4, hs: 8, sh: 4 }, dragging_line: { kb: 1.8, hs: 6, sh: 3 },
    low_ridge: { kb: 0.6, hs: 6, sh: 3 }, back_turn: { kb: 0.3, hs: 6, sh: 4 }, retreat_peak: { kb: 0.4, hs: 7, sh: 3 }, planted_break: { kb: 0.4, hs: 9, sh: 6 },
    falling_ridge: { kb: 1.4, hs: 9, sh: 5 }, sinking_charge: { kb: 3.0, hs: 10, sh: 5 }, long_line: { kb: 0.4, hs: 6, sh: 3 }, opening_brace: { kb: 0.35, hs: 8, sh: 6 } };

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, VX = G.VX;
    if (!W || !W.BY || !W.BY.nodachi || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.nodachi || !KT || !KT.ST || !SF || !SF.free || !G.KF || !G.AFX || !VX || !VX.s2 || !G.NDHEAVY || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1);
    const ndOn = () => { const A = H.act; return W.curId() === 'nodachi' && A && !(A.mvx && A.mvx.norm); };
    const stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const alive = e => e && e.st !== 'dead' && e.hp > 0;

    /* ================= 特效元件 ================= */
    const U = y => SF.uAt(y), sc2s = (img, px, y) => px / Math.max(1, SF.imW(img) * U(y));   /* 想要的寬度（px）→ RS 的 s */
    const F_OUT = '#ff5a18', F_MID = '#ffa040', F_CORE = '#fff0c8';
    /* 火的顏色跟屬性走：無屬性、火＝橙色；水、冰、雷、風＝該屬性顏色的火 */
    const FC = { water: ['#1d5fe0', '#4fb8ff', '#d8f6ff', '#9fe4ff'], ice: ['#2f8fe8', '#86d2ff', '#e8f7ff', '#c4ecff'], thunder: ['#5a2cf0', '#9a78ff', '#dccfff', '#c9b4ff'], wind: ['#1f9e3c', '#74dc6c', '#dcfad4', '#b4f0a6'] }, FC0 = [F_OUT, F_MID, F_CORE, '#ffd08a'], fcol = () => FC[SF.curEl()] || FC0;
    /* 一團火：外焰＋內焰（錨在腳下），帶一點墨底 */
    function flame(x, y, wpx, o) { o = o || {}; const s = sc2s('nd_flame', wpx, y), h = SF.imH('nd_flame') * s * U(y), fl = Math.random() < 0.5, life = o.life || rnd(420, 620), t0 = o.t || 0, C = fcol();
      SF.RS('nd_flame', x, y - h * 0.42, { s, life, t: t0, col: C[0], mode: 'lighter', a: 0.95, ink: 0.28, rise: 10, grow: 0.15, fl, fi: 0.15 });
      SF.RS('nd_flame', x, y - h * 0.3, { s: s * 0.62, life: life * 0.8, t: t0 - 40, col: C[2], mode: 'lighter', a: 0.85, ink: 0, rise: 14, grow: 0.1, fl: !fl, fi: 0.2 }); }
    function embers(x, y, k, n, sp) { for (let j = 0; j < n; j++) { const a = -PI / 2 + rnd(-0.9, 0.9), v = rnd(1.5, sp || 4) * k / 100; SF.sprP(Math.random() < 0.25 ? 'fire_flame' : 'fire_ember', x + rnd(-0.3, 0.3) * k, y - rnd(0, 0.3) * k, Math.cos(a) * v, Math.sin(a) * v, { big: rnd(0.7, 1.3), col: elc() }); } }
    function smoke(x, y, k, sc, t) { const s = sc2s('nd_smoke', 1.6 * k * sc, y); SF.RS('nd_smoke', x, y - 0.55 * k * sc, { s, life: 1100, t: t || -120, col: '#5c4c42', mode: 'source-over', a: 0.4, ink: 0, rise: 34, grow: 0.45, fl: Math.random() < 0.5, fi: 0.25 }); }
    function scorch(x, y, k, sc, life) { const s = sc2s('nd_scorch', 1.8 * k * sc, y); SF.RS('nd_scorch', x, y - 0.05 * k, { s, sy: 0.45, life: life || 1600, col: '#24120a', mode: 'source-over', a: 0.55, ink: 0, fi: 0.05, fp: 3 }); }
    /* 爆炸：焦痕→外焰→內焰→火星→煙→火舌 */
    function burst(x, y, k, sc) { sc = sc || 1; scorch(x, y, k, sc * 1.2); flame(x, y, 1.5 * k * sc, { life: 560 }); flame(x + rnd(-0.3, 0.3) * k * sc, y + 0.05 * k, 1.0 * k * sc, { t: -70, life: 480 });
      const s = sc2s('nd_wisp', 1.2 * k * sc, y); SF.RS('nd_wisp', x, y - 0.7 * k * sc, { s, life: 520, col: fcol()[1], mode: 'lighter', a: 0.9, ink: 0.2, rise: 30, grow: 0.3, fl: Math.random() < 0.5 });
      const s2 = sc2s('nd_spark', 1.3 * k * sc, y); SF.RS('nd_spark', x, y - 0.6 * k * sc, { s: s2, life: 600, t: -60, col: fcol()[3], mode: 'lighter', a: 1, ink: 0, rise: 26, grow: 0.4 });
      embers(x, y, k, Math.round(10 * sc), 6 * sc); smoke(x, y, k, sc); }
    /* 揚塵（取代黃色塵圈） */
    function dust(x, y, k, sc) { sc = sc || 1; G.SLASHFX.fxSpr('ng_D2', x, y - 0.12 * k * sc, { f: Math.random() < 0.5 ? 1 : -1, life: 640, s: 0.42 * sc, grow: 0.45, rise: 8, mode: 'source-over', col: '#b5a27c', a: 0.5, ink: 0 });
      G.SLASHFX.fxSpr('ng_D2', x, y - 0.1 * k * sc, { f: Math.random() < 0.5 ? 1 : -1, t: -60, life: 560, s: 0.3 * sc, grow: 0.35, rise: 5, mode: 'source-over', col: '#8f8066', a: 0.4, ink: 0 }); }
    /* 碎石：元件＋飛散的碎塊 */
    function chips(x, y, k, sc) { sc = sc || 1; const s = sc2s('nd_chips', 1.1 * k * sc, y); SF.RS('nd_chips', x, y - 0.45 * k * sc, { s, life: 520, col: '#d8ccb4', mode: 'source-over', a: 0.95, ink: 0.5, rise: 22, grow: 0.5, fl: Math.random() < 0.5, fp: 2 });
      if (VX.debris2) VX.debris2({ x, y, n: Math.round(5 * sc), spd: 1.1 * sc, up: 1.4 }); }
    /* 裂地：地裂元件（亮裂縫）＋碎石＋揚塵 */
    function split(x, y, k, sc) { sc = sc || 1; const z = sc >= 1.2 ? 'l' : sc >= 0.8 ? 'm' : 's', el = SF.curEl(), o = { x, y, size: k * 2.3 * sc, by: 'w', layer: 'g', flip: Math.random() < 0.5 };
      G.AFX.play('x2_core', 'fx_crack_' + z, Object.assign({ tpf: 90, fade: 26 }, o)); if (el === 'none' || el === 'fire') G.AFX.play('x2_core', 'fx_crack_glow_' + z, Object.assign({ tpf: 28, fade: 20, add: 1 }, o)); else VX.s2('fx_crack_glow_' + z, { x, y, k: 0.95 * sc, sy: 0.5, l: 'g', life: 30, a: 0.8, _nd: 1 });   /* 裂紋用手繪地裂圖（原本被換成細光紋，看不出地面裂開） */
      chips(x, y, k, sc); dust(x, y, k, sc * 0.9); }
    /* 掀飛的岩塊：地面隆起＋碎岩噴開＋塵浪（手繪素材 ep_EA8／IM6／IM7） */
    for (const n of ['EA5', 'EA8', 'EA9', 'IM1', 'IM6', 'IM7', 'IM8', 'WI2', 'SL6']) { const im = new Image(); im.onload = () => { SF.addIm('ep_' + n, im);
        if (n === 'EA8' || n === 'IM6') { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, c.width, c.height), d = D.data;
          for (let p = 0; p < d.length; p += 4) { const a = d[p + 3] / 255, q = Math.min(1, a * 1.15) * d[p] / 255; d[p] = 50 + q * 134; d[p + 1] = 38 + q * 118; d[p + 2] = 28 + q * 92; d[p + 3] = Math.min(255, Math.max(0, a - 0.05) * 5 * 255); } g.putImageData(D, 0, 0); SF.addIm('rk_' + n, c); } };   /* 岩塊：素材暗部是半透明的，疊在亮地面會看不到 → 先鋪深色岩體再疊亮面 */
      im.src = 'a/p/ep/' + n + '.webp'; }
    const has = n => SF.hasIm(n);
    function heave(x, y, k, sc) { sc = sc || 1; const fl = Math.random() < 0.5; if (has('ep_IM7')) SF.RS('ep_IM7', x, y - 0.3 * k * sc, { s: sc2s('ep_IM7', 2.5 * k * sc, y), life: 720, col: '#a8977a', mode: 'source-over', a: 0.6, ink: 0, grow: 0.45, rise: 8, fl, fi: 0.05 });
      if (has('rk_EA8')) SF.RS('rk_EA8', x, y - 0.56 * k * sc, { s: sc2s('rk_EA8', 1.7 * k * sc, y), life: 680, raw: 1, mode: 'source-over', a: 1, ink: 0, grow: 0.12, rise: 6, fl, fi: 0.05, fp: 4 });
      if (has('rk_IM6')) SF.RS('rk_IM6', x, y - 0.7 * k * sc, { s: sc2s('rk_IM6', 2.0 * k * sc, y), life: 460, raw: 1, mode: 'source-over', a: 0.95, ink: 0, grow: 0.55, rise: 34, fl: !fl, fi: 0.05, fp: 2 });
      if (VX.debris2) VX.debris2({ x, y, n: Math.round(9 * sc), spd: 1.5, up: 2.1, k: 1.3 }); dust(x, y, k, 1.3 * sc); }
    /* 重擊落點的衝擊光（跟屬性） */
    function impact(x, y, k, sc) { if (has('ep_IM1')) SF.fxSpr('ep_IM1', x, y - 0.55 * k * (sc || 1), { life: 340, s: sc2s('ep_IM1', 1.5 * k * (sc || 1), y), grow: 0.25, mode: 'lighter', a: 0.9, ink: 0.4 }); }
    /* 貫穿的衝擊錐（長槍重刺，跟屬性）；x＝錐尾 */
    function cone(x, y, k, f, sc, al) { if (has('ep_IM8')) SF.fxSpr('ep_IM8', x + f * 0.9 * k * (sc || 1), y, { f, life: 300, s: sc2s('ep_IM8', 2.2 * k * (sc || 1), y + 0.55 * k), sx0: 0.45, sx1: 1.2, mode: 'lighter', a: al || 0.8, ink: 0.35 }); }
    /* 塵浪往外推開（落地震波） */
    function shockDust(x, y, k, sc) { sc = sc || 1; for (const f of [1, -1]) if (has('ep_EA5')) SF.RS('ep_EA5', x + f * 0.5 * k * sc, y - 0.28 * k * sc, { f, s: sc2s('ep_EA5', 1.5 * k * sc, y), life: 560, col: '#b5a27c', mode: 'source-over', a: 0.75, ink: 0, grow: 0.35, drift: f * 2.5, fi: 0.05 });
      if (has('ep_IM7')) SF.RS('ep_IM7', x, y - 0.25 * k * sc, { s: sc2s('ep_IM7', 3.0 * k * sc, y), life: 620, col: '#b5a27c', mode: 'source-over', a: 0.55, ink: 0, grow: 0.6, fi: 0.05 }); }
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
    /* 跟屬性走的火星（無屬性、火＝橙色） */
    const elc = q => { const el = SF.curEl(); return el === 'none' || el === 'fire' ? undefined : SF.ramp(q === undefined ? 0.36 : q); };
    function sparks(x, y, k, n, sp, f) { for (let j = 0; j < n; j++) { const a = f ? (f > 0 ? 0 : PI) - f * rnd(0.1, 0.9) : -PI / 2 + rnd(-0.9, 0.9), v = rnd(1.5, sp || 4) * k / 100; SF.sprP('fire_ember', x + rnd(-0.2, 0.2) * k, y - rnd(0, 0.15) * k, Math.cos(a) * v, Math.sin(a) * v, { big: rnd(0.9, 1.6), col: elc() }); } }
    /* 鈍擊（腳踢、肩撞、槍尾、槍托）：迸散碎屑＋打擊星芒，不畫刀光；y＝腳下，z＝打擊高度 */
    function bash(x, y, k, f, sc, z) { sc = sc || 1; const yy = y - (z === undefined ? 0.5 : z) * k; SF.fxSpr('tp_D3', x - f * 0.1 * k, yy, { f, ax: 0, life: 260, s: 0.42 * sc, sx0: 0.4, sx1: 1.25, mode: 'lighter', a: 0.85, ink: 0.5 }); SF.fxSpr('tp_B3', x + f * 0.1 * k, yy, { life: 200, s: 0.5 * sc, rot: rnd(0, 3), mode: 'lighter', a: 1, ink: 0.5 }); chips(x, y, k, 0.6 * sc); }
    /* 貼地往前推的浪（火浪；其他屬性＝該屬性的浪＋粒子） */
    function wave(x0, y, k, f, len) { const el = SF.curEl(), hot = el === 'none' || el === 'fire', s = sc2s('nd_streak', len * k, y), n = Math.max(3, Math.round(len / 0.42));
      SF.RS('nd_streak', x0, y - 0.18 * k, { f, s, sy: 0.8, life: 520, col: hot ? F_MID : SF.ramp(0.3), mode: 'lighter', a: 1, ink: 0.4, sx0: 0.25, sx1: 1.1, ax: 0 });
      for (let i = 0; i < n; i++) G.STORY.later(1 + i * 2, () => { const x = x0 + f * (0.35 + i * 0.42) * k; if (hot) { flame(x, y, k * (0.5 + i * 0.05), { life: 460 }); embers(x, y, k, 2, 3); } else { SF.burst(x, y - 0.2 * k, 0.55); sparks(x, y, k, 2, 3); } if (i % 2) dust(x, y, k, 0.5); }); }
    G.NDFX = { field, burst, blast, split, dust, chips, flame, embers, sparks, bash, wave, heave, impact, shockDust, cone, wide: sc2s };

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
    const MX = MV2.mx;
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
      /* 破曉衝斬：刀尖拖地往前奔，火花一路噴，衝到面前由下往上撩起 */
      dawn_draw(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13, far = L >= 3 ? 1.3 : 1;
        if (t === 1) { MX.len(c, 34, 25); m.g = MX.goal(c, { gap: 0.75, D: 1.7 * far, max: 2.4 * far, X: 3.2 * far, Y: 1.0 }); dust(H.x, H.y, k, 1.0); }
        MX.to(c, t, 2, A - 1, m.g.x, m.g.y, 1); MX.seg(c, t, [[1, A, 'dragging_line', 0.08, 0.36], [A, 99, 'rising', 0.4, 1]]); c.body(t < A ? 0.2 : t < A + 8 ? -0.2 * (1 - (t - A) / 8) : 0, 1, t < A ? 0.95 : 1);
        if (t < A) { sparks(H.x - c.f * 0.55 * k, H.y, k, 3, 5, -c.f); if (t % 3 === 0) { dust(H.x - c.f * 0.4 * k, H.y, k, 0.55); VX.s2('fx_crack_s', { x: H.x - c.f * 0.5 * k, y: H.y, k: 0.5, sy: 0.5, l: 'g', life: 40, a: 0.7, _nd: 1 }); } if (t % 3 === 1) c.ghost(10); }
        if (t === A) { slash(c, { a0: 1.25, a1: -1.45, r: 1.6, sq: 0.9, rot: -0.25, w: 0.5, dur: 4, msk: 'M07' }); hitS(c, { r: 1.75, arc: 2.6, m: 1.6, stun: L >= 5 ? 75 : 0 }); stop(7); shake(5);
          for (let i = 0; i < 3; i++) c.later(i * 2, () => { const x = H.x + c.f * (0.8 + i * 0.5) * k; chips(x, H.y, k, 0.8); dust(x, H.y, k, 0.7); if (VX.debris2) VX.debris2({ x, y: H.y, n: 3, spd: 1.8, up: 1.7 }); }); sparks(H.x + c.f * 0.7 * k, H.y, k, 12, 8); } },
      /* 拖線：拖刀留下燃燒刀痕；Lv3 燒更久、Lv5 更寬 */
      dragging_line(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        m.pts = m.pts || [];
        if (t < s) { c.move(0.05, 0); if (t % 4 === 0) { const x = H.x + c.f * 0.85 * k; m.pts.push([x, H.y]); VX.s2('fx_crack_s', { x, y: H.y, k: 0.7, sy: 0.5, l: 'g', life: 50, a: 0.8, _nd: 1 }); embers(x, H.y, k, 3, 3); } }
        if (t === s) { slash(c, { a0: -2.4, a1: 1.05, r: 1.5, sq: 0.42, msk: 'M04' }); hitS(c, { r: 1.55, m: 1.0 }); const life = L >= 3 ? 240 : 120, R = L >= 5 ? 0.75 : 0.5;
          for (const [x, y] of m.pts) { field(x, y, k, R, life, 0); for (let q = 1; q * 20 <= life; q++) c.later(q * 20, () => c.hit({ shape: 'circle', x, y, r: R, m: 0.2, lv: 'light', kind: 'cut' })); } } },
      /* 焰掃：矮身蹬步，貼地大掃，火浪往前推；Lv3 兩道、Lv5 倒地 */
      low_ridge(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 9, B = 19;
        if (t === 1) { MX.len(c, L >= 3 ? 40 : 32, L >= 3 ? 31 : 23); m.g = MX.goal(c, { gap: 0.8, D: 0.8, max: 1.4, X: 2.6, Y: 0.9 }); dust(H.x, H.y, k, 0.7); }
        MX.to(c, t, 2, A - 1, m.g.x, m.g.y); if (L >= 3) MX.go(c, t, A + 3, B - 2, 0.25); if (t < A && t % 3 === 0) c.ghost(10);
        MX.seg(c, t, [[1, A, 'low_ridge', 0.05, 0.38], [A, L >= 3 ? A + 5 : 99, 'low_ridge', 0.45, L >= 3 ? 0.65 : 1], [A + 5, B, 'sweep', 0.1, 0.4], [B, 99, 'sweep', 0.46, 1]]); c.body(t < B + 6 ? 0.08 : 0, 1.03, t < (L >= 3 ? B : A) + 6 ? 0.86 : 1);
        const go = (id, o) => { slash(c, Object.assign({ r: 1.45, sq: 0.24, cy: 0.28, msk: id }, o)); wave(H.x + c.f * 0.2 * k, H.y, k, c.f, 2.8); const hs = c.hit({ shape: 'line', len: 2.8, w: 0.6, m: 1.1, slow: 40, lv: 'mid', kind: 'cut' }) || []; if (L >= 5) for (const e of hs) { e.stun = Math.max(e.stun || 0, 70); KT.lift && KT.lift(e, 0.25); KT.tag && KT.tag(e, '倒地', '#ffb070'); } stop(5); shake(3); };
        if (t === A) go('M05', { a0: -2.8, a1: 0.85 }); if (L >= 3 && t === B) go('A07', { a0: 0.85, a1: -2.8 }); },
      /* 滾輪斬：連人帶刀往前翻一圈，刀在身邊畫出直立的圓，翻完重重劈下；Lv5 再翻一圈 */
      back_turn(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, R = L >= 3 ? 1.75 : 1.35, N = L >= 5 ? 2 : 1, P = 15, S = 3, E = S + N * P;
        if (t === 1) { MX.len(c, E + 16, E + 7); m.g = MX.goal(c, { gap: 0.55, D: 1.5 * N, max: 1.9 * N, X: 2.6 * N, Y: 1.0 }); dust(H.x, H.y, k, 0.9); }
        MX.to(c, t, S, E - 1, m.g.x, m.g.y, 1); const u = t - S, i = Math.floor(u / P), q = (u % P) / P, roll = t >= S && t < E;
        if (roll) { c.hop(Math.sin(q * PI) * 0.6); c.body(TAU * q); c.inv(2); if (t % 3 === 0) c.ghost(11); if (u % P === 0 && u) { dust(H.x, H.y, k, 0.9); shake(3); } } else { if (t === E) c.hop(0); c.body(t < S ? 0.12 : t < E + 6 ? 0.1 : 0, 1, t < E + 6 ? 0.88 : 1); }
        MX.seg(c, t, [[1, S, 'planted_break', 0.05, 0.2], [S, E, 'planted_break', 0.3, 0.3], [E, 99, 'planted_break', 0.45, 1]]);
        if (roll && (u % P === 2 || u % P === 8)) { const hi = u % P === 2; SF.free({ x: H.x + c.f * 0.12 * k, y: H.y - H.hop, f: c.f, cy: 0.5, sq: 1, rot: 0, r: 1.0, w: 0.4, a0: hi ? -3.3 : -1.0, a1: hi ? -0.6 : 1.9, dur: 5, life: 11, trail: 2.6, lv: 'heavy' }); }   /* 刀跟著人翻：先從背後翻到頭頂，再從頭頂劈到腳前 */
        if (roll && (u % P === 5 || u % P === 11)) for (const e of c.hit({ shape: 'circle', r: R, m: 0.45, lv: 'mid', kind: 'cut' }) || []) sparks(e.x, e.y - 0.4 * k, k, 3, 5);
        if (t === E) { slash(c, { a0: -2.0, a1: 1.15, r: 1.6, sq: 0.95, rot: -0.08, w: 0.52, dur: 4, msk: 'M09' }); const x = H.x + c.f * 0.95 * k; split(x, H.y, k, 1.2); shockDust(x, H.y, k, 0.8); for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.6 * k, y: H.y, r: R, m: 1.3, lv: 'heavy', kind: 'cut' }) || []) e.kb = c.f * 1.8 * K(e.y) / 6 / (e.ratio || 1); stop(8); shake(6); } },
      /* 退峰：邊退邊三刀，最後挑空；Lv3 更高、Lv5 砸回地面 */
      retreat_peak(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx, B = Math.max(4, s - 4);
        if (t === 1) { m.up = []; if (L >= 5) c.a.T = Math.max(c.a.T, s + 22); }
        if (t < B) { c.move(-0.8 / B, 0); H.hop = Math.sin(t / B * PI) * 0.35 * k; } if (t === B) H.hop = 0;
        if (t === s - 8) { slash(c, { a0: -2.5, a1: 0.9, r: 1.35, sq: 0.5, rot: -0.2, lv: 'mid', msk: 'A09' }); hitS(c, { r: 1.45, m: 0.5, lv: 'mid' }); }
        if (t === s - 4) { slash(c, { a0: 0.9, a1: -2.5, r: 1.35, sq: 0.45, rot: 0.15, lv: 'mid', msk: 'A06' }); hitS(c, { r: 1.45, m: 0.5, lv: 'mid' }); }
        if (t === s) { slash(c, { a0: 1.25, a1: -1.45, r: 1.55, sq: 0.9, rot: -0.3, w: 0.48, msk: 'M07' }); m.up = hitS(c, { r: 1.6, m: 1.0 }); for (const e of m.up) KT.lift && KT.lift(e, L >= 3 ? 1.5 : 1.0); G.SLASHFX.fxSpr('ng_E3', H.x + c.f * 1.0 * k, H.y - 0.6 * k, { life: 420, s: 0.4, mode: 'lighter', a: 0.9, ink: 0.4 }); }
        if (L >= 5 && t === s + 16) { slash(c, { a0: -1.9, a1: 1.15, r: 1.6, sq: 0.9, rot: -0.1, w: 0.5, msk: 'A06' }); stop(7); shake(6);
          for (const e of m.up) if (alive(e)) { G.hitN(c.a, () => G.damageOni(e, 0.9 * c.mul, true, false)); e.lzv = -Math.abs(e.lzv || 0) - 26;   /* 先算傷害再往下砸（連段規則會把空中的敵人再托高） */ c.later(4, () => { split(e.x, e.y, K(e.y), 0.9); e.stun = Math.max(e.stun || 0, 40); }); } } },
      /* 掀岩：踏步把刀插進地裡，整個人往上一掀，岩塊帶著敵人飛起來 */
      planted_break(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 8, B = 19;
        if (t === 1) { MX.len(c, 40, 30); m.g = MX.goal(c, { gap: 0.75, D: 0.7, max: 1.4, X: 2.4, Y: 0.9 }); dust(H.x, H.y, k, 0.7); }
        MX.to(c, t, 1, A - 1, m.g.x, m.g.y); MX.seg(c, t, [[1, A, 'planted_break', 0.08, 0.4], [A, B - 1, 'planted_break', 0.5, 0.58], [B - 1, 99, 'rising', 0.36, 1]]); MX.go(c, t, B, B + 7, -0.3); if (t >= B && t <= B + 8) c.hop(Math.sin((t - B) / 8 * PI) * 0.22);
        c.body(t < A ? 0.1 : t < B ? 0.1 + 0.14 * Math.sin((t - A) * 1.4) * 0.3 + 0.1 : t < B + 9 ? -0.3 * (1 - (t - B) / 9) : 0, 1, t >= A && t < B ? 0.86 : 1);
        const x = H.x + c.f * 0.9 * k; if (t === A) { m.p = [x, H.y]; split(x, H.y, k, 0.75); c.hit({ shape: 'circle', x, y: H.y, r: 1.0, m: 0.5, lv: 'mid', kind: 'cut', stun: 30 }); stop(5); shake(3); } if (t > A && t < B && t % 3 === 0) { chips(m.p[0] + rnd(-0.3, 0.3) * k, m.p[1], k, 0.4); shake(2); }
        if (t === B) { const [px, py] = m.p; slash(c, { a0: 1.25, a1: -1.45, r: 1.6, sq: 0.9, rot: -0.2, w: 0.5, dur: 4, msk: 'M07' }); split(px + c.f * 0.2 * k, py, k, 1.7); heave(px + c.f * 0.25 * k, py, k, 1.25); c.later(4, () => heave(px + c.f * 0.95 * k, py, k, 0.85)); stop(9); shake(8);
          for (const e of c.hit({ shape: 'circle', x: px + c.f * 0.2 * k, y: py, r: 1.5, m: 1.6, lv: 'heavy', kind: 'blunt', def: L >= 3 ? 25 : 10, stun: L >= 5 ? 75 : 0 }) || []) fly(e, 1.5, 1.4, c.f); } },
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
      /* 沉步怒斬：一步一步踏地逼近，每步都震地，蓄滿 0.6 秒後重斬把人震飛；Lv3 蓄力時不會被打斷、Lv5 斬兩刀 */
      sinking_charge(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, F = 38, G2 = F + 13; if (t === 1) { MX.len(c, L >= 5 ? F + 34 : F + 22, L >= 5 ? F + 25 : F + 13); m.mode = 'ch'; m.ch = 0; }
        if (t < F) { m.ch = t; if (L >= 3) G.BUFF.add('armor', 1, 4); for (const p of [3, 14, 25]) { if (t === p) m.g = MX.goal(c, { gap: 0.8, D: 0.5, max: 0.6, X: 3.4, Y: 1.2 }); if (m.g) MX.to(c, t, p, p + 6, m.g.x, H.y + (m.g.y - H.y) * 0.5); if (t === p + 6) { const s = 0.5 + p / 60; split(H.x + c.f * 0.15 * k, H.y, k, s); shake(3 + p / 12); } }
          if (t % 2 === 0) { const a = rnd(0, TAU), r = rnd(0.9, 1.4) * k; SF.sprP('fire_ember', H.x + Math.cos(a) * r, H.y - 0.5 * k + Math.sin(a) * r * 0.5, -Math.cos(a) * r / 16, -Math.sin(a) * r * 0.5 / 16, { big: rnd(0.8, 1.3), col: elc() }); }
          if (t === F - 6) G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 16, 0.5, 0.5)); const st = [3, 14, 25].some(p => t >= p && t < p + 6); c.body(st ? 0.12 : 0.02, 1, st ? 0.96 : 0.9); MX.seg(c, t, [[1, F, 'sinking_charge', 0.04, 0.34]]); }
        else { if (t === F) m.mode = 'go'; c.body(t < F + 8 ? 0.14 : 0); MX.seg(c, t, [[F, L >= 5 ? F + 7 : 99, 'sinking_charge', 0.42, L >= 5 ? 0.62 : 1], [F + 7, G2, 'sweep', 0.1, 0.4], [G2, 99, 'sweep', 0.46, 1]]); }
        const chop = (rev, mm) => { MX.adv(c, 0.3, 0.6); slash(c, rev ? { a0: 1.0, a1: -2.6, r: 1.75, sq: 0.42, w: 0.6, rot: 0.06, msk: 'A04' } : { a0: -2.7, a1: 1.0, r: 1.9, sq: 0.4, w: 0.65, dur: 6, msk: 'M01' }); for (const e of hitS(c, { r: 2.3, arc: 2.9, m: mm })) { if (rev || L < 5) fly(e, 1.4, 3.0, c.f); else e.stun = Math.max(e.stun || 0, 40); } const x = H.x + c.f * 1.1 * k; split(x, H.y, k, 1.4); shockDust(x, H.y, k, 1.1); impact(x, H.y, k, 1.1); sparks(x, H.y, k, 10, 8); stop(10); shake(8); };
        if (t === F + 2) chop(0, 3.0); if (L >= 5 && t === G2) chop(1, 1.8); },
      /* 長虹突貫：平舉大刀往前猛衝，貫穿整排，衝到底爆開；Lv3 距離 +30%、Lv5 終點爆炸加大並震飛 */
      long_line(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 8, B = 18, D = 3.0 * (L >= 3 ? 1.3 : 1);
        if (t === 1) { MX.len(c, 42, 32); m.sk = []; const e = MX.tgt(c, D + 0.6, 0.9, 0); m.ty = e ? e.y : H.y; } MX.lane(c, t, 2, A - 1, m.ty); MX.go(c, t, 2, A - 2, -0.2);
        if (t === A) { m.x1 = H.x + c.f * D * k; SF.stab('ng_C1', H.x + c.f * 0.3 * k, H.y - 0.55 * k, c.f, (D + 0.9) * k, 0, { big: 0.85, life: 420 }); dust(H.x, H.y, k, 1.3); shake(4); } if (m.x1 !== undefined) MX.to(c, t, A, B, m.x1, H.y);
        MX.seg(c, t, [[1, A, 'long_line', 0.05, 0.34], [A, B + 2, 'long_line', 0.42, 0.55], [B + 2, 99, 'long_line', 0.55, 1]]); c.body(t < A ? -0.1 : t < B ? 0.16 : t < B + 7 ? 0.08 : 0, t >= A && t < B ? 1.04 : 1, 1);
        if (t >= A && t <= B) { c.inv(2); if (t % 2) c.ghost(10); dust(H.x - c.f * 0.4 * k, H.y, k, 0.6); sparks(H.x, H.y, k, 2, 5, -c.f); for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.5 * k, y: H.y, r: 0.85, m: 1.6, lv: 'heavy', kind: 'pierce', stun: 30, skip: m.sk }) || []) { m.sk.push(e); stop(3); } }
        if (t === B + 2) { const x = H.x + c.f * 0.85 * k, y = H.y, s = L >= 5 ? 1.45 : 1.0; blast(x, y, k, s); split(x, y, k, 0.9 * s); stop(7); shake(L >= 5 ? 9 : 6); const hs = c.hit({ shape: 'circle', x: H.x + c.f * 0.3 * k, y, r: L >= 5 ? 2.0 : 1.5, m: 0.6, lv: 'heavy', kind: 'blunt' }) || []; let far = m.sk.filter(e => e.st !== 'dead' && !hs.includes(e)).slice(0, 6);   /* 沿路被貫穿、已經落在後面的敵人也一起炸開（距離變長時傷害才不會變少） */
          for (const e of far) { blast(e.x, e.y, k, 0.55); hs.push(...(c.hit({ shape: 'circle', x: e.x, y: e.y, r: 0.45, m: 0.6, lv: 'heavy', kind: 'blunt', skip: hs }) || [])); }
          for (const e of hs) if (L >= 5) fly(e, 1.3, 2.6, Math.sign(e.x - H.x) || c.f); else e.kb = c.f * 1.8 * K(e.y) / 6 / (e.ratio || 1); } } };
    /* 92／112 會重設招式物件：每格檢查一次，被換掉就寫回 */
    for (const id of ['dawn_draw', 'low_ridge', 'back_turn', 'planted_break', 'sinking_charge', 'long_line']) RUN[id] = MX.from1(RUN[id]);   /* 第 1 格才開始動 */
    G.NDRW = Object.assign({ opening_brace: 1 }, RUN);
    /* 鐵山返（唯一反擊）：前 16 格肩膀頂上去接招，接到＝撞開再大劈；沒接到也會往前撞出去 */
    const GRUN = function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh; m.t = t; if (t < 1) return;
      if (t === 1) { MX.len(c, 36, 26, 0); if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%', '#ffd9a0'); } }
      const push = (e, v, f) => { e.kb = f * v * K(e.y) / 6 / (e.ratio || 1); }, ram = (r, mm, kb) => { const x = H.x + c.f * 0.65 * k; bash(x, H.y, k, c.f, 1.3); split(x, H.y, k, 0.7); const hs = c.hit({ shape: 'circle', x, y: H.y, r, m: mm, lv: 'heavy', kind: 'blunt', stun: 40 }) || []; for (const e of hs) push(e, kb, c.f); dust(H.x, H.y, k, 1.1); stop(7); shake(6); return hs; };
      if (m.ctr) { const u = t - m.c0; MX.seg(c, u, [[0, 4, 'counter', 0.2, 0.4], [4, 13, 'planted_break', 0.05, 0.36], [13, 99, 'planted_break', 0.45, 1]]); c.body(u < 4 ? 0.3 : u < 13 ? -0.18 : u < 19 ? 0.16 : 0); MX.go(c, u, 1, 3, 0.5); MX.go(c, u, 7, 12, 0.7);
        if (u === 3) ram(1.3, 1.2, 0.9); if (u === 13) { const x = H.x + c.f * 1.0 * k; slash(c, { a0: -2.0, a1: 1.15, r: 1.7, sq: 0.95, rot: -0.08, w: 0.55, dur: 4, msk: 'M09' }); split(x, H.y, k, 1.5); heave(x, H.y, k, 1.0); impact(x, H.y, k, 1.2); for (const e of c.hit({ shape: 'circle', x, y: H.y, r: 1.6, m: 2.2, lv: 'heavy', kind: 'cut', stun: 40 }) || []) push(e, 3.0, c.f); stop(10); shake(8);
          if (L >= 5) { const y = H.y, f = c.f; c.later(7, () => { const x2 = x + f * 1.3 * k; split(x2, y, k, 1.6); heave(x2, y, k, 1.15); c.hit({ shape: 'circle', x: x2, y, r: 1.6, m: 1.1, lv: 'heavy', kind: 'blunt' }); shake(7); }); } } return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; if (!m.g) m.g = MX.goal(c, { gap: 0.5, D: 0.9, max: 1.4, X: 2.6, Y: 0.9 }); }
      MX.go(c, t, 1, 8, 0.2); if (m.g) MX.to(c, t, 17, 21, m.g.x, m.g.y); MX.seg(c, t, [[1, 17, 'opening_brace', 0.1, 0.5], [17, 23, 'counter', 0.15, 0.42], [23, 99, 'counter', 0.45, 1]]); c.body(t < 17 ? 0.08 : t < 26 ? 0.28 : 0, 1, t < 17 ? 0.94 : 1);
      if (t > 17 && t < 22 && t % 2) c.ghost(10); if (t === 22) ram(1.2, 1.4, 2.4); };
    const GCTR = function (c, e) { const m = c.a.mvx; if (m.ctr || (m.t || 0) > 16) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 38; if (c.a.c) c.a.c.cx = [m.c0 + 26, m.c0 + 26]; MX.keep(c, m.c0 + 18); c.inv(24); if (e) c.turn(Math.sign(e.x - H.x) || c.f); G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 14, 0.55, 0.6)); KT.tag && KT.tag(e, '擋', '#ffcf7a'); };
    const apply = () => { const D = MV2.D && MV2.D.nodachi; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
      const g = D.opening_brace; if (g && g.run !== GRUN) { g.run = GRUN; g.counter = GCTR; g.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'nodachi') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
