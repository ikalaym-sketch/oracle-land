/* ==========================================================================
 * 檔案    : js/207_heroimpact.js
 * 版本    : r3.738.0  (2026-12-13)　打刀刀光重寫：還原到換包前，交接元件改照交接表原圖顯示（不變形、寬×1.2且不超過普攻、照表不透明度與格數），上色照普攻（墨底＋屬性漸層＋乾筆墨紋＋亮芯）；各招在原呼叫處直接換交接元件；白色動作圖斬擊（03／207）兩個出口都擋；分支提示光跟屬性色；舊檔備份 js/_off/bak_r3737
 * 舊版    : r3.316.1  (2026-12-01)　武器輕重表改成現有 6 種武器
 * 舊版    : r3.316.0  (2026-12-02)　主角打擊感（B＋C）：程式補出手動作、刀光跟著揮擊走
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
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, H = G.H, HH = () => G.HERO_H, S = y => SC.depth(y);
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
  (function hkS() { if (!G.heroStep) return setTimeout(hkS, 50); const hs0 = G.heroStep; G.heroStep = function () { if (!(H._stn > 0) && !(G.LEON && G.LEON.CUR)) try { pre(H.act); } catch (x) {} return hs0.apply(this, arguments); }; })();
  /* 招式行為（SKB）的命中也算 */
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, r = d0.apply(this, arguments);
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
  (function hkH() { if (!G.drawHero) return setTimeout(hkH, 50); setTimeout(() => { const dh0 = G.drawHero; G.drawHero = function () { const p = HM.on ? pose() : null; if (!p) return dh0.apply(this, arguments);
      const ctx = G.ctx; ctx.save(); ctx.translate(H.x + p[0], H.y); if (p[1]) ctx.rotate(p[1]); ctx.scale(p[2], p[3]); ctx.translate(-H.x, -H.y); try { return dh0.apply(this, arguments); } finally { ctx.restore(); } }; }, 400); })();
})();
