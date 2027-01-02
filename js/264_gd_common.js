/* ==========================================================================
 * 神諭之地 — 264_gd_common.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 說明    : 外傳共用：出怪、等級、獎勵、兌換人物
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2400　258_rewards
 *           2460　264_gdroam
 *           2470　265_gdlv
 *           2490　267_gdnpc
 *           2810　301_gdfoes
 * ========================================================================== */

/* ■ 258_rewards
 * 說明    : 一、希臘（雅典娜，神諭石，ol_temple 後）
 *               套裝「奧林匹斯的庇護」：阿波羅的月桂冠（頭）、阿基里斯的胸甲（胴）、赫菲斯托斯的護臂（手）、赫耳墨斯的脛甲（足），每件 10
 *                 2 件：拿長槍、薙刀時攻擊 +15%、攻擊速度 +20%　4 件：不會被擊退、受到傷害 −15%；裝備技「埃癸斯之盾」
 *               長槍「佩利翁之槍」20：重擊（第三段）固定連續發動三次（每 0.12 秒，r3.407.0）；普攻擊退 ×1.5、判定範圍 +20%
 *           二、吸血鬼篇（亞瑟，獵魔徽章，vp_end 後）
 *               細劍「阿魯卡多之劍」（打刀類）20：攻擊速度 +30%，重擊命中回復 5% 生命
 *               御守「閃爍的金戒指」15：會心、生命
 *           三、裝備技「埃癸斯之盾」（奧林匹斯 4 件，60 秒）：6 秒內正面攻擊全擋，每擋一次對攻擊者落雷 200%
 *           外觀「雅典娜的祝福」「父親的威光」、三件同時裝備（蝙蝠、魔獸化、德古拉特殊對話）等外觀圖到了再接。
 *           全部是名物（it.uq）：隨主角等級＋巔峰成長（179_eqgrow），不會隨機掉落。
 * 依賴    : 100_meibutsu（UQ／make／ON）、88_rune（lines）、256_items（貨幣、兌換對話）、257_eqskill（ESK）、168_wfx（WFX.spear）、244_rhythm
 */
