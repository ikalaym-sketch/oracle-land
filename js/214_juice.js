/* ==========================================================================
 * 檔案    : js/214_juice.js
 * 版本    : r3.330.0  (2026-12-01)　天候粒子第二版（每種多造型與動態、陣風、三層景深、雨水花、浪沫噴起）；設定頁畫面新增「天候效果」「打擊演出」；修正首頁模組佔用 G.TITLE 害稱號壞掉（改名 G.HOME）
 * 舊版    : r3.329.0  (2026-12-03)　打擊感第二輪：分級停頓、順打擊方向的鏡頭震、會心／一閃拉近、慢動作、地面衝擊圈與墨跡、清場與頭目擊破演出
 * 說明    : 1. 每一下依等級（一般／重擊／會心／一閃）補足：命中停頓下限、鏡頭沿打擊方向頂一下（彈簧回正）、拉近（會心 3%、一閃 6%，再彈回）。
 *              同一格打到很多隻只算一次（取最高等級），一閃 0.5 秒內最多觸發一次。
 *           2. 地面：重擊以上在目標腳下擴散一圈衝擊環；會心留一灘墨跡、一閃留一道斜斬墨痕，3 秒後淡掉（畫在角色底下）。
 *           3. 一閃：命中後 0.3 秒慢動作（遊戲以一半速度跑）。
 *           4. 清場：打倒這一波最後一隻妖怪時，慢動作 0.4 秒＋拉近 5%（頭目除外）。
 *           5. 頭目擊破：畫面沿斜線被劈開，兩半滑開露出後面的畫面（0.6 秒）。
 *           6. 環境粒子（215_ambient）收到 JU.onHit 的位置，會被吹開。
 *           ・只改畫面，不改傷害、判定。設定在 G.JUICE.K，關掉：G.JUICE.on = false。
 * 依賴    : 02_scene（begin／zoom 讀 G.JUICE.ox／oy／zp）、09_main（step 讀 G.slowT）、03_actors（damageOni、drawLoot）、208_dmgnum（G.NUMS 的 crit／_kl 標記）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const JU = G.JUICE = { on: true, ox: 0, oy: 0, zp: 0, vx: 0, vy: 0, zv: 0, zT: 0,
    K: { stop: [2, 4, 6, 10], kick: [1.6, 3.5, 5, 7], zoom: [0, 0, 0.03, 0.06], slowIssen: 18, slowClear: 24, clearZoom: 0.05 } };
  G.slowT = 0;
  /* ---------- 這一格的最高等級（同格多段只演一次） ---------- */
  let frameT = -1, best = -1, bestDir = 1, bestE = null, issenT = -99;
  function hitLv(big, crit, kill) { return crit && kill ? 3 : crit ? 2 : big ? 1 : 0; }
  function apply() { if (best < 0) return; const K = JU.K, lv = best; best = -1; const D = G.SAVE && G.SAVE.data; if (D && D.juice === 0) return;   /* 設定頁「打擊演出」關 */
    G.hitstop = Math.max(G.hitstop || 0, K.stop[lv]);
    JU.vx += bestDir * K.kick[lv] * 1.4; JU.vy += (lv >= 2 ? 1 : 0.4) * K.kick[lv] * 0.35;
    if (K.zoom[lv]) { JU.zT = Math.max(JU.zT, K.zoom[lv]); }
    if (lv === 3) G.slowT = Math.max(G.slowT, K.slowIssen);
    if (bestE && lv >= 1) ring(bestE, lv); if (bestE && lv >= 2) decal(bestE, lv, bestDir);
    if (G.AMB && G.AMB.push && bestE) { const p = SC.toScreen(bestE.x, bestE.y - HH() * S(bestE.y) * 0.4); G.AMB.push(p.x, p.y, [0.6, 1, 1.5, 2.4][lv]); } }
  /* ---------- 地面：衝擊環、墨跡 ---------- */
  const GR = [];
  function ring(e, lv) { GR.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: 16 + lv * 4, R: HH() * S(e.y) * (0.5 + lv * 0.25) }); if (GR.length > 24) GR.shift(); }
  function decal(e, lv, dir) { GR.push({ k: lv === 3 ? 'slash' : 'ink', x: e.x, y: e.y, t: 0, life: 180, R: HH() * S(e.y) * (lv === 3 ? 1.5 : 0.9), d: dir, r: Math.random() }); if (GR.length > 24) GR.shift(); }
  let FXA = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  const R = { burst_a: [0, 0, 230, 209], burst_c: [232, 0, 334, 195], brush_a: [310, 335, 334, 66], brush_b: [1664, 211, 297, 84] };
  function spr(ctx, k, x, y, w, h, a, rot) { const r = R[k]; if (!r || !FXA) return; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha *= cl(a, 0, 1); ctx.drawImage(FXA, r[0], r[1], r[2], r[3], -w / 2, -h / 2, w, h); ctx.restore(); }
  function drawGround() { const ctx = G.ctx; for (let i = GR.length - 1; i >= 0; i--) { const g = GR[i]; g.t++; if (g.t > g.life) { GR.splice(i, 1); continue; } const q = g.t / g.life;
      if (g.k === 'ring') { const r = g.R * (0.3 + 1.1 * (1 - Math.pow(1 - q, 2))); ctx.save(); ctx.globalAlpha = (1 - q) * 0.7; ctx.strokeStyle = '#f6ecd8'; ctx.lineWidth = 2.2 * (1 - q) + 0.6; ctx.beginPath(); ctx.ellipse(g.x, g.y, r, r * 0.34, 0, 0, 6.283); ctx.stroke();
        ctx.globalAlpha = (1 - q) * 0.35; ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 4 * (1 - q); ctx.beginPath(); ctx.ellipse(g.x, g.y + 1, r * 0.92, r * 0.3, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
      else { const a = (g.t < 6 ? g.t / 6 : 1) * (q > 0.6 ? (1 - q) / 0.4 : 1) * 0.55, w = g.R * 2 * (g.t < 5 ? 0.6 + g.t * 0.08 : 1);
        if (g.k === 'ink') spr(ctx, g.r < 0.5 ? 'burst_a' : 'burst_c', g.x, g.y, w, w * 0.3, a);
        else spr(ctx, 'brush_a', g.x, g.y, w * 0.95, w * 0.1, a * 0.75, g.d * 0.12); } } }
  (function hkL() { if (!G.drawLoot) return setTimeout(hkL, 60); const d0 = G.drawLoot; G.drawLoot = function () { if (JU.on && GR.length) try { drawGround(); } catch (x) {} return d0.apply(this, arguments); }; })();
  /* ---------- 鏡頭：彈簧回正（震的方向跟著打擊方向），拉近再彈回 ---------- */
  (function hkS() { if (!G.UI || !G.UI.step) return setTimeout(hkS, 60); const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments);
      if (G.mode === 'play') { apply(); JU.vx += -JU.ox * 0.32; JU.vy += -JU.oy * 0.32; JU.vx *= 0.62; JU.vy *= 0.62; JU.ox += JU.vx; JU.oy += JU.vy; if (Math.abs(JU.ox) < 0.05 && Math.abs(JU.vx) < 0.05) JU.ox = JU.vx = 0; if (Math.abs(JU.oy) < 0.05 && Math.abs(JU.vy) < 0.05) JU.oy = JU.vy = 0;
        if (JU.zT > JU.zp + 0.001) JU.zp += (JU.zT - JU.zp) * 0.45; else { JU.zT = 0; JU.zp *= 0.86; if (JU.zp < 0.0008) JU.zp = 0; } }
      else { JU.ox = JU.oy = JU.vx = JU.vy = JU.zp = JU.zT = 0; }
      return r; }; })();
  /* ---------- 命中分類 ---------- */
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!JU.on || !e || e.st === 'dead') return d0.apply(this, arguments);
      const h0 = e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments); if (!(e.hp < h0) && e.st !== 'dead') return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, crit = !!(nn && nn.crit), kill = e.st === 'dead' || e.hp <= 0, party = !!(opt && opt.party);
      let lv = party ? Math.min(1, hitLv(big, crit, kill)) : hitLv(big, crit, kill); if (lv === 3) { if (G.t - issenT < 30) lv = 2; else issenT = G.t; }
      const src = party && opt.party.x !== undefined ? opt.party : G.H, dir = Math.sign(e.x - src.x) || 1;
      if (G.t !== frameT) { frameT = G.t; best = -1; } if (lv > best) { best = lv; bestDir = dir; bestE = e; }
      if (kill) onKill(e); return r; }; })();
  /* ---------- 清場、頭目擊破 ---------- */
  function onKill(e) { const D = G.SAVE && G.SAVE.data; if (D && D.juice === 0) return; if (e.bb || e.boss) { if (!e._jsp) { e._jsp = 1; splitScreen(); } return; }
    const left = G.E.some(o => o !== e && o.st !== 'dead' && o.hp > 0 && !(o.delay > 0) && !o.doll && !o.ysm);
    if (!left && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) { G.slowT = Math.max(G.slowT, JU.K.slowClear); JU.zT = Math.max(JU.zT, JU.K.clearZoom); } }
  let SPL = null;
  function splitScreen() { SPL = { t: 0, snap: null, ang: 0.38 + Math.random() * 0.2 }; G.slowT = Math.max(G.slowT, 30); }
  function drawSplit() { const s = SPL; if (!s) return; const ctx = G.ctx, W = G.LW, Hh = G.LH;
    if (!s.snap) { try { const c = document.createElement('canvas'); c.width = G.cv.width; c.height = G.cv.height; c.getContext('2d').drawImage(G.cv, 0, 0); s.snap = c; } catch (x) { SPL = null; return; } }
    s.t++; const q = s.t / 40; if (q >= 1) { SPL = null; return; } const e = 1 - Math.pow(1 - q, 3), L = Math.hypot(W, Hh) * 1.2, d = e * Hh * 0.16, sl = e * W * 0.06;
    for (const sg of [-1, 1]) { ctx.save(); ctx.globalAlpha = 1 - Math.max(0, q - 0.45) / 0.55; ctx.translate(W / 2, Hh / 2); ctx.rotate(s.ang); ctx.beginPath(); ctx.rect(-L, sg < 0 ? -L : 0, 2 * L, L); ctx.clip(); ctx.translate(sg * sl, sg * d); ctx.rotate(-s.ang); ctx.translate(-W / 2, -Hh / 2); ctx.drawImage(s.snap, 0, 0, W, Hh); ctx.restore(); }
    ctx.save(); ctx.translate(W / 2, Hh / 2); ctx.rotate(s.ang); ctx.globalAlpha = Math.max(0, 1 - q * 2.2); ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 16; ctx.fillStyle = '#fffaf0';
    ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.quadraticCurveTo(0, -5, L / 2, 0); ctx.quadraticCurveTo(0, 2, -L / 2, 0); ctx.fill(); ctx.restore(); }
  /* 世界畫完、介面畫之前：頭目擊破的劈開 */
  (function hkW() { if (!G.drawWorld) return setTimeout(hkW, 60); const w0 = G.drawWorld; G.drawWorld = function () { const r = w0.apply(this, arguments); if (SPL) try { drawSplit(); } catch (x) { SPL = null; } return r; }; })();
  (function hkE() { if (!SC.enter) return setTimeout(hkE, 60); const e0 = SC.enter; SC.enter = function () { GR.length = 0; SPL = null; G.slowT = 0; JU.zp = JU.zT = 0; return e0.apply(this, arguments); }; })();
})();
