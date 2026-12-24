/* ==========================================================================
 * 檔案    : js/258_rewards.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.562.0  (2026-12-08)　JS整理⑬：刪除 32 支檔裡宣告了卻沒人用的 59 個小函式
 * 舊版    : r3.509.0  (2026-12-06)　名物／兌換品：詞條、基礎、靈紋強度往上加且無上限；外傳兌換費×5、名物售價×10
 * 舊版    : r3.484.0  (2026-12-01)　外傳兌換店改商店頁；場景人物對話不再多生一個；世界樹詩蔻蒂通關後撤
 * 舊版    : r3.476.0  (2026-12-05)　閃爍的金戒指說明加上分身效果（287）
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
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, MB = G.MEIBUTSU; if (!R || !MB) return;
  const d = () => R.d(), F = () => G.SAVE.data.flags, H = G.H, HH = () => G.HERO_H, SD = y => G.SC.depth(y);
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t });
  const on = id => !!MB.ON()[id];
  /* [名稱, 部位, 武器種類, 詞條, 靈紋, 特效說明]、價格、貨幣、開放旗標、開放說明 */
  const RW = {
    ol_laurel: [['阿波羅的月桂冠', 'head', null, ['def', 'hp', 'hp', 'cdr', 'crit'], [['goho', 3], ['kaze', 3]], '【奧林匹斯的庇護】'], 10, 'olk', 'ol_temple', '在奧林匹斯神殿聽完眾神的委託'],
    ol_cuirass: [['阿基里斯的胸甲', 'body', null, ['def', 'hp', 'def', 'hp', 'ls'], [['goho', 3], ['ikari', 3]], '【奧林匹斯的庇護】'], 10, 'olk', 'ol_temple', '在奧林匹斯神殿聽完眾神的委託'],
    ol_bracer: [['赫菲斯托斯的護臂', 'hands', null, ['def', 'atk', 'atk', 'crit', 'hp'], [['rai', 3], ['zan', 3]], '【奧林匹斯的庇護】'], 10, 'olk', 'ol_temple', '在奧林匹斯神殿聽完眾神的委託'],
    ol_greaves: [['赫耳墨斯的脛甲', 'feet', null, ['def', 'spd', 'spd', 'hp', 'cdr'], [['kaze', 3], ['toki', 3]], '【奧林匹斯的庇護】'], 10, 'olk', 'ol_temple', '在奧林匹斯神殿聽完眾神的委託'],
    ol_pelion: [['佩利翁之槍', 'weapon', 'yari', ['atk', 'atk', 'critD', 'crit', 'spd'], [['rai', 3], ['ha', 3]], '阿基里斯的長槍。重擊（第三段）固定連續發動三次（後兩下各 40%）；普攻擊退 ×1.5、判定範圍 +20%'], 20, 'olk', 'ol_temple', '在奧林匹斯神殿聽完眾神的委託'],
    vp_alucard: [['阿魯卡多之劍', 'weapon', 'katana', ['atk', 'crit', 'critD', 'spd', 'ls'], [['zan', 3], ['ikari', 3]], '細劍。攻擊速度 +30%；重擊命中回復 5% 生命'], 20, 'vpk', 'vp_end', '外傳二通關'],
    vp_ring: [['閃爍的金戒指', 'charm', null, ['crit', 'hp', 'critD', 'atk', 'hp'], [['un', 3], ['en', 3]], '一枚有著紅寶石的金戒指。普攻命中時 30% 召喚分身 10 秒（自動攻擊、傷害 50%，冷卻 15 秒）'], 15, 'vpk', 'vp_end', '外傳二通關'] };
  for (const k in RW) RW[k][1] *= 5;   /* r3.509.0：外傳兌換費 ×5 */
  for (const id in RW) MB.UQ[id] = RW[id][0];
  const OLS = ['ol_laurel', 'ol_cuirass', 'ol_bracer', 'ol_greaves'], olN = () => OLS.filter(on).length;
  const nm0 = R.name.bind(R); R.name = function (it) { return it && it.uq && RW[it.uq] ? (/^ol_/.test(it.uq) ? '【神諭】' : '【獵魔】') + RW[it.uq][0][0] : nm0(it); };
  (function hl() { if (!G.RUNE || !G.RUNE.lines) return setTimeout(hl, 60); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && OLS.includes(it.uq)) { const n = olN(); L.push(['奧林匹斯的庇護（' + n + '／4）　2 件：拿長槍、薙刀時攻擊 +15%、攻擊速度 +20%　4 件：不會被擊退、受到傷害 −15%；裝備技「埃癸斯之盾」', n >= 2 ? '#ffe28a' : '#9a8f7c']); } return L; }; })();

  /* ---------- 效果 ---------- */
  const wid = () => G.WPN && G.WPN.curId && G.WPN.curId();
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { if (R.S && on('vp_alucard')) R.S.aspd = (R.S.aspd || 0) + 30; } catch (x) {} return r; };
  let rel = 0;
  (function hh() { if (!G.heroStep) return setTimeout(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { try { const BF = G.BUFF, n = olN(), a = H.act;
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
  (function es() { const E = G.ESK; if (!E || !E.L) return setTimeout(es, 80); if (E.L.some(s => s.id === 'aegis')) return;
    E.L.push({ id: 'aegis', n: '埃癸斯之盾', src: '奧林匹斯', cd: 60, ok: () => olN() >= 4, run() { G.UI.banner('埃癸斯之盾', '正面的攻擊全部擋下'); E.act.aegis_g = 360; if (E.vf) E.vf('aegis', 'on', { life: 360 }); } });
    if (E.VF) E.VF.aegis = { on(X, o) { const L9 = o.life || 360; X.c('uAegis', X.s.x, X.y(0.6), 1.7, { life: L9, lp: 9, s0: 0.3, sd: 10, a: 0.9, sx: 0.55, gl: 0.3, at: () => [X.s.x + X.s.face * 0.62 * X.k, X.s.y - 0.58 * X.k] }); X.g('P24', X.s.x, X.s.y, 2.0, { p: 'gold', life: L9, a: 0.7, at: () => [X.s.x, X.s.y] }); X.b('lCross', X.s.x, X.s.y, 0, { h: 3.0 * X.h, life: 30 }); X.bits('b.star', X.x(0.6), X.y(0.6), 8, { p: 'gold', sp: 4, up: 1 }); },
      hit(X, o) { X.follow('uAegis', 0.68, 0.6, 2.2, { life: 18, s0: 0.5, sx: 0.6, gl: 0.6 }); X.c('CN7', X.x(0.8), X.y(0.6), 1.4, { p: 'gold', life: 16, s0: 0.4 }); X.b('tThun', o.x, o.y, 0, { h: 4.4 * X.K(o.y), life: 24, wt: 4, gl: 0.3 }); X.g('P19', o.x, o.y, 1.9, { p: 'bolt', life: 28, wt: 5 }); X.c('TD9', o.x, o.y - 0.4 * X.K(o.y), 1.5, { p: 'bolt', life: 18, wt: 6, s0: 0.4 }); X.shake(4); } }; })();
  (function dsc() { const E = G.ESK; if (!E || !E.DESC) return setTimeout(dsc, 80); E.DESC.aegis = '6 秒內正面攻擊全擋，每擋一次反擊雷擊 200%'; })();

  /* ---------- 兌換 ---------- */
  const I = () => G.ITEMS, CURN = { olk: '神諭石', vpk: '獵魔徽章' };
  function buy(id, back) { const g = RW[id], cur = g[2], c = I().coin(cur); if (!F()[g[3]]) { G.UI.toast('還不能換：' + g[4]); return; }
    if (d().bag.length >= d().bagMax) { G.UI.toast('背包已滿'); if (back) G.STORY.later(4, back); return; }
    if (c < g[1]) { G.UI.toast(CURN[cur] + '不夠（' + c + '／' + g[1] + '）'); if (back) G.STORY.later(4, back); return; }
    d()[cur] -= g[1]; const it = MB.make(id, R.effLv ? R.effLv() : d().lv); R.addItem(it); G.SAVE.markDirty(); G.UI.banner('換到了　' + g[0][0], '隨你的等級與巔峰成長　剩餘' + CURN[cur] + ' ' + I().coin(cur)); }
  const row = (id, back) => { const g = RW[id]; return { label: g[0][0] + '　' + g[1], then: [nar(g[0][0] + '：' + g[0][5]), { choice: [{ label: '交換（' + g[1] + '）', then: [{ do: () => buy(id, back) }] }, { label: '再看看', then: [{ do: () => back() }] }] }] }; };
  (function sh() { const IT = G.ITEMS; if (!IT || !IT.rows) return setTimeout(sh, 80);
    IT.shopOL = function shopOL() { G.DLG.start([say('雅典娜', '神諭石，是眾神認可的證明。（神諭石 ' + IT.coin('olk') + '）'), { choice: [
      { label: '奧林匹斯的庇護（套裝）', then: [{ choice: OLS.map(i => row(i, shopOL)).concat([{ label: '返回', then: [{ do: shopOL }] }]) }] },
      { label: '佩利翁之槍', then: [{ do: () => row('ol_pelion', shopOL).then.length && G.DLG.start(row('ol_pelion', shopOL).then) }] },
      { label: '道具', then: [{ choice: IT.rows('olk', shopOL).concat([{ label: '返回', then: [{ do: shopOL }] }]) }] },
      { label: '離開', then: [] }] }]); };
    IT.shopVP = function shopVP() { G.DLG.start([say('亞瑟', '徽章帶來了？……說吧，要什麼。（獵魔徽章 ' + IT.coin('vpk') + '）'), { choice: [
      row('vp_alucard', shopVP), row('vp_ring', shopVP),
      { label: '道具', then: [{ choice: IT.rows('vpk', shopVP).concat([{ label: '返回', then: [{ do: shopVP }] }]) }] },
      { label: '離開', then: [] }] }]); }; })();
  G.REWARD = { RW, olN, pelion, buy };
})();
