/* ==========================================================================
 * 神諭之地 — 208_dmgnum.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 打擊感：受擊、傷害數字、水墨、停頓、可讀性
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1910　206_hitreact
 *           1920　207_heroimpact
 *           1930　208_dmgnum
 *           1940　209_inkfx
 *           1970　214_juice
 *           2920　313_hitfeel
 *           3070　341_fx_read
 * ========================================================================== */

/* ■ 206_hitreact
 * 說明    : 1. 每一下都有反應：被打的方向往後仰、身體被推開一點、壓扁再彈回，回正時會「盪過頭」再回來（阻尼彈簧）。
 *              輕擊小、重擊大、會心再大；同一隻連續被打會疊加但有上限。每次幅度帶 ±20% 變化，避免每下都一樣。
 *           2. 有受擊動作的新圖（第 1 批妖怪、人類士兵）：受擊動作整段壓在 0.33 秒內播完（原本只播到前半、盪回來的部分被切掉）。
 *           3. 最後一擊：命中停頓加長、畫面震動、屍體多飛一點；沒有倒地動作的舊圖改成往後倒下（原本直接淡出）。
 *           4. 頭目：每下都有小幅反應（體型越大越小），重擊、破韌更明顯；出招中只抖不仰，不影響判定。
 *           ・只改畫法（畫的時候套位移、旋轉、縮放），不改判定、位置與血量。
 *           ・效能：只有正在反應的敵人才計算（每隻一個小物件），反應結束就刪掉。
 * 依賴    : 03_actors（damageOni／drawOni／oniStep 的 hurt 計時）、26_boss（drawOni → drawUnit、e.bb）、139_foeai（原本的重擊後仰已停用，改由本模組處理）
 */
G.MOD(1910, '206_hitreact', (function () {
  'use strict';
  const SC = G.SC, HH = G.FN.hh, S = G.FN.depth, rnd = G.FN.rnd;
  const HR = G.HREACT = { on: true, K: { lean: 0.13, push: 0.07, sq: 0.07, big: 2.0, crit: 1.4, boss: 0.45, maxP: 2.6, tau: 9, w: 0.42 } };
  const hasRec = (e, a, b) => { const u = G.enemyUnit && !e.bb ? G.enemyUnit(e.type) : null; return !!(u && u.act && (u.act[a] || (b && u.act[b]))); };
  /* 受擊：記下方向與力道（疊加有上限） */
  function kick(e, pow, dir) { e._koH = dir;   /* 在空中往哪邊倒（03 drawOni） */ const r = e._hr; if (r && G.t - r.t0 < 8) { r.p = Math.min(HR.K.maxP, r.p * 0.6 + pow); r.t0 = G.t; r.d = dir; r.v = rnd(0.8, 1.2); return; } e._hr = { t0: G.t, p: Math.min(HR.K.maxP, pow), d: dir, v: rnd(0.8, 1.2) }; }   /* 時間用 G.t（不受畫面更新率影響） */
  (function hkDm() { if (!G.damageOni || !G.BOSS) return G.WAIT(hkDm, 60);
    const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || !HR.on || G.AOE) return d0.apply(this, arguments);
      const h0 = e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments); if (!(e.hp < h0)) return r;
      const src = (opt && opt.party && opt.party.x !== undefined) ? opt.party : G.H, dir = Math.sign(e.x - src.x) || -(e.face || 1), nn = G.NUMS[G.NUMS.length - 1], crit = G.NUMS.length > n0 && nn && nn.crit;
      let pow = (big ? HR.K.big : 1) * (crit ? HR.K.crit : 1); if (e.bb) pow *= HR.K.boss / Math.max(1, (e.size || 1) * 0.8);
      e.lean = 0;   /* 139 舊的重擊後仰改由這裡處理 */
      if (e.st === 'dead' || e.hp <= 0) { /* 最後一擊（連續擊殺時 0.33 秒內只停頓一次，避免卡頓） */ if (!G.EXTD(opt) && G.t - (HR.kT || -99) > 20) { HR.kT = G.t; G.hitstop = Math.max(G.hitstop || 0, big ? 9 : 6); } SC.shake = Math.max(SC.shake || 0, big ? 7 : 4);
        if (!e.bb) { e.kb = (e.kb || dir * 3) * 1.8; e._fall = hasRec(e, 'death', 'fall') ? 0 : dir; } kick(e, pow * 1.3, dir); return r; }
      kick(e, pow, dir); return r; };
    /* 畫：以腳底為支點往後仰＋推開＋壓扁，阻尼彈簧回正（盪過頭再回來） */
    const dw = G.drawOni; G.drawOni = function (e) { const r0 = e && e._hr, fall = e && e.st === 'dead' && e._fall;
      if (!e || (!r0 && !fall)) return dw.apply(this, arguments);
      const ctx = G.ctx, K = HR.K, k = HH() * S(e.y) * Math.min(1.6, e.ratio || e.size || 1); let a = 0, ox = 0, sx = 1, sy = 1;
      if (r0) { const t = G.t - r0.t0, env = Math.exp(-t / K.tau), osc = Math.cos(t * K.w), p = r0.p * r0.v, atk = e.bb ? !!e.mv : e.st === 'atk';
        a = r0.d * K.lean * p * env * osc * (atk ? 0.25 : 1); ox = r0.d * K.push * p * k * env * Math.max(0, osc);
        const q = t < 3 ? t / 3 : Math.exp(-(t - 3) / 4); sx = 1 - K.sq * p * q * 0.7; sy = 1 + K.sq * p * q * 0.5;
        if (atk) ox *= 0.4; if (t > K.tau * 5) e._hr = null; }
      if (e.lz > 0 && e.st !== 'dead') a = 0;   /* 在空中的傾斜由 03 畫，這裡不再另外晃 */
      if (fall) { const q = Math.min(1, (e.t || 0) / 14), eo = 1 - Math.pow(1 - q, 3); a += fall * 1.25 * eo; ox += fall * k * 0.12 * eo; }
      ctx.save(); ctx.translate(e.x + ox, e.y); if (a) ctx.rotate(a); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy); ctx.translate(-e.x, -e.y);
      const nb = !e.bb && G.oniBar; if (nb) e._nobar = 1;   /* 血條不跟著歪：身體畫完再另外畫 */
      try { return dw.apply(this, arguments); } finally { ctx.restore(); if (nb) { e._nobar = 0; try { G.oniBar(e); } catch (x) {} } } }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { for (const e of G.E || []) e._hr = null; return en0.apply(this, arguments); }; })();
}));

/* ■ 207_heroimpact
 * 說明    : B 程式補動作（只改畫法，不動位置與判定）
 *             ・揮出刀光那一刻到判定格：身體往前衝、拉長（越接近命中越明顯）；命中後阻尼回彈收招（盪一下再回正）。
 *             ・突刺：往前送更多；射擊（弓、鐵砲）：往後座。
 *             ・真的打中時：再往前頂一下、壓扁再彈回（打進去的手感），重擊幅度大。
 *             ・普攻每段揮出時身後留一道淡殘影。
 *             ・武器輕重：野太刀 ×1.3；薙刀、槍 ×1.1；打刀 ×1；和弓、鐵砲只做後座。
 *           C 刀光跟著揮擊走
 *             ・招式時間軸（77）本來就在命中前 2～3 格放刀幕；舊式事件表的招（03 fire）改成同樣提早 3 格放刀光（判定時間不變）。
 *             ・命中時，剛揮出的刀幕、突刺光定住 4 格再繼續收（疊在畫面停頓上，刀光最亮的那一刻停得久一點）。
 *           ・調整表 G.HIMP.K；開關 G.HIMP.on。
 *           ・效能：只記最近一次揮擊、命中兩個時間點；沒在出手就不計算。
 * 依賴    : 77_moves（slash／thrust／shoot 呼叫 onSwing、hit 呼叫 onHit）、76_vfx（VX.L 的 hold）、03_actors（fire 呼叫 onFire／onHit、a._pf、heroFrame）
 */
G.MOD(1920, '207_heroimpact', (function () {
  'use strict';
  const H = G.H, HH = G.FN.hh, S = G.FN.depth;
  const HM = G.HIMP = { on: true, K: { lunge: 0.065, thrust: 1.4, recoil: 0.05, st: 0.05, hit: 0.035, hold: 4, lead: 3, tau: 4 }, WK: { nodachi: 1.3, naginata: 1.1, yari: 1.1 } };   /* 武器 6 種：打刀 katana、野太刀 nodachi、薙刀 naginata、槍 yari、和弓 yumi、鐵砲 teppo */
  const wid = () => (G.WPN && G.WPN.curId ? G.WPN.curId() : 'katana'), ranged = () => { const w = wid(); return w === 'yumi' || w === 'teppo'; };
  const okAct = a => a && (a.kind === 'atk' || a.kind === 'skill' || a.kind === 'ult');
  /* ---------- 時間點 ---------- */
  HM.onSwing = (a, hf, kind) => { if (!HM.on || !a) return; if (HM.sw && HM.sw.a === a && G.t - HM.sw.t < 3) return; HM.sw = { t: G.t, hf: Math.max(1, Math.min(6, hf | 0)), kind, a }; if (a.kind === 'atk' && kind !== 'shoot') ghost(); };
  HM.onHit = (a, big) => { if (!HM.on) return; if (HM.h && G.t - HM.h.t < 3) { HM.h.big = HM.h.big || !!big; return; } HM.h = { t: G.t, big: !!big }; hold(); };
  HM.onFire = (ev, a) => { if (!HM.on || !okAct(a) || a.mvx) return; HM.onSwing(a, 0, ev.shape === 'projectile' ? 'shoot' : 'slash'); };
  /* 命中時刀光定住 */
  function hold() { const L = G.VX && G.VX.L; if (!L) return; for (let i = L.length - 1, n = 0; i >= 0 && n < 4; i--) { const o = L[i]; if ((o.k === 'ribbon' || o.k === 'thrust') && !o._hd && o.t < (o.life || 16) * 0.7) { o._hd = 1; o.hold = HM.K.hold; n++; } } }
  let gT = -99; function ghost() { if (G.t - gT < 8 || !G.VX || !G.VX.ghost) return; gT = G.t; try { G.VX.ghost(10); } catch (x) {} }
  /* ---------- C：舊式事件表的招，刀光提早放出 ---------- */
  function pre(a) { if (!HM.on || !okAct(a) || a.beh || a.mvx || ranged() || !a.ev || !a.ev.length || (G.KTOWN && G.KTOWN(a))) return;   /* r3.738.0：打刀交接元件接管的動作不放動作圖附帶的白色斬擊圖 */ const nt = H.t + 1;
    for (let i = a.ei; i < a.ev.length; i++) { const ev = a.ev[i]; if (nt >= ev.at || ev.shape === 'projectile' || ev.shape === 'buff') continue; const prv = i ? a.ev[i - 1].at : 0, ld = Math.max(0, Math.min(HM.K.lead, ev.at - prv - 1)); if (nt < ev.at - ld) break;
      if (a._pf && a._pf.has(ev)) continue; (a._pf || (a._pf = new Set())).add(ev);
      const s = S(H.y), area = (a.md && a.md.area) || 1, bp = G.WPN.bladePt && G.WPN.bladePt(), fxS = s * (a.kind === 'atk' ? 1.6 : 1.9) * Math.sqrt(area);
      const x = bp ? bp[0] : H.x + H.face * HH() * 0.45 * s, y = bp ? bp[1] : H.y - HH() * 0.52 * s, sf = G.spawnFx(a.efx || ev.effect, a.efx ? 0 : a.tier, x, y, H.face, fxS); if (bp && sf) { sf.act = a; sf.fol = 1; }
      HM.onSwing(a, ev.at - nt, 'slash'); } }
  (function hkS() { if (!G.heroStep) return G.WAIT(hkS, 50); const hs0 = G.heroStep; G.heroStep = function () { if (!(H._stn > 0) && !(G.LEON && G.LEON.CUR)) try { pre(H.act); } catch (x) {} return hs0.apply(this, arguments); }; })();
  /* 招式行為（SKB）的命中也算 */
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      if (HM.on && e && !(opt && opt.party) && H.act && H.act.beh && e.hp < h0) HM.onHit(H.act, big); return r; }; })();
  /* ---------- B：身體動作 ---------- */
  function pose() { const a = H.act, K = HM.K; if (!a || !okAct(a)) return null; const wk = HM.WK[wid()] || 1, f = H.face, k = HH() * S(H.y); let ox = 0, rot = 0, sx = 1, sy = 1;
    const sw = HM.sw; if (sw && sw.a === a) { const dt = G.t - sw.t;
      if (sw.kind === 'shoot') { if (dt >= 0 && dt < 16) { const env = Math.exp(-dt / K.tau); ox -= f * k * K.recoil * env; rot -= f * 0.03 * env; } }
      else if (dt >= 0 && dt < 26) { const m = wk * (sw.kind === 'thrust' ? K.thrust : 1) * (a.kind === 'atk' ? 1 : 1.15);
        if (dt <= sw.hf) { const q = Math.sin((dt + 1) / (sw.hf + 1) * Math.PI / 2); ox += f * k * K.lunge * m * q; rot += f * 0.045 * m * q; sx *= 1 + K.st * m * q; sy *= 1 - K.st * 0.6 * m * q; }
        else { const u = dt - sw.hf, env = Math.exp(-u / K.tau), osc = Math.cos(u * 0.5); ox += f * k * K.lunge * m * env * osc; rot += f * 0.045 * m * env * osc; const q = env * Math.max(0, osc); sx *= 1 + K.st * m * q; sy *= 1 - K.st * 0.6 * m * q; } } }
    const h = HM.h; if (h) { const dt = G.t - h.t; if (dt >= 0 && dt < 18) { const m = (h.big ? 1.6 : 1) * wk, env = Math.exp(-dt / 3), q = dt < 2 ? 1 : env; ox += f * k * K.hit * m * env * (ranged() ? -0.5 : 1); sx *= 1 - 0.05 * m * q; sy *= 1 + 0.04 * m * q; } }
    if (!ox && !rot && sx === 1 && sy === 1) return null; return [ox, rot, sx, sy]; }
  (function hkH() { if (!G.drawHero) return G.WAIT(hkH, 50); setTimeout(() => { const dh0 = G.drawHero; G.drawHero = function () { const p = HM.on ? pose() : null; if (!p) return dh0.apply(this, arguments);
      const ctx = G.ctx; ctx.save(); ctx.translate(H.x + p[0], H.y); if (p[1]) ctx.rotate(p[1]); ctx.scale(p[2], p[3]); ctx.translate(-H.x, -H.y); try { return dh0.apply(this, arguments); } finally { ctx.restore(); } }; }, 400); })();
}));