G.MOD(2400, '258_rewards', (function () {
  'use strict';
  const R = G.RPG, MB = G.MEIBUTSU; if (!R || !MB) return;
  const d = () => R.d(), F = G.FN.flags, H = G.H, HH = G.FN.hh, SD = G.FN.depth;
  const say = G.FN.say, nar = G.FN.nar;
  const on = id => !!MB.ON()[id];
  /* [名稱, 部位, 武器種類, 詞條, 靈紋, 特效說明]、價格、貨幣、開放旗標、開放說明 */
  const RW = G.DATA['258_rewards'].RW;
  for (const k in RW) RW[k][1] *= 5;   /* r3.509.0：外傳兌換費 ×5 */
  for (const id in RW) MB.UQ[id] = RW[id][0];
  const OLS = ['ol_laurel', 'ol_cuirass', 'ol_bracer', 'ol_greaves'], olN = () => OLS.filter(on).length;
  const nm0 = R.name.bind(R); R.name = function (it) { return it && it.uq && RW[it.uq] ? (/^ol_/.test(it.uq) ? '【神諭】' : '【獵魔】') + RW[it.uq][0][0] : nm0(it); };
  (function hl() { if (!G.RUNE || !G.RUNE.lines) return G.WAIT(hl, 60); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && OLS.includes(it.uq)) { const n = olN(); L.push(['奧林匹斯的庇護（' + n + '／4）　2 件：拿長槍、薙刀時攻擊 +15%、攻擊速度 +20%　4 件：不會被擊退、受到傷害 −15%；裝備技「埃癸斯之盾」', n >= 2 ? '#ffe28a' : '#9a8f7c']); } return L; }; })();

  /* ---------- 效果 ---------- */
  const wid = () => G.WPN && G.WPN.curId && G.WPN.curId();
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { if (R.S && on('vp_alucard')) R.S.aspd = (R.S.aspd || 0) + 30; } catch (x) {} return r; };
  (function hh() { if (!G.heroStep) return G.WAIT(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { try { const BF = G.BUFF, n = olN(), a = H.act;
        if (n >= 2 && /yari|naginata/.test(wid() || '')) BF.add('aspd', 20, 6);
        if (n >= 4) BF.add('armor', 1, 6);
        if (a && a.kind === 'atk' && !a._pel && on('ol_pelion')) { a._pel = 1; a.md = Object.assign({}, a.md || {}, { area: ((a.md && a.md.area) || 1) * 1.2 }); }
      } catch (x) {} return hs0.apply(this, arguments); }; })();
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const E = G.ESK;
    if (E && E.act && E.act.aegis_g > 0 && Math.sign((srcX !== undefined ? srcX : H.x + H.face) - H.x) === H.face) { aegisBlock(srcX); H.inv = Math.max(H.inv || 0, 8); return false; }
    if (olN() >= 4) { const a = Array.prototype.slice.call(arguments); a[0] = atk * 0.85; return hh0.apply(this, a); } return hh0.apply(this, arguments); };
  function aegisBlock(srcX) { const RU = G.RUNE; if (!RU || !RU.nearest) return; const n = RU.nearest(srcX !== undefined ? srcX : H.x + H.face * 60, H.y, HH() * SD(H.y) * 5); if (!n || (n._ag || 0) > G.t) return; n._ag = G.t + 15;
    G.STORY.later(6, () => RU.dmg(n, 2.0, true)); if (G.ESK.vf && G.ESK.vf('aegis', 'hit', { x: n.x, y: n.y })) return; RU.strike && RU.strike(n.x, n.y, 6); G.VX && G.VX.ring && G.VX.ring({ x: H.x + H.face * 20, y: H.y, r1: 0.9, life: 14, col: '255,230,150', lw: 0.06 }); }
  /* 重擊：佩利翁連刺、阿魯卡多回血；普攻擊退 ×1.5 */
  /* 重擊：佩利翁三連、阿魯卡多回血；普攻擊退 ×1.5（r3.407.0：補回 r3.406.0 誤刪的掛勾） */
  const dm0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { const a = H.act, hero = e && !(opt && (opt.party || opt.rune || opt.pel)) && a && a.kind === 'atk';
    const r = dm0.apply(this, arguments);
    try { if (hero) { if (on('ol_pelion') && e.kb) e.kb *= 1.5;
        if (big && on('vp_alucard') && !a._alu) { a._alu = 1; H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.05)); }
        if (big && on('ol_pelion') && wid() === 'yari' && !a._pm) { a._pm = 1; pelion(3, m); } } } catch (x) {}
    return r; };
  /* r3.407.0：重擊（第三段）固定連續發動三次——每 0.12 秒再刺一次，用原本的重擊槍氣；最後一下震動 */
  function pelion(n, m) { for (let j = 1; j < n; j++) G.STORY.later(7 * j, () => { const last = j === n - 1, hx = H.x, hy = H.y, ff = H.face, k = HH() * SD(hy);
      if (G.WFX && G.WFX.spear) G.WFX.spear({ x: hx, y: hy, face: ff, ns: 1 });
      for (const e of G.E) { if (!e || e.st === 'dead' || e.hp <= 0 || e.ally || e.delay > 0) continue; const dx = (e.x - hx) * ff, dy = Math.abs(e.y - hy), bx = G.bodyX ? G.bodyX(e) : 20;
        if (dx > -12 - bx && dx < k * 2.2 + bx && dy < 34 + bx * 0.25) G.damageOni(e, m * 0.4, last, false, { pel: 1 });   /* r3.832.0：後兩下各 40%（原本三下都全額） */  }
      if (last) { G.SC.shake = Math.max(G.SC.shake || 0, 5); G.hitstop = 3; } }); }

  /* ---------- 裝備技：埃癸斯之盾 ---------- */
  (function es() { const E = G.ESK; if (!E || !E.L) return G.WAIT(es, 80); if (E.L.some(s => s.id === 'aegis')) return;
    E.L.push({ id: 'aegis', n: '埃癸斯之盾', src: '奧林匹斯', cd: 60, ok: () => olN() >= 4, run() { G.UI.banner('埃癸斯之盾', '正面的攻擊全部擋下'); E.act.aegis_g = 360; if (E.vf) E.vf('aegis', 'on', { life: 360 }); } });
    if (E.VF) E.VF.aegis = { on(X, o) { const L9 = o.life || 360; X.c('uAegis', X.s.x, X.y(0.6), 1.7, { life: L9, lp: 9, s0: 0.3, sd: 10, a: 0.9, sx: 0.55, gl: 0.3, at: () => [X.s.x + X.s.face * 0.62 * X.k, X.s.y - 0.58 * X.k] }); X.g('P24', X.s.x, X.s.y, 2.0, { p: 'gold', life: L9, a: 0.7, at: () => [X.s.x, X.s.y] }); X.b('lCross', X.s.x, X.s.y, 0, { h: 3.0 * X.h, life: 30 }); X.bits('b.star', X.x(0.6), X.y(0.6), 8, { p: 'gold', sp: 4, up: 1 }); },
      hit(X, o) { X.follow('uAegis', 0.68, 0.6, 2.2, { life: 18, s0: 0.5, sx: 0.6, gl: 0.6 }); X.c('CN7', X.x(0.8), X.y(0.6), 1.4, { p: 'gold', life: 16, s0: 0.4 }); X.b('tThun', o.x, o.y, 0, { h: 4.4 * X.K(o.y), life: 24, wt: 4, gl: 0.3 }); X.g('P19', o.x, o.y, 1.9, { p: 'bolt', life: 28, wt: 5 }); X.c('TD9', o.x, o.y - 0.4 * X.K(o.y), 1.5, { p: 'bolt', life: 18, wt: 6, s0: 0.4 }); X.shake(4); } }; })();
  (function dsc() { const E = G.ESK; if (!E || !E.DESC) return G.WAIT(dsc, 80); E.DESC.aegis = '6 秒內正面攻擊全擋，每擋一次反擊雷擊 200%'; })();

  /* ---------- 兌換 ---------- */
  const I = () => G.ITEMS, CURN = { olk: '神諭石', vpk: '獵魔徽章' };
  function buy(id, back) { const g = RW[id], cur = g[2], c = I().coin(cur); if (!F()[g[3]]) { G.UI.toast('還不能換：' + g[4]); return; }
    if (d().bag.length >= d().bagMax) { G.UI.toast('背包已滿'); if (back) G.STORY.later(4, back); return; }
    if (c < g[1]) { G.UI.toast(CURN[cur] + '不夠（' + c + '／' + g[1] + '）'); if (back) G.STORY.later(4, back); return; }
    d()[cur] -= g[1]; const it = MB.make(id, R.effLv ? R.effLv() : d().lv); R.addItem(it); G.SAVE.markDirty(); G.UI.banner('換到了　' + g[0][0], '隨你的等級與巔峰成長　剩餘' + CURN[cur] + ' ' + I().coin(cur)); }
  const row = (id, back) => { const g = RW[id]; return { label: g[0][0] + '　' + g[1], then: [nar(g[0][0] + '：' + g[0][5]), { choice: [{ label: '交換（' + g[1] + '）', then: [{ do: () => buy(id, back) }] }, { label: '再看看', then: [{ do: () => back() }] }] }] }; };
  (function sh() { const IT = G.ITEMS; if (!IT || !IT.rows) return G.WAIT(sh, 80);
    IT.shopOL = function shopOL() { G.DLG.start([say('sz_athena', '神諭石，是眾神認可的證明。（神諭石 ' + IT.coin('olk') + '）'), { choice: [
      { label: '奧林匹斯的庇護（套裝）', then: [{ choice: OLS.map(i => row(i, shopOL)).concat([{ label: '返回', then: [{ do: shopOL }] }]) }] },
      { label: '佩利翁之槍', then: [{ do: () => row('ol_pelion', shopOL).then.length && G.DLG.start(row('ol_pelion', shopOL).then) }] },
      { label: '道具', then: [{ choice: IT.rows('olk', shopOL).concat([{ label: '返回', then: [{ do: shopOL }] }]) }] },
      { label: '離開', then: [] }] }]); };
    IT.shopVP = function shopVP() { G.DLG.start([say('ep_hunter_m', '徽章帶來了？……說吧，要什麼。（獵魔徽章 ' + IT.coin('vpk') + '）'), { choice: [
      row('vp_alucard', shopVP), row('vp_ring', shopVP),
      { label: '道具', then: [{ choice: IT.rows('vpk', shopVP).concat([{ label: '返回', then: [{ do: shopVP }] }]) }] },
      { label: '離開', then: [] }] }]); }; })();
  G.REWARD = { RW, olN, pelion, buy };
}));

