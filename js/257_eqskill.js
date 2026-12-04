/* ==========================================================================
 * 檔案    : js/257_eqskill.js
 * 版本    : r3.403.0  (2026-12-04)　新增：裝備技（按鍵發動）＋套裝 8 套裝備技、天照、草薙劍改被動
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
 *           之後再接：陽陣號令、英靈降臨、埃癸斯之盾、魔獸化、天槍、命運女神。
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
    { id: 'ama', n: '天照', src: '三神器', cd: 60, ok: () => ON().jg3, run() { ON().amaGo = 1; } }];
  ESK.L = SK;
  const avail = () => SK.filter(s => { try { return !!s.ok(); } catch (x) { return false; } });
  ESK.cur = () => { const L = avail(); if (!L.length) return null; const r = d(); return L.find(s => s.id === r.esel) || L[0]; };
  const cdOf = () => { const r = d(); return r.escd = r.escd || {}; };
  function fire() { const s = ESK.cur(); if (!s || G.mode !== 'play') return; const c = cdOf(); if ((c[s.id] || 0) > 0) return;
    if (G.DLG.active() || G.SC.trans || (H.act && /hurt|down/.test(H.act.kind || ''))) return; c[s.id] = sec(s.cd); G.SAVE.markDirty(); try { s.run(); } catch (x) { console.warn('esk', x); } }
  /* 每格：輸入、冷卻、效果視窗、水鏡／鬼火 */
  let onT = 0;
  (function hh() { if (!G.heroStep || !G.IN) return setTimeout(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN; if (IN.es) { IN.es = false; fire(); }
      try { if (G.mode === 'play' && !G.DLG.active()) { const c = cdOf(); for (const k in c) if (c[k] > 0) c[k]--; stepWin();
          if (ESK.act.onibi_g && ++onT % 30 === 0) for (const e of RU.near(H.x, H.y, hz() * 1.6)) { RU.dmg(e, 0.6, false); RU.s2 && RU.s2('fx_onibi', { x: e.x, y: e.y, k: 0.7, life: 18 }); } } } catch (x) {}
      return hs0.apply(this, arguments); }; })();
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (ESK.act.mirror_g > 0) { const n = RU.nearest(srcX !== undefined ? srcX : H.x, H.y, hz() * 6); if (n && (n._mr || 0) < G.t) { n._mr = G.t + 20; RU.mirrorFx && RU.mirrorFx(n); G.STORY.later(4, () => RU.dmg(n, 2.0, true)); } H.inv = Math.max(H.inv || 0, 10); return false; } return hh0.apply(this, arguments); };
  /* 按鍵：用 04 的 round 畫，名稱取前兩字 */
  ESK.draw = function (b, round) { const s = ESK.cur(); if (!s || !b) return; const c = cdOf()[s.id] || 0; b.label = s.n.slice(0, 2); round(b, 'es', false, c ? c / sec(s.cd) : 0, '', c <= 0 && G.t % 120 < 60 && !!G.E.some(e => e && e.st !== 'dead' && !e.ally && e.hp > 0), false, null); };

  /* ---------- 草薙劍：被動（攻速 +25%、移速 +15%、攻擊 +30%） ---------- */
  const kusa = () => !!(ON().jg && ON().jg.akaorochi);
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { if (kusa() && R.S) { R.S.aspd = (R.S.aspd || 0) + 25; R.S.atk = Math.round(R.S.atk * 1.3); } } catch (x) {} return r; };
  (function sp() { const GR = G.GROW; if (!GR || !GR.spdBonus) return setTimeout(sp, 80); const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) + (kusa() ? 15 : 0); }; })();

  /* ---------- 選單：裝備 › 裝備技 ---------- */
  (function mn() { const M = G.MENU; if (!M || !M.PAGE || !M.GROUPS || !M.ui) return setTimeout(mn, 120);
    const g = M.GROUPS.find(q => q[0] === '裝備'); if (g && !g[1].some(s => s[1] === '裝備技')) g[1].push(['裝備技', '裝備技']);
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
    yomi: '範圍內血量低於 30% 的一般敵人直接倒下；頭目 600%', tenmon: '12 秒內每次命中降光柱 150%，攻擊、防禦 +20%', ama: '光柱雨 10 道，各 400%' };
  /* 換地圖：效果視窗收掉（冷卻保留） */
  const en0 = G.SC.enter; G.SC.enter = function () { for (const k in ESK.act) { delete ESK.act[k]; const f = ESK.end && ESK.end[k]; if (f) { ESK.end[k] = null; f(); } } const O = ON(); for (const k of ['wind', 'foxfire', 'onibi', 'tenmon']) delete O.set[k]; return en0.apply(this, arguments); };
  ESK.fire = fire; ESK.avail = avail;
})();