/* ■ 208_dmgnum
 * 說明    : 傷害數字的登記與其他文字。
 *           1. 打中敵人時登記給 209（G.INK.add），多段招式打完把總和交給 209（G.INK.total）；會心、一閃、合計的樣子都在 209。
 *           2. 受傷（主角、夥伴）：紅字先抖一下再往下沉，跟打敵人的數字方向相反。
 *           3. 文字（獲得、掉落、狀態）照舊往上飄；墨字圖還沒載好時，傷害先用這裡的一般字。
 *           ・抖動：6 組型態隨機抽（左右、上下、斜向、雙拍、繞圈、亂數），一律由大到小衰減，最大約 2～3 像素。
 *           ・夥伴被打：跟敵人一樣有後仰、推開、壓扁再回正的受擊反應（206 同一套彈簧，幅度較小）。
 * 依賴    : 03_actors（drawFx 呼叫 DNUM.draw、damageOni 推 NUMS、hurtHero）、49_party（hurt／draw）、206_hitreact（彈簧參數 HREACT.K）
 */
G.MOD(1930, '208_dmgnum', (function () {
  'use strict';
  const H = G.H, HH = G.FN.hh, S = G.FN.depth, rnd = G.FN.rnd;
  const K = { nS: 14, nA: 0.72, jitHurt: 2.2, sinkV: 0.55 };
  const DN = G.DNUM = { K, on: true };
  /* ---------- 抖動：6 組型態，由大到小 ---------- */
  const JIT = [
    (t, w) => [Math.sin(t * 2.4) * w, 0],
    (t, w) => [0, Math.sin(t * 2.6) * w * 0.8],
    (t, w) => [Math.sin(t * 2.2) * w * 0.75, Math.sin(t * 2.2) * w * 0.55],
    (t, w) => [(t < 3 ? 1 : t < 6 ? -0.6 : t < 9 ? 0.35 : 0) * w, 0],
    (t, w) => [Math.cos(t * 1.9) * w * 0.7, Math.sin(t * 1.9) * w * 0.7],
    (t, w, n) => { const s = Math.sin(t * 12.9898 + n.sd * 78.233) * 43758.5453; return [((s - Math.floor(s)) - 0.5) * 2 * w, ((s * 7.31 - Math.floor(s * 7.31)) - 0.5) * 1.4 * w]; } ];
  const jitter = (n, t, amp, len) => { if (t >= len) return [0, 0]; if (n._jp === undefined) { n._jp = Math.floor(Math.random() * JIT.length); n.sd = Math.random(); } const w = amp * Math.pow(1 - t / len, 1.6); return JIT[n._jp](t, w, n); };
  /* ---------- 登記：打中敵人、多段招式合計 ---------- */
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || G.AOE) return d0.apply(this, arguments); const h0 = e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments); if (!(e.hp < h0)) return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null;
      const al = (opt && (opt.party || opt.rune)) || G._bleedTick ? 1 : 0, dead = e.st === 'dead' || e.hp <= 0;
      if (nn && !nn.hurt && !nn.gold && !nn.col && typeof nn.v === 'number') { G.INK.add(e, nn, al, dead); }
      /* 多段招式合計（主角的技能、奧義） */
      const a = H.act; if (a && !(opt && opt.party) && (a.kind === 'skill' || a.kind === 'ult')) { const s = a._sum || (a._sum = { d: 0, n: 0, x: 0, y: 0 }); s.d += Math.max(0, h0 - Math.max(0, e.hp)); s.n++; if (dead && nn && nn.crit) s.kc = 1; s.x = e.x; s.y = e.y; DN.sa = a; }
      return r; }; })();
  function sumOut(a) { const s = a && a._sum; if (!s || s.n < 2 || s.d <= 0) return; a._sum = null; G.INK.total(s); }
  (function hkS() { if (!G.heroStep) return G.WAIT(hkS, 50); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); if (DN.sa && H.act !== DN.sa) { sumOut(DN.sa); DN.sa = null; } return r; }; })();
  /* ---------- 畫 ---------- */
  function stroke(ctx, s, w, col) { ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.strokeText(s, 0, 0); }
  DN.draw = function (Z) { if (!DN.on) return false; const ctx = G.ctx;
    for (const n of G.NUMS) { if (n._mg) continue; const num = typeof n.v === 'number', pt = n.pop != null ? G.t - n.pop : n.t; let a, s, ox = 0, oy = 0, by = 0;
      if (n.hurt) { a = Math.min(1, (50 - n.t) / 16); s = pt < 4 ? 1.35 - 0.35 * (pt / 4) : 1; by = n.t * (0.6 + K.sinkV); [ox, oy] = jitter(n, pt, K.jitHurt, 12); }
      else { a = (1 - n.t / 50) * (n.col || n.gold || n.txt || !num ? 1 : K.nA); s = 1 + 0.3 * Math.max(0, 1 - pt / 8); }
      const nv = num ? G.fmtN(n.v) : n.v, sz = n.hurt ? 17 : n.gold ? 13 : num && !n.col ? K.nS : 16;
      ctx.save(); ctx.translate(n.x + ox, n.y + by + oy); ctx.scale(s / Z, s / Z); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.textAlign = 'center'; ctx.font = `900 ${sz}px ${G.FONT_S}`; stroke(ctx, nv, n.hurt ? 4 : 3.5, n.hurt ? 'rgba(40,6,4,.9)' : 'rgba(20,10,8,.85)');
      ctx.fillStyle = n.col || (n.gold ? '#f3d36a' : n.hurt ? '#ff6a55' : '#fff4e0'); ctx.fillText(nv, 0, 0); ctx.restore(); }
    return true; };
  /* ---------- 夥伴被打：受擊反應（跟 206 同一套彈簧） ---------- */
  (function hkP() { const PY = G.PARTY; if (!PY || !PY.hurt || !PY.draw) return G.WAIT(hkP, 100);
    const h0 = PY.hurt; PY.hurt = function (P, atk, srcX) { const hp = P && P.hp, r = h0.apply(this, arguments); if (P && P.hp < hp) { const d = Math.sign(P.x - (srcX === undefined ? P.x - 1 : srcX)) || 1, R = P._hr; P._hr = { t0: G.t, p: Math.min(1.8, (R && G.t - R.t0 < 8 ? R.p * 0.6 : 0) + 0.8), d, v: rnd(0.8, 1.2) }; } return r; };
    const dr = PY.draw; PY.draw = function (P) { const r0 = P && P._hr; if (!r0 || P.st === 'down') return dr.apply(this, arguments); const HK = (G.HREACT && G.HREACT.K) || { lean: 0.13, push: 0.07, sq: 0.07, tau: 9, w: 0.42 };
      const t = G.t - r0.t0; if (t > HK.tau * 5) { P._hr = null; return dr.apply(this, arguments); } const env = Math.exp(-t / HK.tau), osc = Math.cos(t * HK.w), p = r0.p * r0.v, k = HH() * S(P.y);
      const a = r0.d * HK.lean * p * env * osc, ox = r0.d * HK.push * p * k * env * Math.max(0, osc), q = t < 3 ? t / 3 : Math.exp(-(t - 3) / 4), sx = 1 - HK.sq * p * q * 0.7, sy = 1 + HK.sq * p * q * 0.5;
      const ctx = G.ctx; ctx.save(); ctx.translate(P.x + ox, P.y); ctx.rotate(a); ctx.scale(sx, sy); ctx.translate(-P.x, -P.y); try { return dr.apply(this, arguments); } finally { ctx.restore(); } }; })();
}));

/* ■ 209_inkfx
 * 說明    : 傷害數字「墨斬」與連擊。數字用手寫墨字圖（a/ui/ink_digits.webp），萬／億、會心、一閃、筆刷、墨爆用 a/ui/ink_fx.webp、ink_issen.webp。
 *           1. 一般：粗墨字砸下、站定後縮小；同一隻敵人 26 格內的傷害滾進同一個數字，每下再彈一次、越打越大。
 *           2. 會心：朱紅大字從 2.3 倍砸下，背後爆墨約 0.2 秒就散；「會心」印同時只出現一個。
 *           3. 一閃（普攻會心擊殺）：濃墨橫掃、白字砸下、斜斬劈開，約半秒結束；畫面反白一閃。
 *           4. 合計（多段招式打完）：各隻身上的數字吸過來，合成金色大字砸下、滾到定位再震一下；有會心擊殺時劈開。
 *           5. 位置：在敵人頭頂、血條上方；同時最多 4 個，最痛的最大，其餘縮小；避開左上血條、右上任務列、右下按鍵。
 *           6. 夥伴、合戰兵、大筒、流血＝小字，同時最多 5 個。
 *           7. 連擊：3 連起顯示在夥伴列下方；10／30／50／100／500 升段時大字砸一次，平常縮小；底線＝剩餘時間。
 *           ・畫的時機：場景畫完、介面之前（IK.late），所以不會被血條、刀光、霧蓋住。
 *           ・介面：G.INK.add（登記）、total（合計）、side（秘傳演出右側累計）、flash（反白）、expBonus（連擊經驗加成）、combo。
 *           ・受傷（主角、夥伴）、文字類維持 208。每個字合成一張小圖快取，載好素材後先做好，第一次出現不會卡。
 * 依賴    : 208_dmgnum（登記傷害、招式合計；受傷與文字的畫法）、03_actors（drawFx 呼叫）、04_ui（G.UI.draw）、49_party（PY.hud）
 */
