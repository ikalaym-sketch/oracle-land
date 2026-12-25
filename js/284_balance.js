/* ==========================================================================
 * 檔案    : js/284_balance.js
 * 版本    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.805.0  (2026-12-18)　雜兵／精英血量：契約5→6刀、×(1+0.017×巔峰等級)；精英血量不再額外×1.5（攻擊照舊）
 * 舊版    : r3.794.0  (2026-12-17)　整體難度上調：雜兵血量×3.4、頭目×3.0（實測校正）；等級倍率 困難1.5／修羅2／無間4；難度等級差不算級距；精英血攻再×1.5；獎勵等級上限主角+10／20／30
 * 舊版    : r3.763.0  (2026-12-15)　神州大陸頭目（sz_）照外傳級 300 秒
 * 說明    : 一、標準主角表 STD：每個等級「一般玩家的裝備」（照遊戲實際掉落規則，依該等級前後打怪掉到的件數、每部位取最好的一件，15 次取中位數），
 *               主角的攻擊、生命、減傷（def/(def+DEFK)）。量測腳本：scratchpad stdhero.js（改掉落或裝備後重跑、貼回 STD）。
 *           二、雜兵契約（普通難度、同等級、標準主角）：普通攻擊 5 下打死、被打一下扣 7%。
 *               雜兵血量 ＝ 5 × 標準攻擊 × 1.4（實測普通攻擊平均倍率，含暴擊）×（1 − 基礎減傷）÷ EHP（03 再乘 EHP）。
 *               雜兵攻擊 ＝ 0.07 × 標準生命 ÷（1 − 主角減傷）。各族群（131 CLS）、大小、精英、頭目倍率照舊另乘。
 *               G.LVS（敵人、合戰士兵、英靈、守軍共用的成長曲線）改成照這張表，兩邊一起對齊。
 *           三、敵人減傷 ＝ 等級基礎（1 級 10% → 100 級 30% → 300 級 50%，之後 50%）＋ 難度（輕鬆 −5／普通 0／困難 +10／修羅 +20／無間 +30%）
 *               ＋ 級距（敵人比主角高：每級距 +3%；比主角低：每級距 −3%），合計 0～90%。換算回 def（傷害公式 def/(def+80)）。
 *           四、級距：等級差四捨五入到 5 級一級（差 3～7＝1 級距、8～12＝2…），每級距敵人攻擊 ±3%、減傷 ±3%，最多 ±50%。
 *           五、章節等級（方案 A）：主線整章共用「底線／固定」——主角低於底線＝底線、在中間＝主角等級、高於固定＝固定；頭目＝固定＋5。
 *               外傳整區共用：北歐 60／80、對馬 80／92、吸血鬼 80／92、希臘 92／100。
 *               轉生等級先加（＋20／＋50／＋75／＋100），再乘難度等級倍率（輕鬆 0.85／普通 1／困難 1.2／修羅 1.5／無間 2）。
 *           六、難度原本的血、攻、防倍率拿掉（73 表改 1）；速度、精英機率、狂暴、掉落照舊。
 * 依賴    : 03_actors（G.LVS、spawnOni、EHP）、73_diff（GDIFF）、139_foeai（lvOf 改呼叫本檔）、144_rebirth（REBIRTH.bonus）、265_gdlv（外傳等級改本檔）
 * ========================================================================== */
