/* ==========================================================================
 * 檔案    : js/261_soma_wpn.js
 * 版本    : r3.682.0  (2026-12-11)　普攻手感 v2 第二批：打刀、薙刀改 4 段（打刀第 4 段突刺收刀、薙刀第 3 段迴旋）；節奏對比（第二段較快、4 段武器第三段稍慢帶預備）；近戰收招開頭定住 6～8 格＋刀上金光再出手；打刀收招倍率 1.6→1.4、薙刀 1.9→1.7（補 4 段的總傷害）；野太刀刀光池加入長柄逆袈裟
 * 舊版    : r3.666.0  (2026-12-11)　蒼真六武器調色（對齊新外觀畫風：黑線 0.02、中間調 0.93、對比 1.02、飽和 0.92、暖 4、紅轉紅棕 10）；調色版在 a/p/g/，原圖保留；測試頁工具可開關
 * 舊版    : r3.418.0  (2026-12-05)　薙刀／長槍／和弓／火槍新動作圖接上（普攻改 3 段、節奏照動作圖、槍口／出箭點照新圖）
 * 舊版    : r3.412.0  (2026-12-04)　新增：蒼真打刀／野太刀新動作圖（30 段標準動作）接上
 * 說明    : ・圖集 w_katana／w_nodachi（v3）：舊招式名稱對到新標準動作（普攻 attack_1～3、招式 dash_attack／sweep／thrust…），見打包腳本對照表。
 *           ・普攻：打刀改 3 段（一段、二段、重擊），出手／可接續／收招時間照動作圖（收招格畫在圖裡 → 不再另外鎖 0.1 秒）。
 *             打刀 0.40／0.40／0.80 秒；野太刀 0.60／0.65／1.35 秒。重擊倍率不變。
 *           ・刀光錨點：圖集 tip 欄（逐格刀尖，換算成舊錨點單位）優先，沒有才用舊表。
 *           ・r3.419.0：夥伴身高倍率（颯 1.04、葛葉 0.99、茨木 1.20、建御雷 1.20）；小雪 0.96 改在 68_xue、雪 194_ng2。
 * 依賴    : 13_weapons（W.BY／bladePt）、55_wpn_v2（bladePt 舊表）、244_rhythm（G.RHYTHM.T）
 * ========================================================================== */
