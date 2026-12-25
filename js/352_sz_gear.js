/* ==========================================================================
 * 檔案    : js/352_sz_gear.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.780.0  (2026-12-16)　精英戰術（快速移動／閃避／反擊、重甲鐵壁、大型壓制）、神州世界事件 6 種＋世界頭目、山海經妖怪對話戰 9 隻＋互動 6 種
 * 舊版    : r3.779.0  (2026-12-16)　修正：0 格的計時永遠不會觸發（混鐵棍第一下連震沒打出來），計時至少 1 格
 * 舊版    : r3.777.0  (2026-12-16)　勾玉圖示改用既有的神器圖示 ic_sz_relic_01～10、牛魔王／撒旦武器圖示（不另出圖）
 * 舊版    : r3.776.0  (2026-12-16)　重寫：終章獎勵改成「器魂勾玉」12 顆（十神器＋混鐵棍、墮天大劍），掛在原本的勾玉系統（秘法類，每件裝備限 1 顆）
 * 舊版    : r3.774.0  (2026-12-16)　十件神器＋兩把名物武器做成名物裝備（已停用，備份 js/_off/bak_r3775/352_sz_gear.js）
 * 說明    : 一、取得：只能用鎮妖塔代幣換（351 守塔老兵）。器冢打贏第 N 層＝開放第 N 件神器；混鐵棍＝打倒牛魔王、墮天大劍＝打倒撒旦。
 *              購買 30 枚；升一階＝目前品階 ×6 枚；品階 1～5，器冢 10 層全破後開放到 9。
 *           二、品階：每階主數值 +12%；3 階數值質變；5 階專屬功能；9 階終極質變。
 *           三、勾玉系統（129）：K[k]＝['h', 名, 色, , , 'sz', 完整名稱, 限定武器]、HI[k]＝[0, 0, 簡述, 說明, 分行說明]；不掉落、不能精煉／合成／刻印。
 *           四、特效全部用現有特效：ELFX（stone_crack、stomp_wave、holy_*、weight、wail…）與 fx_common（skill_light_pillar_b、skill_light_glyph_a）。
 *           五、「重擊」＝主角自己的重擊命中（同一下打到多隻只算一次）。
 * 存檔    : 勾玉本體在 rpg.mg（129）；解鎖看 qz_floor／qz_clear／nm_clear／sa_clear，不另存旗標。
 * 依賴    : 129_magatama（MAGA.K／HI／heroItems／data／give）、205_yskill（YSK.ELFX）、03_actors（damageOni／hurtHero／spawnFx／DZ）、
 *           07_rpg（recalc／onKill／S）、15_skill（BUFF）、16_growth（apply／onDodge）、88_rune（burn）、351（鎮妖塔兌換）
 * ========================================================================== */