/* ■ 264_gdroam
 * 說明    : ・北歐（G01～G05、G07～G09、G12～G16）、對馬・壹岐（T01～T06）、古堡王座廳（E06）：
 *             這張圖沒有任務步驟、沒有頭目戰、沒有合戰時，進圖約 1 秒後開始出怪（地圖等級照該圖）。
 *             港口、神殿、奧丁大廳、水晶殿維持安全區。吸血鬼 E03～E05、希臘 O01～O03 原本就有（245、252），不重複。
 *           ・對馬・壹岐原本要 ts_end 之後才出怪 → 改成隨時（沒有劇情在這張圖時）。
 *           ・G12 世界樹丘陵：三扇門放上北歐頭目的物件圖（芬里爾＝世界樹根拱、耶夢加得＝蛇身拱、赫爾＝冥界之門；東側未開＝糾纏樹根）；
 *             英靈合戰進行中，三扇門的傳點和門一起拿掉，打完再出現。
 *           ・北歐港口 G06：常駐居民（船長、與力、守衛定點；居民、運工、老漁夫、貓狗走動）。
 * 依賴    : 02_scene（autoSpawn、lock）、225_gaiden（北歐怪物）、239_ts_oni、245_vp_base、235_rg_war（G.RGWAR）、53_quest、26_boss
 */
