/* ==========================================================================
 * 檔案    : js/258_rewards.js
 * 版本    : r3.406.0  (2026-12-01)　吸血鬼三件：蝙蝠圍繞、魔獸化（爪擊／吐息／翼風／俯衝）、德古拉特殊對話；佩利翁之槍上中下三道槍氣
 * 舊版    : r3.405.0  (2026-12-04)　新增：希臘、吸血鬼篇獎勵裝備（名物）＋兌換；裝備技「埃癸斯之盾」
 * 說明    : 一、希臘（雅典娜，神諭石，ol_temple 後）
 *               套裝「奧林匹斯的庇護」：阿波羅的月桂冠（頭）、阿基里斯的胸甲（胴）、赫菲斯托斯的護臂（手）、赫耳墨斯的脛甲（足），每件 10
 *                 2 件：拿長槍、薙刀時攻擊 +15%、攻擊速度 +20%　4 件：不會被擊退、受到傷害 −15%；裝備技「埃癸斯之盾」
 *               長槍「佩利翁之槍」20：重擊 30% 打三下、沒中時 80% 打兩下（每下間隔 0.12 秒，上・中・下三道槍氣）；普攻擊退 ×1.5、判定範圍 +20%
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
    ol_pelion: [['佩利翁之槍', 'weapon', 'yari', ['atk', 'atk', 'critD', 'crit', 'spd'], [['rai', 3], ['ha', 3]], '阿基里斯的長槍。重擊 30% 連刺三下、沒中時 80% 連刺兩下；普攻擊退 ×1.5、判定範圍 +20%'], 20, 'olk', 'ol_temple', '在奧林匹斯神殿聽完眾神的委託'],
    vp_alucard: [['阿魯卡多之劍', 'weapon', 'katana', ['atk', 'crit', 'critD', 'spd', 'ls'], [['zan', 3], ['ikari', 3]], '細劍。攻擊速度 +30%；重擊命中回復 5% 生命'], 20, 'vpk', 'vp_end', '外傳二通關'],
    vp_ring: [['閃爍的金戒指', 'charm', null, ['crit', 'hp', 'critD', 'atk', 'hp'], [['un', 3], ['en', 3]], '一枚有著紅寶石的金戒指。'], 15, 'vpk', 'vp_end', '外傳二通關'] };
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
    RU.strike && RU.strike(n.x, n.y, 6); G.STORY.later(6, () => RU.dmg(n, 2.0, true)); G.VX && G.VX.ring && G.VX.ring({ x: H.x + H.face * 20, y: H.y, r1: 0.9, life: 14, col: '255,230,150', lw: 0.06 }); }
  /* 重擊：佩利翁連刺、阿魯卡多回血；普攻擊退 ×1.5 */
  /* r3.406.0：多段重擊槍氣（上・中・下）——自己畫，可同時出現；各停 0.25 秒；只有最後一下碎弧＋震動 */
  const PEL = [{ dy: 0.25, ang: -10, len: 1.0 }, { dy: 0, ang: 0, len: 1.1 }, { dy: -0.18, ang: 8, len: 0.95 }];
  function pelFx(P, last) { const KF = G.KF; if (!KF || !KF.add) return; const f = H.face, x0 = H.x, y0 = H.y, k = HH() * SD(y0), hx = x0 + f * 0.15 * k, hy = y0 - (0.55 + P.dy) * k, L = 2.0 * k * P.len, a = P.ang * Math.PI / 180;
    const ex = hx + f * Math.cos(a) * L, ey = hy + Math.sin(a) * L;
    KF.add(15, 'o', (c, u) => { const g = Math.min(1, u / 3), al = u < 9 ? 1 : Math.max(0, 1 - (u - 9) / 6), tx = hx + (ex - hx) * g, ty = hy + (ey - hy) * g, nx = -(ty - hy), ny = tx - hx, nl = Math.hypot(nx, ny) || 1, w = k * 0.07;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al;
      const gr = c.createLinearGradient(hx, hy, tx, ty); gr.addColorStop(0, 'rgba(146,108,232,0)'); gr.addColorStop(0.55, 'rgba(198,182,236,.55)'); gr.addColorStop(1, 'rgba(240,232,255,.95)'); c.fillStyle = gr;
      c.beginPath(); c.moveTo(hx + nx / nl * w * 0.3, hy + ny / nl * w * 0.3); c.lineTo(tx - (tx - hx) * 0.12 + nx / nl * w, ty - (ty - hy) * 0.12 + ny / nl * w); c.lineTo(tx, ty); c.lineTo(tx - (tx - hx) * 0.12 - nx / nl * w, ty - (ty - hy) * 0.12 - ny / nl * w); c.lineTo(hx - nx / nl * w * 0.3, hy - ny / nl * w * 0.3); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,' + (0.9 * al) + ')'; c.lineWidth = Math.max(1, w * 0.25); c.beginPath(); c.moveTo(hx + (tx - hx) * 0.3, hy + (ty - hy) * 0.3); c.lineTo(tx, ty); c.stroke();
      const dx = (tx - hx) / (Math.hypot(tx - hx, ty - hy) || 1), dy2 = (ty - hy) / (Math.hypot(tx - hx, ty - hy) || 1), tl = k * 0.22;   /* 槍頭菱形 */
      c.fillStyle = 'rgba(255,250,240,' + al + ')'; c.beginPath(); c.moveTo(tx + dx * tl * 0.5, ty + dy2 * tl * 0.5); c.lineTo(tx - dy2 * tl * 0.22, ty + dx * tl * 0.22); c.lineTo(tx - dx * tl * 0.5, ty - dy2 * tl * 0.5); c.lineTo(tx + dy2 * tl * 0.22, ty - dx * tl * 0.22); c.closePath(); c.fill();
      if (last && u >= 3 && u < 12) { c.strokeStyle = 'rgba(220,205,255,' + (0.8 * (1 - (u - 3) / 9)) + ')'; c.lineWidth = w * 0.4; for (const sd of [-1, 1]) { c.beginPath(); c.arc(tx + dx * k * 0.1 * (u - 3) / 3, ty + dy2 * k * 0.1 * (u - 3) / 3, k * (0.18 + (u - 3) * 0.035), Math.atan2(dy2, dx) + sd * 0.35 - 0.7, Math.atan2(dy2, dx) + sd * 0.35 + 0.7); c.stroke(); } }
      c.restore(); }); }
  function pelion(n, m) { const seq = n === 3 ? [0, 1, 2] : [0, 1];   /* 兩下＝上、中；三下＝上、中、下（第一下在重擊命中格） */
    seq.forEach((pi, j) => G.STORY.later(1 + 6 * j, () => { const P = PEL[pi], last = j === seq.length - 1; pelFx(P, last); if (j === 0) return;
      const hy = H.y, hx = H.x, ff = H.face, k = HH() * SD(hy); for (const e of G.E) { if (!e || e.st === 'dead' || e.hp <= 0 || e.ally || e.delay > 0) continue; const dx = (e.x - hx) * ff, dy = Math.abs(e.y - hy), bx = G.bodyX ? G.bodyX(e) : 20;
        if (dx > -12 - bx && dx < k * 2.0 * P.len + bx && dy < 34 + bx * 0.25) G.damageOni(e, m, last, false, { pel: 1 }); }
      if (last) { G.SC.shake = Math.max(G.SC.shake || 0, 5); G.hitstop = 3; } })); }

  /* ---------- 裝備技：埃癸斯之盾 ---------- */
  (function es() { const E = G.ESK; if (!E || !E.L) return setTimeout(es, 80); if (E.L.some(s => s.id === 'aegis')) return;
    E.L.push({ id: 'aegis', n: '埃癸斯之盾', src: '奧林匹斯', cd: 60, ok: () => olN() >= 4, run() { G.UI.banner('埃癸斯之盾', '正面的攻擊全部擋下'); E.act.aegis_g = 360; } }); })();
  (function dsc() { const E = G.ESK; if (!E || !E.DESC) return setTimeout(dsc, 80); E.DESC.aegis = '6 秒內正面攻擊全擋，每擋一次反擊雷擊 200%'; })();

  /* ---------- 兌換 ---------- */
  const I = () => G.ITEMS, CURN = { olk: '神諭石', vpk: '獵魔徽章' };
  const PEL_OK = () => true;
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
  G.REWARD = { RW, olN, pelion, PEL };
})();