'use strict';
(function () {
  /* ---------- 一、標準主角表（等級, 攻擊, 生命, 主角減傷） ---------- */
  const STD = [[1, 25, 121, 0.06], [5, 42, 193, 0.09], [10, 70, 294, 0.11], [15, 107, 374, 0.12], [20, 160, 464, 0.12], [25, 207, 662, 0.19], [30, 273, 848, 0.21],
    [40, 453, 1134, 0.24], [50, 616, 1607, 0.30], [60, 745, 2089, 0.34], [70, 904, 2691, 0.37], [80, 1073, 3098, 0.37], [90, 1365, 3622, 0.37], [100, 1678, 4293, 0.42],
    [130, 1981, 6066, 0.45], [160, 2175, 6355, 0.44], [200, 2589, 7391, 0.39], [250, 2751, 8780, 0.36]];
  function std(L) { L = Math.max(1, L); let a = STD[0], b = STD[STD.length - 1]; if (L >= b[0]) { const r = L / b[0]; return [b[1] * r, b[2] * r, b[3]]; }
    for (let i = 1; i < STD.length; i++) if (L <= STD[i][0]) { a = STD[i - 1]; b = STD[i]; break; } const t = (L - a[0]) / ((b[0] - a[0]) || 1); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; }
  /* ---------- 二、三、契約與減傷 ---------- */
  const HITS = 5, PCT = 0.07, HK = 1.4;
  const baseMit = L => L <= 100 ? 0.10 + 0.20 * (Math.max(1, L) - 1) / 99 : L <= 300 ? 0.30 + 0.20 * (L - 100) / 200 : 0.50;
  const DMIT = [-0.05, 0, 0.10, 0.20, 0.30], DLV = [0.85, 1, 1.5, 2, 4];   /* r3.794.0：等級倍率 困難 1.2→1.5、修羅 1.5→2、無間 2→4 */
  /* r3.794.0：實測校正——標準主角表只算掉落裝備，實際玩家（熟練度、暴擊、職業等）普攻 2～3 下就打死雜兵、一招打掉 1.5 隻。
   *   雜兵血量 ×3.4（實測正常玩家普攻約 9 下）、頭目血量 ×3.0（實測普攻每秒輸出約為契約的 3 倍）。精英另外 ×1.5 血量與攻擊（見下方）。 */
  const CAL = 3.4, ELK = 1.5, RCAP = [0, 0, 10, 20, 30];
  const ELH = 1;   /* r3.805.0：雜兵契約 5→6 刀（只套敵人，不動盟友／士兵共用的 LVS）；巔峰每級 +1.7% 血量（實測：巔峰 100 名物全身，普通雜兵 7～9 刀） */
  const di = () => { const v = G.SAVE && G.SAVE.data ? G.SAVE.data.gdiff : 1; return v === undefined ? 1 : Math.max(0, Math.min(4, v)); };
  const defOf = m => 80 * m / Math.max(0.05, 1 - m);
  /* ---------- r3.832.0：實力表 ----------
   * 用「每個等級的一般裝備」（5 級凡品 → 15 良 → 30 精 → 65 稀 → 100 稀 +22 → 巔峰 50／100 傳說 → 巔峰 200 神話，六把武器平均）實測主角輸出與承傷，重定敵人。
   *   MH 雜兵有效血量（扣減傷前；普通難度約普攻 8～10 刀、武技一招不死） MA 雜兵攻擊（普通約挨 14～21 下倒）
   *   BF 主角全循環每秒輸出（普攻＋武技＋招式＋奧義） BA 主角「被打 1 點攻擊扣幾成」的倒數（生命 ÷ 承傷率）
   *   巔峰：血 PH、攻 PA、頭目血 PB 依「算進去的巔峰」放大。
   *   r3.846.0：算進去的巔峰＝主角巔峰 × KP（輕鬆、普通 0；困難 25%；修羅 50%；無間 100%）。原本每個難度都全算，巔峰越高雜兵越硬、打得越痛，普通也打不動。
   *             65 級以後的四張表照「稀品 +10」重定（原本照 +12～+22，第 8～12 章每章都硬一大截）。天下爭霸的仗照舊表（TBL.o）。
   *   DR／DA：各難度的有效血量、攻擊倍率（輕鬆、普通、困難、修羅、無間）。 */
  const lerp = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } const a = T[T.length - 2], b = T[T.length - 1]; return b[1] + (b[1] - a[1]) * (x - b[0]) / (b[0] - a[0]); };
  const MH = [[1, 457], [5, 790], [10, 1368], [15, 2112], [20, 3400], [30, 7864], [45, 15152], [65, 39000], [85, 78000], [92, 112000], [100, 190000]],
    MA = [[1, 14.8], [5, 24], [10, 44], [15, 60], [20, 85], [30, 213], [45, 393], [65, 900], [85, 1700], [92, 2250], [100, 3200]],
    BF = [[1, 70], [5, 177], [10, 455], [15, 711], [20, 1162], [30, 2783], [45, 5775], [65, 16600], [85, 30300], [92, 43700], [100, 73900]],
    BA = [[1, 129], [5, 278], [10, 653], [15, 1014], [20, 1528], [30, 3829], [45, 7469], [65, 18000], [85, 34000], [92, 46200], [100, 67200]],
    TBL = { n: { MH, MA, BF, BA }, o: { MH: MH.slice(0, 7).concat([[65, 46000], [85, 120000], [100, 245000]]), MA: MA.slice(0, 7).concat([[65, 954], [85, 2131], [100, 3426]]), BF: BF.slice(0, 7).concat([[65, 19547], [85, 46580], [100, 95355]]), BA: BA.slice(0, 7).concat([[65, 19080], [85, 42626], [100, 71945]]) } },
    KP = [0, 0, 0.25, 0.5, 1], tkOn = () => !!(G.TK && G.TK.KZ && (G.TK.KZ.on === true || G.TK.KZ.c)), T9 = () => tkOn() ? TBL.o : TBL.n, kp = ci => tkOn() ? 1 : KP[ci],
    PH = [[0, 1], [50, 2.36], [100, 3.65], [200, 7.5]], PB = [[0, 1], [50, 2.63], [100, 4.39], [200, 8.31]], PA = [[0, 1], [50, 1.55], [100, 2.07], [200, 3.43]],
    DR = [0.75, 1, 1.4, 1.9, 2.75], DA = [0.7, 1, 1.25, 1.5, 1.9], TYH = 1.6, TYA = 1.64;
  const pkOf = () => (G.RPG && G.RPG.d() && G.RPG.d().pk) || 0;
  /* 地圖等級超過 100（轉生、神州）時，不足的巔峰照地圖等級補；有的地圖等級是照主角（本級＋巔峰）定的，那一部分的巔峰也照 KP 打折 */
  const pkAt = (L, own, ci) => { const P = pkOf(), k = kp(ci); if (!own && P && L >= baseLv() + P - 6) L -= P * (1 - k); return Math.max(P * k, L - (own ? 100 : 112), 0); };
  const L0 = Object.assign({}, G.LVS);
  G.LVS.hp = L => CAL * HITS * std(L)[0] * HK * (1 - baseMit(L)) / (G.EHP || 2.5);
  G.LVS.atk = L => { const s = std(L); return PCT * s[1] / (1 - s[2]); };
  G.LVS.def = L => defOf(baseMit(L));
  /* ---------- 四、級距 ---------- */
  const heroLv = () => (G.RPG && G.RPG.effLv ? G.RPG.effLv() : (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1);
  const baseLv = () => (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1;
  const band = d => Math.max(-16, Math.min(16, Math.sign(d) * Math.round(Math.abs(d) / 5)));   /* 差 3～7＝1、8～12＝2…；±16 級距＝±48%（上限 50%） */
  /* r3.472.0：挑戰內容（副本、合戰、丘陵合戰）用自己的難度：傳送役 普通／困難／地獄／無間 → 等級 ×1／×1.2／×1.5／×2、減傷 0／+10／+20／+30%（不疊全域難度）；丘陵合戰固定修羅級 */
  const WOFF = { 0: 1, 12: 2, 28: 3, 45: 4 }, wIdx = D => (D && WOFF[D.off]) || (D && D.i !== undefined ? Math.min(4, D.i + 1) : 1), wmul = D => DLV[wIdx(D)] || 1;
  const SC0 = () => G.SC;
  function ctxOwn(e) { try { if (e._rg || (G.RGWAR && G.RGWAR.on && G.RGWAR.on())) return 3; const K = G.KASSEN; if (K && K.c && !K.c.done && K.c.w && G.SC.id === K.c.id) return wIdx(K.c.w.diff);
      const d = G.SC.def; if (d && d.dungeon && G.SAVE.data.diff) return wIdx(G.SAVE.data.diff); const c = G.EV && G.EV.cur; if (c && c.war && c.w && c.w.diff) return wIdx(c.w.diff); } catch (x) {} return null; }
  const ctxIdx = e => { const w = ctxOwn(e); return w == null ? di() : w; };
  /* r3.832.0：只有「等級真的乘過難度倍率」的地方才除回來（主線與外傳地圖、副本、合戰、丘陵合戰）；神州、龍篇、八絃蛛窟、黃泉淨化之地、月下渡口等地圖是「取地圖與主角較高者＋難度」，沒有乘過，原本照除 → 被當成低 100 多級、減傷與攻擊大減 */
  function lvK(e) { if (range(SC0().id)) return DLV[ctxIdx(e)] || 1; const w = ctxOwn(e); return w == null ? 1 : DLV[w] || 1; }
  /* r3.832.0：同一張圖、同等級的雜兵，血與攻被放大幾倍（地圖友軍 281 照這個比例跟著放大，友軍跟敵人互打的強弱不變） */
  function foeK(lv) { const e = { lv: Math.max(1, lv || 1) }, own = !!range(SC0().id), Lb = Math.max(1, e.lv / lvK(e)), ci = ctxIdx(e), L = Math.min(100, Lb), pk = pkAt(Lb, own, ci), T = T9(), m0 = Math.max(0, Math.min(0.9, baseMit(e.lv) + DMIT[ci]));
    return [lerp(T.MH, L) * lerp(PH, pk) * DR[ci] * (1 - m0) / (G.LVS.hp(e.lv) * TYH), lerp(T.MA, L) * lerp(PA, pk) * DA[ci] / (G.LVS.atk(e.lv) * TYA)]; }
  (function hk() { if (!G.spawnOni || !G.FOEAI) return setTimeout(hk, 60); const sp0 = G.spawnOni;
    G.spawnOni = function () { const e = sp0.apply(this, arguments); if (!e || e.bb || e.boss) return e; try {
        const own = !!range(SC0().id), Lb = Math.max(1, (e.lv || 1) / lvK(e));
        if (!e._pkH && !(e.hwObj || e.kz || e.train || e.ally)) { e._pkH = 1;   /* r3.832.0：雜兵／精英的血、攻照實力表（體型、種類、精英的係數照乘）；頭目、合戰士兵不套 */
          const [k, ka] = foeK(e.lv);
          e.hpMax = Math.max(1, Math.round(e.hpMax * k)); e.hp = Math.max(1, Math.round(e.hp * k)); e.atk = Math.max(1, Math.round(e.atk * ka)); }
        const b = band(Math.round(Lb) - (own ? baseLv() : Math.min(heroLv(), Math.max(baseLv(), Math.round(Lb))))),   /* r3.832.0：只跟主角本級比，巔峰不再讓敵人降級（神州等取高者的地圖，敵人比主角＋巔峰還高時才算往上的級距） */   /* r3.794.0：難度造成的等級差不算級距（只算地圖本身比主角高或低） */ m = Math.max(0, Math.min(0.9, baseMit(e.lv || 1) + DMIT[ctxIdx(e)] + 0.03 * b)); e.def = defOf(m); if (own && range(SC0().id) === CH[1]) e.xlv = Math.max(5, e.lv || 1);   /* 第 1 章的怪等級降了，經驗照原本 5 級給，升級不變慢 */ e._band = b; if (b) e.atk = Math.round(e.atk * Math.max(0.5, 1 + 0.03 * b)); } catch (x) {} return e; }; })();
  /* ---------- 五、章節等級 ---------- */
  /* r3.848.0：第 1 章底線 5 → 1（新存檔 1～4 級時，怪跟主角同級；原本一律 5 級，1 級主角 7 下就倒） */
  const CH = [null, [1, 10], [10, 15], [15, 20], [24, 29], [33, 38], [42, 47], [51, 56], [60, 65], [69, 74], [78, 83], [87, 92], [95, 100]];
  const GD = { G: [60, 80], T: [80, 92], E: [80, 92], O: [92, 100] };
  function range(id) { if (!id) return null; let m = /^W_R(\d\d)_/.exec(id); if (m) return CH[+m[1]] || null;
    m = /^E(\d\d)_(\d)(B?)$/.exec(id); if (m) { const r = CH[+m[1]]; if (!r) return null; const a = 3 + (m[3] || ((+m[1] === 2 || +m[1] === 5) && m[2] === '2') ? 3 : 0); return [r[0] + a, r[1] + a]; }   /* r3.507.1：探索、祕境也用底線／固定（該章 +3，深處再 +3） */ m = /^([GTEO])\d\d$/.exec(id); return m ? GD[m[1]] : null; }
  const rb = () => (G.REBIRTH && G.REBIRTH.bonus()) || 0;
  /* r3.832.0：困難以上，舊章節、外傳的敵人至少跟主角同級（再加轉生、乘難度倍率）；輕鬆、普通照章節上限 */
  const hLv = () => di() >= 2 ? baseLv() : 0;
  const mapLv = id => { const r = range(id); if (!r) return null; return Math.max(1, Math.round((Math.max(r[0], Math.min(r[1], baseLv()), hLv()) + rb()) * DLV[di()])); };
  const bossLv = id => { const r = range(id); if (!r) return null; return Math.max(1, Math.round((Math.max(r === CH[1] ? Math.min(r[1], baseLv() + 1) : r[1], hLv()) + 5 + rb()) * DLV[di()])); };   /* r3.848.0：第 1 章頭目也跟主角走（實力＝主角＋1 級，最高照舊 10 級）；原本 2 級就要打 15 級的鎌鼬 */
  function fix() { const S = G.D && G.D.scenes; if (!S) return; for (const id in S) { const d = S[id]; if (!d || d._lv2 || !range(id)) continue;
      let base = d.lv; Object.defineProperty(d, 'lv', { configurable: true, enumerable: true, get: () => mapLv(id), set(v) { base = v; } }); Object.defineProperty(d, '_lv2', { value: 1 }); d._lvDesign = () => base; } }
  const en0 = G.SC.enter.bind(G.SC); G.SC.enter = function () { try { fix(); } catch (e) {} return en0.apply(this, arguments); };
  (function hkb() { if (!G.ASSET || !G.ASSET.boot) return setTimeout(hkb, 50); const b0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => b0().then(r => { try { fix(); } catch (e) {} return r; }); })();
  setTimeout(() => { try { fix(); } catch (e) {} }, 1500);
  /* ---------- 七、頭目契約（r3.665.0；r3.832.0 起血、攻改照實力表，見下方 bossE／bossA；下面這段是舊算法的說明）：普通難度、同等級標準主角「持續普攻」幾秒打倒（小頭目 60／章節 180／外傳 300／隱藏 420 秒）
   *   標準普攻輸出＝標準攻擊 × 1.4（含暴擊）× 每秒 2 下（打刀實測 1.98）；頭目減傷＝等級基礎＋難度（同雜兵），所以普通難度剛好是目標秒數，
   *   困難以上靠等級倍率（×1.2／1.5／2）＋減傷（+10／20／30%）自然變長。攻擊：招式倍率 1＝打掉標準主角 10% 生命（扣主角減傷前），依級別 ×0.9／1／1.1／1.2。
   *   套用：B.start 開打時（全部頭目引擎的頭目、世界頭目、五條再戰）；spawnOni 做出來的頭目（蘇爾特、霜巨人王、合戰大將、嵐丸殘影、野外首領）呼叫 G.BAL.applyBoss。多隻同場按原本血量比例分總血量。 */
  const TTK = { mini: 60, ch: 180, gd: 300, hid: 420 }, AK = { mini: 0.9, ch: 1, gd: 1.1, hid: 1.2 };
  const MINI = /^(kama|ibaraki|ezo_shadow|mb_|gojo_benkei|fumu_|t_)/;
  const tierOf = id => /^h_/.test(id) ? 'hid' : /^(gd_|ts_|vp_|ol_|sz_)/.test(id) ? 'gd' : MINI.test(id || '') ? 'mini' : 'ch';
  /* r3.832.0：頭目血量＝主角全循環輸出 × 秒數（章節頭目 170 秒 → 65 級以後 105 秒；小頭目 1/3、外傳 5/3、隱藏 7/3）；實戰要閃招、走位，約再 ×1.5。
     攻擊倍率 1 的一招＝打掉一般主角 5.5～6.5% 生命。L 超過 100＝本級 100＋巔峰 */
  const TTF = [[10, 170], [45, 125], [65, 105]], BP = [[10, 0.065], [45, 0.055]], split = (L, ci) => [Math.min(100, Math.max(1, L)), Math.max(0, L - 100) * kp(ci === undefined ? di() : ci)];   /* 本級 100＋巔峰；劍豪、道場、守護之龍照挑的難度（沒給＝全域難度）打折 */
  const bossE = (l, pk, t) => lerp(T9().BF, l) * lerp(PB, pk) * lerp(TTF, Math.min(65, l)) * TTK[t] / 180, bossA = (l, pk, t) => lerp(BP, Math.min(45, l)) * AK[t] * lerp(T9().BA, l) * lerp(PA, pk);
  const bossHP = (L, t, ci) => bossE(...split(L, ci), t) * (1 - baseMit(L)), bossAtk = (L, t, ci) => bossA(...split(L, ci), t);
  function applyBoss(e, t, o) { if (!e || e.ally) return; o = o || {}; const L = Math.max(1, e.lv || 1), own = !!range(SC0().id), ci = ctxIdx(e), Lb = Math.max(1, L / lvK(e) - (own ? 5 : 0)), l = Math.min(100, Lb), pk = pkAt(Lb, own, ci), mt = Math.max(0, Math.min(0.9, baseMit(L) + DMIT[ci]));   /* 主線、外傳頭目等級＝該區上限＋5，實力照上限算 */
    const hp = Math.round(bossE(l, pk, t) * DR[ci] * (1 - mt) * (o.share == null ? 1 : o.share) * (o.k || 1));
    e.hp = e.hpMax = Math.max(1, hp); if (!o.keepAtk) e.atk = Math.max(1, Math.round(bossA(l, pk, t) * DA[ci] * (o.ak || 1))); e.def = defOf(Math.max(0, Math.min(0.9, baseMit(L) + DMIT[ctxIdx(e)]))); e._bal = t; }
  (function hkB() { const B = G.BOSS; if (!B || !B.start) return setTimeout(hkB, 60); const bs0 = B.start; B.start = function (id, o) { const enc = bs0.apply(this, arguments);
      try { if (enc && enc.units && enc.units.length) { const t = tierOf(id), U = enc.units.filter(u => !u.ally), sum = U.reduce((a, u) => a + (u.hpMax || 1), 0); for (const u of U) applyBoss(u, t, { share: (u.hpMax || 1) / sum }); enc.tier = t; } } catch (x) { console.warn('bal boss', x); }
      return enc; }; })();
  /* r3.794.0：精英（任何來源標成精英的雜兵）血量、攻擊再 ×1.5，只套一次 */
  (function hkE() { if (!G.STORY || !G.STORY.step) return setTimeout(hkE, 60); const st0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { st0(); if (G.t % 10) return; for (const e of G.E) if (e.elite && !e._el15 && !e.boss && !e.bb && !e.ally && e.st !== 'dead') { e._el15 = 1; const r = e.hpMax ? e.hp / e.hpMax : 1; e.hpMax = Math.round(e.hpMax * ELH); e.hp = Math.round(e.hpMax * r); e.atk = Math.round(e.atk * ELK); } }; })();   /* r3.805.0：精英血量不再額外 ×1.5（雜兵已跟巔峰拉高），攻擊照舊 ×1.5 */
  /* r3.794.0：獎勵等級上限——經驗、錢、裝備等級最多比主角高 10／20／30 級（困難／修羅／無間）；放在最外層，擊殺結算時暫時換成上限等級 */
  (function hkR() { if (!G.ASSET || !G.ASSET.boot) return setTimeout(hkR, 50); const b0 = G.ASSET.boot.bind(G.ASSET);
    G.ASSET.boot = () => b0().then(r => { const R = G.RPG, k0 = R.onKill; R.onKill = function (e) { const cap = e && !e.boss ? RCAP[ctxIdx(e)] : 0; if (!cap || !e.lv) return k0.apply(this, arguments);
        const lv0 = e.lv, top = heroLv() + cap; if (lv0 <= top) return k0.apply(this, arguments); e.lv = top; try { return k0.apply(this, arguments); } finally { e.lv = lv0; } }; return r; }); })();
  G.BAL = { KP, foeK, wmul, wIdx, ctxIdx, STD, std, baseMit, band, mapLv, bossLv, range, chap: id => !!range(id), fix, DLV, DMIT, L0, HITS, PCT, HK, TTK, CAL, ELK, RCAP, tierOf, bossHP, bossAtk, applyBoss, di };
})();