G.MOD(2460, '264_gdroam', (function () {
  'use strict';
  const SC = G.SC;
  const V = ['gd_draugr', 'gd_lost_soul'], BR = ['gd_draugr', 'gd_ulfhednar'], FR = ['gd_dark_elf', 'gd_volva', 'gd_ulfhednar'], PL = ['gd_draugr', 'gd_ulfhednar', 'gd_einherjar_axe'],
    CO = ['gd_sea_wyrmling', 'gd_draugr'], SH = ['gd_einherjar_sword', 'gd_draugr', 'gd_ulfhednar'];
  const MD = ['gd_ulfhednar', 'gd_volva', 'gd_valkyrie'], HL = ['gd_draugr', 'gd_ulfhednar', 'gd_frost_giant', 'gd_dark_elf', 'gd_mistwolf', 'gd_rune_golem', 'gd_einherjar_sword', 'gd_einherjar_twin'],
    LK = ['gd_frost_giant', 'gd_mistwolf'], SEA = ['gd_sea_wyrmling'], HEL = ['gd_draugr', 'gd_fire_giant', 'gd_lost_soul'], TOP = ['gd_einherjar_sword', 'gd_einherjar_great', 'gd_einherjar_axe', 'gd_fire_giant'];
  const FOES = { G01: V, G02: BR, G03: PL, G04: FR, G05: PL, G07: CO, G08: SH, G09: MD, G12: HL, G13: TOP, G14: LK, G15: SEA, G16: HEL,
    T01: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'skel'], T02: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], T03: ['hundun', 'xingtian', 'ts_yuan_spear', 'ts_yuan_bomb'],
    T04: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bow'], T05: ['skel', 'gashadokuro', 'hanba', 'skelred'], T06: ['gaki', 'onryo', 'taotie', 'gaki'],
    E06: ['vp_knight', 'vp_gargoyle', 'vp_bats'] };
  G.ROAMIDS = new Set(Object.keys(FOES).concat(['E03', 'E04', 'E05', 'O01', 'O02', 'O03']));   /* r3.482.0：會出怪的外傳野外（行旅繪圖不再標安全區） */
  const war = () => { const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(); return !!(W && !W.done); };
  const busy = id => { const Q = G.QST; if (Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id && s.t !== 'fn'; })) return true;
    if (Q && Q.hold) return true; if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) return true; if (id === 'G12' && war()) return true; if (G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on()) return true; return false; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); const L = FOES[id]; if (!L) return r;
    try { G.ASSET.enemies(L); } catch (e) {}
    G.STORY.later(70, () => { if (SC.id !== id) return; const t0 = G.t; const wait = () => { if (SC.id !== id) return; if (!L.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        if (/main|first/.test(G.QST && G.QST.hush ? G.QST.hush(id) : '') || (id === 'G12' && war())) return; const d = SC.def;   /* 正在演、正在打的時候由 53 的 185 段先擋著，結束自己接著出 */ if (d.foes && d.foes.length && !d.safe) return;   /* 別的模組已經接手 */
        d.foes = L.slice(); d.safe = false; d.spawn = [3, 5]; if (!G.E.some(e => e.st !== 'dead')) SC.autoSpawn(); };
      wait(); });
    return r; };
  /* 世界樹丘陵：三扇門＋東側樹根用北歐頭目的物件圖（pr_gd_gates：赫爾之門、耶夢加得拱身、世界樹根拱、糾纏樹根）
   * 合戰進行中：三扇門的傳點與門一起拿掉（不畫、不觸發），打完放回 */
  const GATES = ['p14', 'p15', 'p16'], ART = { p14: ['gate_root', 0.9], p15: ['gate_jorm', 1.1], p16: ['gate_hel', 1.6] };
  let gu = null; const gunit = () => gu || (gu = G.ANIM.get('pr_gd_gates')) || (G.ANIM.load('pr_gd_gates').catch(() => {}), null);
  setInterval(() => { try { const d = G.D.scenes.G12; if (!d) return; const on = war();
      if (on && !d._gp) { d._gp = d.portals; d.portals = d.portals.filter(p => !GATES.includes(p.id)); }
      else if (!on && d._gp) { d.portals = d._gp; d._gp = null; } } catch (e) {} }, 300);
  (function hx(n) { if (!SC.drawExits || !G.ANIM) { if ((n || 0) < 300) setTimeout(() => hx((n || 0) + 1), 50); return; }
    const dx0 = SC.drawExits; SC.drawExits = function () { try { if (this.id === 'G12') { const u = gunit(); if (u) for (const p of this.def.portals) { const a = ART[p.id] || (p.id === 'p13' && this.lock.p13 ? ['gate_knot', 1.0] : null); if (!a) continue;
          const pos = p.arrow || [(p.rect[0] + p.rect[2]) / 2, p.rect[3]], f = u.act[a[0]].f[0], s = this.depth(pos[1]); G.ANIM.draw(u, f, pos[0], pos[1] + 4 * s, G.HERO_H * a[1] * s / f[3], false, 1); } } } catch (e) {}
      return dx0.apply(this, arguments); }; })();
  /* 北歐港口 G06：常駐居民（船長、與力站定點；居民、運工、守衛、貓狗走動）——原本只有任務步驟時才有人 */
  const PORT = [['n_gd_captain', 260, 670, '船長', 1], ['n_gd_magistrate', 930, 560, '與力', 1], ['n_t_human_guard', 780, 600, '守衛', 1],
    ['n_village_woman', 980, 690, '居民'], ['n_farm_wife', 1240, 700, '居民'], ['n_t_human_carrier', 520, 710, '運工'], ['n_sohachi', 1420, 690, '運工'],
    ['n_old_man', 1120, 640, '老漁夫'], ['n_a_cat', 860, 720, '貓'], ['n_a_dog', 400, 720, '犬']];
  let portNPC = [];
  const en1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en1.apply(this, arguments); portNPC = [];
    if (id === 'G06' && G.AMB && G.AMB.add) G.STORY.later(30, () => { if (SC.id !== 'G06') return;
      for (const [u, x, y, name, hold] of PORT) { if (hold && G.NPC.some(n => n && n.x > -999 && (n.name === name || n.u === u))) continue; const q = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
        if (u === 'n_gd_captain' || u === 'n_gd_magistrate') continue;   /* r3.489.0：船長、與力改由 270 自己畫的常駐 */
        const o = Object.assign({ name }, hold ? { hold: true, pace: 1, px: q[0], py: q[1] } : { roam: 1 });
        G.AMB.add(u, q[0], q[1], o).then(n => { if (n) portNPC.push(n); }).catch(() => {}); } });
    return r; };
  /* r3.431.0：船長只留一個——常駐船長站在「回兩岸城」點上，跟他說話就能回去（拿掉另外那個只有字的點）；劇情要用船長時，常駐的先收起來 */
  function capTalk() { G.DLG.start([...G.LN('264_gdroam.1'), { choice: [{ label: '回兩岸城', then: [{ do: () => { SC.trans = { t: 0, to: 'hub_city', at: null }; } }] }, { label: '留下', then: [] }] }]); }
  let capPend = 0;
  setInterval(() => { try { if (SC.id !== 'G06' || SC.trans) return; const isCap = n => n && n.x > -999 && (n.u === 'n_gd_captain' || n.name === '船長');
      const me = portNPC.find(n => n.pcap && G.NPC.includes(n)), other = G.NPC.some(n => n !== me && isCap(n));
      if (me && other) { G.AMB.remove(me); portNPC = portNPC.filter(n => n !== me); }
      else if (false && !me && !other && !capPend && G.AMB && G.AMB.add) {   /* r3.489.0：停用（改 270 常駐） */ capPend = 1; const q = (SC.snap && SC.snap(1250, 620, 'walk', 160)) || [1250, 620];   /* 劇情船長走了 → 常駐船長回來 */
        G.AMB.add('n_gd_captain', q[0], q[1], { name: '船長', hold: true, pace: 1, px: q[0], py: q[1], onTalk: capTalk, fer: 1, ferTalk: capTalk, pcap: 1 }).then(n => { capPend = 0; if (n && SC.id === 'G06') portNPC.push(n); else if (n) G.AMB.remove(n); }).catch(() => { capPend = 0; }); }
      const HB = G.HUB, bm = HB && HB.marks && HB.marks.find(m => m.id === 'gdback');
      const pm = HB && HB.marks && HB.marks.find(m => m.id === 'gdport'), mg = portNPC.find(n => n.u === 'n_gd_magistrate' && G.NPC.includes(n));   /* r3.433.0：與力站在「港口的近況」點上，名字只顯示一次 */
      /* r3.438.0：與力＋港口的近況改由 267 收進對話 */ if (bm && (me || other) && bm.x > -999) { bm.x0 = bm.x; bm.x = -9999; } else if (bm && !me && !other && bm.x0) { bm.x = bm.x0; bm.x0 = 0; } }   /* 點留著（移到畫面外），225 才不會一直補回來 */ catch (e) {} }, 400);
  /* r3.443.0：港口有怪（諸神黃昏預兆・守港口等）時，常駐居民先躲起來，打完再出來 */
  setInterval(() => { try { if (SC.id !== 'G06') return; const atk = G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally);
      for (const n of portNPC) { if (atk && n.x > -9000) { n._hx = n.x; n.x = -99999; } else if (!atk && n._hx !== undefined && n.x < -9000) { n.x = n._hx; n._hx = undefined; } } } catch (e) {} }, 400);
  G.GDROAM = { FOES, busy };
}));