'use strict';
(function boot() {
  const MG = G.MAGA, YS = G.YSK;
  if (!MG || !MG.K || !MG.HI || !MG.heroItems || !MG.data || !G.RPG || !G.RPG.onKill || !G.GROW || !G.GROW.apply || !YS || !YS.ELFX || !G.damageOni || !G.hurtHero) return setTimeout(boot, 80);
  const R = G.RPG, H = G.H, SC = G.SC, K = MG.K, HI = MG.HI, GR = G.GROW, F = () => G.SAVE.data.flags;
  const fx = (n, x, y, life, face) => { try { YS.ELFX.go({ x, y, face: face || H.face || 1 }, n, x, y, { g: 1 }, life || 40); } catch (e) {} };
  const spr = (n, x, y, s) => { try { G.spawnFx(n, 0, x, y, H.face || 1, (s || 1) * SC.depth(y)); } catch (e) {} };
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally;
  const HK = () => G.HERO_H * SC.depth(H.y), isBoss = e => !!(e && (e.boss || e.bb));
  const near = (x, y, r) => G.E.filter(e => alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < r);
  const later = (f, fn) => { f = Math.max(1, Math.round(f)); if (G.STORY && G.STORY.later) G.STORY.later(f, fn); else setTimeout(fn, f * 17); };   /* r3.779.0：0 格的計時永遠不會觸發（06 的計時器是先減再比 0），至少 1 格 */
  const ST = {}, st = (k, v) => { const o = ST[k] || (ST[k] = { n: 0, v: 0 }); o.n++; o.v += v || 0; };   /* 測試用：觸發次數／總量 */
  const hit = (e, m, big, key) => { if (!alive(e)) return 0; const h0 = e.hp; G.damageOni(e, m, !!big, false, { rune: 1 }); const d = Math.max(0, h0 - Math.max(0, e.hp)); if (key) st(key, d); return d; };
  const kbAway = (e, ox, v) => { const dir = Math.sign(e.x - ox) || H.face || 1; e.kb = dir * (isBoss(e) ? Math.min(v, 6) : v) / (e.ratio || 1); };
  const launch = (e, n) => { if (isBoss(e)) return; e.air = Math.max(e.air || 0, n); e.stun = Math.max(e.stun || 0, n); };
  const vuln = (e, v, t) => { e.db = e.db || {}; e.db.vuln = Math.max(e.db.vuln || 0, v); e.db.vulnT = Math.max(e.db.vulnT || 0, t); };
  const defDown = (e, v, t) => { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, v); e.db.defT = Math.max(e.db.defT || 0, t); };
  const heal = p => { if (H.hp <= 0) return 0; const a = Math.min(H.hpMax - H.hp, Math.ceil(H.hpMax * p)); if (a > 0) H.hp += a; return a; };
  const inFight = () => G.E.some(e => alive(e) && Math.abs(e.x - H.x) < 900);
  const mul = t => 1 + 0.12 * (Math.min(9, t) - 1);
  const cd = {}, ready = (k, s) => { if ((cd[k] || 0) > G.t) return false; cd[k] = G.t + Math.round(s * 60); return true; };

  /* ---------- 一、十二顆：名稱、顏色、限定武器、招式名、[基礎說明(t), 3 階, 5 階專屬, 9 階] ---------- */
  const P = v => Math.round(v) + '%';
  const D = {
    sz_xuanyuan: ['軒轅劍・器魂', '#e8c050', null, '劍氣波',
      t => '每 ' + (t >= 9 ? 4 : 5) + ' 次重擊：劍氣沿地面往前爆裂，擊退 ' + P(300 * mul(t)), '爆點 5 → 7，打得更遠', '斬業：被劍氣打中的敵人 5 秒內受傷 +20%', '一次放三道扇形劍氣；改成每 4 次重擊'],
    sz_pangu: ['盤古斧・器魂', '#8a8f98', null, '開天',
      t => '每 5 次重擊：身邊大範圍地裂炸開，擊飛 ' + P(400 * mul(t)), '範圍 +30%', '破甲：被打中的敵人防禦 −30%（6 秒）', '地裂留 4 秒持續傷害；頭目也會被震倒 1 秒'],
    sz_donghuang: ['東皇鐘・器魂', '#7fae86', null, '時停',
      t => '每 ' + (t >= 9 ? 20 : 30) + ' 秒鐘響：全場時停 ' + (t >= 9 ? 3 : 2) + ' 秒', '時停中傷害 +30%', '鐘鳴：鐘響時得到護盾（15% 生命）', '時停 3 秒、20 秒一次；結束時全場鐘震 ' + P(300 * mul(9))],
    sz_haotian: ['昊天塔・器魂', '#3f62c0', null, '封印',
      t => '打中疊封印，10 層封住 3 秒（封住時受傷 +25%）', '每次命中疊 2 層', '收妖：被封住的敵人倒下時，回 5% 生命、多掉一份錢', '封印擴散：目標周圍 2 身高內的敵人一起封住'],
    sz_lianyao: ['煉妖壺・器魂', '#4f8f84', null, '吸魂',
      t => '擊殺吸魂，每魂攻擊 +2%；重擊（5 魂以上）全部爆掉，每魂 ' + P(40 * mul(t)), '魂上限 20 → 30', '煉化：被魂爆打倒的敵人再炸一次 ' + P(150 * mul(5)), '魂滿自動爆發，之後 5 秒出手速度 +30%'],
    sz_kongtong: ['崆峒印・器魂', '#cfe0d0', null, '不死',
      t => '致命傷不死：無敵 3 秒並回 30% 生命（' + (t >= 3 ? 90 : 120) + ' 秒一次）', '冷卻 120 → 90 秒', '五嶽：觸發時落下五塊印石，擊飛周圍 ' + P(300 * mul(5)), '無敵期間打出的傷害轉成回血'],
    sz_shennong: ['神農鼎・器魂', '#4a8a4a', null, '回春',
      t => '戰鬥中每秒回 ' + (Math.round(mul(t) * 10) / 10) + '% 生命；所有回復 +' + (t >= 3 ? 75 : 50) + '%', '回復加成 50% → 75%', '百草：每 20 秒自動解除暈眩', '藥毒同源：補過頭的回復變成毒霧，對周圍造成等量傷害'],
    sz_kunlun: ['崑崙鏡・器魂', '#d8dde6', null, '反照',
      t => '受擊 25% 反射給最近的敵人 ' + P((t >= 3 ? 300 : 200) * mul(t)), '反射 200% → 300%', '鏡像：反射時出現鏡中分身 5 秒，每次攻擊再打一下 50%', '照妖：被反射打中的精英／頭目受傷 +25%（6 秒）'],
    sz_fuxi: ['伏羲琴・器魂', '#2a2420', null, '忘弦',
      t => '冷卻 −' + (t >= 3 ? 20 : 15) + '%；每 10 秒讓周圍敵人混亂 ' + (t >= 9 ? 3 : 2) + ' 秒（互相攻擊）', '冷卻 −15% → −20%', '忘弦：混亂中的敵人互打，傷害 ×3', '混亂 3 秒；同時夥伴傷害 +20%（8 秒）'],
    sz_nuwa: ['女媧石・器魂', '#c87ab0', null, '補天',
      t => '護盾＝' + P(Math.min(50, (t >= 3 ? 30 : 25) * (1 + 0.05 * (t - 1)))) + ' 最大生命，每 15 秒補滿', '護盾 25% → 30%', '補天：護盾被打破時爆開，擊退周圍 ' + P(200 * mul(5)), '造化：有護盾時不會被暈，而且每秒回 1% 生命'],
    sz_hunshi: ['混鐵棍・器魂', '#5a3a30', 'naginata', '連震',
      t => '重擊時往前連震 3 下，每下 ' + P((t >= 3 ? 150 : 120) * mul(t)) + '（1.5 秒一次）', '每下 120% → 150%', '牛魔：最後一下把敵人擊飛', '火焰山：連震後地上留火 4 秒，會燒傷'],
    sz_duotian: ['墮天大劍・器魂', '#3a2a4a', 'nodachi', '墮天',
      t => '每少 1% 生命傷害 +1%（最多 ' + P(t >= 9 ? 90 : t >= 3 ? 75 : 60) + '）；擊殺回 5% 生命', '最多 +60% → +75%', '墮天之翼：生命低於 30% 時移速 +30%，閃避後下一擊必定會心', '生命低於 10% 時無敵 5 秒、攻擊翻倍（120 秒一次）'] };
  const IDS = Object.keys(D);
  for (const k of IDS) { const d = D[k];
    K[k] = ['h', d[0].split('・')[0], d[1], null, 0, 'sz', d[0], d[2]];
    HI[k] = [0, 0, () => d[3] + '：' + d[4](1), g => d[3] + '：' + d[4](g.t),
      g => { const t = g.t, on = '#f3d98a', off = '#8a7f6e', cap = !F().qz_clear && t >= 5;
        const L = [[d[3] + '（' + t + ' 階）', '#f6ecd6', 13], [d[4](t), '#f6ecd6'], [(t >= 3 ? '◆' : '◇') + ' 3 階：' + d[5], t >= 3 ? on : off], [(t >= 5 ? '◆' : '◇') + ' 5 階專屬：' + d[6], t >= 5 ? on : off], [(t >= 9 ? '◆' : '◇') + ' 9 階：' + d[7], t >= 9 ? on : off]];
        if (d[2]) L.push(['只能鑲在' + (d[2] === 'naginata' ? '薙刀' : '野太刀') + '上', '#cbbfa8', 11]);
        L.push([cap ? '品階 6～9：器冢 10 層全破後開放' : '升級：鎮妖塔守塔老兵（代幣）', '#cbbfa8', 11]); return L; }]; }

  /* r3.777.0：圖示直接用既有的神器圖示（ic_sz_relic_01～10）與牛魔王、撒旦的武器圖示；勾玉頁畫 gem_hi_sz_* 時改畫這些圖 */
  const ICF = { sz_kongtong: 'ic_sz_relic_01', sz_shennong: 'ic_sz_relic_02', sz_kunlun: 'ic_sz_relic_03', sz_fuxi: 'ic_sz_relic_04', sz_nuwa: 'ic_sz_relic_05', sz_haotian: 'ic_sz_relic_06',
    sz_lianyao: 'ic_sz_relic_07', sz_donghuang: 'ic_sz_relic_08', sz_pangu: 'ic_sz_relic_09', sz_xuanyuan: 'ic_sz_relic_10', sz_hunshi: 'ic_sz_w_niumo', sz_duotian: 'ic_sz_w_satan' }, ICI = {};
  const icImg = k => { let im = ICI[k]; if (!im) { im = ICI[k] = new Image(); im.src = 'a/ic2/' + ICF[k] + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  (function icHook() { const IC = G.ICO; if (!IC || !IC.drawC) return setTimeout(icHook, 120); const d0 = IC.drawC;
    IC.drawC = function (n, cx, cy, s, a, c) { const k = typeof n === 'string' && n.startsWith('gem_hi_sz_') ? n.slice(7) : null; if (!k || !ICF[k]) return d0.apply(this, arguments);
      const im = icImg(k); if (!im) return false; c = c || G.ctx; if (a !== undefined && a < 1) { c.save(); c.globalAlpha *= a; } c.drawImage(im, cx - s / 2, cy - s / 2, s, s); if (a !== undefined && a < 1) c.restore(); return true; }; })();

  /* ---------- 二、找、買、升 ---------- */
  const UNLOCK = { sz_kongtong: 1, sz_shennong: 2, sz_fuxi: 3, sz_nuwa: 4, sz_kunlun: 5, sz_lianyao: 6, sz_haotian: 7, sz_pangu: 8, sz_donghuang: 9, sz_xuanyuan: 10 };   /* 器冢 AVS 的層序 */
  const unlocked = k => k === 'sz_hunshi' ? !!F().nm_clear : k === 'sz_duotian' ? !!F().sa_clear : (F().qz_floor || 0) >= UNLOCK[k];
  const tMax = () => F().qz_clear ? 9 : 5, PRICE = 30, upCost = t => 6 * t;
  function find(k) { const m = MG.data(); let best = null; const see = g => { if (g && typeof g === 'object' && g.k === k && (!best || g.t > best.t)) best = g; };
    (m.inv || []).forEach(see); for (const it of MG.heroItems().concat(R.d().bag || [])) (it.sock || []).forEach(see); return best; }
  function buy(k) { if (!D[k] || !unlocked(k) || find(k)) return false; const m = MG.data(); if ((m.inv || []).length >= 300) { G.UI.toast('玉匣滿了，先整理一下'); return false; }
    const g = { u: m.uid++, lv: 0, a: [], k, t: 1, q: 5, f: 100, el: null, lk: 1 }; MG.give(g, true); R.recalc(); G.SAVE.markDirty(); fx('holy_burst', H.x, H.y - 60, 50); G.UI.banner('取得　' + D[k][0], '已放進玉匣'); return true; }
  function up(k) { const g = find(k); if (!g || g.t >= tMax()) return false; g.t++; R.recalc(); G.SAVE.markDirty(); fx('holy_burst', H.x, H.y - 60, 50);
    G.UI.banner(D[k][0] + '　' + g.t + ' 階', g.t === 3 ? '3 階：' + D[k][5] : g.t === 5 ? '專屬功能解鎖：' + D[k][6] : g.t === 9 ? '9 階：' + D[k][7] : '主數值 +12%'); return true; }

  /* ---------- 三、身上鑲了哪幾顆（recalc 時算一次） ---------- */
  const FX = { stop: 0, clone: 0, ally: 0, kInv: 0, souls: 0, sh: 0, shMax: 0, bellSh: 0 };
  let EQ = {};
  const lv = k => EQ[k] || 0;
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments);
    try { EQ = {}; for (const it of MG.heroItems()) for (const g of it.sock || []) if (g && typeof g === 'object' && D[g.k] && (!D[g.k][2] || it.wk === D[g.k][2])) EQ[g.k] = Math.max(EQ[g.k] || 0, g.t || 1);
      const f = lv('sz_fuxi'); if (f && R.S) R.S.cdr = (R.S.cdr || 0) + (f >= 3 ? 20 : 15); } catch (x) {} return r; };
  const ap0 = GR.apply.bind(GR); GR.apply = function (s) { const r = ap0(s); try { if (FX.ally > G.t) { const A = GR.A || (GR.A = {}); A.allyDmg = (A.allyDmg || 0) + 20; } } catch (x) {} return r; };

  /* ---------- 四、特效 ---------- */
  /* 1 軒轅劍：劍氣波（沿地面往前一路爆裂、擊退） */
  function swordWave() { const t = lv('sz_xuanyuan'), hk = HK(), f = H.face || 1, x0 = H.x, y0 = H.y, n = t >= 3 ? 7 : 5, step = hk * 0.55, m = 3 * mul(t), done = new Set();
    fx('holy_trail', x0 + f * hk * 0.3, y0 - hk * 0.4, 30, f); G.SC.shake = Math.max(G.SC.shake || 0, 4);
    for (const lane of t >= 9 ? [-1, 0, 1] : [0]) for (let i = 0; i < n; i++) later(2 + i * 3, () => { const x = x0 + f * (hk * 0.6 + step * i), y = y0 + lane * i * hk * 0.13;
        fx('stone_crack', x, y, 28, f); if (i % 2 === 0) fx('stomp_wave', x, y, 26, f); fx('holy_glint', x, y - hk * 0.35, 22, f);
        for (const e of near(x, y, hk * 0.6)) if (!done.has(e)) { done.add(e); hit(e, m, true, 'xy'); kbAway(e, x0, 16); if (t >= 5) vuln(e, 20, 300); } }); st('xyCast'); }
  /* 2 盤古斧：開天（以自己為中心，一圈一圈往外裂開，遠遠擊飛） */
  function kaiTian() { const t = lv('sz_pangu'), hk = HK(), x0 = H.x, y0 = H.y, R0 = hk * 2.5 * (t >= 3 ? 1.3 : 1), m = 4 * mul(t), done = new Set();
    spr('skill_light_pillar_b', x0, y0, 2.4); fx('wall_impact', x0, y0, 30); G.SC.shake = Math.max(G.SC.shake || 0, 12); G.hitstop = Math.max(G.hitstop || 0, 5);
    [0.35, 0.7, 1].forEach((rr, ri) => later(3 + ri * 5, () => { const r = R0 * rr, np = 6 + ri * 3;
      for (let i = 0; i < np; i++) { const a = (i + ri * 0.5) / np * 6.283, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r * 0.45; fx('stone_crack', x, y, 30); if ((i + ri) % 2 === 0) fx(ri === 2 ? 'cart_crash' : 'stomp', x, y, 30); }
      for (const e of near(x0, y0, r + hk * 0.3)) if (!done.has(e)) { done.add(e); hit(e, m, true, 'pg'); kbAway(e, x0, 26); launch(e, 50); if (t >= 5) defDown(e, 30, 360); if (t >= 9 && isBoss(e)) e.stun = Math.max(e.stun || 0, 60); } }));
    if (t >= 9) for (let k = 1; k <= 8; k++) later(18 + k * 30, () => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = Math.random() * R0; fx('stone_crack', x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.45, 26); }
      for (const e of near(x0, y0, R0)) hit(e, 0.35 * m / 4, false, 'pgZone'); });
    st('pgCast'); }
  /* 11 混鐵棍：往前連震三下 */
  function quake() { const t = lv('sz_hunshi'), hk = HK(), f = H.face || 1, x0 = H.x, y0 = H.y, m = (t >= 3 ? 1.5 : 1.2) * mul(t);
    [0.7, 1.1, 1.5].forEach((dd, i) => later(i * 7, () => { const x = x0 + f * hk * dd; fx('stomp', x, y0, 26, f); fx('club_sweep', x, y0, 22, f); G.SC.shake = Math.max(G.SC.shake || 0, 5);
      for (const e of near(x, y0, hk * 0.7)) { hit(e, m, true, 'hs'); if (i === 2 && t >= 5) { launch(e, 45); kbAway(e, x0, 14); } }
      if (i === 2 && t >= 9) for (let k = 0; k < 8; k++) later(k * 30, () => { fx('fire_wave', x, y0, 30, f); for (const e of near(x, y0, hk * 0.9)) { hit(e, 0.25 * mul(t), false, 'hsFire'); try { G.RUNE.burn(e); } catch (q) {} } }); })); }
  /* 5 煉妖壺：魂爆 */
  function soulBurst(auto) { const t = lv('sz_lianyao'), n = FX.souls, hk = HK(); if (!n) return; FX.souls = 0; try { G.BUFF.drop('atk', 'lysoul'); } catch (x) {}
    fx('inward_vortex', H.x, H.y - hk * 0.4, 30); fx('grudge_fire', H.x, H.y, 40); const m = n * 0.4 * mul(t);
    for (const e of near(H.x, H.y, hk * 1.8)) { hit(e, m, true, 'ly'); if (t >= 5 && !alive(e)) { const ex = e.x, ey = e.y; later(8, () => { fx('blood_burst', ex, ey - 20, 30); for (const q of near(ex, ey, hk)) hit(q, 1.5 * mul(t), true, 'lyChain'); }); } }
    if (auto && t >= 9) { G.BUFF.add('aspd', 30, 300, 'lyrage'); G.UI.toast('煉妖壺：魂滿了——出手速度 +30%'); } st('lyBurst', n); }
  /* 4 昊天塔：封印 */
  function seal(e, spread) { const t = lv('sz_haotian'); e._szSealT = G.t + 180; e._szSeal = 0; e._szSealCd = G.t + (isBoss(e) ? 480 : 180) + 180; e.stun = Math.max(e.stun || 0, 180);
    spr('skill_light_glyph_a', e.x, e.y, 1.6); fx('gd_rune', e.x, e.y - 30, 40); st('htSeal');
    if (spread && t >= 9) for (const q of near(e.x, e.y, HK() * 2)) if (q !== e && !(q._szSealT > G.t)) seal(q, false); }

  /* 打中敵人（主角自己的攻擊） */
  let lastBig = -99, nX = 0, nP = 0;
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const own = !(opt && (opt.party || opt.rune)) && e && !e.ally && e.st !== 'dead';
    if (own && G.DZ) { let b = 0;
      if (lv('sz_duotian')) { const t = lv('sz_duotian'); b += Math.min(t >= 9 ? 90 : t >= 3 ? 75 : 60, Math.max(0, (1 - H.hp / H.hpMax) * 100)) / 100; }
      if (FX.stop > G.t && lv('sz_donghuang') >= 3) b += 0.3;
      if (e._szSealT > G.t) b += 0.25;
      if (b) G.DZ.add(b); }
    const h0 = e ? e.hp : 0, r = do0.apply(this, arguments); if (!own) return r;
    try { const dealt = Math.max(0, h0 - Math.max(0, e.hp));
      if (FX.kInv > G.t && lv('sz_kongtong') >= 9 && dealt) { const a = Math.min(dealt, H.hpMax * 0.05); H.hp = Math.min(H.hpMax, H.hp + a); }
      if (FX.clone > G.t && ready('clone', 0.2)) { const tg = e; later(6, () => { if (alive(tg)) { fx('fox_split', tg.x, tg.y - 40, 20); hit(tg, 0.5, false, 'klClone'); } }); }
      const ht = lv('sz_haotian'); if (ht && alive(e) && !(e._szSealT > G.t) && !((e._szSealCd || 0) > G.t)) { e._szSeal = (e._szSeal || 0) + (ht >= 3 ? 2 : 1); if (e._szSeal >= 10) seal(e, true); }
      if (big && G.t - lastBig > 12) { lastBig = G.t;   /* 一次重擊（同一下打到多隻只算一次） */
        const tx = lv('sz_xuanyuan'); if (tx && ++nX >= (tx >= 9 ? 4 : 5)) { nX = 0; swordWave(); }
        if (lv('sz_pangu') && ++nP >= 5) { nP = 0; kaiTian(); }
        if (lv('sz_hunshi') && ready('hs', 1.5)) quake();
        if (lv('sz_lianyao') && FX.souls >= 5) soulBurst(false); } } catch (x) { ST.err = String(x && x.stack || x); }
    return r; };

  /* 打倒敵人 */
  const ok0 = R.onKill; R.onKill = function (e) { const r = ok0.apply(this, arguments); try {
      const ly = lv('sz_lianyao'); if (ly) { const cap = ly >= 3 ? 30 : 20; FX.souls = Math.min(cap, FX.souls + 1); G.BUFF.add('atk', FX.souls * 2, 600, 'lysoul'); fx('inward_vortex', e.x, e.y - 30, 24); if (FX.souls >= cap && ly >= 9) soulBurst(true); }
      if (lv('sz_duotian')) { heal(0.05); fx('drain', H.x, H.y - 30, 24); }
      if (lv('sz_haotian') >= 5 && e._szSealT > G.t) { heal(0.05); const lvE = e.lv || 1; G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'gold', v: Math.round((5 + lvE * 2) * 2) }); fx('holy_glint', e.x, e.y - 30, 30); st('htKill'); } } catch (x) {} return r; };

  /* 受到傷害：護盾 → 崆峒印 → 崑崙鏡 */
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const hp0 = H.hp, r = hh0.apply(this, arguments);
    try { let dmg = Math.max(0, hp0 - H.hp);
      if (dmg && FX.bellSh > 0) { const a = Math.min(FX.bellSh, dmg); FX.bellSh -= a; H.hp += a; dmg -= a; st('dhAbs', a); fx('shield_contact', H.x, H.y - 40, 16); }
      if (dmg && FX.sh > 0) { const a = Math.min(FX.sh, dmg); FX.sh -= a; H.hp += a; dmg -= a; st('nwAbs', a); fx('shield_contact', H.x, H.y - 40, 16);
        if (FX.sh <= 0 && lv('sz_nuwa') >= 5) { const hk = HK(); fx('holy_burst', H.x, H.y - 30, 40); for (const e of near(H.x, H.y, hk * 1.6)) { hit(e, 2 * mul(lv('sz_nuwa')), true, 'nwBurst'); kbAway(e, H.x, 16); } } }
      const kt = lv('sz_kongtong'); if (kt && hp0 > 0 && H.hp <= 0 && ready('kt', kt >= 3 ? 90 : 120)) { H.hp = Math.ceil(H.hpMax * 0.3); H.inv = Math.max(H.inv || 0, 180); FX.kInv = G.t + 180; st('ktSave');
        fx('protective_ward', H.x, H.y, 60); G.UI.banner('崆峒印', '五嶽鎮住了這一擊'); const hk = HK();
        if (kt >= 5) for (let i = 0; i < 5; i++) later(4 + i * 5, () => { const a = i / 5 * 6.283 - 1.57, x = H.x + Math.cos(a) * hk * 1.3, y = H.y + Math.sin(a) * hk * 0.55; fx('weight', x, y, 34); fx('stomp', x, y, 28); G.SC.shake = Math.max(G.SC.shake || 0, 6);
          for (const e of near(x, y, hk * 0.8)) { hit(e, 3 * mul(kt), true, 'ktStone'); kbAway(e, H.x, 18); launch(e, 30); } }); }
      const kl = lv('sz_kunlun'); if (kl && dmg > 0 && Math.random() < 0.25) { let best = null, bd = HK() * 3; for (const e of G.E) if (alive(e)) { const d2 = Math.hypot(e.x - H.x, e.y - H.y); if (d2 < bd) { bd = d2; best = e; } }
        if (best) { fx('reveal', H.x, H.y - 40, 24); fx('holy_glint', best.x, best.y - 40, 24); hit(best, (kl >= 3 ? 3 : 2) * mul(kl), true, 'kl'); if (kl >= 9 && (best.elite || isBoss(best))) vuln(best, 25, 360);
          if (kl >= 5 && FX.clone <= G.t) { FX.clone = G.t + 300; fx('fox_split', H.x, H.y - 30, 40); } } } } catch (x) { ST.err = String(x && x.stack || x); }
    return r; };

  /* 閃避（墮天大劍 5 階：生命低於 30% 時，閃避後下一擊必定會心） */
  if (GR.onDodge) { const od0 = GR.onDodge.bind(GR); GR.onDodge = function () { const r = od0.apply(this, arguments); try { if (lv('sz_duotian') >= 5 && H.hp < H.hpMax * 0.3) { G.BUFF.add('nextCrit', 100, 180, 'dtCrit'); st('dtCrit'); } } catch (x) {} return r; }; }

  /* 計時（每 0.1 秒）：東皇鐘、伏羲琴、神農鼎、女媧石、墮天大劍 */
  let lastHp = -1, lastMax = -1, tk = 0;
  setInterval(() => { try { if (!G.SAVE.data.rpg || G.mode !== 'play' || (G.DLG && G.DLG.active()) || (G.MENU && G.MENU.open)) { lastHp = -1; return; } tk++;
      const hk = HK(), fight = inFight();
      /* 3 東皇鐘 */
      const dh = lv('sz_donghuang'); if (dh && fight && ready('dh', dh >= 9 ? 20 : 30)) { const dur = dh >= 9 ? 180 : 120; FX.stop = G.t + dur; G.flash = Math.max(G.flash || 0, 8);
        fx('dr_band_holy', H.x, H.y, 50); fx('holy_burst', H.x, H.y - hk * 0.5, 50); fx('wail', H.x, H.y - hk * 0.6, 40); for (const e of near(H.x, H.y, 2400)) e.stun = Math.max(e.stun || 0, dur); st('dhStop');
        if (dh >= 5) FX.bellSh = Math.round(H.hpMax * 0.15);
        if (dh >= 9) later(dur, () => { for (const e of near(H.x, H.y, 2400)) { fx('holy_strike', e.x, e.y, 30); hit(e, 3 * mul(dh), true, 'dhEnd'); } }); }
      /* 9 伏羲琴 */
      const fq = lv('sz_fuxi'); if (fq && fight && ready('fq', 10)) { const dur = fq >= 9 ? 180 : 120, L = near(H.x, H.y, hk * 2.2); if (L.length) { fx('wail', H.x, H.y - hk * 0.5, 40);
          for (const e of L) { e._szConf = G.t + dur; e.stun = Math.max(e.stun || 0, dur); fx('chaos_swap', e.x, e.y - 30, 30); } st('fqConf', L.length);
          if (fq >= 9) { FX.ally = G.t + 480; R.recalc(); later(482, () => R.recalc()); } } else cd.fq = G.t + 60; }
      if (fq && tk % 5 === 0) for (const e of G.E) if (alive(e) && e._szConf > G.t) { let tg = null, bd = hk * 1.5; for (const q of G.E) if (q !== e && alive(q)) { const d2 = Math.hypot(q.x - e.x, q.y - e.y); if (d2 < bd) { bd = d2; tg = q; } }
          if (tg) { fx('nail_cut', tg.x, tg.y - 30, 18); hit(tg, 0.4 * mul(fq) * (fq >= 5 ? 3 : 1), false, 'fqHit'); } }
      /* 7 神農鼎：每秒回血；所有回復加成；補過頭變毒霧 */
      const sn = lv('sz_shennong'); if (sn && H.hp > 0) {
        if (lastHp >= 0 && H.hpMax === lastMax) { const inc = H.hp - lastHp; if (inc > 0 && inc < H.hpMax * 0.35 && fight) { const ex = inc * (sn >= 3 ? 0.75 : 0.5), room = H.hpMax - H.hp; H.hp = Math.min(H.hpMax, H.hp + ex); st('snAmp', Math.min(ex, room));
            if (sn >= 9 && ex > room) { const over = ex - room; fx('rot_mist', H.x, H.y, 40); for (const e of near(H.x, H.y, hk * 1.5)) hit(e, Math.min(6, over / Math.max(1, R.S.atk)), false, 'snPoison'); } } }
        if (fight && tk % 10 === 0 && H.hp < H.hpMax) { const a = Math.ceil(H.hpMax * 0.01 * mul(sn)); H.hp = Math.min(H.hpMax, H.hp + a); st('snRegen', a); if (tk % 30 === 0) fx('shrine_heal', H.x, H.y - 30, 24); }
        if (sn >= 5 && H._stn > 0 && ready('snCure', 20)) { H._stn = 0; fx('regrowth', H.x, H.y - 30, 30); st('snCure'); } }
      /* 10 女媧石：護盾 */
      const nw = lv('sz_nuwa'); if (nw) { FX.shMax = Math.round(H.hpMax * Math.min(50, (nw >= 3 ? 30 : 25) * (1 + 0.05 * (nw - 1))) / 100);
        if (FX.sh < FX.shMax && ready('nw', 15)) { FX.sh = FX.shMax; fx('protective_ward', H.x, H.y, 40); st('nwFill'); }
        if (nw >= 9 && FX.sh > 0) { if (H._stn > 0) H._stn = 0; if (tk % 10 === 0 && H.hp > 0) H.hp = Math.min(H.hpMax, H.hp + Math.ceil(H.hpMax * 0.01)); } } else FX.sh = 0;
      /* 12 墮天大劍 */
      const dt = lv('sz_duotian'); if (dt && H.hp > 0) { if (dt >= 5 && H.hp < H.hpMax * 0.3) G.BUFF.add('mspd', 30, 15, 'dtWing');
        if (dt >= 9 && H.hp < H.hpMax * 0.1 && ready('dtLast', 120)) { H.inv = Math.max(H.inv || 0, 300); G.BUFF.add('atk', 100, 300, 'dtLast'); fx('grudge_fire', H.x, H.y, 50); fx('bat_swarm', H.x, H.y - 40, 40); G.UI.banner('墮天', '五秒內，什麼都傷不了你'); st('dtLast'); } }
      lastHp = H.hp; lastMax = H.hpMax;
    } catch (x) { ST.err = String(x && x.stack || x); } }, 100);

  /* ---------- 五、給 351（鎮妖塔兌換）與測試 ---------- */
  G.SZRELIC = { D, IDS, PRICE, upCost, tMax, unlocked, find, buy, up, lv: k => lv(k), ST, FX, EQ: () => EQ, cd };
})();
