/* ==========================================================================
 * 檔案    : js/208_dmgnum.js
 * 版本    : r3.349.0  (2026-12-01)　減負：友軍傷害數字簡化（不出會心／一閃、最多 8 個）、數字淡出不再逐格合成、連擊光暈拿掉、介面圖示縮圖快取、背景中品質、音效殘響縮短＋聲道 8、自動畫質不再來回切換＋手機開局 1 級＋畫質低中對應、新增效能監看
 * 舊版    : r3.340.0  (2026-12-01)　合戰改版＋全遊戲減負：分批出兵（3/4/5 隻、死光即出否則 10 秒、場上上限 26）、範圍命中合併效果、左下面板五頁（建兵令略升）、建築資訊小卡（轉向）、建造時鏡頭拉遠、兵糧所改救護所；霧帶低解析合成、色調快取、自動畫質、可走判定快取
 * 舊版    : r3.317.0  (2026-12-02)　傷害數字重做（打擊感第 3 點，照挑選結果）
 * 說明    : 字體：全部粗明體（Noto Serif TC 900）；屬性傷害維持同一顏色。
 *           1. 一般傷害：縮小、淡一點、照舊往上飄（數字太多時畫面乾淨，只有會心與最後一擊突出）。
 *           2. 會心：照舊（大字砸下＋金色斬痕＋「！」）。
 *           3. 最後一擊：大一號、放大砸出、原地停 0.3 秒並抖動再淡出。
 *           4. 最後一擊又是會心：會心字壓在墨痕上（三層筆觸：底墨、乾筆飛白、墨點，由左往右刷開）。
 *              為了避免視覺麻痺，0.6 秒內只出現一次墨痕，其餘照最後一擊處理。
 *           5. 多段招式合計：招式（技能、奧義）打完後，在最後打到的敵人頭上出現金色合計，右邊小字「N Hit」，段數越多字越大。
 *           6. 受傷（主角、夥伴）：紅字先抖一下再往下沉，跟打敵人的數字方向相反。
 *           ・抖動：6 組型態隨機抽（左右、上下、斜向、雙拍、繞圈、亂數），一律由大到小衰減，最大約 2～3 像素。
 *           ・夥伴被打：跟敵人一樣有後仰、推開、壓扁再回正的受擊反應（206 同一套彈簧，幅度較小）。
 *           ・調整表 G.DNUM.K。
 *           ・效能：每個數字只在產生時分類一次（存在數字物件上），畫的時候不再判斷傷害來源。
 * 依賴    : 03_actors（drawFx 呼叫 DNUM.draw、damageOni 推 NUMS、hurtHero）、49_party（hurt／draw）、206_hitreact（彈簧參數 HREACT.K）
 * ========================================================================== */