G.MOD(1940, '209_inkfx', (function () {
  'use strict';
  const DN = G.DNUM; if (!DN) return;
  const H = G.H, cl = G.FN.clamp;
  const IK = G.INK = { on: true, keepT: 110, combo: { n: 0, t: -999, pop: -99, hi: 0, last: 0 } };
  let ATL = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return G.WAIT(ld, 100); G.ASSET.img('ink_digits', 'a/ui/ink_digits.webp').then(im => { ATL = im; }).catch(() => {}); })();
  /* r3.326.0：水墨素材圖集（GPT 交件 9 組：爆散、橫刷、彎弧、淡墨煙、墨點／碎墨、刀光、碎片、毛筆字、細筆數字、朱印框） */
  const FR = G.DATA['209_inkfx'].FR;
  let FXA = null; (function ld2() { if (!G.ASSET || !G.ASSET.img) return G.WAIT(ld2, 100); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  /* 畫一個素材：中心 (x,y)、寬 w（高照比例）、旋轉、染色、透明度；clipQ＝由左往右畫出的比例（筆刷刷出來） */
  /* r3.350.0：染色改成只染用到的那一塊（原本每種顏色整張 2048×414 複製一份，十幾種顏色吃掉 30MB 以上貼圖記憶體） */
  const TCR = new Map(); function tcrop(k, r, col) { const key = k + col; let c = TCR.get(key); if (c) return c; if (!FXA) return null; c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(FXA, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, r[2], r[3]); TCR.set(key, c); return c; }
  function spr(ctx, k, x, y, w, o) { const r = FR[k]; if (!r || !FXA) return false; o = o || {}; const T = o.col ? tcrop(k, r, o.col) : null, h = w * r[3] / r[2], q = o.q === undefined ? 1 : cl(o.q, 0, 1); if (q <= 0) return true;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(-1, 1); ctx.globalAlpha *= cl(o.a === undefined ? 1 : o.a, 0, 1);
    if (T) ctx.drawImage(T, 0, 0, r[2] * q, r[3], -w / 2, -h / 2, w * q, h); else ctx.drawImage(FXA, r[0], r[1], r[2] * q, r[3], -w / 2, -h / 2, w * q, h); ctx.restore(); return true; }
  /* r3.329.0 刀光：只有一刀——兩端尖的弧形光刃，外圈金暈、芯白（沒有直角、沒有旁邊的細線）。
     在已經轉好角度的座標上沿 x 軸畫；head／tail＝刀尖、刀尾在全長的位置（0～1），兩個一起往前跑就是一刀掃過去 */
  function blade(ctx, L, th, head, tail, a) { if (a <= 0.01 || head - tail < 0.02) return; const x0 = -L / 2 + L * tail, x1 = -L / 2 + L * head, w = x1 - x0, m = x0 + w * 0.62, bow = w * 0.03;
    const lens = t => { ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(m, -t - bow, x1, 0); ctx.quadraticCurveTo(m, t * 0.4 - bow * 0.6, x0, 0); ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.globalAlpha *= cl(a, 0, 1); ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = th * 4; ctx.fillStyle = 'rgba(255,206,120,.45)'; lens(th * 1.9); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = th * 1.4; ctx.fillStyle = '#fffdf7'; lens(th); ctx.restore(); }
  /* 沿刀路把東西切成兩半畫：P(sg) 回傳 [x, y, 轉角]（刀路座標，已含方向），sg＝-1 上半、+1 下半；seam＝切口亮邊強度 */
  function cut2(ctx, ang, P, draw, seam, seamL) { for (const sg of [-1, 1]) { const [s1, s2, rot] = P(sg); ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.rect(-900, sg < 0 ? -900 : 0, 1800, 900); ctx.clip(); ctx.translate(s1, s2); ctx.rotate(rot); ctx.rotate(-ang); draw();
      if (seam > 0.01) { ctx.rotate(ang); blade(ctx, seamL, 1.4, 1, 0, seam); } ctx.restore(); } }
  let ISS = null; (function ld3() { if (!G.ASSET || !G.ASSET.img) return G.WAIT(ld3, 100); G.ASSET.img('ink_issen', 'a/ui/ink_issen.webp').then(im => { ISS = im; }).catch(() => {}); })();
  const IT = {}; const issT = col => { if (!ISS) return null; if (IT[col]) return IT[col]; const c = document.createElement('canvas'); c.width = ISS.width; c.height = ISS.height; const g = c.getContext('2d'); g.drawImage(ISS, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (IT[col] = c); };
  /* 毛筆字落款（可加朱印框） */
  function stampK(ctx, k, x, y, w, col, a, rot, seal) { if (!FXA) return; if (seal) spr(ctx, 'seal', x, y, w * 1.05, { col: '#b8231c', a: a * 0.95, rot }); if (col === '#f4efe4') spr(ctx, k, x + 1.2, y + 1.2, w, { a: a * 0.7, rot }); spr(ctx, k, x, y, w * (seal ? 0.78 : 1), { col, a, rot }); }
  /* ---------- 數字「墨斬」（r3.832.0）：砸得重、收得快；同一隻敵人只有一個數字 ---------- */
  const GD = { 0: [12, 11, 94, 103], 1: [158, 6, 62, 115], 2: [280, 8, 104, 110], 3: [411, 6, 88, 115], 4: [537, 5, 101, 120], 5: [669, 8, 110, 120], 6: [802, 0, 89, 119], 7: [936, 6, 93, 128], 8: [1068, 7, 89, 116], 9: [1202, 6, 87, 128] };   /* 只取筆畫，不含格線 */
  const STY = G.DATA['209_inkfx'].STY;
  const GH0 = 118, PD = 24, GC = {};
  function glyph(st, ch) { const key = st + ch; if (GC[key]) return GC[key]; const S = STY[st], d = GD[ch], K = ch === '萬' ? 'k_man' : ch === '億' ? 'k_oku' : null; if ((d && !ATL) || (K && !FXA)) return null;
    let w, h, y; const m = document.createElement('canvas'), g = m.getContext('2d');
    if (d) { h = d[3]; w = d[2]; y = (GH0 - h) / 2; } else if (K) { const r = FR[K]; h = GH0 * 0.74; w = r[2] * h / r[3]; y = GH0 - h; } else { h = 30; w = ch === '.' ? 26 : 60; y = GH0 - 30; }
    m.width = Math.ceil(w + PD * 2); m.height = Math.ceil(GH0 + PD * 2 + 10); if (d) g.drawImage(ATL, d[0], d[1], d[2], d[3], PD, PD + y, w, h); else if (K) { const r = FR[K]; g.drawImage(FXA, r[0], r[1], r[2], r[3], PD, PD + y, w, h); } else if (ch === '.') { g.beginPath(); g.arc(PD + 12, PD + GH0 - 12, 11, 0, 6.283); g.fill(); } else { g.font = `900 100px ${G.FONT_S}`; g.fillText(ch, PD, PD + GH0 - 8); }
    const tint = c => { const q = document.createElement('canvas'); q.width = m.width; q.height = m.height; const e = q.getContext('2d'); e.drawImage(m, 0, 0); e.globalCompositeOperation = 'source-in'; if (typeof c === 'string') e.fillStyle = c; else { const G2 = e.createLinearGradient(0, PD, 0, PD + GH0); c.forEach((v, i) => G2.addColorStop(i / (c.length - 1), v)); e.fillStyle = G2; } e.fillRect(0, 0, q.width, q.height); return q; };
    const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const e = c.getContext('2d'), ring = (im, r) => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; e.drawImage(im, Math.cos(a) * r, Math.sin(a) * r); } };
    if (S.sh) { e.save(); e.shadowColor = S.sh; e.shadowBlur = 12; e.shadowOffsetY = st === 'gold' ? 0 : 4; ring(tint(S.out || S.rim), S.rw); e.restore(); } if (S.out) ring(tint(S.out), S.rw + S.ow); ring(tint(S.rim), S.rw); e.drawImage(tint(S.f), 0, 0);
    return (GC[key] = { c, w }); }
  const slam = (t, s0) => t < 3 ? s0 + (0.88 - s0) * Math.pow(t / 3, 0.7) : t < 6 ? 0.88 + 0.12 * (t - 3) / 3 : 1;
  const wOf = (s, st, h) => { let w = 0; for (const ch of s) { const q = glyph(st, ch); w += (q ? q.w : 60) * 0.9; } return w * h / GH0; };
  /* 以 (0,0) 為中心寫一串數字；t＝落下後第幾格（每個字晚 stg 格落下）、s0＝起始倍數 */
  function ndraw(ctx, s, st, h, o) { const k = h / GH0; let x = -wOf(s, st, h) / 2, i = 0; const t = o.t === undefined ? 99 : o.t, stg = o.stg || 0; for (const ch of s) { const q = glyph(st, ch); if (!q) { i++; continue; } const lt = t - i * stg, aw = q.w * 0.9 * k; if (lt >= 0) { const z = slam(lt, o.s0 || 1.6), b = ((i * 7 + (o.sd || 0) * 10 | 0) % 3 - 1) * 0.03 * h, w = q.c.width * k * z, hh = q.c.height * k * z; ctx.globalAlpha = cl((o.a === undefined ? 1 : o.a) * (lt < 1 ? 0.6 : 1), 0, 1); ctx.drawImage(q.c, x + aw / 2 - w / 2, b - (PD + GH0 / 2) * k * z, w, hh); } x += aw; i++; } }
  const lab = v => String(G.fmtN(v)).replace(/,/g, '');
  /* 進場登記（208 分類時呼叫）：同一隻敵人 26 格內的傷害滾進同一個數字 */
  let isT0 = -99, burstL = [];
  const burstOK = () => { burstL = burstL.filter(t => G.t - t < 12); if (burstL.length >= 2) return false; burstL.push(G.t); return true; };
  IK.add = function (e, n, al, dead) { const D = e._dn || (e._dn = {}), key = al ? 'a' : 'm', L = D[key], inSk = H.act && (H.act.kind === 'skill' || H.act.kind === 'ult');
    if (L && !L._off && G.NUMS.includes(L) && G.t - L.th < 26 && !L._sk && !L._is) { n._mg = 1; L.v += n.v; L.k++; L.th = G.t; L.t = 0; if (n.crit && !al) { if (!L.crit) L.tb = G.t; L.crit = true; if (G.t - (L.bt || -99) > 16 && burstOK()) L.bt = G.t; } if (dead) L.kl = G.t; if (dead && L.crit && !al && !inSk && G.t - isT0 > 30) { isT0 = G.t; L._is = G.t; IK.flash(); } return L; }
    Object.assign(n, { k: 1, tb: G.t, th: G.t, e, al, dv: 0, sd: Math.random(), hy: n.y - e.y }); if (al) n.crit = false; D[key] = n; if (dead) n.kl = G.t; if (n.crit) { if (burstOK()) n.bt = G.t; if (dead && !inSk && G.t - isT0 > 30) { isT0 = G.t; n._is = G.t; IK.flash(); } } return n; };
  /* 招式打完：各隻身上的數字吸過來，合成一個金字 */
  IK.total = function (s) { const x = (s.x + H.x) / 2, y = Math.min(s.y, H.y) - G.HERO_H * G.SC.depth(s.y) * 1.75, T = { x, y, v: Math.round(s.d), t: 0, _sm: s.n, tb: G.t, th: G.t, sd: Math.random(), iss: s.kc ? 1 : 0 }; let c = 0; IK.totT = G.t;
    for (const n of G.NUMS) { if (n._mg) continue; if (n._sm) { n._off = G.t; continue; } if (!n.e || n.al || n._sk || n._is || Math.abs(n.x - x) > 480) continue; n._sk = { t: G.t + Math.min(5, c++), to: T }; } T.tb += c ? 5 : 0; G.NUMS.push(T); if (T.iss) isT0 = G.t; return T; };
  const hold = (n, q) => { const u = cl((q - 6) / 7, 0, 1), e = u * u * (3 - 2 * u); return 1 - (n.crit ? 0.34 : 0.24) * e; };
  const big = n => 1 + Math.min(0.36, ((n.k || 1) - 1) * 0.04);
  function one(ctx, n, iz, px, py) { const t = G.t - n.tb, q = G.t - n.th, crit = n.crit && !n.al, d = n.v - (n.dv || 0); n.dv = Math.abs(d) < 1 || !n.dv ? (n.k > 1 && n.dv ? n.dv + d * 0.45 : n.v) : n.dv + d * 0.45; if (Math.abs(n.v - n.dv) < Math.max(1, n.v * 0.01)) n.dv = n.v; const s = lab(Math.round(n.dv));
    let a = 1, sc = 1, x = px, y = py; if (n._sk) { const u = (G.t - n._sk.t) / 7; if (u >= 1) { n.t = 99; return; } if (u > 0) { const e = u * u; x += (n._sk.to.x - x) * e; y += (n._sk.to.y - y) * e; sc = 1 - 0.5 * e; a = 1 - 0.5 * e; } }
    ctx.save(); ctx.translate(x, y); ctx.scale(iz, iz);
    if (n.al) { const o = q > 16 ? (q - 16) / 8 : 0; if (o >= 1) { n.t = 99; ctx.restore(); return; } ndraw(ctx, s, 'ally', 15, { t, s0: 1.3, a: 0.8 * (1 - o) }); ctx.restore(); return; }
    if (n._is) { issen(ctx, n, s); ctx.restore(); return; }
    const life = crit ? 22 : 18, o = !n._sk && q > life ? (q - life) / 7 : 0; if (o >= 1) { n.t = 99; ctx.restore(); return; } const st = crit ? 'crit' : 'ink', h = (crit ? 44 : 30) * big(n) * (n.r2 || 1) * (n.kl ? 1.1 : 1) * hold(n, q), pch = n.k > 1 && q < 9 ? 1 + 0.3 * Math.exp(-q / 2.2) : 1, jx = q < 6 ? Math.sin(q * 2.9 + n.sd * 9) * 2.4 * (1 - q / 6) : 0;
    ctx.translate(jx, -o * 12); ctx.rotate(-0.07); const w = wOf(s, st, h);
    if (crit && n.bt !== undefined && G.t - n.bt < 11) { const b = G.t - n.bt, e = 1 - Math.pow(1 - Math.min(1, b / 4), 3); spr(ctx, 'burst_' + 'abc'[(n.sd * 3) | 0], 0, 0, Math.max(w * 1.35, h * 2.4) * (0.55 + 0.5 * e), { a: a * (b < 4 ? 0.92 : 0.92 * (1 - (b - 4) / 7)), rot: n.sd * 0.6 - 0.3 }); }
    if (n.kl && G.t - n.kl < 14) { const b = G.t - n.kl; for (let i = 0; i < 7; i++) { const an = i * 0.9 + n.sd * 6, r = h * (0.5 + b * 0.13); spr(ctx, 'sh' + i % 6, Math.cos(an) * r * 1.6, Math.sin(an) * r + b * b * 0.09, 12 + i % 3 * 5, { a: a * (1 - b / 14), rot: an + b * 0.25, col: i % 3 ? '#140d0a' : '#c3231a' }); } }
    ctx.save(); ctx.scale(sc * pch, sc * pch); ndraw(ctx, s, st, h, { t, s0: crit ? 2.3 : 1.7, stg: crit ? 0.7 : 0, a: a * (1 - o), sd: n.sd }); ctx.restore();
    if (crit && !n._sk && n === IK._kp) { const e = slam(Math.max(0, t - 2), 2.2); if (t >= 2) { const K1 = kai(); if (K1) { const kw = 48 * e * Math.sqrt(hold(n, q)), kh = kw * K1.height / K1.width; ctx.save(); ctx.translate(-w * 0.5 - 8, -h * 0.6); ctx.rotate(-0.12); ctx.globalAlpha = 1 - o; ctx.drawImage(K1, -kw / 2, -kh / 2, kw, kh); ctx.restore(); } } }
    ctx.restore(); }
  let KAI = null; const kai = () => { if (KAI || !FXA) return KAI; const r = FR.k_kaishin, p = 10, k = 1; KAI = document.createElement('canvas'); KAI.width = r[2] * k + p * 2; KAI.height = r[3] * k + p * 2; const g = KAI.getContext('2d'), A1 = tcrop('k_kaishin', r, '#fff4e0'), B1 = tcrop('k_kaishin', r, '#b5160f'); for (let i = 0; i < 16; i++) g.drawImage(A1, p + Math.cos(i / 16 * 6.283) * 6, p + Math.sin(i / 16 * 6.283) * 6); g.drawImage(B1, p, p); return KAI; };
  /* 一閃：濃墨橫掃 → 白字砸下 → 斜斬劈開，30 格結束 */
  function issen(ctx, n, s) { const t = G.t - n._is, L = 31; if (t >= L) { n.t = 99; return; } const h = 64, w = wOf(s, 'iss', h), cutAt = 16, e = t < cutAt ? 0 : 1 - Math.exp(-(t - cutAt) / 5), a = t > 21 ? 1 - (t - 21) / 10 : 1;
    ctx.rotate(-0.09); const body = () => { spr(ctx, 'brush_a', w * 0.04, h * 0.05, w * 1.75, { q: Math.min(1, (t + 1) / 4), a: 0.94 * a }); ndraw(ctx, s, 'iss', h, { t: t - 1, s0: 2.7, stg: 0.6, a, sd: n.sd }); };
    if (t < cutAt) body(); else cut2(ctx, -0.42, sg => [sg * 8 * e, sg * (3 + 8 * e + (t - cutAt) * 0.5), sg * 0.045 * e], body, Math.max(0, 1 - (t - cutAt) / 8) * a, w * 1.1);
    if (t >= cutAt - 2 && t < cutAt + 6) { const u = t - cutAt + 2; ctx.save(); ctx.rotate(-0.42); blade(ctx, w * 1.7, 5, Math.min(1, u / 2.5), Math.max(0, (u - 2) / 6), 1); ctx.restore(); }
    if (t >= 3) stampI(ctx, -w * 0.5 - 12, -h * 0.78, 92 * slam(t - 3, 2.4), a); }
  let ISK = null; function stampI(ctx, x, y, w, a) { if (!ISK) { const A1 = issT('#fff6e4'), B1 = issT('#b5160f'); if (!A1) return; const p = Math.round(ISS.width * 0.05), q = ISS.width * 0.026; ISK = document.createElement('canvas'); ISK.width = ISS.width + p * 2; ISK.height = ISS.height + p * 2; const g = ISK.getContext('2d'); for (let i = 0; i < 16; i++) g.drawImage(A1, p + Math.cos(i / 16 * 6.283) * q, p + Math.sin(i / 16 * 6.283) * q); g.drawImage(B1, p, p); }
    w *= 1.1; const h = w * ISK.height / ISK.width; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.08); ctx.globalAlpha = cl(a, 0, 1); ctx.drawImage(ISK, -w / 2, -h / 2, w, h); ctx.restore(); }
  /* 合計：墨筆由左掃出 → 金字一個個砸下、數字滾到定位 → 震一下；有一閃擊殺時最後斜斬劈開 */
  function total(ctx, n, iz, px, py) { const t = G.t - n.tb, L = n._off ? Math.min(46, n._off - n.tb + 7) : 46; if (t >= L) { n.t = 99; return; } if (t < 0) return; const u = Math.min(1, t / 9), v = Math.round(n.v * (0.3 + 0.7 * (1 - Math.pow(1 - u, 2)))), s = lab(t >= 9 ? n.v : v), h = 58 + Math.min(20, n._sm * 1.3), w = wOf(lab(n.v), 'gold', h), a = t > L - 9 ? (L - t) / 9 : 1;
    if (t >= 9 && !n._hit) { n._hit = 1; G.SC.shake = Math.max(G.SC.shake || 0, 5); if (n.iss) IK.flash(); } const p = t >= 9 ? 1 + 0.34 * Math.exp(-(t - 9) / 2.4) : 1, jx = t >= 9 && t < 17 ? Math.sin(t * 2.7) * 3 * (1 - (t - 9) / 8) : 0;
    ctx.save(); ctx.translate(px, py); ctx.scale(iz, iz); ctx.rotate(-0.08); ctx.translate(jx, 0); const body = () => { spr(ctx, 'brush_b', w * 0.05, h * 0.16, w * 1.62, { q: Math.min(1, (t + 1) / 5), a: 0.92 * a, rot: 0.1 }); ctx.save(); ctx.scale(p, p); ndraw(ctx, s, 'gold', h, { t, s0: 2.6, stg: 0.8, a, sd: n.sd }); ctx.restore(); };
    if (n.iss && t >= 24) { const e = 1 - Math.exp(-(t - 24) / 6); cut2(ctx, -0.36, sg => [sg * 8 * e, sg * (3 + 8 * e + (t - 24) * 0.5), sg * 0.04 * e], body, Math.max(0, 1 - (t - 24) / 9) * a, w * 1.1); if (t < 31) { ctx.save(); ctx.rotate(-0.36); blade(ctx, w * 1.6, 5, Math.min(1, (t - 23) / 2.5), Math.max(0, (t - 25) / 6), 1); ctx.restore(); } } else body();
    if (t >= 9 && t < 21) { const b = t - 9; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + n.sd, r = h * (0.7 + b * 0.11); spr(ctx, (i % 3 ? 'p0' : 'p1') + i % 4, Math.cos(an) * r * 2, Math.sin(an) * r * 0.9, 10 + i % 4 * 4, { a: a * (1 - b / 12), rot: an + 1.57, col: i % 2 ? '#1a0f0a' : '#ffbf45' }); } }
    if (t >= 6) { const z = slam(t - 6, 2.2); if (n.iss) stampI(ctx, -w * 0.5 - 20, -h * 0.72, 96 * z, a); else stampK(ctx, 'k_go', -w * 0.5 - 20, -h * 0.36, 38 * z, '#fff4e0', a, -0.1, 1); }
    ctx.restore(); }
  /* 會心擊殺：畫面瞬間反白（0～2 格） */
  let flashT = -99; IK.flash = () => { if (G.t - flashT > 30) flashT = G.t; };
  /* ---------- 接管 208 的畫法：傷害數字在這裡畫，受傷、文字類交回 208 ---------- */
  /* 畫的時機：場景畫完、介面之前。血條和刀光畫在上層畫布，數字要在它們上面 → 先記住鏡頭，交給 G.UI.draw 開頭畫（IK.late） */
  const d0 = DN.draw; let PEND = null; DN.draw = function (Z) { if (!IK.on || !ATL) return d0.call(this, Z); PEND = { Z, m: G.ctx.getTransform(), t: G.t }; return true; };
  IK.late = function () { const P0 = PEND; PEND = null; if (!P0 || G.t - P0.t > 2) return; const ctx = G.ctx; ctx.save(); ctx.setTransform(P0.m); try { paint(P0.Z); } finally { ctx.restore(); } };
  function paint(Z) { const ctx = G.ctx, keep = [], L = [], AL = [], T = []; for (const n of G.NUMS) { if (n._mg) { n.t = 99; continue; } if (n.hurt || n.gold || n.col || typeof n.v !== 'number' || n.txt) { keep.push(n); continue; } if (n.tb === undefined) Object.assign(n, { k: 1, tb: G.t, th: G.t, sd: Math.random(), al: n._al }); if (n.t < 90) n.t = 0; (n._sm ? T : n.al ? AL : L).push(n); }
    const iz = 1 / Z, m = ctx.getTransform(), D = G.DPR || 2, sy = y => (m.d * y + m.f) / D, sx = x => (m.a * x + m.e) / D, HX = 0.355 * G.LW + (G.SAFE.l || 0), HR = 0.625 * G.LW - (G.SAFE.r || 0), low = (y, h, x, w) => { const hp = h * m.d / D, tp = (G.SAFE.t || 0) + (x !== undefined && (sx(x - w / 2) < HX || sx(x + w / 2) > HR) ? 80 : 40) + hp / 2, s = sy(y); return s < tp ? y + (tp - s) * D / m.d : y; }, inx = (x, l, r) => { const s = sx(x), q = cl(s, l, r); return x + (q - s) * D / m.a; };
    /* 遠近鏡頭：數字要照敵人站的那一排放。V＝世界的點 → 這裡用的平面座標（gy＝腳底） */
    const P3 = G.SC.P3 && G.SC.P3.w > 0.002 ? G.SC.P3 : null, V = (x, y, gy) => { if (!P3) return [x, y]; const p = G.SC.toScreen(x, y, gy); return [(p.x * D - m.e) / m.a, (p.y * D - m.f) / m.d]; };
    if (P3) for (const n of T) { if (n._ox === undefined) { n._ox = n.x; n._oy = n.y; } [n.x, n.y] = V(n._ox, n._oy, n._oy + G.HERO_H * 1.6); }
    const topY = (e, n) => { if (e.boss || e.bb || !e.type) return e.y + n.hy; const s = G.SC.depth(e.y); return Math.min(e.y + n.hy, e.y - G.HERO_H * (e.ratio || 1) * (G.EDK ? G.EDK(e) : 1) * s - 7); };
    if (AL.length > 5) for (const n of AL.slice(0, AL.length - 5)) n.t = 99;
    /* 位置：跟著敵人；重疊時往上錯開（慢慢移過去，不跳） */
    L.sort((a, b) => (b._is ? 1 : 0) - (a._is ? 1 : 0) || b.v - a.v); IK._kp = L.filter(n => n.crit && !n._is).sort((a, b) => b.tb - a.tb)[0]; const P = [], BT = Object.values((G.UI && G.UI.B) || {}).filter(b => b && b.r && b.x != null), onBtn = (x, y, w, h) => { const X = sx(x), Y = sy(y), W = w * m.a / D / 2, HH = h * m.d / D / 2; return BT.some(b => Math.hypot(Math.max(0, Math.abs(b.x - X) - W), Math.max(0, Math.abs(b.y - Y) - HH)) < b.r); }; let rk = 0;
    for (const n of T) { const h = (58 + Math.min(20, n._sm * 1.3)) * iz, w = (wOf(lab(n.v), 'gold', h / iz) + 60) * iz; n.qx = inx(n.x, G.LW * 0.3, G.LW * 0.66); n.qy = low(n.y, h * 1.9, n.qx, 0); P.push({ x: n.qx - 20 * iz, y: n.qy, w, h: h * 1.15 }); }   /* 合計先佔位，新的數字避開 */
    for (const n of L) { const e = n.e, act = G.t - n.th < 5; n.rs = n._is ? 1 : rk === 0 ? 1.12 : L.length < 3 ? 0.86 : [0, 0.76, 0.64][rk] || 0.54; if (rk > 3 && !n._is && !n._sk) { rk++; n._hide = 1; n.px = n.py = undefined; continue; } rk++; n.r2 = n.r2 === undefined ? n.rs : n.r2 + (n.rs - n.r2) * 0.3;
      const st = n._is ? 'iss' : n.crit ? 'crit' : 'ink', h0 = n._is ? 64 : (n.crit ? 44 : 30) * big(n) * n.rs * hold(n, Math.max(0, G.t - n.th)), h = h0 * iz * 1.02, w = (wOf(lab(n.v), st, h0) + 10) * iz, ep = e ? V(e.x, topY(e, n), e.y) : [n.x, n.y], bx = inx(ep[0], w * m.a / D / 2 + 10 + (G.SAFE.l || 0), G.LW - w * m.a / D / 2 - 10 - (G.SAFE.r || 0)), ht = h * (n._is ? 1.9 : 1), by = low(ep[1] - h * 0.5, ht, bx, w);
      /* 找最近的空位：原位 → 上 → 左右上 → 下 */ let bst = null; for (const [dx, dy] of [[0, 0], [0, -1], [0.62, -0.6], [-0.62, -0.6], [0.95, 0], [-0.95, 0], [0.5, -1.4], [-0.5, -1.4], [0, 0.9], [0, -2], [1.05, 0.8], [-1.05, 0.8], [-1.6, -0.3]]) { const x = bx + dx * w, y = low(by + dy * h, ht, x, w); if (P.some(o => Math.abs(o.x - x) < (o.w + w) * 0.52 && Math.abs(o.y - y) < (o.h + h) * 0.46) || onBtn(x, y, w, h)) continue; bst = [x, y]; break; }
      if (!bst) { if (!act && !n._is) n.th = Math.min(n.th, G.t - 27); n._hide = 1; n.px = bx; n.py = by; continue; } n._hide = 0; P.push({ x: bst[0], y: bst[1], w, h }); n.px = n.px === undefined ? bst[0] : n.px + (bst[0] - n.px) * 0.45; n.py = n.py === undefined ? bst[1] : n.py + (bst[1] - n.py) * 0.45; n.x = n.px; n.y = n.py; }
    const safe = f => { try { f(); } catch (x) { if (!IK.err) { IK.err = String(x && x.stack || x); console.warn('ink', x); } } };
    for (const n of AL) safe(() => { const p = n.e ? V(n.e.x, n.e.y + n.hy, n.e.y) : [n.x, n.y]; one(ctx, n, iz, p[0] + 26 * iz, p[1] + 12 * iz); }); for (let i = L.length - 1; i >= 0; i--) { const n = L[i]; if (n._hide) { if (G.t - n.th > 26 || n._sk) n.t = 99; continue; } safe(() => one(ctx, n, iz, n.px, n.py)); }
    for (const n of T) { n.x = n.qx; n.y = n.qy; safe(() => total(ctx, n, iz, n.qx, n.qy)); }
    const all = G.NUMS; G.NUMS = keep; if (P3) for (const n of keep) { n._sx = n.x; n._sy = n.y; [n.x, n.y] = V(n.x, n.y, n.y + G.HERO_H * 0.9); } try { d0.call(DN, Z); } finally { G.NUMS = all; if (P3) for (const n of keep) { n.x = n._sx; n.y = n._sy; } } }
  /* ---------- 連擊 ---------- */
  const C = IK.combo;
  (function hk() { if (!G.damageOni) return G.WAIT(hk, 60); const dm = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, r = dm.apply(this, arguments);
      const p9 = G.TK && G.TK.KZ && G.TK.KZ.pos; if (e && e.hp < h0 && (p9 ? opt && opt.tkA && opt.tkA === p9.tks : !(opt && opt.party))) { /* 天下爭霸操作別的武將時：只算那位武將打的，電腦打的蒼真不算 */ if (G.t - C.t > IK.keepT) C.n = 0;   /* r3.320.0：歸零與顯示同一個門檻（原本 90／110 不一致） */ C.n++; C.t = G.t; C.pop = G.t; C.hi = Math.max(C.hi, C.n); if (C.n === 30 || C.n === 50 || C.n === 100) C.lv = G.t; }
      return r; }; })();
  const comboOn = () => C.n >= 3 && G.t - C.t <= IK.keepT;
  IK.expBonus = () => !comboOn() ? 0 : C.n >= 100 ? 0.3 : C.n >= 50 ? 0.2 : C.n >= 30 ? 0.1 : 0;   /* r3.567：連擊 30／50／100 起，擊殺經驗 +10／20／30%（133_bal10 套用） */
  /* 秘傳演出時右側的累計數字（162 呼叫）：n 段數、v 傷害、q 距上一下幾格、a 透明度 */
  IK.side = function (n, v, q, a) { if (!ATL || !FXA) return; const ctx = G.ctx, x = G.LW - 150 - (G.SAFE.r || 0), y = G.LH * 0.42, s = lab(Math.round(v)), h = 44, w = wOf(s, 'gold', h), p = 1 + 0.28 * Math.exp(-q / 2.4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.07); spr(ctx, 'brush_b', 4, 8, w * 1.6, { a: 0.9 * a, rot: 0.08 }); G.txt(n + ' 連擊', -w * 0.5, -h * 0.72, 12, '#ffe0a0', 'left', G.FONT_S, 900); ctx.scale(p, p); ndraw(ctx, s, 'gold', h, { a, sd: 0.3 }); ctx.restore(); };
  /* 先把會用到的字做好（每 60 毫秒一個），第一次出現不會卡 */
  (function warm() { if (!ATL || !FXA || !ISS) return G.WAIT(warm, 500); const Q = []; for (const st of ['ink', 'crit', 'ally', 'gold', 'iss']) for (const ch of '0123456789.萬') Q.push([st, ch]); (function go() { const q = Q.shift(); if (!q) { kai(); return; } glyph(q[0], q[1]); setTimeout(go, 60); })(); })();
  /* 連擊（r3.832.0）：升段（10／30／50／100／500）大字砸下一次，平常縮小；底線＝剩餘時間 */
  const TIERS = [{ n: 0, st: 'ink', lab: '#fbf3e0' }, { n: 10, st: 'ink', lab: '#e8843a' }, { n: 30, st: 'crit', lab: '#e0402e' }, { n: 50, st: 'gold', lab: '#ffc63a', kj: 1 }, { n: 100, st: 'gold', lab: '#ffd96a', kj: 1 }, { n: 500, st: 'iss', lab: '#fff3d6', kj: 1 }];
  const tierOf = n => { let i = 0; for (let k = 0; k < TIERS.length; k++) if (n >= TIERS[k].n) i = k; return i; };
  function drawCombo() { const ctx = G.ctx, on = comboOn(); if (!FXA || !ATL) return; if (on) { C.last = C.n; const ti = tierOf(C.n); if (ti !== C.ti) { if (ti > (C.ti || 0)) C.tiT = G.t; C.ti = ti; } } else if (!C.last) return;
    const n = C.last, ti = C.ti || 0, T = TIERS[ti], idle = G.t - C.t, pt = G.t - C.pop, tt = G.t - (C.tiT === undefined ? -999 : C.tiT), pn = G.PARTY && G.PARTY.list ? G.PARTY.list.length : 0, x = (G.SAFE.l || 0) + 24, y = G.LH * (pn ? 0.36 + pn * 0.105 : 0.42);
    let a = 1; if (!on) { const bt = idle - IK.keepT; if (bt < 0 || bt > 22 || C.n < 3) { C.last = 0; C.ti = 0; C.tiT = -999; return; } a = 1 - bt / 22; }
    const s = String(n), up = tt < 22 ? 1 + 0.75 * Math.pow(1 - tt / 22, 2) : 1, h = 40 * up, p = pt < 8 ? 1 + 0.26 * Math.exp(-pt / 2.2) : 1, w = wOf(s, T.st, h);
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
    if (tt < 16) { const e = 1 - Math.pow(1 - Math.min(1, tt / 5), 3); spr(ctx, 'burst_b', w * 0.5 + 10, 0, (w + 90) * (0.6 + 0.5 * e), { a: a * (tt < 6 ? 0.9 : 0.9 * (1 - (tt - 6) / 10)) }); }
    ctx.save(); ctx.translate(w / 2, 0); ctx.rotate(-0.08); ctx.scale(p, p); ndraw(ctx, s, T.st, h, { t: tt < 22 ? tt : 99, s0: 2, a, sd: 0.3 }); ctx.restore();
    spr(ctx, 'k_combo', w + 27, 10, 50, { col: '#0c0908', a: 0.75 * a, rot: -0.1 }); spr(ctx, 'k_combo', w + 26, 9, 50, { col: T.lab, a, rot: -0.1 });
    if (T.kj && tt < 34) { const z = slam(tt, 2.6), b = tt > 24 ? 1 - (tt - 24) / 10 : 1; spr(ctx, 'k_kiwami', w + 72, -16, 62 * z, { col: '#fff4e0', a: a * b, rot: 0.08 }); spr(ctx, 'k_kiwami', w + 71, -17, 58 * z, { col: '#c3231a', a: a * b, rot: 0.08 }); }
    const lf = on ? cl(1 - idle / IK.keepT, 0, 1) : 0; if (lf > 0) spr(ctx, 'brush_c', 58, 27, 124, { q: lf, a: 0.85 * a, col: ti >= 2 ? T.lab : '#fbf3e0' });
    const b = G.TK && G.TK.LIVE && G.TK.LIVE.on ? 0 : IK.expBonus(); if (b) G.txt('經驗 +' + Math.round(b * 100) + '%', 2, 40, 11.5, '#ffe9b0', 'left', G.FONT_S, 900); ctx.restore(); }
  (function hu() { if (!G.UI || !G.UI.draw) return G.WAIT(hu, 80);
    const ud = G.UI.draw; G.UI.draw = function () { try { IK.late(); } catch (x) { if (!IK.err) IK.err = String(x && x.stack || x); } const r = ud.apply(this, arguments); if (IK.on && G.mode === 'play') try { drawCombo(); if (G.t - flashT < 3) { const c = G.ctx; c.save(); c.globalAlpha = 0.28 * (1 - (G.t - flashT) / 3); c.fillStyle = '#fffaf0'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); } } catch (x) { } return r; }; })();
  /* 招式合計：Hit 字改由連擊顯示 */
  IK.noHit = true;
}));

