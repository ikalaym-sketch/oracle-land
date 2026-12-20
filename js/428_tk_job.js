/* ==========================================================================
 * 檔案    : js/428_tk_job.js
 * 版本    : r3.818.0  (2026-12-21)　新增：武將差事（開發、訓練、城防、研究、修練、建設／升級監工）下回合回報與入帳；大成功／一般
 * 說明    : 天下爭霸——武將差事。
 *           派武將做事時只登記差事（S.JB），數值在回合結算時（JB.step，從 403 呼叫）才加上，玩家下回合開頭看到回報對話。
 *           大成功：機率看那項工作的能力（5%～40%），效果 ×1.5；沒有失敗。
 *           電腦、委任在回合結算中派的差事：要到再下一次結算才入帳（due＝t+1），跟玩家一樣隔一回合。
 *           建設：監工武將記在工程 q.sup；大成功＝工期 −1（只剩 1 回合的話改成完工時退 30% 花費）；完工時回報（JB.built）。
 *           台詞在 a/tk/job_lines.json；對話畫面在 421（CL.jobGo 出發、CL.jobRep 回報）。
 * 依賴    : 403（TK.rnd）、404（TK.devCap）、405（TK.trainAdd、TK.fortAdd）、410（TK.studyAdd）、412（TK.gainXp、TK.hs）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, JB = TK.JOB = { ai: 0 }, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n];
  JB.L = null; fetch('a/tk/job_lines.json?v=' + G.VER).then(r => r.json()).then(j => { JB.L = j; }).catch(() => {});
  const XW = () => (D().N.hero && D().N.hero.xpWork) || 0, ST = ['統率', '武力', '智力', '政治', '魅力'];
  JB.chance = (n, si) => { const v = TK.hs(n)[si] || 0; return Math.max(0.05, Math.min(0.4, (v - 40) / 150)); };
  /* 登記差事：o＝{ n, f, k, id, …, si（看哪項能力）, quiet（委任：不出對話） } */
  JB.add = function (o) { const s = S(); o.t = s.t; o.due = JB.ai ? s.t + 1 : s.t; o.big = TK.rnd() < JB.chance(o.n, o.si || 0); (s.JB = s.JB || []).push(o); return o; };
  JB.of = n => (S().JB || []).filter(o => o.n === n).pop() || null;   /* 這回合剛派的差事（給出發對話） */
  JB.step = function () { const s = S(), L = s.JB || []; s.JB = L.filter(o => o.due > s.t); for (const o of L) if (o.due <= s.t) { try { apply(o); } catch (e) { console.warn('job', o.k, e); } } };
  function rep(o, res) { const s = S(); if (o.f !== s.pf) return; const lid = o.id || (s.F[o.f] || {}).capId; if (lid && s.X[lid] && s.X[lid].city && TK.log) TK.log(lid, { k: 'jb', hn: o.n, big: o.big ? 1 : 0, r: res.join('、') }); if (o.quiet) return; (s.jr = s.jr || []).push({ n: o.n, k: o.k, it: o.item || '', big: o.big ? 1 : 0, id: o.id || (s.F[o.f] || {}).capId, res }); }
  function apply(o) { const s = S(), x = o.id ? s.X[o.id] : null, own = !x || x.o === o.f, v = o.big ? Math.round(o.v * 1.5) : o.v; let res = [];
    if (o.k === 'dev') { if (!own) return; const cap = TK.devCap(o.item), a = Math.max(0, Math.min(cap, x.dev[o.item] + v) - x.dev[o.item]); x.dev[o.item] += a; res = [TK.DEV[o.item][0] + ' +' + a]; }
    else if (o.k === 'train') { TK.trainAdd(o.f, o.tt, v); res = [TK.ttName(o.tt) + ' 訓練 +' + v]; }
    else if (o.k === 'fort') { if (!own) return; TK.fortAdd(o.id, v); res = ['城防 +' + v]; }
    else if (o.k === 'study') { TK.studyAdd(o.f, v); res = ['研發點 +' + v]; }
    else if (o.k === 'shuren') { const h = H(o.n); if (!h || h.dead) return; h.gr = h.gr || [0, 0, 0, 0, 0];
      for (const i of o.P) { const g = o.big ? 2 : 1 + (TK.rnd() < 0.5 ? 1 : 0); h.gr[i] += g; res.push(ST[i] + ' +' + g); }
      const sp = Math.min(1, o.side * (o.big ? 2 : 1)); if (TK.rnd() < sp) { const O = [0, 1, 2, 3, 4].filter(i => !o.P.includes(i)), i = O[Math.floor(TK.rnd() * O.length)]; h.gr[i] += 1; res.push(ST[i] + ' +1'); } TK.hBump(); }
    if (H(o.n) && !H(o.n).dead) TK.gainXp(o.n, XW()); rep(o, res); }
  /* 建設監工：開工時抽大成功；完工時（403 的 workStep 迴圈）回報 */
  JB.sup = function (f, q, n, c) { if (!n || !H(n)) return; const h = H(n); h.busy = 1; q.sup = n; q.f = f; q.c = c; if (TK.rnd() < JB.chance(n, 3)) { q.big = 1; if (q.left > 1) q.left--; else q.ref = 0.3; } if (f === S().pf) JB.last = { n, k: q.k === 'b' && q.to === 1 ? 'build' : q.k === 'b' || q.k === 'hm' ? 'up' : 'site', it: q.b || '' }; };
  JB.built = function (id, q) { if (!q.sup) return; const s = S(), x = s.X[id], res = []; if (q.ref && q.c && x && x.o === q.f) { for (const r in q.c) { const a = Math.round(q.c[r] * q.ref); if (a) { s.F[q.f].res[r] = (s.F[q.f].res[r] || 0) + a; res.push('退回 ' + TK.RN[r] + ' ' + a); } } }
    const bn = q.b && D().N.bld[q.b] ? D().N.bld[q.b].n : q.k === 'pb' ? '產出建物' : q.k === 'lv' ? '據點' : q.k === 'city' ? '升城' : ''; res.unshift(bn + (q.to ? ' Lv' + q.to : '') + ' 完工');
    if (q.big && !q.ref) res.push('提早完工');
    if (H(q.sup) && !H(q.sup).dead) TK.gainXp(q.sup, XW()); rep({ n: q.sup, f: q.f, id, k: q.k === 'b' && q.to === 1 ? 'build' : q.k === 'b' || q.k === 'hm' ? 'up' : 'site', item: q.b || '', big: q.big, quiet: 0 }, res); };
})();