/* ■ 265_gdlv
 * 說明    : ・外傳第八章就能開，原本固定等級（北歐 60～100、對馬 92～100、吸血鬼 104～112、希臘 112～120）太高。
 *           ・改成：地圖等級＝主角等級＋2，夾在「下限」與「原設計等級」之間。
 *             下限：北歐 60、對馬 64、吸血鬼 66、希臘 68（第八章左右可以打）；主角等級夠高時回到原設計，不會變簡單。
 *           ・用 getter 接管 scene.lv：別的模組寫入（252 希臘野外、245 吸血鬼）會存成設計值，讀出時一樣換算。
 *           ・頭目照原規則（max(地圖, 主角+2)），難度加成照 139_foeai。
 * 依賴    : 01_assets（G.ASSET.boot）、02_scene（SC.enter）、16_growth（RPG.d().lv）
 */
G.MOD(2470, '265_gdlv', (function () {
  'use strict';
  const RE = /^[GTEO]\d\d$/, FLOOR = { G: 60, T: 64, E: 66, O: 68 };
  const hero = () => { try { return (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1; } catch (e) { return 1; } };
  function fix() { const S = G.D && G.D.scenes; if (!S) return;
    for (const id in S) { const d = S[id]; if (!RE.test(id) || !d || d._lvfix) continue; let base = d.lv || FLOOR[id[0]];
      Object.defineProperty(d, 'lv', { configurable: true, enumerable: true, get() { const f = Math.min(FLOOR[id[0]], base); return Math.max(f, Math.min(base, hero() + 2)); }, set(v) { if (v) base = v; } });
      Object.defineProperty(d, '_lvfix', { value: 1 }); d._lvBase = () => base; } }
  const b0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => b0().then(r => { try { fix(); } catch (e) { console.warn('gdlv', e); } return r; });
  const en0 = G.SC.enter.bind(G.SC); G.SC.enter = function () { try { fix(); } catch (e) {} return en0.apply(this, arguments); };
  G.GDLV = { fix, FLOOR };
}));

/* ■ 267_gdnpc
 * 說明    : ・聖露西亞港（E02）：「獵魔兌換」原本是塞拉旁邊另一個點 → 收進亞瑟本人（外傳二結束後，跟亞瑟說話可選「聊聊／獵魔兌換」）。
 * 依賴    : 245_vp_base（居民記號 vpres_n_ep_hunter_m）、256_items（vpk_shop、ITEMS.shopVP）、04_hub（HUB.marks）
 */
G.MOD(2490, '267_gdnpc', (function () {
  'use strict';
  const SC = G.SC, F = G.FN.flags;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'E02' || SC.trans) return;
      if (HB.marks.some(m => m.id === 'vpk_shop')) HB.marks.forEach(m => { if (m.id === 'vpk_shop') { m.x = -9999; } });   /* 留著（移到畫面外），256 才不會一直補回 */
      const EX = { label: '獵魔兌換', then: [{ do: () => G.ITEMS && G.ITEMS.shopVP && G.ITEMS.shopVP() }] }, OUT = { label: '離開', then: [] }, S9 = G.SZFOL, go9 = (k, t) => F().vh_rec && S9 && S9.setFol ? [{ label: '一起走', then: [{ do: () => { if (S9.setFol(k, 1)) G.STORY.later(6, () => G.DLG.start([t])); } }] }] : [];
      const a = HB.marks.find(m => m.id === 'vpres_n_ep_hunter_m'), b = HB.marks.find(m => m.id === 'vpres_n_ep_hunter_f'), c = HB.marks.find(m => m.id === 'vpres_n_ep_nun');
      if (a && !a._shop && F().vp_end) { const r0 = a.run; a._shop = 1; a.run = () => G.DLG.start([{ who: 'ep_hunter_m', text: F().vh_rec ? '……蒼真。有事？' : '……東方的劍士。有事？' }, { choice: [{ label: '聊聊', then: [{ do: () => r0() }] }].concat(go9('vm', { who: 'ep_hunter_m', text: '走。' }), [EX, OUT]) }]); }
      if (b && !b._shop && F().vh_rec) { const r0 = b.run; b._shop = 1; b.run = () => G.DLG.start([...G.LN('267_gdnpc.1'), { choice: [{ label: '聊聊', then: [{ do: () => r0() }] }].concat(go9('vs', { who: 'ep_hunter_f', text: '好！等我把這塊麵包吃完。……好了！' }), [OUT]) }]); }
      /* 兩位獵人去日本的期間（或亞瑟正跟著你）：修女先替他保管帳本 */
      if (c && F().vp_end) { const w = !a; if (!c._r0) c._r0 = c.run; c.run = w ? () => G.DLG.start([...G.LN('267_gdnpc.2'), { choice: [{ label: '聊聊', then: [{ do: () => c._r0() }] }, EX, OUT] }]) : c._r0; }
    } catch (e) {} }, 500);
  /* r3.434.0：人擠在一起時錯開（任務委託人和店家、居民、其他記號距離太近 → 委託人往旁邊挪；小雪剛進圖時疊到人 → 小雪往旁邊挪） */
  const vis = o => o && o.x > -999 && o.x < 1e5, lab = o => (o.label || o.name || '').replace(/^[◇談・]+/, '');
  const near = (a, b) => Math.abs(a.x - b.x) < 70 && Math.abs(a.y - b.y) < 28;
  let enterT = 0, lastId = null;   /* 小雪跟在身後的位子由 69_stand 分配，這裡不再挪她（r3.885.0） */
  function others(skip) { const L = []; const HB = G.HUB, QS = G.QST;
    for (const m of (HB && HB.marks) || []) if (vis(m) && lab(m) && !skip.includes(m)) L.push(m);
    for (const n of G.NPC) if (vis(n) && n.name && !skip.includes(n)) L.push(n);
    for (const m of (QS && QS.marks) || []) if (vis(m) && !m.dead && !skip.includes(m) && !skip.includes(m.n)) L.push(m); return L; }
  function shift(objs, from, x0) { const dir = Math.sign(x0 - from.x) || (x0 < 400 ? 1 : -1); for (const d of [1, -1]) { const nx = from.x + dir * d * 84; if (SC.walkable && SC.walkable(nx, objs[0].y)) { for (const o of objs) { o.x = nx; if (o.px !== undefined) o.px = nx; } return true; } } return false; }
  setInterval(() => { try { if (SC.trans || G.DLG.active()) return; if (SC.id !== lastId) { lastId = SC.id; enterT = G.t; }
      const QS = G.QST, HB = G.HUB;
      for (const m of (QS && QS.marks) || []) { if (m._dc || m.dead || !vis(m) || !m.n) continue; if (G.t - enterT < 40) continue; m._dc = 1; if (m.n.amb && (m.n.pace || m.n.res || m.n.shop)) continue;   /* r3.885.0：會走動的人自己會走開，不瞬間挪位 */
        const twin = ((HB && HB.marks) || []).filter(h => h !== m && lab(h) === lab(m) && Math.abs(h.x - m.x) < 6), skip = [m, m.n].concat(twin), X = G.XUE && G.XUE.o;
        const o = others(skip).find(q => q !== X && lab(q) !== lab(m) && near(q, m)); if (o) shift([m, m.n].concat(twin), o, m.x); }   /* r3.438.0：同名（同一個人的兩個任務記號）不互相推開 */
      /* r3.435.0：同一個人同時有「任務版」和「居民版」→ 居民版先收起來（任務結束後放回） */
      const QN = new Set(((QS && QS.marks) || []).filter(m => !m.dead && m.n && vis(m.n)).map(m => m.n.name).filter(Boolean)), QO = new Set(((QS && QS.marks) || []).map(m => m.n).filter(Boolean));
      for (const n of G.NPC) { if (!n || QO.has(n) || !n.name) continue; if (QN.has(n.name) && vis(n)) { n._hx = n.x; n.x = -99999; } else if (n._hx !== undefined && !QN.has(n.name)) { n.x = n._hx; n._hx = undefined; } }
      /* r3.438.0：同一個人有兩個任務記號（例：奧丁「接下一個任務」＋「這一步要找他」）→ 第二個記號搬到第一個人身上、第二個人收起來 */
      const QL = ((QS && QS.marks) || []).filter(m => !m.dead && vis(m) && m.n), seen = {};
      for (const m of QL) { const k = lab(m), a = seen[k]; if (!a) { seen[k] = m; continue; } if (m.n !== a.n && vis(m.n)) { m.n._hx = m.n._hx !== undefined ? m.n._hx : m.n.x; m.n.x = -99999; }
        for (const h of ((HB && HB.marks) || [])) if (h !== m && lab(h) === k && Math.abs(h.x - m.x) < 6) { h.x = a.x; h.y = a.y; } m.x = a.x; m.y = a.y; } } catch (e) {} }, 250);
  /* r3.438.0：港口的選項收進人物對話（地上不再放「船長・回兩岸城」「船長・出航」「伊莎貝拉的船・出航」「港口的近況」四個字牌）
   *   G06：船長＝回兩岸城／對馬、壹岐／伊莎貝拉的船；與力＝港口的近況。E02：伊莎貝拉＝她的船。 */
  const MERGE = G.DATA['267_gdnpc'].MERGE;
  const HID = -9999;
  const LBL = { tstrip: '往對馬・壹岐', vptrip: '搭伊莎貝拉的船', gdport: '問港口的近況', rgmem: '諸神黃昏的回憶' }; function strip(l, id) { if (id === 'gdback') return SC.id === 'hub_city' ? '往河岸荒村' : SC.id === 'G01' ? '回兩岸城' : String(l || ''); return ((SC.id === 'G06' || id === 'rgmem') && LBL[id]) || (id === 'vptrip' ? '出海' : String(l || '').replace(/^(船長|伊莎貝拉)・/, '')); }
  function talkMenu(cfg, ms, talk0) { const opts = []; for (const m of ms) { if (m.id === 'gdback' && (SC.id === 'G01' || SC.id === 'hub_city')) opts.push({ label: strip(m.label, m.id), then: [{ do: () => { SC.trans = { t: 0, to: SC.id === 'G01' ? 'hub_city' : 'G01', at: null }; } }] }); else if (m.id === 'gdback' && SC.id === 'G06') opts.push({ label: '回兩岸城', then: [{ do: () => { SC.trans = { t: 0, to: 'hub_city', at: null }; } }] }); else opts.push({ label: strip(m.label, m.id), then: [{ do: () => m.run && m.run() }] }); }
    if (talk0) opts.unshift({ label: '聊聊', then: [{ do: talk0 }] }); opts.push({ label: '離開', then: [] }); G.DLG.start([{ who: cfg.name, text: cfg.hi }, { choice: opts }]); }
  setInterval(() => { try { const L = MERGE[SC.id], HB = G.HUB; if (!L || !HB || !HB.marks || SC.trans) return;
      for (const cfg of L) { const ms = HB.marks.filter(m => cfg.ids.includes(m.id)); if (!ms.length) continue;
        const QM = (G.QST && G.QST.marks) || [], n = G.NPC.find(q => q && q.u === cfg.who && vis(q) && !QM.some(m => m.n === q)), host = cfg.mark ? HB.marks.find(m => m.id === cfg.mark && vis(m)) : null; if (!n && !host) continue;   /* 人不在 → 記號留在地上 */
        for (const m of ms) { m._who = n || host; if (m.x > -999) { m._ox = m.x; m.x = HID; } }
        if (host) { if (!host._mg) { host._mg = 1; const r0 = host.run; host.run = () => { const now = HB.marks.filter(m => cfg.ids.includes(m.id)); talkMenu(cfg, now, r0); }; } }
        else if (n && !n._mg) { n._mg = 1; const f = () => talkMenu(cfg, HB.marks.filter(m => cfg.ids.includes(m.id)), null); n.fer = 1; n.onTalk = n.ferTalk = f; if (!n.name) n.name = cfg.name; } } } catch (e) {} }, 300);
  /* r3.438.0：神殿眾神很高 → 名牌往上（原本掛在腰上）；世界樹丘陵合戰中收起「傳送光」 */
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks) return;
      if (SC.id === 'O04' || SC.id === 'O05') for (const m of HB.marks) if (/^ol_(athena|zeus|hermes|apollo|ares|hera|poseidon|artemis|god)/.test(m.id || '') && !m.lh) m.lh = 2.1;
      if (SC.id === 'G12') { const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(), on = !!(W && !W.done), gl = HB.marks.find(m => m.id === 'gdlight'); if (gl) { if (on && gl.x > -999) { gl._wx = gl.x; gl.x = HID; } else if (!on && gl._wx) { gl.x = gl._wx; gl._wx = 0; } } } } catch (e) {} }, 400);
  G.GDNPC = { MERGE };
}));