/* ■ 214_juice
 * 說明    : 1. 每一下依等級（一般／重擊／會心／一閃）補足：命中停頓下限、鏡頭沿打擊方向頂一下（彈簧回正）、拉近（會心 3%、一閃 6%，再彈回）。
 *              同一格打到很多隻只算一次（取最高等級），一閃 0.5 秒內最多觸發一次。
 *           2. 地面：會心留一灘墨跡、一閃留一道斜斬墨痕，3 秒後淡掉（畫在角色底下）。
 *           3. 一閃：命中後 0.3 秒慢動作（遊戲以一半速度跑）。
 *           4. 清場：打倒這一波最後一隻妖怪時，慢動作 0.4 秒＋拉近 5%（頭目除外）。
 *           5. 頭目擊破：慢動作 0.5 秒（r3.337.0 拿掉畫面劈開）。
 *           6. 環境粒子（215_ambient）收到 JU.onHit 的位置，會被吹開。
 *           ・只改畫面，不改傷害、判定。設定在 G.JUICE.K，關掉：G.JUICE.on = false。
 * 依賴    : 02_scene（begin／zoom 讀 G.JUICE.ox／oy／zp）、09_main（step 讀 G.slowT）、03_actors（damageOni、drawLoot）、208_dmgnum（G.NUMS 的 crit／_kl 標記）
 */
