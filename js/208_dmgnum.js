/* ==========================================================================
 * 檔案    : js/208_dmgnum.js
 * 版本    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.349.0  (2026-12-01)　減負：友軍傷害數字簡化（不出會心／一閃、最多 8 個）、數字淡出不再逐格合成、連擊光暈拿掉、介面圖示縮圖快取、背景中品質、音效殘響縮短＋聲道 8、自動畫質不再來回切換＋手機開局 1 級＋畫質低中對應、新增效能監看
 * 舊版    : r3.340.0  (2026-12-01)　合戰改版＋全遊戲減負：分批出兵（3/4/5 隻、死光即出否則 10 秒、場上上限 26）、範圍命中合併效果、左下面板五頁（建兵令略升）、建築資訊小卡（轉向）、建造時鏡頭拉遠、兵糧所改救護所；霧帶低解析合成、色調快取、自動畫質、可走判定快取
 * 舊版    : r3.317.0  (2026-12-02)　傷害數字重做（打擊感第 3 點，照挑選結果）
 * 說明    : 傷害數字的登記與其他文字。
 *           1. 打中敵人時登記給 209（G.INK.add），多段招式打完把總和交給 209（G.INK.total）；會心、一閃、合計的樣子都在 209。
 *           2. 受傷（主角、夥伴）：紅字先抖一下再往下沉，跟打敵人的數字方向相反。
 *           3. 文字（獲得、掉落、狀態）照舊往上飄；墨字圖還沒載好時，傷害先用這裡的一般字。
 *           ・抖動：6 組型態隨機抽（左右、上下、斜向、雙拍、繞圈、亂數），一律由大到小衰減，最大約 2～3 像素。
 *           ・夥伴被打：跟敵人一樣有後仰、推開、壓扁再回正的受擊反應（206 同一套彈簧，幅度較小）。
 * 依賴    : 03_actors（drawFx 呼叫 DNUM.draw、damageOni 推 NUMS、hurtHero）、49_party（hurt／draw）、206_hitreact（彈簧參數 HREACT.K）
 * ========================================================================== */
(function () {
  'use strict';
  const H = G.H, HH = () => G.HERO_H, S = y => G.SC.depth(y), rnd = (a, b) => a + Math.random() * (b - a);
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
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || G.AOE) return d0.apply(this, arguments); const h0 = e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments); if (!(e.hp < h0)) return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null;
      const al = (opt && (opt.party || opt.rune)) || G._bleedTick ? 1 : 0, dead = e.st === 'dead' || e.hp <= 0;
      if (nn && !nn.hurt && !nn.gold && !nn.col && typeof nn.v === 'number') { G.INK.add(e, nn, al, dead); }
      /* 多段招式合計（主角的技能、奧義） */
      const a = H.act; if (a && !(opt && opt.party) && (a.kind === 'skill' || a.kind === 'ult')) { const s = a._sum || (a._sum = { d: 0, n: 0, x: 0, y: 0 }); s.d += Math.max(0, h0 - Math.max(0, e.hp)); s.n++; if (dead && nn && nn.crit) s.kc = 1; s.x = e.x; s.y = e.y; DN.sa = a; }
      return r; }; })();
  function sumOut(a) { const s = a && a._sum; if (!s || s.n < 2 || s.d <= 0) return; a._sum = null; G.INK.total(s); }
  (function hkS() { if (!G.heroStep) return setTimeout(hkS, 50); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); if (DN.sa && H.act !== DN.sa) { sumOut(DN.sa); DN.sa = null; } return r; }; })();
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
  (function hkP() { const PY = G.PARTY; if (!PY || !PY.hurt || !PY.draw) return setTimeout(hkP, 100);
    const h0 = PY.hurt; PY.hurt = function (P, atk, srcX) { const hp = P && P.hp, r = h0.apply(this, arguments); if (P && P.hp < hp) { const d = Math.sign(P.x - (srcX === undefined ? P.x - 1 : srcX)) || 1, R = P._hr; P._hr = { t0: G.t, p: Math.min(1.8, (R && G.t - R.t0 < 8 ? R.p * 0.6 : 0) + 0.8), d, v: rnd(0.8, 1.2) }; } return r; };
    const dr = PY.draw; PY.draw = function (P) { const r0 = P && P._hr; if (!r0 || P.st === 'down') return dr.apply(this, arguments); const HK = (G.HREACT && G.HREACT.K) || { lean: 0.13, push: 0.07, sq: 0.07, tau: 9, w: 0.42 };
      const t = G.t - r0.t0; if (t > HK.tau * 5) { P._hr = null; return dr.apply(this, arguments); } const env = Math.exp(-t / HK.tau), osc = Math.cos(t * HK.w), p = r0.p * r0.v, k = HH() * S(P.y);
      const a = r0.d * HK.lean * p * env * osc, ox = r0.d * HK.push * p * k * env * Math.max(0, osc), q = t < 3 ? t / 3 : Math.exp(-(t - 3) / 4), sx = 1 - HK.sq * p * q * 0.7, sy = 1 + HK.sq * p * q * 0.5;
      const ctx = G.ctx; ctx.save(); ctx.translate(P.x + ox, P.y); ctx.rotate(a); ctx.scale(sx, sy); ctx.translate(-P.x, -P.y); try { return dr.apply(this, arguments); } finally { ctx.restore(); } }; })();
})();