/* ■ 301_gdfoes
 * 說明    : 外傳地圖（吸血鬼 E、希臘 O／E01、對馬 T）的場景 foes 是空的（出怪由各篇自己管），
 *           但物件（壺、石像、封印石）、事件補怪、任務補怪在 foes 空時都退回 'akaoni' → 黑松林等地出現赤鬼。
 *           這裡在生怪入口把「赤鬼／未指定」換成這張圖自己的怪（已載好的）。
 * 依賴    : 03_actors（G.spawnOni、G.enemyUnit）、245_vp_base、252_ol_field（G.OLF.P）、239_ts_oni
 */
G.MOD(2810, '301_gdfoes', (function () {
  'use strict';
  const SC = G.SC;
  const BASE = G.DATA['301_gdfoes'].BASE;
  const pool = id => { const P = G.OLF && G.OLF.P; if (P && P[id] && P[id].foes) return P[id].foes; return BASE[id] || null; };
  (function hk() { if (!G.spawnOni || !G.enemyUnit) return G.WAIT(hk, 60); const s0 = G.spawnOni;
    G.spawnOni = function (x, y, delay, lv, type) { if (!type || type === 'akaoni') { const L = pool(SC.id); if (L) { const ok = L.filter(t => G.enemyUnit(t)); if (ok.length) arguments[4] = ok[Math.floor(Math.random() * ok.length)]; else { try { G.QST.load(L); } catch (x) {} const e = s0.apply(this, arguments); if (e) { e.hp = 0; e.st = 'dead'; e.t = 999; e.alpha = 0; e.noLoot = 1; e._gdSkip = 1; } return e; } } }   /* 還沒載好：這隻直接收掉（不出赤鬼；回傳物件讓呼叫端照常） */
      return s0.apply(this, arguments); }; })();
  /* 進圖就先載這張圖的怪（不然第一批還沒載好，又退回赤鬼） */
  (function he() { if (!SC.enter || !G.QST || !G.QST.load) return G.WAIT(he, 80); const e0 = SC.enter;
    SC.enter = function (id) { const r = e0.apply(this, arguments); try { const L = pool(id); if (L) G.QST.load(L); } catch (x) {} return r; }; })();
}));