G.MOD(1970, '214_juice', (function () {
  'use strict';
  const SC = G.SC, HH = G.FN.hh, S = G.FN.depth, cl = G.FN.clamp;
  const JU = G.JUICE = { on: true, ox: 0, oy: 0, zp: 0, vx: 0, vy: 0, zv: 0, zT: 0,
    K: { stop: [2, 4, 6, 10], kick: [1.6, 3.5, 5, 7], zoom: [0, 0, 0.03, 0.06], slowIssen: 18, slowClear: 24, clearZoom: 0.05 } };
  G.slowT = 0;
  /* ---------- 這一格的最高等級（同格多段只演一次） ---------- */
  let frameT = -1, best = -1, bestS = -1, bestDir = 1, bestE = null, issenT = -99;   /* bestS＝這一格不含追加傷害的最高等級：停格、慢動作只看它 */
  function hitLv(big, crit, kill) { return crit && kill ? 3 : crit ? 2 : big ? 1 : 0; }
  function apply() { if (best < 0) return; const K = JU.K, lv = best, ls = bestS; best = bestS = -1; const D = G.SAVE && G.SAVE.data; if (D && D.juice === 0) return;   /* 設定頁「打擊演出」關 */
    if (ls >= 0) G.hitstop = Math.max(G.hitstop || 0, K.stop[ls]);
    JU.vx += bestDir * K.kick[lv] * 1.4; JU.vy += (lv >= 2 ? 1 : 0.4) * K.kick[lv] * 0.35;
    if (K.zoom[lv]) { JU.zT = Math.max(JU.zT, K.zoom[lv]); }
    if (ls === 3) G.slowT = Math.max(G.slowT, K.slowIssen);
    if (bestE && lv >= 2) decal(bestE, lv, bestDir);
    if (G.AMB && G.AMB.push && bestE) { const p = SC.toScreen(bestE.x, bestE.y - HH() * S(bestE.y) * 0.4, bestE.y); G.AMB.push(p.x, p.y, [0.6, 1, 1.5, 2.4][lv]); } }
  /* ---------- 地面：墨跡 ---------- */
  const GR = [];
  function decal(e, lv, dir) { GR.push({ k: lv === 3 ? 'slash' : 'ink', x: e.x, y: e.y, t: 0, life: 180, R: HH() * S(e.y) * (lv === 3 ? 1.5 : 0.9), d: dir, r: Math.random() }); if (GR.length > 24) GR.shift(); }
  let FXA = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return G.WAIT(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  const R = { burst_a: [0, 0, 230, 209], burst_c: [232, 0, 334, 195], brush_a: [310, 335, 334, 66], brush_b: [1664, 211, 297, 84] };
  function spr(ctx, k, x, y, w, h, a, rot) { const r = R[k]; if (!r || !FXA) return; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha *= cl(a, 0, 1); ctx.drawImage(FXA, r[0], r[1], r[2], r[3], -w / 2, -h / 2, w, h); ctx.restore(); }
  function drawGround() { const ctx = G.ctx; for (let i = GR.length - 1; i >= 0; i--) { const g = GR[i]; g.t++; if (g.t > g.life) { GR.splice(i, 1); continue; } const q = g.t / g.life;
      { const a = (g.t < 6 ? g.t / 6 : 1) * (q > 0.6 ? (1 - q) / 0.4 : 1) * 0.55, w = g.R * 2 * (g.t < 5 ? 0.6 + g.t * 0.08 : 1);
        if (g.k === 'ink') spr(ctx, g.r < 0.5 ? 'burst_a' : 'burst_c', g.x, g.y, w, w * 0.3, a);
        else spr(ctx, 'brush_a', g.x, g.y, w * 0.95, w * 0.1, a * 0.75, g.d * 0.12); } } }
  (function hkL() { if (!G.drawLoot) return G.WAIT(hkL, 60); const d0 = G.drawLoot; G.drawLoot = function () { if (JU.on && GR.length) try { drawGround(); } catch (x) {} return d0.apply(this, arguments); }; })();
  /* ---------- 鏡頭：彈簧回正（震的方向跟著打擊方向），拉近再彈回 ---------- */
  (function hkS() { if (!G.UI || !G.UI.step) return G.WAIT(hkS, 60); const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments);
      if (G.mode === 'play') { apply(); JU.vx += -JU.ox * 0.32; JU.vy += -JU.oy * 0.32; JU.vx *= 0.62; JU.vy *= 0.62; JU.ox += JU.vx; JU.oy += JU.vy; if (Math.abs(JU.ox) < 0.05 && Math.abs(JU.vx) < 0.05) JU.ox = JU.vx = 0; if (Math.abs(JU.oy) < 0.05 && Math.abs(JU.vy) < 0.05) JU.oy = JU.vy = 0;
        if (JU.zT > JU.zp + 0.001) JU.zp += (JU.zT - JU.zp) * 0.45; else { JU.zT = 0; JU.zp *= 0.86; if (JU.zp < 0.0008) JU.zp = 0; } }
      else { JU.ox = JU.oy = JU.vx = JU.vy = JU.zp = JU.zT = 0; }
      return r; }; })();
  /* ---------- 命中分類 ---------- */
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!JU.on || !e || e.st === 'dead' || G.AOE) return d0.apply(this, arguments);   /* r3.340.0：合戰同一格大量命中時不出地面圈、墨痕、停頓 */
      const h0 = e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments); if (!(e.hp < h0) && e.st !== 'dead') return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, crit = !!(nn && nn.crit), kill = e.st === 'dead' || e.hp <= 0, party = !!(opt && opt.party);
      let lv = party ? Math.min(1, hitLv(big, crit, kill)) : hitLv(big, crit, kill); if (lv === 3) { if (G.t - issenT < 30) lv = 2; else issenT = G.t; }
      const src = party && opt.party.x !== undefined ? opt.party : G.H, dir = Math.sign(e.x - src.x) || 1;
      if (G.t !== frameT) { frameT = G.t; best = bestS = -1; } if (lv > bestS && !G.EXTD(opt)) bestS = lv; if (lv > best) { best = lv; bestDir = dir; bestE = e; }
      if (kill) onKill(e); return r; }; })();
  /* ---------- 清場、頭目擊破 ---------- */
  function onKill(e) { const D = G.SAVE && G.SAVE.data; if (D && D.juice === 0) return; if (e.bb || e.boss) { if (!e._jsp) { e._jsp = 1; splitScreen(); } return; }
    const left = G.E.some(o => o !== e && o.st !== 'dead' && o.hp > 0 && !(o.delay > 0) && !o.doll && !o.ysm);
    if (!left && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) { G.slowT = Math.max(G.slowT, JU.K.slowClear); JU.zT = Math.max(JU.zT, JU.K.clearZoom); }
    else if (e.elite && !(G.WARLITE && G.WARLITE())) G.slowT = Math.max(G.slowT, 18); }   /* r3.514.0：擊倒精英：0.15 秒慢動作（合戰中不觸發） */
  /* r3.337.0：頭目擊破不再劈開畫面，只留慢動作 0.5 秒 */
  function splitScreen() { G.slowT = Math.max(G.slowT, 30); }
  (function hkE() { if (!SC.enter) return G.WAIT(hkE, 60); const e0 = SC.enter; SC.enter = function () { GR.length = 0; G.slowT = 0; JU.zp = JU.zT = 0; return e0.apply(this, arguments); }; })();
}));

