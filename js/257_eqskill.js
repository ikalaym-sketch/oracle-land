/* ==========================================================================
 * 檔案    : js/257_eqskill.js
 * 版本    : r3.667.0  (2026-12-11)　任務頁重排：頂列類型（全部／主線／支線／委託／可接／已完成）、章節選單（預設本章、可選各章與全部、標未完成數）、指引設定收進選單；左清單（追蹤置頂、類型色標、目標＋進度條、地點）＋前面章節未完成可展開；右詳情（說明、步驟、地點、獎勵、追蹤鍵；主線目標是支線時可跳過去）。左欄「武器」改「技能」、可上下滑動、系統上方加「圖鑑」（妖怪・人物）
 * 舊版    : r3.658.0  (2026-12-11)　第二～六批素材接入：兌換／貨幣／裝備技／外觀圖示、四區寶箱、調查點物件與重出版、外傳祈願臺、兩岸城祭典夜（攤位亮燈、河燈漂流、煙火）
 * 舊版    : r3.606.0  (2026-12-09)　勾玉：屬性玉併入派系（屬性印）、數值保底、新鑲嵌頁；裝備技移到武器
 * 舊版    : r3.541.0  (2026-12-06)　召喚物與分身會打訓練場叫出來的怪
 * 舊版    : r3.471.0  (2026-12-01)　等名額的敵人退外圈繞（起步錯開、速度方向不同、偶爾停下換向，半徑／主角名額／重試隨難度）；支援頭目、命運女神、召喚英靈也會被一般敵人打（受傷 ×0.7，打倒提前退場）；丘陵合戰主角旁有英靈時先打英靈
 * 舊版    : r3.459.0  (2026-12-01)　卡頓修正：WebGL 上限依手機記憶體、目前武器圖頁常駐、角色圖集不建縮小備份、寬裕時不丟貼圖；希格倫依敵人等級、營火替主帥回血並跳綠字；丘陵合戰助戰（友軍頭目、命運女神、英靈降臨）傷害×2；小雷獸效果拿掉
 * 說明    : 一、規則：套裝 4 件湊齊、三神器三件同時裝備 → 可用裝備技。原本 4 件自動發動的效果收進裝備技（88 的 ON.own／ON.set）。
 *               同時有兩個以上：選單「裝備 › 裝備技」選一個生效（rpg.esel）。按鍵在奧義鍵上方，只有可用時出現，顯示冷卻；鍵盤 P。
 *           二、裝備技（v6 第十一節）：
 *               疾風陣（風切）6 顆風球繞身 10 秒，碰到敵人 150%；移動速度 +20%　40 秒
 *               水鏡結界（水鏡）5 秒內受到的攻擊不扣血，以 200% 反彈　60 秒
 *               狐火百鬼（狐火）8 秒內會心率 +30%，每次會心放 3 團追蹤狐火，各 80%　50 秒
 *               萬雷（雷鳴）前方連劈 8 道落雷，各 180%；所有招式冷卻 −3 秒　45 秒
 *               鬼火纏身（鬼火）10 秒內身邊鬼火每 0.5 秒燒 60%；擊殺爆炸 200%　60 秒
 *               大潮（潮鳴）前方巨浪 300%，推開並倒地 1.5 秒；自己 5 秒減傷 30%　50 秒
 *               黃泉引（黃泉）範圍內血量低於 30% 的一般敵人直接倒下；頭目 600%　60 秒
 *               天門開（天門）12 秒內每次命中降光柱 150%，攻擊、防禦 +20%　90 秒
 *               天照（三神器三件）光柱雨 10 道，各 400%　60 秒（原本每 60 秒自動）
 *           三、草薙劍「叢雲・疾風」改被動：攻擊速度 +25%、移動速度 +15%、攻擊 +30%（不再放巨大風斬）。
 *               陽陣號令（陽陣）10 秒內夥伴攻擊 +30%　90 秒（r3.404.0）　英靈降臨（英靈殿 4 件）3 名英靈戰士助戰 20 秒　90 秒（r3.404.0）
 *               天槍（昆古尼爾）往前砸下長槍 800%　60 秒（原本每 60 秒自動，r3.404.0）　命運女神（諾倫之線）召喚一位女神助戰 30 秒　60 秒（原本自動，r3.404.0）
 *           之後再接：埃癸斯之盾、魔獸化。
 * 存檔    : rpg.esel（選的裝備技）、rpg.escd（冷卻，跨地圖保留）
 * 依賴    : 88_rune（G.RUNE.ON／dmg／near／strike／tideFx／mirrorFx／s2）、04_ui（B.es、UI.vis）、15_skill（BUFF）、16_growth（spdBonus）、17_menu2（GROUPS）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, RU = G.RUNE; if (!R || !RU) return;
  const d = () => R.d(), H = G.H, ctx = G.ctx, HH = () => G.HERO_H, SD = y => G.SC.depth(y), sec = s => Math.round(s * 60);
  const ON = () => RU.ON, BF = () => G.BUFF;
  const ESK = G.ESK = { act: {}, L: [] };
  /* 效果視窗：開 ON.set[k] 一段時間，結束關掉 */
  function win(k, s, setup, done) { ESK.act[k] = sec(s); ON().set[k] = 1; if (setup) setup(); ESK.end = ESK.end || {}; ESK.end[k] = done; }
  function stepWin() { for (const k in ESK.act) if (--ESK.act[k] <= 0) { delete ESK.act[k]; if (!(k in { mirror_g: 1, onibi_g: 1 })) delete ON().set[k]; const f = ESK.end && ESK.end[k]; if (f) { ESK.end[k] = null; f(); } } }
  const hz = () => HH() * SD(H.y);
  const banner = (n, s) => G.UI.banner(n, s);
  const SK = [
    { id: 'wind', n: '疾風陣', src: '風切', cd: 40, ok: () => ON().own.wind, run() { banner('疾風陣', '風球繞身'); win('wind', 10, () => { const O = ON(); O.windN = 6; O.windK = 1.5; const P = RU.PET; if (P) { P.ball = Array.from({ length: 6 }, (_, i) => ({ a: i * 6.2832 / 6, i, u: 0 })); P.ballT = 0; } BF().add('mspd', 20, sec(10)); }, () => { const O = ON(); O.windN = 0; O.windK = 0; }); } },
    { id: 'mirror', n: '水鏡結界', src: '水鏡', cd: 60, ok: () => ON().own.mirror, run() { banner('水鏡結界', '5 秒內攻擊全部反彈'); ESK.act.mirror_g = sec(5); RU.s2 && RU.s2('fx_hikagami', { x: H.x, y: H.y, k: 1.1, life: 40, z: 0.8, add: 1 }); } },
    { id: 'foxfire', n: '狐火百鬼', src: '狐火', cd: 50, ok: () => ON().own.foxfire, run() { banner('狐火百鬼', '會心放出狐火'); win('foxfire', 8, () => { const O = ON(); O.foxK = 80 / 60; O.foxCd = 0.25; BF().add('crit', 30, sec(8)); }, () => { const O = ON(); O.foxK = 0; O.foxCd = 0; }); } },
    { id: 'thunder', n: '萬雷', src: '雷鳴', cd: 45, ok: () => ON().own.thunder, run() { banner('萬雷', '前方連劈 8 道落雷'); const f = H.face, x0 = H.x, y0 = H.y, k = hz();
        for (let i = 0; i < 8; i++) G.STORY.later(i * 7, () => { const x = x0 + f * k * (0.8 + i * 0.55), y = y0 + (i % 2 ? 26 : -26); RU.strike && RU.strike(x, y, 6); for (const e of RU.near(x, y, k * 0.9)) RU.dmg(e, 1.8, true); });
        for (const c in H.cd) if (H.cd[c] > 0) H.cd[c] = Math.max(0, H.cd[c] - 180); } },
    { id: 'onibi', n: '鬼火纏身', src: '鬼火', cd: 60, ok: () => ON().own.onibi, run() { banner('鬼火纏身', '身邊的鬼火燒灼敵人'); win('onibi', 10, () => { ON().onibiK = 200 / 150; }, () => { ON().onibiK = 0; }); ESK.act.onibi_g = sec(10); } },
    { id: 'tide', n: '大潮', src: '潮鳴', cd: 50, ok: () => ON().own.tide, run() { banner('大潮', '巨浪推開敵人'); const k = hz(), cx = H.x + H.face * k * 1.4; RU.tideFx && RU.tideFx(cx, H.y);
        for (const e of RU.near(cx, H.y, k * 3.0)) { RU.dmg(e, 3.0, true); e.kb = Math.sign(e.x - H.x || H.face) * 12 / (e.ratio || 1); if (!e.boss && !e.bb) e.stun = Math.max(e.stun || 0, 90); }
        BF().add('dr', 30, sec(5)); } },
    { id: 'yomi', n: '黃泉引', src: '黃泉', cd: 60, ok: () => ON().own.yomi, run() { banner('黃泉引', '黃泉之手把弱者拖走'); const k = hz();
        for (const e of RU.near(H.x, H.y, k * 4)) { RU.s2 && RU.s2('fx_yomi_hand', { x: e.x, y: e.y, k: 1.1, life: 34 }); const boss = e.boss || e.bb || e.enc;
          G.STORY.later(12, () => { if (!e || e.st === 'dead' || e.hp <= 0) return; if (!boss && e.hp / e.hpMax < 0.3) { e.hp = 1; RU.dmg(e, 99, true); } else if (boss) RU.dmg(e, 6.0, true); }); } } },
    { id: 'tenmon', n: '天門開', src: '天門', cd: 90, ok: () => ON().own.tenmon, run() { banner('天門開', '每次命中降下光柱'); win('tenmon', 12, () => { const O = ON(); O.tenN = 1; O.tenK = 0.5; BF().add('atk', 20, sec(12)); BF().add('armorP', 20, sec(12)); }, () => { const O = ON(); O.tenN = 0; O.tenK = 0; }); } },
    { id: 'ama', n: '天照', src: '三神器', cd: 60, ok: () => ON().jg3, run() { ON().amaGo = 1; } },
    { id: 'yojin', n: '陽陣號令', src: '陽陣', cd: 90, ok: () => ON().own.yojin, run() { banner('陽陣號令', '我方攻擊 +30%'); ESK.act.yojin_g = sec(10); G.AU && G.AU.sfx && G.AU.sfx('heavy');
        G.VX && G.VX.ring && G.VX.ring({ x: H.x, y: H.y, r1: 3.5, life: 36, col: '255,210,120', lw: 0.07 }); } },
    { id: 'ein', foe: 1, n: '英靈降臨', src: '英靈殿', cd: 90, ok: () => G.GDX && G.GDX.einN() >= 4, run() { banner('英靈降臨', '三名英靈戰士前來助戰'); einCall(); } },
    { id: 'gung', n: '天槍', src: '昆古尼爾', cd: 60, ok: () => G.GDX && G.GDX.has('gd_gungnir'), run() { G.GDX.gung = 1; banner('天槍', '永恆之槍從天而降'); } },
    { id: 'norn', foe: 1, n: '命運女神', src: '諾倫之線', cd: 60, ok: () => G.GDX && G.GDX.has('gd_norn'), run() { G.GDX.norn = 1; } }];
  /* 英靈降臨：3 名英靈劍盾兵（第 21 批英靈兵圖），20 秒，不會被打倒；攻擊最近的敵人 */
  const EIN = G.EINS = []; const EU = 'rg_einherjar_sword';   /* r3.471.0：G.EINS 給 286（英靈也會被打） */
  function einCall() { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([EU]); EIN.length = 0; for (let i = 0; i < 3; i++) { const a = -1.2 + i * 1.2, p = (G.SC.snap && G.SC.snap(H.x + Math.cos(a) * 70 - H.face * 30, H.y + Math.sin(a) * 30, 'walk', 120)) || [H.x, H.y];
      EIN.push({ _ein: 1, x: p[0], y: p[1], face: H.face, st: 'walk', t: 0, cd: 20 + i * 12, life: sec(20), ph: i * 300, a: 0 }); } }
  const eFoes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0);   /* r3.541：訓練場的怪也打 */
  function einStep() { for (const u of EIN) { u.t++; u.life--; if (u.cd > 0) u.cd--; let b = null, bd = 520; for (const e of eFoes()) { const dd = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4); if (dd < bd) { bd = dd; b = e; } }
      if (u.st === 'atk') { if (u.t * 16.7 >= 700) { u.st = 'walk'; u.t = 0; } else if (!u.hit && u.t * 16.7 >= 330 && u.tg && u.tg.st !== 'dead') { u.hit = 1; G.damageOni(u.tg, 2.2, false, false, { party: u, atk: R.S.atk, crit: 10, critD: 150 }); } continue; }
      const tx = b ? b.x : H.x - H.face * 50 + (u.ph % 60) - 30, ty = b ? b.y : H.y + ((u.ph / 60) % 3 - 1) * 24, dx = tx - u.x, dy = ty - u.y, dd = Math.hypot(dx, dy * 1.4);
      if (b && dd <= 58 + (G.bodyX ? G.bodyX(b) : 20)) { u.face = Math.sign(dx) || u.face; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hit = 0; u.tg = b; u.cd = 50; } continue; }
      if (dd > 10) { const sp = 2.4, nx = u.x + dx / dd * sp, ny = u.y + dy / dd * sp * 0.7; if (G.SC.walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (G.SC.walkable(nx, u.y)) u.x = nx; if (Math.abs(dx) > 3) u.face = Math.sign(dx); u.mv = 1; } else u.mv = 0; }
    for (let i = EIN.length - 1; i >= 0; i--) if (EIN[i].life <= 0) EIN.splice(i, 1); }
  function einDraw(u) { const un = G.enemyUnit && G.enemyUnit(EU); if (!un) return; const X = un.act, s = SD(u.y), sc0 = HH() * (un.ratio || 1) * s / (un.vm || un.refE || 140), A = G.ANIM;
    const rec = u.st === 'atk' ? X.attack || X.walk : u.mv ? X.walk : X.idle || X.walk; if (!rec) return; const fr = A.frameAt(rec, u.st === 'atk' ? u.t * 16.7 : G.t * 16.7 + u.ph, u.st === 'atk' ? 700 : undefined);
    const al = Math.min(1, u.life / 30, (sec(20) - u.life) / 15 + 0.2);     A.draw(un, fr, u.x, u.y, sc0 * (rec.k || 1), u.face < 0, al); }
  (function hkO() { const Oc = G.OCC; if (!Oc || !Oc.add) return setTimeout(hkO, 80); const oa = Oc.add.bind(Oc); Oc.add = function (L) { oa(L); for (const u of EIN) L.push({ y: u.y, oc: { fn: () => einDraw(u) } }); }; })();
  /* 陽陣號令：夥伴（合戰中＝全體我方）造成的傷害 +30% */
  const dm0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { if (ESK.act.yojin_g > 0 && opt && opt.party) { const a = Array.prototype.slice.call(arguments); a[1] = m * 1.3; return dm0.apply(this, a); } return dm0.apply(this, arguments); };
  ESK.L = SK;
  const avail = () => SK.filter(s => { try { return !!s.ok(); } catch (x) { return false; } });
  ESK.cur = () => { const L = avail(); if (!L.length) return null; const r = d(); return L.find(s => s.id === r.esel) || L[0]; };
  const cdOf = () => { const r = d(); return r.escd = r.escd || {}; };
  function fire() { const s = ESK.cur(); if (!s || G.mode !== 'play') return; const c = cdOf(), nocd = !!(G.CHEAT && G.CHEAT.on.nocd); if ((c[s.id] || 0) > 0 && !nocd) return;
    if (s.foe && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0 && Math.hypot(e.x - H.x, e.y - H.y) < HH() * 7)) { G.UI.toast('附近沒有敵人'); return; }   /* r3.405.0：召喚類沒敵人不發動、不進冷卻 */
    if (G.DLG.active() || G.SC.trans || (H.act && /hurt|down/.test(H.act.kind || ''))) return; c[s.id] = nocd ? 0 : sec(s.cd); G.SAVE.markDirty();   /* r3.429.0：測試「技能無冷卻」含裝備技 */ try { s.run(); } catch (x) { console.warn('esk', x); } }
  /* 每格：輸入、冷卻、效果視窗、水鏡／鬼火 */
  let onT = 0;
  (function hh() { if (!G.heroStep || !G.IN) return setTimeout(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN; if (IN.es) { IN.es = false; fire(); }
      try { if (G.mode === 'play' && !G.DLG.active()) { const c = cdOf(); for (const k in c) if (c[k] > 0) c[k]--; stepWin();
          if (EIN.length) einStep();
          if (ESK.act.onibi_g && ++onT % 30 === 0) for (const e of RU.near(H.x, H.y, hz() * 1.6)) { RU.dmg(e, 0.6, false); RU.s2 && RU.s2('fx_onibi', { x: e.x, y: e.y, k: 0.7, life: 18 }); } } } catch (x) {}
      return hs0.apply(this, arguments); }; })();
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (ESK.act.mirror_g > 0) { const n = RU.nearest(srcX !== undefined ? srcX : H.x, H.y, hz() * 6); if (n && (n._mr || 0) < G.t) { n._mr = G.t + 20; RU.mirrorFx && RU.mirrorFx(n); G.STORY.later(4, () => RU.dmg(n, 2.0, true)); } H.inv = Math.max(H.inv || 0, 10); return false; } return hh0.apply(this, arguments); };
  /* 按鍵：用 04 的 round 畫，名稱取前兩字 */
  ESK.draw = function (b, round) { const s = ESK.cur(); if (!s || !b) return; const c = cdOf()[s.id] || 0; b.label = s.n.slice(0, 2); round(b, 'es', false, c ? c / sec(s.cd) : 0, s.n.slice(0, 4), c <= 0 && G.t % 120 < 60 && !!G.E.some(e => e && e.st !== 'dead' && !e.ally && e.hp > 0), false, 'sk_eq_' + s.id); };   /* r3.658.0：按鍵圖示 a/ic2/sk_eq_*（沒載到就照舊顯示字） */

  /* ---------- 草薙劍：被動（攻速 +25%、移速 +15%、攻擊 +30%） ---------- */
  const kusa = () => !!(ON().jg && ON().jg.akaorochi);
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { if (kusa() && R.S) { R.S.aspd = (R.S.aspd || 0) + 25; R.S.atk = Math.round(R.S.atk * 1.3); } } catch (x) {} return r; };
  (function sp() { const GR = G.GROW; if (!GR || !GR.spdBonus) return setTimeout(sp, 80); const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) + (kusa() ? 15 : 0); }; })();

  /* ---------- 選單：裝備 › 裝備技 ---------- */
  (function mn() { const M = G.MENU; if (!M || !M.PAGE || !M.GROUPS || !M.ui) return setTimeout(mn, 120);
    const g = M.GROUPS.find(q => q[0] === '技能' || q[0] === '武器'), g0 = M.GROUPS.find(q => q[0] === '裝備'); if (g0) g0[1] = g0[1].filter(s => s[1] !== '裝備技'); if (g && !g[1].some(s => s[1] === '裝備技')) { const i = g[1].findIndex(s => s[1] === '按鍵'); g[1].splice(i >= 0 ? i : g[1].length, 0, ['裝備技', '裝備技']); }   /* r3.606.0：裝備技移到「武器」（放在按鍵前面） */
    M.PAGE['裝備技'] = (x, y, w, h) => { const U = M.ui, L = avail(), cur = ESK.cur(), rh = 58; U.box(x, y, w, h); let yy = y + 14;
      G.txt('套裝湊齊 4 件、三神器三件同時裝備，就能用裝備技。同時有兩個以上時，選一個生效。', x + 16, yy + 6, 10.5, '#9a8f7c', 'left', G.FONT, 500); yy += 26;
      if (!L.length) G.txt('目前沒有可用的裝備技。', x + 22, yy + 14, 12, '#d8cbb0', 'left', G.FONT, 700);
      const rest = SK.filter(s => !L.includes(s)); if (rest.length) G.txt('還有 ' + rest.length + ' 個裝備技沒湊齊（套裝 4 件／三神器三件）', x + 16, y + h - 18, 9.5, '#7d7464', 'left', G.FONT, 500);
      for (const s of L) { const ok = true, on = cur === s; ctx.fillStyle = on ? 'rgba(243,217,138,.2)' : ok ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.02)'; G.rr(x + 10, yy, w - 20, rh - 6, 8); ctx.fill();
        G.txt(s.n + '（' + s.src + '）', x + 22, yy + 17, 12.5, ok ? '#f3ead8' : '#7d7464', 'left', G.FONT, 700); G.txt('冷卻 ' + s.cd + ' 秒', x + w - 120, yy + 17, 10.5, ok ? '#d8cbb0' : '#6d6556', 'left', G.FONT, 500);
        G.txt(desc[s.id], x + 22, yy + 37, 10, ok ? '#b8ab94' : '#6d6556', 'left', G.FONT, 500);
        if (ok && !on) U.button(x + w - 92, yy + 24, 72, 24, '選這個', () => { d().esel = s.id; G.SAVE.markDirty(); }); if (on) G.txt('生效中', x + w - 56, yy + 36, 11, '#f3d98a', 'center', G.FONT, 900);
        yy += rh; if (yy > y + h - rh - 24) break; } }; })();
  const desc = { wind: '6 顆風球繞身 10 秒，碰到敵人 150%；移動速度 +20%', mirror: '5 秒內受到的攻擊不扣血，全部以 200% 反彈', foxfire: '8 秒內會心率 +30%，每次會心放 3 團追蹤狐火，各 80%',
    thunder: '前方連劈 8 道落雷，各 180%；所有招式冷卻 −3 秒', onibi: '10 秒內身邊鬼火每 0.5 秒燒 60%；擊殺時爆炸 200%', tide: '前方巨浪 300%，推開並倒地 1.5 秒；自己 5 秒減傷 30%',
    yomi: '範圍內血量低於 30% 的一般敵人直接倒下；頭目 600%', tenmon: '12 秒內每次命中降光柱 150%，攻擊、防禦 +20%', ama: '光柱雨 10 道，各 400%',
    yojin: '10 秒內夥伴（合戰中＝全體我方）攻擊 +30%', ein: '召喚 3 名英靈戰士助戰 20 秒；4 件的倒下復活仍是被動', gung: '往前方砸下長槍，中範圍炸裂 800%', norn: '隨機召喚一位命運女神助戰 30 秒' };
  /* 換地圖：效果視窗收掉（冷卻保留） */
  const en0 = G.SC.enter; G.SC.enter = function () { EIN.length = 0; for (const k in ESK.act) { delete ESK.act[k]; const f = ESK.end && ESK.end[k]; if (f) { ESK.end[k] = null; f(); } } const O = ON(); for (const k of ['wind', 'foxfire', 'onibi', 'tenmon']) delete O.set[k]; return en0.apply(this, arguments); };
  ESK.fire = fire; ESK.avail = avail; ESK.DESC = desc;
})();