(function () {
  'use strict';
  const H = G.H, HH = () => G.HERO_H, S = y => G.SC.depth(y), rnd = (a, b) => a + Math.random() * (b - a);
  const K = { nS: 14, nA: 0.72, killS: 24, killHold: 18, sumHold: 40, inkGap: 36, jit: 2.4, jitKill: 2.8, jitHurt: 2.2, sinkV: 0.55 };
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
  const tag = (n, o) => { Object.assign(n, o); if (n._jp === undefined) { n._jp = Math.floor(Math.random() * JIT.length); n.sd = Math.random(); } return n; };
  /* ---------- 分類：最後一擊、會心、合計 ---------- */
  let inkT = -999;
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || G.AOE) return d0.apply(this, arguments); const h0 = e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments); if (!(e.hp < h0)) return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null;
      if (nn && !nn.hurt && !nn.gold && !nn.col && typeof nn.v === 'number') { const kill = e.st === 'dead' || e.hp <= 0;
        /* r3.349.0：夥伴、合戰兵／建築、大筒、靈紋、流血＝友軍數字：小字一般款，不出會心／一閃／擊殺震字，同時最多 8 個 */
        if ((opt && (opt.party || opt.rune)) || G._bleedTick) { nn._al = 1; nn.crit = false; let k = 0; for (let i = G.NUMS.length - 1; i >= 0; i--) if (G.NUMS[i]._al && ++k > 8) G.NUMS.splice(i, 1); return r; }
        if (kill) { const ink = !!nn.crit && G.t - inkT >= K.inkGap; if (ink) inkT = G.t; tag(nn, { _kl: 1, _ink: ink }); } else tag(nn, {}); }
      /* 多段招式合計（主角的技能、奧義） */
      const a = H.act; if (a && !(opt && opt.party) && (a.kind === 'skill' || a.kind === 'ult')) { const s = a._sum || (a._sum = { d: 0, n: 0, x: 0, y: 0, r: 1 }); s.d += Math.max(0, h0 - Math.max(0, e.hp)); s.n++; s.x = e.x; s.y = e.y; s.r = e.ratio || 1; DN.sa = a; }
      return r; }; })();
  function sumOut(a) { const s = a && a._sum; if (!s || s.n < 2 || s.d <= 0) return; a._sum = null; const y = s.y - HH() * s.r * S(s.y) - 24;
    G.NUMS.push(tag({ x: s.x, y, v: Math.round(s.d), t: 0, _sm: s.n }, {})); }
  (function hkS() { if (!G.heroStep) return setTimeout(hkS, 50); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); if (DN.sa && H.act !== DN.sa) { sumOut(DN.sa); DN.sa = null; } return r; }; })();
  /* 合計、最後一擊停留得比較久：NUMS 的壽命 50 格，這兩種延長（03 每格 t++、50 格移除 → 用 t0 偏移） */
  (function hkL() { if (!G.fxStep) return setTimeout(hkL, 50); const f0 = G.fxStep; G.fxStep = function () { for (const n of G.NUMS) if ((n._sm || n._kl) && n.t === 40 && !n._ext) { n._ext = 1; n.t = 40 - (n._sm ? 30 : 12); n.tx = (n._sm ? 30 : 12); } return f0.apply(this, arguments); }; })();
  /* ---------- 畫 ---------- */
  function stroke(ctx, s, w, col) { ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.strokeText(s, 0, 0); }
  function critText(ctx, nv) { ctx.font = `900 30px ${G.FONT_S}`; stroke(ctx, nv, 6, 'rgba(70,10,6,.92)'); stroke(ctx, nv, 2, 'rgba(255,240,200,.9)');
    const g2 = ctx.createLinearGradient(0, -26, 0, 2); g2.addColorStop(0, '#fff2b0'); g2.addColorStop(0.45, '#ffc23a'); g2.addColorStop(1, '#ff5a2a'); ctx.fillStyle = g2; ctx.fillText(nv, 0, 0); }
  function slash(ctx, n, pt, w) { if (pt >= 10) return; const q = pt / 10, L = (w * 0.5 + 26) * (0.5 + 0.5 * Math.min(1, pt / 3)), g = ctx.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, 'rgba(255,210,110,0)'); g.addColorStop(0.5, 'rgba(255,236,170,' + 0.95 * (1 - q) + ')'); g.addColorStop(1, 'rgba(255,210,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L, -11); ctx.quadraticCurveTo(0, -11 - 7 * (1 - q), L, -11); ctx.quadraticCurveTo(0, -11 + 7 * (1 - q), -L, -11); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,190,' + (1 - q) + ')'; for (let i = 0; i < 6; i++) { const an = i * 1.05 + (n.x % 7), d = 18 + q * 26; ctx.fillRect(Math.cos(an) * d * 1.5, -11 + Math.sin(an) * d * 0.7, 2.5, 2.5); } }
  /* 墨痕：底墨（粗、兩端收尖）→ 乾筆飛白（細條帶缺口）→ 墨點；由左往右 6 格刷開 */
  function ink(ctx, n, pt, w) { const q = Math.min(1, pt / 6), e = 1 - Math.pow(1 - q, 3), L = (w + 70) * e, x0 = -(w + 70) / 2, y = -11, h = 26;
    if (L < 2) return; const sd = n.sd * 10;
    ctx.save(); ctx.rotate(-0.06);
    ctx.fillStyle = 'rgba(12,8,6,.92)'; ctx.beginPath(); ctx.moveTo(x0, y + 3); ctx.quadraticCurveTo(x0 + L * 0.08, y - h * 0.55, x0 + L * 0.3, y - h * 0.5); ctx.lineTo(x0 + L * 0.85, y - h * 0.42 + Math.sin(sd) * 2); ctx.quadraticCurveTo(x0 + L, y - h * 0.2, x0 + L * 0.98, y + h * 0.1);
    ctx.lineTo(x0 + L * 0.7, y + h * 0.42); ctx.quadraticCurveTo(x0 + L * 0.3, y + h * 0.5, x0 + L * 0.08, y + h * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(40,24,16,.75)'; for (let i = 0; i < 5; i++) { const yy = y - h * 0.38 + i * h * 0.19 + Math.sin(sd + i) * 1.5, l0 = L * (0.55 + 0.1 * Math.sin(sd * 3 + i)); ctx.fillRect(x0 + L - l0 * 0.15, yy, l0 * 0.22 * e, 1.6); }
    ctx.fillStyle = 'rgba(70,46,30,.55)'; ctx.fillRect(x0 + L * 0.12, y - h * 0.5, L * 0.6, 2); ctx.fillRect(x0 + L * 0.2, y + h * 0.36, L * 0.5, 1.6);
    if (q >= 1) { ctx.fillStyle = 'rgba(12,8,6,.85)'; for (let i = 0; i < 5; i++) { const a = sd + i * 1.7, r = 1.4 + (i % 3); ctx.beginPath(); ctx.arc(x0 + L + 4 + Math.cos(a) * 10 + i * 3, y + Math.sin(a) * 9, r, 0, 6.283); ctx.fill(); } }
    ctx.restore(); }
  DN.draw = function (Z) { if (!DN.on) return false; const ctx = G.ctx;
    for (const n of G.NUMS) { const tx = n.tx || 0, tt = n.t + tx, pt = n.pop != null ? G.t - n.pop : tt;
      const cr = !!n.crit && !n.hurt && !n.gold, kind = n._sm ? 'sum' : n.hurt ? 'hurt' : n._kl ? 'kill' : cr ? 'crit' : 'norm';
      let a, s, ox = 0, oy = 0, by = 0;
      if (kind === 'norm') { a = (1 - tt / 50) * (n.col || n.gold || n.txt || typeof n.v !== 'number' ? 1 : K.nA); s = 1 + 0.3 * Math.max(0, 1 - pt / 8); }
      else if (kind === 'crit') { a = Math.min(1, (50 - n.t) / 12); s = pt < 5 ? 1.9 - 0.9 * (pt / 5) : 1 + 0.12 * Math.max(0, 1 - (pt - 5) / 5); by = tt * 0.35; }
      else if (kind === 'kill') { a = Math.min(1, (50 - n.t) / 12); s = pt < 5 ? 1.8 - 0.8 * (pt / 5) : 1; by = Math.min(tt, K.killHold) * 0.6 + (n._ink ? tt * 0.15 : 0); [ox, oy] = jitter(n, Math.max(0, pt - 3), K.jitKill, 16); }
      else if (kind === 'sum') { a = Math.min(1, (50 - n.t) / 12); s = pt < 5 ? 1.7 - 0.7 * (pt / 5) : 1; by = Math.min(tt, K.sumHold) * 0.6; }
      else { a = Math.min(1, (50 - n.t) / 16); s = pt < 4 ? 1.35 - 0.35 * (pt / 4) : 1; by = tt * (0.6 + K.sinkV); [ox, oy] = jitter(n, pt, K.jitHurt, 12); }
      ctx.save(); ctx.translate(n.x + ox, n.y + by + oy); ctx.scale(s / Z, s / Z); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.textAlign = 'center';
      if (kind === 'crit') { const nv = G.fmtN(n.v) + '！'; ctx.rotate(-0.1); ctx.font = `900 30px ${G.FONT_S}`; slash(ctx, n, pt, ctx.measureText(nv).width); critText(ctx, nv); }
      else if (kind === 'kill' && n.crit) { const nv = G.fmtN(n.v) + '！'; ctx.font = `900 32px ${G.FONT_S}`; const w = ctx.measureText(nv).width; if (n._ink) ink(ctx, n, pt, w); else { ctx.rotate(-0.1); slash(ctx, n, pt, w); } ctx.scale(32 / 30, 32 / 30); critText(ctx, nv); }
      else if (kind === 'kill') { const nv = G.fmtN(n.v); ctx.font = `900 ${K.killS}px ${G.FONT_S}`; stroke(ctx, nv, 5, 'rgba(20,10,8,.9)'); ctx.fillStyle = '#fff0d0'; ctx.fillText(nv, 0, 0); }
      else if (kind === 'sum') { const nv = G.fmtN(n.v), big = Math.min(1.35, 1 + (n._sm - 2) * 0.04); ctx.scale(big, big); ctx.font = `900 22px ${G.FONT_S}`; const w = ctx.measureText(nv).width;
        stroke(ctx, nv, 5, 'rgba(60,30,6,.92)'); const g = ctx.createLinearGradient(0, -20, 0, 2); g.addColorStop(0, '#fff4c8'); g.addColorStop(1, '#f0b440'); ctx.fillStyle = g; ctx.fillText(nv, 0, 0);
        ctx.textAlign = 'left'; ctx.font = `900 12px ${G.FONT_S}`; const hs = n._sm + ' Hit'; stroke(ctx, hs, 4, 'rgba(60,30,6,.92)'); ctx.fillStyle = '#ffd08a'; ctx.fillText(hs, w / 2 + 5, -1); }
      else { const nv = typeof n.v === 'number' ? G.fmtN(n.v) : n.v, sz = kind === 'hurt' ? 17 : n.gold ? 13 : typeof n.v === 'number' && !n.col ? K.nS : 16; ctx.font = `900 ${sz}px ${G.FONT_S}`; stroke(ctx, nv, kind === 'hurt' ? 4 : 3.5, kind === 'hurt' ? 'rgba(40,6,4,.9)' : 'rgba(20,10,8,.85)');
        ctx.fillStyle = n.col || (n.gold ? '#f3d36a' : kind === 'hurt' ? '#ff6a55' : '#fff4e0'); ctx.fillText(nv, 0, 0); }
      ctx.restore(); }
    return true; };
  /* ---------- 夥伴被打：受擊反應（跟 206 同一套彈簧） ---------- */
  (function hkP() { const PY = G.PARTY; if (!PY || !PY.hurt || !PY.draw) return setTimeout(hkP, 100);
    const h0 = PY.hurt; PY.hurt = function (P, atk, srcX) { const hp = P && P.hp, r = h0.apply(this, arguments); if (P && P.hp < hp) { const d = Math.sign(P.x - (srcX === undefined ? P.x - 1 : srcX)) || 1, R = P._hr; P._hr = { t0: G.t, p: Math.min(1.8, (R && G.t - R.t0 < 8 ? R.p * 0.6 : 0) + 0.8), d, v: rnd(0.8, 1.2) }; } return r; };
    const dr = PY.draw; PY.draw = function (P) { const r0 = P && P._hr; if (!r0 || P.st === 'down') return dr.apply(this, arguments); const HK = (G.HREACT && G.HREACT.K) || { lean: 0.13, push: 0.07, sq: 0.07, tau: 9, w: 0.42 };
      const t = G.t - r0.t0; if (t > HK.tau * 5) { P._hr = null; return dr.apply(this, arguments); } const env = Math.exp(-t / HK.tau), osc = Math.cos(t * HK.w), p = r0.p * r0.v, k = HH() * S(P.y);
      const a = r0.d * HK.lean * p * env * osc, ox = r0.d * HK.push * p * k * env * Math.max(0, osc), q = t < 3 ? t / 3 : Math.exp(-(t - 3) / 4), sx = 1 - HK.sq * p * q * 0.7, sy = 1 + HK.sq * p * q * 0.5;
      const ctx = G.ctx; ctx.save(); ctx.translate(P.x + ox, P.y); ctx.rotate(a); ctx.scale(sx, sy); ctx.translate(-P.x, -P.y); try { return dr.apply(this, arguments); } finally { ctx.restore(); } }; })();
})();