/* ■ 313_hitfeel
 * 說明    : 1. 插箭：r3.540 取消（不再掛上）。
 *           2. 最後一擊：打倒精英／頭目時，背景壓暗一瞬、敵人身後炸開一團黑墨（慢動作沿用 214）。
 *           3. 格擋：架勢擋下時，在接觸點噴出金石火花、亮一下，上方蓋一個「擋」字印（放大落下再淡出）；
 *              取代原本左上提示「格擋反擊！」與敵人頭上的小字，鏡頭微推。
 *           4. 重甲：從正面打中重甲妖怪（傷害 −30% 那種）時，改冒暗灰的鈍火花，提示要繞背。
 *           5. 鏡頭推近：頭目登場推到 1.12 倍約 1 秒；奧義第一下命中推近約 0.4 秒。
 *           ・只改畫面，不改傷害、判定。
 * 依賴    : 76_vfx（VX.impact／custom／dim／arrowShape）、77_moves（G.SKB.counter）、214_juice（G.JUICE.zT）、304_slashfx（RS）、26_boss（G.BOSS.start）、139_foeai（e._fc）
 */
G.MOD(2920, '313_hitfeel', (function () {
  'use strict';
  const H = G.H, K = G.FN.hhAt, rnd = G.FN.rnd;
  let hold = 0, holdZ = 0; const zoomHold = (z, n) => { if (z >= holdZ || hold <= 0) { holdZ = z; hold = Math.max(hold, n); } };
  /* ---------- 1. 插箭 ---------- */
  (function hkI() { if (!G.VX || !G.VX.impact || !G.VX.arrowShape) return G.WAIT(hkI, 80); const i0 = G.VX.impact;
    G.VX.impact = function (e, lv, kind) { /* r3.540：插箭取消（使用者：白箭插在身上不合理） */ return i0.apply(this, arguments); }; })();
  /* ---------- 2／4／5. 命中時：最後一擊、重甲鈍火花、奧義推近 ---------- */
  let INK = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return G.WAIT(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { INK = im; }).catch(() => { }); })();
  function inkKill(e) { const x = e.x, y = e.y, k = K(y), rz = e.ratio || 1; if (G.VX.dim) G.VX.dim(14, 0.55);
    G.VX.custom((o, ctx) => { if (!INK) return; const q = o.t / o.life, a = (q < 0.15 ? q / 0.15 : 1 - (q - 0.15) / 0.85) * 0.9, s = k * rz * (1.1 + 0.5 * Math.min(1, o.t / 6));
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(x, y - k * rz * 0.5); ctx.rotate(o.r || (o.r = rnd(-0.5, 0.5))); ctx.drawImage(INK, 0, 0, 230, 209, -s, -s * 0.9, s * 2, s * 1.8); ctx.restore(); }, 34, 'g', { up: y }); }
  function dullSpark(e) { const k = K(e.y), dir = Math.sign(H.x - e.x) || 1, x = e.x + dir * k * 0.25, y = e.y - (e.ratio || 1) * k * 0.55, SF = G.SLASHFX;
    if (SF && SF.RS && SF.ready && SF.ready()) { SF.RS('tp_B3', x, y, { f: dir, life: 170, s: 0.26, rot: rnd(0, 3), col: '#8e8a86', mode: 'source-over', a: 0.95 }); SF.RS('tp_E3', x, y + k * 0.05, { f: dir, life: 360, s: 0.18, mode: 'source-over', col: '#4a4642', a: 0.6 }); }
    if (G.VX.spark) G.VX.spark({ x, y: e.y, z: (e.ratio || 1) * k * 0.55, n: 5, spd: 3, g: 0.25, life: 12, col: '150,146,140' }); }
  (function hkD() { if (!G.damageOni || !G.JUICE) return G.WAIT(hkD, 80); const d0 = G.damageOni;
    G.damageOni = function (e, mult, big, fc, opt) { const h0 = e ? e.hp : 0, r = d0.apply(this, arguments);
      try { if (e && !e.ally && G.mode === 'play' && !(opt && (opt.party || opt.rune))) {
          if (h0 > 0 && e.hp <= 0 && (e.elite || e.boss || e.bb) && !e._ink) { e._ink = 1; inkKill(e); }
          if (e._fc === 'armor' && e.hp > 0 && Math.sign(H.x - e.x) === e.face && (e._dsT || 0) < G.t) { e._dsT = G.t + 10; dullSpark(e); }
          const A = H.act; if (A && A.kind === 'ult' && !(A.mvx && A.mvx.hd) && !A._zp) { A._zp = 1; zoomHold(0.1, 24); } } } catch (x) { }
      return r; }; })();
  /* ---------- 3. 格擋 ---------- */
  function guardFx(e) { const k = K(H.y), dir = e ? (Math.sign(e.x - H.x) || H.face) : H.face, x = H.x + dir * k * 0.42, y = H.y - k * 0.6, SF = G.SLASHFX;
    if (SF && SF.RS && SF.ready && SF.ready()) { SF.RS('tp_B1', x, y, { f: dir, life: 120, s: 0.6, col: '#fff2c8', a: 1, fi: 0.01 }); SF.RS('tp_B1', x, y, { f: dir, life: 180, s: 1.0, col: '#ffd27a', a: 0.6, fi: 0.01 });
      for (let i = 0; i < 3; i++) SF.RS('tp_B3', x + dir * k * rnd(0.05, 0.2), y + k * rnd(-0.15, 0.15), { f: dir, life: rnd(140, 220), s: rnd(0.18, 0.3), rot: rnd(0, 3), col: '#ffe6a8', a: 1 }); }
    if (G.VX.spark) G.VX.spark({ x, y: H.y, z: k * 0.6, n: 10, spd: 5, g: 0.2, life: 14, col: '255,225,160' });
    /* r3.718.0：拿掉「擋」字印（接住改由 341 的火花與第二道光表現） */
    zoomHold(0.05, 10); }
  (function hkC() { if (!G.SKB || !G.SKB.counter) return G.WAIT(hkC, 80); const c0 = G.SKB.counter;
    G.SKB.counter = function (e) { const UI = G.UI, KT = G.KT, t0 = UI && UI.toast, g0 = KT && KT.tag; let r;
      if (UI) UI.toast = function (m) { if (m === '格擋反擊！') return; return t0.apply(this, arguments); };
      if (KT && g0) KT.tag = function (q, txt) { if (txt === '擋') return; return g0.apply(this, arguments); };
      try { r = c0.apply(this, arguments); } finally { if (UI) UI.toast = t0; if (KT && g0) KT.tag = g0; }
      if (r) try { guardFx(e); } catch (x) { } return r; }; })();
  /* ---------- 5. 頭目登場推近 ---------- */
  (function hkB() { if (!G.BOSS || !G.BOSS.start) return G.WAIT(hkB, 100); const b0 = G.BOSS.start;
    G.BOSS.start = function () { const r = b0.apply(this, arguments); try { zoomHold(0.12, 60); } catch (x) { } return r; }; })();
  (function hs() { if (!G.heroStep) return G.WAIT(hs, 60); const s0 = G.heroStep; G.heroStep = function () { const r = s0.apply(this, arguments);
      if (hold > 0 && G.JUICE) { hold--; G.JUICE.zT = Math.max(G.JUICE.zT || 0, holdZ); } else holdZ = 0; return r; }; })();
}));