/* ===== r3.555 合併：原 296_gearbal.js 全文（逐字搬入；中間 285～295 都不碰裝備數值、擊殺掉落。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const R = G.RPG; if (!R || !R.itemStats) return;
  /* ---------- 單一詞條上限（實際數值：品質、淬鍊都算進去） ---------- */
  const CAPA = { atk: 300, def: 270, hp: 1200, critD: 30, ls: 3, mf: 40, gf: 50, gdr: 4, gsdr: 6, gdmg: 8, gboss: 10, gelite: 10 };
  const QMOf = it => { const Q = G.FORGE && G.FORGE.QM; return Q ? Q[it.q] || 1 : 1; };
  R.AFFCAP = CAPA;
  R.affLine = (it, i) => { const a = i === 'x' ? it.affX : (it.aff || [])[i]; if (!a) return 0; const L = i === 'x' ? 0 : ((it.aq || [])[i] || 0); return a[1] * (QMOf(it) + 0.1 * L); };
  R.affShow = (it, i) => { const a = i === 'x' ? it.affX : (it.aff || [])[i]; if (!a) return 0; const c = it.uq ? 0 : CAPA[a[0]], v = R.affLine(it, i); return Math.round((c ? Math.min(c, v) : v) * 10) / 10; };
  const is0 = R.itemStats; R.itemStats = function (it) { const o = is0.apply(this, arguments); if (!it || !it.aff || it.uq) return o;   /* r3.509.0：名物、兌換品沒有上限 */
    const idx = it.aff.map((a, i) => i); if (it.affX) idx.push('x');
    for (const i of idx) { const a = i === 'x' ? it.affX : it.aff[i], c = CAPA[a[0]]; if (!c) continue; const v = R.affLine(it, i); if (v > c && o[a[0]] != null) o[a[0]] = Math.round((o[a[0]] - (v - c)) * 10) / 10; }
    return o; };

  /* ---------- 妖怪訓練場：掉落只有道具或錢 ---------- */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = L => L[Math.floor(Math.random() * L.length)];
  /* [名稱, 最低難度, 權重, 給法] 難度：0 普通／1 困難／2 修羅／3 無間 */
  const mg = () => { const d = R.d(); return d.mg && d.mg.on ? d.mg : null; };
  const giveMg = (k, n) => () => { const m = mg(); if (!m) return null; m.it[k] = (m.it[k] || 0) + n; return n; };
  const POOL = [
    ['精煉石', 0, 30, () => { const d = R.d(), f = d.fm || (d.fm = { stone: 0, guard: 0, luck: 0 }); const n = rnd(1, 2); f.stone += n; return n; }],
    ['素材', 0, 30, (e) => { const k = pick(Object.keys(R.MATS)), n = rnd(2, 4); G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'mat', id: k, n }); return -1; }],
    ['玉屑', 0, 20, () => { const m = mg(); if (!m) return null; const n = rnd(5, 12); m.dust = (m.dust || 0) + n; return n; }],
    ['玉砥石', 0, 14, giveMg('whet', 1)], ['洗玉水', 0, 10, giveMg('wash', 1)], ['純化香', 0, 8, giveMg('incense', 1)],
    ['玉髓', 1, 8, giveMg('marrow', 1)], ['合玉符', 1, 6, giveMg('fuse', 1)], ['護玉符', 1, 5, giveMg('guard', 1)],
    ['妖玉', 1, 6, () => { const d = R.d(); d.yg = (d.yg || 0) + 1; return 1; }],
    ['轉銘印', 2, 3, giveMg('seal', 1)],
    ['靈砂', 1, 5, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'reisa', n: 1 }); return -1; }],
    ['妖晶', 2, 3, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'yosho', n: 1 }); return -1; }],
    ['修羅之魂', 3, 1.5, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'shura', n: 1 }); return -1; }],
    ['穿玉錐', 3, 0.3, giveMg('awl', 1)]];
  function trainDrop(e) { const T = G.TRAIN, d = T ? T.d || 0 : 0, lv = e.lv || R.d().lv;
    if (Math.random() < 0.30 + 0.05 * d) { const L = POOL.filter(p => p[1] <= d), tot = L.reduce((a, p) => a + p[2], 0);
      for (let k = 0; k < 6; k++) { let x = Math.random() * tot, p = L[0]; for (const q of L) { if ((x -= q[2]) <= 0) { p = q; break; } }
        const n = p[3](e); if (n == null) continue; if (n > 0) G.UI.toast(p[0] + ' +' + n); G.SAVE.markDirty(); return; } }
    G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'gold', v: Math.round((rnd(4, 8) + lv * 3) * (1 + ((R.S && R.S.gf) || 0) / 100)) }); }
  /* 最後一層包裝：訓練中的擊殺，把其他系統這一下丟出來的掉落收掉，改成上面的規則 */
  (function hk(n) { n = n || 0; if (!G.TRAIN || !G.LOOT) { if (n < 200) setTimeout(() => hk(n + 1), 100); return; }
    setTimeout(() => { const k0 = R.onKill; R.onKill = function (e) { const T = G.TRAIN; if (!(e && e.train && T && T.on && G.SC.id === 'D_TRAIN')) return k0.apply(this, arguments);
      const n0 = G.LOOT.length, r = k0.apply(this, arguments); G.LOOT.splice(n0); try { trainDrop(e); } catch (x) { console.warn('train drop', x); } return r; }; }, 3000); })();
  /* ---------- 茶點放進背包「道具」頁（101 買、256 使用） ---------- */
  (function tea(n) { n = n || 0; const I = G.ITEMS, S2 = G.SHOP2; if (!I || !I.IT || !S2 || !S2.TEA) { if (n < 200) setTimeout(() => tea(n + 1), 120); return; }
    for (const f of S2.TEA) I.IT['tea_' + f.k] = { n: f.n, e: 'tea', tea: f.k, get d() { return (S2.txt ? S2.txt(f) : f.u) + '，' + (S2.mins ? S2.mins() : 10) + ' 分鐘（' + (f.c === 'food' ? '食物' : '飲品') + '同時只能有一種）'; }, ic: f.ic }; })();
  G.GEARBAL = { CAPA, POOL, trainDrop };
})();
} catch (e) { console.error('284_balance 原296_gearbal段', e); }