'use strict';
(function () {
  const W = G.WPN, H = G.H, SC = G.SC; if (!W) return;
  const v3 = () => { const u = W.unit && W.unit(); return u && u.v3 ? u : null; };
  /* 普攻 3 段 */
  const FIN = { katana: 'normal_3', nodachi: 'normal_3', naginata: 'combo_finisher_2', yari: 'combo_finisher_1', yumi: 'combo_finisher_1', teppo: 'combo_finisher_1' };
  for (const w in FIN) if (W.BY && W.BY[w]) W.BY[w].combo = ['normal_1', 'normal_2', FIN[w]];
  /* r3.682.0：打刀、薙刀改 4 段（打刀：袈裟→逆袈裟→橫一文字→突刺收刀；薙刀：橫薙→返し→迴旋→挑上） */
  if (W.BY && W.BY.katana) W.BY.katana.combo = ['normal_1', 'normal_2', 'normal_3', 'combo_finish_1'];
  if (W.BY && W.BY.naginata) W.BY.naginata.combo = ['normal_1', 'normal_2', 'normal_3', 'combo_finisher_2'];
  /* 普攻時間軸（85_normal MV2.N）原本對 4 段：薙刀／長槍拿掉第 3 段（留收尾重擊）；火槍改成 一段、一段、散彈收尾 */
  (function nfix(n) { const N = G.MV2 && G.MV2.N; if (!N || !N.naginata || !N.yari || !N.teppo) { if ((n || 0) < 300) setTimeout(() => nfix((n || 0) + 1), 50); return; }
    for (const w of ['yari']) {   /* r3.682.0：薙刀保留第 3 段（迴旋） */ const L = N[w]; if (L.length === 4 && !L._s3) { L.splice(2, 1); L._s3 = 1; } }
    const T = N.teppo; if (T.length === 2 && !T._s3) { T.splice(1, 0, T[0]); T._s3 = 1; } })();
  /* 節奏：播放長度＝動作圖長度、收招不另外鎖 */
  (function rt() { const R = G.RHYTHM; if (!R) return setTimeout(rt, 60);
    Object.assign(R.T.katana, [0.40, 0.40, 0.80, 0, 1.6]); Object.assign(R.T.nodachi, [0.60, 0.65, 1.35, 0, 2.2]);
    Object.assign(R.T.naginata, [0.55, 0.55, 1.20, 0, 1.9]); Object.assign(R.T.yari, [0.45, 0.45, 1.05, 0, 1.8]); Object.assign(R.T.yumi, [0.50, 0.50, 1.10, 0, 1.8]); Object.assign(R.T.teppo, [0.55, 0.55, 1.40, 0, 2.3]); })();
  /* 刀尖錨點 */
  const OLDREF = { katana: 125.3, nodachi: 127.8, naginata: 133.2, yari: 124.2, yumi: 137.2, teppo: 134.3 };
  const bp0 = W.bladePt;
  W.bladePt = function () { const u = v3(), a = H.act; if (!u || !a || !u.tip || !OLDREF[W.curId()]) return bp0.apply(this, arguments);
    const L = u.tip[a.name]; if (!L) return bp0.apply(this, arguments);
    const fr = G.heroFrame(), i = a.r.f.indexOf(fr); if (i < 0) return null; let p = L[i];
    for (let d = 1; !p && d < L.length; d++) p = L[i - d] || L[i + d];
    if (!p) return null; const sc = G.HERO_H * SC.depth(H.y) / OLDREF[W.curId()] * W.HERO_K;
    return [H.x + H.face * p[0] * sc, H.y - (H.hop || 0) + p[1] * sc]; };
  /* 槍口／出箭點：火槍 muzzle_px、和弓 release_px（打包時存在 tip 欄） */
  const mz0 = W.muzzle; if (mz0) W.muzzle = function () { const u = v3(), a = H.act; if (!u || !a || !u.tip || !u.tip[a.name] || !(W.curId() === 'teppo' || W.curId() === 'yumi')) return mz0.apply(this, arguments); return W.bladePt(); };
  /* r3.419.0：主角放大後，夥伴身高跟著調（對主角：颯 0.95、葛葉 0.90、茨木 1.10、建御雷 1.10；汐音、白丸、賴光、役小角不變） */
  (function pr(n) { const D = G.PARTY && G.PARTY.DEF; if (!D || !D.ibaraki) { if ((n || 0) < 300) setTimeout(() => pr((n || 0) + 1), 50); return; }
    const R = { hayate: 1.04, kuzuha: 0.99, ibaraki: 1.2, takemikazuchi: 1.2 }; for (const k in R) if (D[k]) D[k].ratio = R[k]; })();
  G.SOMAW = { v3 };
  /* r3.666.0：測試頁「主角調色」開關（對齊新外觀畫風；切換後重新載入） */
  (function hkT() { const I = G.ID; if (!I || !I.page) return setTimeout(hkT, 400); if (I.page._hg) return; const p0 = I.page; I.page = function (k, u) { const r = p0.apply(this, arguments); if (k !== 'tools') return r;
      try { const HG = G.HGRADE; if (HG) { u.head('主角畫風'); u.grid([['主角調色：' + (HG.on() ? '開（點一下關閉）' : '關（點一下開啟）'), () => { HG.set(!HG.on()); try { G.SAVE.flush(); } catch (e) {} G.UI.toast('重新載入中…'); setTimeout(() => location.reload(), 400); }]]); } } catch (e) {} return r; }; I.page._hg = 1; })();
})();