/* ■ 341_fx_read
 * 說明    : 不畫線框、不畫圓圈；一律用光點、塵、火星這類跟著動作走的短暫效果。
 *           1. 傷害數字：改由 209 統一處理（r3.832.0）。
 *           2. 預示：天弓＝天上先落一道引導光到中心，邊緣零星落下光點；焙烙火矢＝落點先迸火星。（落脊的落點裂紋在 306）
 *           3. 位移：衝刺類招式起點留殘影、腳下踢起塵；後退類先在落腳處揚一小撮塵。
 *           4. 命中分級：同一招多段命中，第一下照原本強度，之後降一級（亮度、碎屑變小）。
 *           6. 狀態放到角色身上：鐵砲普攻裝填成功（下一發強化）＝槍口持續冒小火星，射出後熄。
 *           7. 準星：滿弦、穩膛蓄力時，武器前方兩道細光逐漸合攏，蓄滿合成一點。
 * 依賴    : 03_actors（NUMS、heroStep、drawHero）、208_dmgnum（G.DNUM）、111_katana_fx（G.KF）、76_vfx（VX.ghost／impact）、330_combo2（CMB2.RL）、04_ui（UI.B 按鍵位置）
 */
G.MOD(3070, '341_fx_read', (function () {
  'use strict';
  const H = G.H, HH = G.FN.hh, S = G.FN.depth, rnd = G.FN.rnd, PI = Math.PI;
  const wid = () => (G.WPN && G.WPN.curId && G.WPN.curId()) || '';
  const FX = G.FXREAD = { on: true };

  /* ---------- 共用：短暫的世界座標特效 ---------- */
  const add = (life, draw) => { const VX = G.VX; if (VX && VX.custom) VX.custom((o, ctx) => { const u = o.t; if (u > life) return; ctx.save(); try { draw(ctx, u, u / life); } finally { ctx.restore(); } }, life + 1, 'o'); };
  function softDot(ctx, x, y, r, a, col) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,252,236,' + a + ')'); g.addColorStop(0.35, 'rgba(' + col + ',' + (a * 0.8) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }

  /* ---------- 2. 預示 ---------- */
  function nearFoe(maxK) { const k = HH() * S(H.y); let best = null, bd = 1e9; for (const e of G.E) { if (!e || e.st === 'dead' || e.ally || e.delay > 0) continue; const d = Math.abs(e.x - H.x) + Math.abs(e.y - H.y) * 1.5; if (d < bd && d < maxK * k) { bd = d; best = e; } } return best; }
  function tenkyu() { const k = HH() * S(H.y), e = nearFoe(9), cx = e ? e.x : H.x + (H.face || 1) * 3 * k, cy = e ? e.y : H.y, kk = HH() * S(cy);
    /* 引導光：從天上落到中心，落地後留一團柔光 */
    add(34, (ctx, u) => { ctx.globalCompositeOperation = 'lighter'; const q = Math.min(1, u / 8), top = cy - 7 * kk, y1 = top + (cy - top) * q, a = u < 8 ? 0.9 : Math.max(0, 0.9 * (1 - (u - 8) / 26));
      const g = ctx.createLinearGradient(cx, top, cx, y1); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(255,248,225,' + a + ')'); ctx.strokeStyle = g; ctx.lineWidth = kk * 0.08; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,220,150,.9)'; ctx.shadowBlur = kk * 0.3; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, y1); ctx.stroke();
      if (u >= 8) { ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.38); softDot(ctx, 0, 0, kk * (0.5 + 0.25 * Math.min(1, (u - 8) / 10)), a * 0.55, '255,214,140'); ctx.restore(); } });
    /* 邊緣：零星落下的光點（不畫圈） */
    for (let i = 0; i < 9; i++) { const ang = (i / 9) * 6.283 + rnd(-0.25, 0.25), R = 1.3 * kk * rnd(0.85, 1.05), px = cx + Math.cos(ang) * R, py = cy + Math.sin(ang) * R * 0.4, d0 = 6 + Math.floor(rnd(0, 16));
      add(d0 + 26, (ctx, u) => { const t = u - d0; if (t < 0) return; ctx.globalCompositeOperation = 'lighter'; const q = Math.min(1, t / 16), y = py - (1 - q) * 1.6 * kk, a = t < 16 ? 0.85 : Math.max(0, 0.85 * (1 - (t - 16) / 10));
        ctx.strokeStyle = 'rgba(255,236,190,' + (a * 0.5) + ')'; ctx.lineWidth = kk * 0.012; ctx.beginPath(); ctx.moveTo(px, y - 0.25 * kk); ctx.lineTo(px, y); ctx.stroke(); softDot(ctx, px, y, kk * 0.06, a, '255,214,140'); }); } }
  function horoku() { const k = HH() * S(H.y), f = H.face || 1, e = nearFoe(6), dd = e && (e.x - H.x) * f > 0 ? Math.min(3.4, Math.max(1.6, Math.abs(e.x - H.x) / k)) : 2.6, cx = H.x + f * dd * k, cy = e ? e.y : H.y;
    for (let i = 0; i < 3; i++) { const x = cx + rnd(-0.35, 0.35) * k, y = cy + rnd(-0.15, 0.15) * k, d0 = i * 3;
      add(d0 + 18, (ctx, u) => { const t = u - d0; if (t < 0) return; ctx.globalCompositeOperation = 'lighter'; const a = Math.max(0, 1 - t / 18);
        for (let j = 0; j < 5; j++) { const an = -PI / 2 + (j - 2) * 0.45, L = (0.12 + 0.25 * Math.min(1, t / 6)) * k; ctx.strokeStyle = 'rgba(255,' + (150 + j * 15) + ',70,' + a + ')'; ctx.lineWidth = k * 0.014; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L * 0.8); ctx.stroke(); }
        softDot(ctx, x, y, k * 0.12, a * 0.8, '255,140,60'); }); } }
  /* 落點預示（落脊）：落點的小石子開始震動、彈跳，揚起一縷薄塵；落地瞬間由原本的地裂接手 */
  FX.landPrev = function (x, y, dur) { const k = HH() * S(y), P = []; for (let i = 0; i < 7; i++) P.push({ dx: rnd(-0.55, 0.55) * k, dy: rnd(-0.18, 0.18) * k, r: rnd(0.025, 0.05) * k, ph: rnd(0, 6.28), sp: rnd(0.5, 0.9) });
    add(dur + 4, (ctx, u) => { const q = Math.min(1, u / dur), amp = (0.02 + 0.09 * q * q) * k;
      ctx.globalAlpha = 0.35 + 0.4 * q; const g = ctx.createRadialGradient(x, y, 0, x, y, k * 0.7); g.addColorStop(0, 'rgba(150,130,100,' + (0.18 * q) + ')'); g.addColorStop(1, 'rgba(150,130,100,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.32); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.7, 0, 6.283); ctx.fill(); ctx.restore();
      for (const p of P) { const hop = Math.abs(Math.sin(u * p.sp + p.ph)) * amp; ctx.fillStyle = 'rgba(70,58,46,.85)'; ctx.beginPath(); ctx.ellipse(x + p.dx, y + p.dy - hop, p.r, p.r * 0.7, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x + p.dx, y + p.dy + p.r * 0.4, p.r * (1.1 - hop / (amp + 1e-3) * 0.3), p.r * 0.35, 0, 0, 6.283); ctx.fill(); } }); };
  const PRE = { skill_tenkyu: [4, tenkyu], skill_horoku: [2, horoku] }; FX.T = { tenkyu, horoku };

  /* ---------- 3. 位移 ---------- */
  const DASH = new Set(['step_cut', 'advancing_weight', 'gliding_wing', 'side_gap', 'long_pierce', 'flash_cut', 'side_path', 'lateral_step', 'moving_shot', 'aim_shift']);
  const BACK = /^(?!rifle_retreat|lower_retreat).*(retreat|backstep|covered_step|withdraw|pulling)/;
  function dashFx() { const k = HH() * S(H.y), f = H.face || 1, x = H.x - f * 0.2 * k, y = H.y; if (G.VX && G.VX.ghost) G.VX.ghost(14);
    add(22, (ctx, u) => { const q = u / 22; ctx.globalAlpha = 0.45 * (1 - q); for (let i = 0; i < 5; i++) { const dx = -f * (0.1 + 0.5 * q) * k * (0.6 + i * 0.15), dy = (i - 2) * 0.04 * k; ctx.fillStyle = 'rgba(196,176,140,.8)'; ctx.beginPath(); ctx.ellipse(x + dx, y + dy, k * (0.06 + 0.08 * q), k * (0.025 + 0.03 * q), 0, 0, 6.283); ctx.fill(); } }); }
  function backFx() { const k = HH() * S(H.y), f = H.face || 1, x = H.x - f * 0.9 * k, y = H.y; add(28, (ctx, u) => { const q = u / 28; ctx.globalAlpha = 0.5 * (1 - q); for (let i = 0; i < 6; i++) { const an = PI + (i - 2.5) * 0.35, r = (0.12 + 0.35 * q) * k; ctx.fillStyle = 'rgba(196,176,140,.8)'; ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * r * f * -1, y + Math.sin(an) * r * 0.25, k * (0.07 + 0.06 * q), k * (0.03 + 0.03 * q), 0, 0, 6.283); ctx.fill(); } }); }

  /* ---------- 4. 命中分級：同一招第二下起降一級 ---------- */
  (function hkI(n) { n = n || 0; const VX = G.VX; if (!VX || !VX.impact) { if (n < 300) setTimeout(() => hkI(n + 1), 60); return; } const i0 = VX.impact;
    VX.impact = function (e, lv) { const a = H.act; if (FX.on && a && (a.kind === 'skill' || a.kind === 'ult' || a.kind === 'atk')) { a._fxI = (a._fxI || 0) + 1; if (a._fxI > 1 && a.kind !== 'ult') { const L = Array.from(arguments); L[1] = lv === 'heavy' ? 'mid' : lv === 'mid' ? 'light' : lv; return i0.apply(this, L); } } return i0.apply(this, arguments); }; })(0);

  /* ---------- 每格：偵測新招 → 觸發預示／位移 ---------- */
  let last = null;
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 50); const s0 = G.heroStep; G.heroStep = function () { const r = s0.apply(this, arguments);
      try { const a = H.act; if (FX.on && a && a !== last) { last = a; const nm = (a.sk && a.sk.id) || a.name || '';
          if (PRE[nm]) { const [d, fn] = PRE[nm]; FX.lastPre = nm; G.STORY.later(d, () => { if (H.act === a) { FX.fired = nm; fn(); } }); }
          if (DASH.has(nm)) dashFx(); else if (BACK.test(nm) && a.kind !== 'hurt') backFx(); }
        if (!a) last = null; } catch (x) {}
      return r; }; })();

  /* ---------- 6＋7. 角色身上的狀態：槍口火星、準星合攏 ---------- */
  const TIP = { yumi: [0.45, 0.6], teppo: [0.7, 0.55] };
  (function hkW() { if (!G.drawHero) return G.WAIT(hkW, 80); const dh0 = G.drawHero; G.drawHero = function () { const r = dh0.apply(this, arguments);
      try { if (!FX.on || G.mode !== 'play') return r; const w = wid(), tp = TIP[w]; if (!tp) return r; const ctx = G.ctx, k = HH() * S(H.y), f = H.face || 1, x = H.x + f * tp[0] * k, y = H.y - (H.hop || 0) - tp[1] * k, a = H.act;
        /* 鐵砲：普攻裝填成功、下一發強化中 */
        const RL = G.CMB2 && G.CMB2.RL; if (w === 'teppo' && RL && RL.nextMul > 1) { const t = G.t; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const ph = (t * 0.09 + i / 3) % 1, px = x + f * ph * 0.08 * k, py = y - ph * 0.22 * k + Math.sin(t * 0.3 + i) * 0.02 * k; softDot(ctx, px, py, k * 0.06 * (1 - ph * 0.5), 1 - ph * 0.8, '255,170,70'); } ctx.restore(); }
        /* 躍空滿弦／滑步貫通：兩道細光從遠處往槍口前合攏 */
        const m = a && a.mvx; if (m && m.mode === 'ch' && (a.name === 'full_aim' || a.name === 'steady_rifle')) { const q = Math.min(1, (m.ch || 0) / (m.fl || 180)), L = 1.2 * k, gap = (1 - q) * 0.35 * k, ex = x + f * L, col = w === 'yumi' ? '255,236,190' : '255,200,120';
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = k * 0.028; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(' + col + ',.9)'; ctx.shadowBlur = k * 0.12; for (const sg of [-1, 1]) { const g = ctx.createLinearGradient(x, y, ex, y); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(1, 'rgba(' + col + ',' + (0.55 + 0.45 * q) + ')'); ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x + f * 0.1 * k, y + sg * gap * 0.6); ctx.lineTo(ex, y + sg * gap); ctx.stroke(); }
          if (q >= 1) softDot(ctx, ex, y, k * 0.09, 0.8 + 0.2 * Math.sin(G.t * 0.4), col); ctx.restore(); } } catch (x) {}
      return r; }; })();
  /* ---------- 5. 架勢（r3.717.0）：空架只留淡淡的「有效」光，真的接住才炸開；鬆開架勢立即消失 ---------- */
  const isGuard = a => !!(a && (a.kind === 'guard' || (a.mvx && a.mvx.def && a.mvx.def.cat === '架')));
  const GTIP = { katana: [0.55, 0.5], nodachi: [0.7, 0.55], naginata: [0.8, 0.6], yari: [0.95, 0.55], yumi: [0.45, 0.6], teppo: [0.7, 0.55] };
  /* 接住：接觸點火花（八道短光）＋白芯一閃；6 格後沿出手方向再一道亮線（「第二道光」） */
  function guardHit(e) { const k = HH() * S(H.y), f = H.face || 1, cx = e ? (H.x + e.x) / 2 : H.x + f * 0.5 * k, cy = (e ? Math.min(H.y, e.y) : H.y) - 0.55 * k;
    add(16, (ctx, u) => { const q = u / 16; ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + 0.2, L0 = (0.08 + 0.5 * q) * k, L1 = L0 + (0.18 * (1 - q)) * k; ctx.strokeStyle = 'rgba(255,' + (220 + (i % 2) * 30) + ',170,' + (1 - q) + ')'; ctx.lineWidth = k * 0.022 * (1 - q * 0.6); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * L0, cy + Math.sin(an) * L0 * 0.8); ctx.lineTo(cx + Math.cos(an) * L1, cy + Math.sin(an) * L1 * 0.8); ctx.stroke(); }
      softDot(ctx, cx, cy, k * (0.25 - 0.1 * q), 1 - q, '255,235,190'); });
    add(22, (ctx, u) => { const t = u - 6; if (t < 0) return; const q = t / 16; if (q > 1) return; ctx.globalCompositeOperation = 'lighter'; const y = H.y - 0.55 * k, x0 = H.x - f * 0.2 * k, x1 = H.x + f * (0.3 + 1.6 * Math.min(1, q * 2)) * k;
      const g = ctx.createLinearGradient(x0, y, x1, y); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(255,250,230,' + (1 - q) + ')'); ctx.strokeStyle = g; ctx.lineWidth = k * 0.04 * (1 - q * 0.5); ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,220,150,.9)'; ctx.shadowBlur = k * 0.2; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }); }
  FX.guardHit = guardHit;
  (function hkC() { const SK = G.SKB; if (!SK || !SK.counter || SK.counter._fx) return G.WAIT(hkC, 120); const c0 = SK.counter; SK.counter = function (e) { const a = H.act, r = c0.apply(this, arguments); try { if (FX.on && r && isGuard(a) && !(a._fxG)) { a._fxG = 1; guardHit(e); } } catch (x) {} return r; }; SK.counter._fx = 1; })();
  (function hkG() { if (!G.drawHero) return G.WAIT(hkG, 80); const dh0 = G.drawHero; G.drawHero = function () { const r = dh0.apply(this, arguments);
      try { const a = H.act; if (!FX.on || G.mode !== 'play' || !isGuard(a) || a._fxG) return r; const m = a.mvx || {}; if (m.mode === 'ctr' || m.ctr) return r;
        const w = wid(), tp = GTIP[w] || GTIP.katana, ctx = G.ctx, k = HH() * S(H.y), f = H.face || 1, y0 = H.y - (H.hop || 0), t = H.t, inA = Math.min(1, t / 6), hx = H.x + f * 0.12 * k, hy = y0 - 0.5 * k, tx = H.x + f * tp[0] * k, ty = y0 - tp[1] * k;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        /* 武器沿刃一道慢慢游走的光（架著＝有效） */
        const ph = (t % 48) / 48, px = hx + (tx - hx) * ph, py = hy + (ty - hy) * ph; softDot(ctx, px, py, k * 0.06, 0.55 * inA * Math.sin(ph * PI), '255,226,160');
        /* 身前一彎很淡的光（正面才擋得住）：只在架勢成立時出現 */
        const bx = H.x + f * 0.42 * k, by = y0 - 0.55 * k, g = ctx.createLinearGradient(bx, by - 0.5 * k, bx, by + 0.45 * k); g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(0.5, 'rgba(255,236,190,' + (0.32 * inA * (0.85 + 0.15 * Math.sin(t * 0.15))) + ')'); g.addColorStop(1, 'rgba(255,230,170,0)');
        ctx.strokeStyle = g; ctx.lineWidth = k * 0.03; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(bx - f * 0.18 * k, by, 0.22 * k, 0.5 * k, 0, f > 0 ? -0.9 : PI - 0.9 + 0, f > 0 ? 0.9 : PI + 0.9); ctx.stroke();
        /* 鐵砲肩架：一條淡準線 */
        if (w === 'teppo') { const L = 1.4 * k, gg = ctx.createLinearGradient(tx, ty, tx + f * L, ty); gg.addColorStop(0, 'rgba(255,200,120,.35)'); gg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.strokeStyle = gg; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + f * L, ty); ctx.stroke(); }
        ctx.restore(); } catch (x) {}
      return r; }; })();
}));
