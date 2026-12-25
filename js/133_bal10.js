/* ==========================================================================
 * 神諭之地 重製版 — 133_bal10.js
 * Version : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.567.0  (2026-12-09)　打怪節奏④：小型事件加量且剩 2 隻就出下一波、單隻事件帶手下、精英機率提高、連擊給經驗加成
 * 舊版    : r3.555.0  (2026-12-08)　JS整理⑩：平衡檔 8→5（123併入122、135併入133、296併入284）
 * 舊版    : r3.469.0  (2026-12-01)　戰鬥平衡契約：標準主角表反推雜兵（5 下、7%）、敵人減傷（等級 10→30→50%＋難度＋級距，上限 90%）、級距 ±3%／5 級、章節等級（底線／固定、頭目固定+5、外傳整區）、難度改等級倍率（0.85/1/1.2/1.5/2）並拿掉血攻防倍率、轉生先加再乘、經驗級距加成與前期升級需求
 * 舊版    : r3.312.0  (2026-12-01)　軍功裝備 4 件（采配／陣羽織／軍配／旗指物）；真三神器與軍功裝備等級隨主角成長（含詞條）
 * 舊版    : r3.105.0  (2026-11-26)
 * 變更    : r3.105.0 新增。平衡第 10 步：經驗依等級差、自動分解。
 *           ・經驗等級差（擊殺經驗，含難度加成）：
 *             敵人比主角高 → 每高 1 級 +3%，最多 +30%。
 *             敵人比主角低 10 級以上 → 第 10 級起每低 1 級 −10%，最低 10%（低 9 級以內不扣）。
 *           ・自動分解（選單 › 系統 › 設定「自動分解」：關／凡品／良品以下／精品以下）：
 *             撿到符合品質、沒有套裝的裝備直接換成錢（精品另給精煉石 1）；3 秒內合併成一則提示。
 *           ・另見：07_rpg 裝備 100 級以後每級 +1.2%；03_actors 傷害數字「萬」。
 * 存檔    : save.autoSalv（0～3）。
 * 依賴    : 07_rpg（onKill／gainExp／addItem／value／QUAL）、16_growth（設定頁 G.SET_EXTRA）、105_forge2（精煉石 rpg.fm.stone）。
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG; if (!R) return;
  /* ---------- 經驗等級差 ---------- */
  function expK(elv) { const lv = (R.d() && R.d().lv) || 1, d = (elv || 1) - lv; if (d > 0) return 1 + Math.min(0.15, Math.round(d / 5) * 0.03);   /* r3.469.0：每 5 級一級距 +3%、上限 15% */ if (d <= -10) return Math.max(0.1, 1 - (-d - 9) * 0.1); return 1; }
  const k0 = R.onKill; R.onKill = function (e) { const k = e && !e.train ? expK(e.lv) * (1 + (G.INK && G.INK.expBonus ? G.INK.expBonus() : 0)) : 1; if (k === 1) return k0.apply(this, arguments);   /* r3.567：乘上連擊經驗加成 */
    const g0 = R.gainExp; R.gainExp = function (n) { return g0.call(R, Math.max(1, Math.round(n * k))); }; try { return k0.apply(this, arguments); } finally { R.gainExp = g0; } };
  /* ---------- 自動分解 ---------- */
  const AS = ['關', '凡品', '良品以下', '精品以下'], lvA = () => G.SAVE.data.autoSalv | 0;
  let acc = null;
  const ad0 = R.addItem; R.addItem = function (it) { const m = lvA(); if (!it || !m || it.set || it.lk || it.uq || it.kzg || it.q > m - 1) return ad0.apply(this, arguments);
    const g = R.value(it), d = R.d(); d.gold += g; let st = 0; if (it.q >= 2) { const f = d.fm || (d.fm = { stone: 0, guard: 0, luck: 0 }); f.stone = (f.stone || 0) + 1; st = 1; } G.SAVE.markDirty();
    if (!acc) { acc = { n: 0, g: 0, st: 0 }; setTimeout(() => { const a = acc; acc = null; if (a && a.n) G.UI.toast('自動分解 ' + a.n + ' 件　錢 +' + a.g + (a.st ? '　精煉石 +' + a.st : '')); }, 3000); }
    acc.n++; acc.g += g; acc.st += st; return true; };
  G.SET_EXTRA = (G.SET_EXTRA || []).concat([() => ['自動分解', AS[lvA()], () => { G.SAVE.data.autoSalv = (lvA() + 1) % 4; G.SAVE.markDirty(); G.UI.toast(lvA() ? '自動分解：' + AS[lvA()] : '自動分解：關'); }]]);
  G.BAL10 = { expK };
})();

/* ===== r3.555 合併：原 135_bal12.js 全文（逐字搬入；中間只有 134_econ，它不碰頭目目標選擇。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const H = G.H, gi = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1);
  const glare = e => { if (gi() < 3 || !(e && (e.bb || e.boss))) return false; const ph = (G.t + (e.idx || 0) * 97) % 540; if (ph === 0 && e.st !== 'dead') G.NUMS.push({ x: e.x, y: e.y - G.HERO_H * (e.size || e.ratio || 1) * G.SC.depth(e.y) - 16, v: '怒視', t: 0, col: '#ff7a5a' }); return ph < 180; };
  (function hook() { const PY = G.PARTY; if (!PY || !PY.targetOf) return setTimeout(hook, 80); if (PY.targetOf._glare) return;
    const t0 = PY.targetOf; PY.targetOf = function (e) { return glare(e) ? H : t0.apply(this, arguments); }; PY.targetOf._glare = 1; })();
  G.BAL12 = { glare };
})();
} catch (e) { console.error('133_bal10 原135_bal12段', e); }
