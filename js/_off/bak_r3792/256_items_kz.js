/* ==========================================================================
 * 檔案    : js/256_items.js
 * 版本    : r3.816.0  (2026-12-20)　浪人事件 7 種＋神明降臨、妖怪來訪（武將分人／神／妖／獸／器魂）；修練卡片精簡；裝備比較改兩欄；修行之書圖示
 * 舊版    : r3.811.0  (2026-12-18)　終章：敵人/頭目打最近的；道具與茶食新圖示；修行頁與目前效果加圖示；通關後同行選單；服務型人物不自動開口；商店與路人分段台詞；修行之書的圖示（ic_sz_storybook）加進 a/ic2 名單，雜貨舖販賣列表也看得到
 * 舊版    : r3.810.0  (2026-12-18)　目前的效果：每列圖示＋名稱＋剩餘時間，茶食標食／飲，多了框內捲動
 * 舊版    : r3.809.0  (2026-12-18)　IC2 新增5件一般道具與20種茶食圖示
 * 舊版    : r3.797.0  (2026-12-18)　修行之書（直接加職業經驗）；目前的效果也列出茶點
 * 舊版    : r3.777.0  (2026-12-16)　終章：器魂勾玉 12 顆（鎮妖塔代幣購買／升級、挑戰影子刷代幣）、SZ_Redraw 地圖與物件接入、鎮妖塔詞綴每次隨機、器紋要先和凌寒說話
 * 說明    : 一、貨幣（rpg.vpk 獵魔徽章、rpg.olk 神諭石）
 *               ・德古拉：第一次打贏 +30；之後每天第一次 +10、再來每次 +5。新娘、狼人首領第一次打倒各 +5。每天上限 50。
 *               ・希臘：野外三頭目第一次 +10、競技場五位第一次 +15；之後每天第一次 +5、再來每次 +3。野外菁英第一次各 +2。每天上限 50。
 *           二、道具（rpg.itm[id]＝數量，每種最多 99）：選單「裝備 › 道具」點了使用。
 *               ・同一種效果不疊加，再用一次重新計時；不同種可同時有。時間只在遊戲進行中扣（對話、選單、過場不扣），存在 rpg.ibuf。
 *               ・效果：經驗、職業經驗、武器熟練、金錢、掉寶＋移速、攻防、對吸血鬼系增傷、倒下自動站起一次。
 *           三、兌換：亞瑟（E02，vp_end 後「獵魔兌換」）、雅典娜（O04，對話選項）、芙蕾雅（G11 商店「道具」）、妖玉交換所（商品列最後）。
 *           圖示還沒到：道具格先畫字樣（item_* 圖到了自動換）。
 * 依賴    : 07_rpg（gainExp／onKill／S.gf／S.mf）、16_growth（gainJxp、spdBonus）、13_weapons（gainProf）、122_bal（heroDown）、26_boss（onEnd）、
 *           08_menu／16_growth（背包分頁 M.OPTS）、21_shop（S.xrows）、04_ui（左上）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, B = G.BOSS; if (!R) return;
  const d = () => R.d(), F = () => G.SAVE.data.flags, H = G.H, ctx = G.ctx, MIN = 3600;
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t });
  /* ---------- 貨幣 ---------- */
  const CUR = { vpk: '獵魔徽章', olk: '神諭石', eiyu: '英靈之證', yg: '妖玉' };
  const coin = k => d()[k] || 0;
  function give(k, n, why, daily) { const f = F(), r = d(); if (daily) { const day = new Date().toDateString(); if (f[k + 'Day'] !== day) { f[k + 'Day'] = day; f[k + 'Today'] = 0; } n = Math.max(0, Math.min(n, 50 - (f[k + 'Today'] || 0))); if (!n) { G.UI.toast('今天的' + CUR[k] + '已經拿滿了'); return; } f[k + 'Today'] = (f[k + 'Today'] || 0) + n; }
    r[k] = (r[k] || 0) + n; G.SAVE.markDirty(); G.STORY.later(110, () => G.UI.banner(CUR[k] + ' +' + n, why + '　持有 ' + r[k])); }
  const dayFirst = k => { const f = F(), day = new Date().toDateString(); return f[k + 'D1'] !== day ? (f[k + 'D1'] = day, true) : false; };
  const OLF = ['ol_minotaur', 'ol_medusa', 'ol_chimera'], OLA = ['ol_nemean_lion', 'ol_sphinx', 'ol_polyphemus', 'ol_athena', 'ol_zeus'];
  if (B) { const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { const id = enc && enc.id; if (!id || enc.ally) return r; const f = F(), nm = (B.DEF && B.DEF[id] && B.DEF[id].name) || '';
      if (id === 'vp_dracula') { if (!f.vpk_win) { f.vpk_win = 1; give('vpk', 30, '初次擊敗德古拉', true); } else give('vpk', dayFirst('vpk') ? 10 : 5, '擊敗德古拉', true); }
      else if (OLF.includes(id) || OLA.includes(id)) { if (!f['olk_' + id]) { f['olk_' + id] = 1; give('olk', OLF.includes(id) ? 10 : 15, '初次擊敗' + nm, true); } else give('olk', dayFirst('olk') ? 5 : 3, '擊敗' + nm, true); }
    } catch (x) { console.warn('coin', x); } return r; }; }
  (function hk() { const ST = G.STORY; if (!ST || !ST.onKill) return setTimeout(hk, 80); const k0 = ST.onKill.bind(ST); ST.onKill = function (e) { k0(e); try { if (!e || !e.elite) return; const f = F(), t = e.type || '';
      if ((t === 'vp_bride' || t === 'vp_wolf_alpha') && !f['vpk_el_' + t]) { f['vpk_el_' + t] = 1; give('vpk', 5, '初次打倒' + e.elite, true); }
      else if (/^ol_/.test(t) && !f['olk_el_' + t]) { f['olk_el_' + t] = 1; give('olk', 2, '初次打倒' + e.elite, true); } } catch (x) {} }; })();

  /* ---------- 道具 ---------- */
  const IT = {
    vp_ale: { n: '夜巡之酒', e: 'exp', v: 50, m: 10, d: '經驗 +50%，10 分鐘', cur: 'vpk', p: 3, ic: 'item_vp_ale' },
    vp_cross: { n: '銀十字護符', e: 'revive', v: 50, m: 30, d: '30 分鐘內倒下時自動站起來一次（回 50% 生命）', cur: 'vpk', p: 5, ic: 'item_vp_cross' },
    vp_holy: { n: '聖水瓶', e: 'undead', v: 30, m: 10, d: '對吸血鬼系傷害 +30%，10 分鐘', cur: 'vpk', p: 2, ic: 'item_vp_holywater' },
    ol_nectar: { n: '神酒涅克塔', e: 'exp', v: 50, m: 15, d: '經驗 +50%，15 分鐘', cur: 'olk', p: 4, ic: 'item_ol_nectar' },
    ol_ambrosia: { n: '仙饌安布羅西亞', e: 'atkdef', v: 15, m: 10, d: '攻擊 +15%、防禦 +15%，10 分鐘', cur: 'olk', p: 4, ic: 'item_ol_ambrosia' },
    ol_feather: { n: '赫耳墨斯的羽毛', e: 'drop', v: 50, m: 10, d: '掉寶 +50%、移動速度 +15%，10 分鐘', cur: 'olk', p: 3, ic: 'item_ol_feather' },
    ol_apple: { n: '黃金蘋果', e: 'jxp', v: 50, m: 10, d: '職業經驗 +50%，10 分鐘', cur: 'olk', p: 3, ic: 'item_ol_apple' },
    gd_mead: { n: '英靈殿蜜酒', e: 'prof', v: 50, m: 10, d: '武器熟練 +50%，10 分鐘', cur: 'eiyu', p: 3, ic: 'item_gd_mead' },
    yg_maneki: { n: '招財貓', e: 'gold', v: 50, m: 10, d: '金錢 +50%，10 分鐘', cur: 'yg', p: 20, ic: 'item_yg_maneki' } };
  for (const k in IT) if (/^(vpk|olk|eiyu)$/.test(IT[k].cur)) IT[k].p *= 5;   /* r3.509.0：外傳兌換費 ×5 */
  const EN = { exp: '經驗', revive: '護身', undead: '聖水', atkdef: '攻防', drop: '掉寶', jxp: '職業', prof: '熟練', gold: '金錢' };
  const inv = () => d().itm = d().itm || {}, buf = () => d().ibuf = d().ibuf || {};
  const on = e => { const b = buf()[e]; return b && b.t > 0 ? b : null; }, val = e => { const b = on(e); return b ? IT[b.id].v : 0; };
  function use(id) { const n = inv()[id] || 0, it = IT[id]; if (!n || !it || it.key) return false;
    if (it.jb) { const GR = G.GROW, j = GR && GR.jd && GR.jd(), jc = j && j.cur, job = GR && GR.JB && GR.JB[jc], L = j && (j.lv[jc] || 1);   /* r3.797.0：修行之書——直接加目前等級所需的 N%（不吃加成） */
      if (!job || L >= job.max) { G.UI.toast('這個職業已經練到頂了'); return false; } inv()[id] = n - 1; if (!inv()[id]) delete inv()[id];
      const v = Math.max(1, Math.round(GR.need(L) * it.jb)); GR._raw = 1; try { GR.gainJxp(v); } finally { GR._raw = 0; } G.UI.toast('讀完' + it.n + '：職業經驗 +' + v); G.SAVE.markDirty(); return true; }
    if (it.tea) { if (!G.SHOP2 || !G.SHOP2.eatK) return false; inv()[id] = n - 1; if (!inv()[id]) delete inv()[id]; G.SHOP2.eatK(it.tea); G.SAVE.markDirty(); return true; }   /* r3.506.0：茶點（同類食／飲只留一種） */
    inv()[id] = n - 1; if (!inv()[id]) delete inv()[id];
    buf()[it.e] = { id, t: it.m * MIN }; G.SAVE.markDirty(); G.UI.toast('使用了' + it.n + '：' + it.d); return true; }
  function add(id, n) { const c = inv(), have = c[id] || 0, k = Math.max(0, Math.min(n, 99 - have)); c[id] = have + k; G.SAVE.markDirty(); return k; }
  /* 計時：只在遊戲進行中扣 */
  let tk = 0;
  (function hh() { if (!G.heroStep) return setTimeout(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { try { if (G.mode === 'play' && !G.DLG.active() && !G.SC.trans && !(G.MENU && G.MENU.open)) { const b = buf(); for (const e in b) if (b[e].t > 0 && --b[e].t <= 0) { delete b[e]; G.UI.toast((EN[e] || '') + '效果結束了'); }
        if (++tk % 600 === 0) G.SAVE.markDirty(); } } catch (x) {} return hs0.apply(this, arguments); }; })();
  /* 效果 */
  const ge0 = R.gainExp.bind(R); R.gainExp = function (n) { const v = val('exp'); return ge0(v ? Math.round(n * (1 + v / 100)) : n); };
  (function gj() { const GR = G.GROW; if (!GR || !GR.gainJxp) return setTimeout(gj, 80); const j0 = GR.gainJxp.bind(GR); GR.gainJxp = function (n) { const v = GR._raw ? 0 : val('jxp'); return j0(v ? n * (1 + v / 100) : n); };
    if (GR.spdBonus) { const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) + (on('drop') ? 15 : 0); }; } })();
  (function gp() { const W = G.WPN; if (!W || !W.gainProf) return setTimeout(gp, 80); const p0 = W.gainProf; W.gainProf = function (n, id) { const v = val('prof'); return p0.call(W, v ? Math.round(n * (1 + v / 100)) : n, id); }; })();
  const ok0 = R.onKill; R.onKill = function () { const g = val('gold'), m = val('drop'), S = R.S; if ((!g && !m) || !S) return ok0.apply(this, arguments); S.gf = (S.gf || 0) + g; S.mf = (S.mf || 0) + m; try { return ok0.apply(this, arguments); } finally { S.gf -= g; S.mf -= m; } };
  const vpOf = e => /^vp_/.test((e && (e.enc && e.enc.id)) || (e && e.type) || '');
  const dm0 = G.damageOni; G.damageOni = function (e, m) { if (e && !e.ally) { let k = 1; if (on('atkdef')) k *= 1.15; if (on('undead') && vpOf(e)) k *= 1.3; if (k !== 1) { const a = Array.prototype.slice.call(arguments); a[1] = m * k; return dm0.apply(this, a); } } return dm0.apply(this, arguments); };
  const hh0 = G.hurtHero; G.hurtHero = function (atk) { if (on('atkdef')) { const a = Array.prototype.slice.call(arguments); a[0] = atk / 1.15; return hh0.apply(this, a); } return hh0.apply(this, arguments); };
  (function hd() { if (!G.heroDown) return setTimeout(hd, 80); const h0 = G.heroDown; G.heroDown = function () { const r = h0.apply(this, arguments); if (r) return r;
      if ((G.KASSEN && G.KASSEN.on) || (G.DUEL && G.DUEL.on) || !on('revive')) return r; delete buf().revive; H.hp = Math.round(H.hpMax * 0.5); H.inv = Math.max(H.inv || 0, 120); G.SAVE.markDirty(); G.UI.banner('銀十字護符', '護符碎了——再站起來一次'); return true; }; })();

  /* ---------- 左上：效果倒數 ---------- */
  const mmss = t => { const s = Math.ceil(t / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  (function hu() { const U = G.UI; if (!U || !U.draw) return setTimeout(hu, 80); const u0 = U.draw.bind(U); U.draw = function () { u0(); try { if (G.mode !== 'play' || (G.MENU && G.MENU.open) || G.BUFPOP) return;   /* r3.507.3：改成左上圖示（88）＋點血條看時間（297） */ const b = buf(), ks = Object.keys(b).filter(k => b[k].t > 0); if (!ks.length) return;
      const x0 = 10 + Math.min(G.SAFE.l, 6), y0 = 12 + G.SAFE.t + 57, fs = G.FS();   /* r3.761.0：左上面板改版，效果倒數改到面板正下方、夥伴頭像上方 */ let x = x0; ctx.font = `700 ${9.5 * fs}px ${G.FONT}`;
      for (const k of ks) { const t = (EN[k] || k) + ' ' + mmss(b[k].t), w = ctx.measureText(t).width + 12; ctx.fillStyle = 'rgba(12,8,10,.62)'; G.rr(x, y0, w, 15, 7.5); ctx.fill(); G.txt(t, x + 6, y0 + 8, 9.5, '#f3d98a', 'left', G.FONT, 700); x += w + 4; } } catch (x) {} }; })();

  /* ---------- 背包「道具」分頁 ---------- */
  /* r3.658.0：第二／三／六批圖示（兌換道具、貨幣、裝備技、外觀選單、劇情道具）放 a/ic2/*.webp（128px），用到才載；G.drawIcon 也認得這些名字 */
  const IC2 = new Set(["ic_sz_storybook", "icon_cur_hunter_badge", "icon_cur_oracle_stone", "icon_ol_holy_stone", "icon_skin_ol_hoplite", "icon_skin_vp_hunter", "icon_vp_diary", "icon_vp_photo", "item_gd_mead", "item_ol_ambrosia", "item_ol_apple", "item_ol_feather", "item_ol_nectar", "item_vp_ale", "item_vp_cross", "item_vp_holywater", "item_yg_maneki", "sk_eq_aegis", "sk_eq_ama", "sk_eq_beast", "sk_eq_ein", "sk_eq_foxfire", "sk_eq_gung", "sk_eq_mirror", "sk_eq_norn", "sk_eq_onibi", "sk_eq_tenmon", "sk_eq_thunder", "sk_eq_tide", "sk_eq_wind", "sk_eq_yojin", "sk_eq_yomi", "item_g_incense", "item_g_buun", "item_g_whet", "item_g_omamori", "item_jx_charm", "ic_tea_dango", "ic_tea_onigiri", "ic_tea_matcha", "ic_tea_mugicha", "ic_tea_taiyaki", "ic_tea_kashiwa", "ic_tea_amazake", "ic_tea_kusamochi", "ic_tea_kuzuyu", "ic_tea_kintsuba", "ic_tea_warabi", "ic_tea_yokan", "ic_tea_sakuramochi", "ic_tea_genmaicha", "ic_tea_mitarashi", "ic_tea_hojicha", "ic_tea_daifuku", "ic_tea_umekobu", "ic_tea_konpeito", "ic_tea_ujikintoki"]), ICA = {};   /* r3.809.0：+5 一般道具、+20 茶食 */
  const ic2 = k => { if (!k || !IC2.has(k)) return null; const im = G.IMG && G.IMG[k]; if (im) return im; if (!ICA[k] && G.ASSET && G.ASSET.img) { ICA[k] = 1; G.ASSET.img(k, 'a/ic2/' + k + '.webp?v=' + G.VER).catch(() => { ICA[k] = 0; }); } return null; };
  G.IC2 = ic2;
  (function hk() { if (!G.drawIcon) return setTimeout(hk, 60); const d0 = G.drawIcon; G.drawIcon = function (k, x, y, s, al) { if (typeof k === 'string' && IC2.has(k)) { const im = ic2(k); if (!im) return false; const a0 = ctx.globalAlpha; if (al !== undefined) ctx.globalAlpha = a0 * al; ctx.drawImage(im, x, y, s, s); ctx.globalAlpha = a0; return true; } return d0.apply(this, arguments); }; })();
  const icon = id => ic2(IT[id].ic) || G.IMG[IT[id].ic] || null;
  (function mn() { const M = G.MENU; if (!M || !M.PAGE || !M.GROUPS || !M.ui) return setTimeout(mn, 120);   /* 裝備 › 穿戴／背包／道具／素材 */
    const g = M.GROUPS.find(q => q[0] === '裝備'); if (g && !g[1].some(s => s[1] === '道具')) g[1].splice(2, 0, ['道具', '道具']); M.PAGE['道具'] = (x, y, w, h) => page(M, x, y, w, h); })();
  function page(M, x, y, w, h) { if (G.SZITEMS && (M._szSync = (M._szSync || 0) + 1) % 30 === 1) G.SZITEMS.sync();   /* r3.773.0：終章劇情道具照旗標同步（每 30 格一次） */
    const U = M.ui, fs = G.FS(), c = inv(), ids = Object.keys(IT).filter(k => c[k] > 0).sort((a, b) => (IT[a].key ? 1 : 0) - (IT[b].key ? 1 : 0)), lw = Math.min(390, w * 0.58);   /* 能用的排前面，劇情道具排後面 */
    U.box(x, y, lw, h); const rh = 44 * fs, off = U.scrollArea ? U.scrollArea('itm', x, y + 6, lw, h - 12, ids.length * rh + 8) : 0; let yy = y + 10 + off;   /* r3.773.0：道具多了可以捲動 */
    if (U.clip) U.clip(x, y + 4, lw, h - 8);
    if (!ids.includes(M.sel.itm)) M.sel.itm = ids[0];
    for (const id of ids) { const it = IT[id], sel = M.sel.itm === id; if (yy < y - rh || yy > y + h) { yy += rh; continue; } ctx.fillStyle = sel ? 'rgba(243,217,138,.18)' : 'rgba(255,255,255,.04)'; G.rr(x + 8, yy, lw - 16, rh - 6, 8); ctx.fill();
      const im = icon(id), s = rh - 14; if (im) ctx.drawImage(im, x + 14, yy + 4, s, s); else if (it.tea && G.drawIcon && it.ic) G.drawIcon(it.ic, x + 14, yy + 4, s); else { ctx.fillStyle = 'rgba(240,138,160,.35)'; G.rr(x + 14, yy + 4, s, s, 6); ctx.fill(); G.txt(it.n[0], x + 14 + s / 2, yy + 4 + s / 2, 14, '#fff3e0', 'center', G.FONT, 900); }
      G.txt(it.n, x + 22 + s, yy + rh * 0.32, 12, it.key ? '#d9c79a' : '#f3ead8', 'left', G.FONT, 700); G.txt(it.key ? '劇情道具' : it.d, x + 22 + s, yy + rh * 0.62, 9.5, '#b8ab94', 'left', G.FONT, 500);
      G.txt('×' + c[id], x + lw - 18, yy + rh * 0.4, 12, '#f3d98a', 'right', G.FONT, 700); U.hit(x + 8, yy, lw - 16, rh - 6, () => { M.sel.itm = id; }); yy += rh; }
    if (U.clip) ctx.restore();
    if (!ids.length) G.txt('沒有道具。用各地的貨幣，可以在兌換處換到。', x + lw / 2, y + 40, 11, '#9a8f7c', 'center');
    const cx = x + lw + 10, cw = w - lw - 10; U.box(cx, y, cw, h); let ty = y + 22;
    const sel = M.sel.itm && IT[M.sel.itm];
    if (sel) { G.txt(sel.n, cx + 16, ty, 15, '#f3ead8', 'left', G.FONT, 900); ty += 26; G.txt(sel.d, cx + 16, ty, 11, '#d8cbb0', 'left', G.FONT, 500); ty += 20;
      if (sel.key) { G.txt('劇情道具：收在身上，不能使用。', cx + 16, ty, 10, '#9a8f7c', 'left', G.FONT, 500); ty += 30; }   /* r3.773.0 */
      else { G.txt('同一種效果不疊加，再用會重新計時。', cx + 16, ty, 10, '#9a8f7c', 'left', G.FONT, 500); ty += 26;
      U.button(cx + 16, ty, 120, 30, '使用', () => use(M.sel.itm), 'main'); ty += 50; } }
    G.txt('目前的效果', cx + 16, ty, 12, '#f3d98a', 'left', G.FONT, 700); ty += 12; const b = buf(), R = [];   /* r3.810.0：每列＝圖示＋名稱＋剩餘時間（右對齊）；多了在框內捲動 */
    for (const e in b) { if (!(b[e].t > 0) || !IT[b[e].id]) continue; R.push({ im: icon(b[e].id), n: IT[b[e].id].n, t: b[e].t }); }
    try { const S2 = G.SHOP2, fd = d().food || {}, BI = G.BUFF && G.BUFF.I; if (S2 && BI) for (const c of ['food', 'drink']) { const f = S2.TEA.find(o => o.c === c && fd[o.k]); if (!f) continue;   /* r3.797.0：茶點（食物／飲品）也列出來 */
        const o = (BI[f.b] || []).find(q => q.src === 'tea:' + c && q.t > 0); if (!o) continue; R.push({ im: ic2(f.ic), n: f.n, t: o.t, tag: c === 'food' ? '食' : '飲' }); } } catch (x) {}
    const fs2 = G.FS(), rh2 = Math.round(26 * fs2), top2 = ty, bot2 = y + h - 50, vh2 = Math.max(rh2, bot2 - top2);
    if (!R.length) G.txt('（沒有）', cx + 16, ty + 10, 11, '#9a8f7c', 'left', G.FONT, 500);
    else { const off2 = U.scrollArea ? U.scrollArea('itmfx', cx + 8, top2, cw - 16, vh2, R.length * rh2 + 4) : 0; if (U.clip) U.clip(cx + 8, top2, cw - 16, vh2); let yy = top2 + off2;
      for (const r of R) { if (yy + rh2 >= top2 && yy <= top2 + vh2) { const s2 = rh2 - 8; ctx.fillStyle = 'rgba(255,255,255,.05)'; G.rr(cx + 12, yy + 2, cw - 24, rh2 - 4, 6); ctx.fill();
          if (r.im) ctx.drawImage(r.im, cx + 16, yy + 4, s2, s2); else { ctx.fillStyle = 'rgba(240,138,160,.35)'; G.rr(cx + 16, yy + 4, s2, s2, 4); ctx.fill(); G.txt(r.n[0], cx + 16 + s2 / 2, yy + 4 + s2 / 2, 10, '#fff3e0', 'center', G.FONT, 900); }
          G.txt(r.n + (r.tag ? '（' + r.tag + '）' : ''), cx + 22 + s2, yy + rh2 / 2, 11, '#e8dcc4', 'left', G.FONT, 600); G.txt(mmss(r.t), cx + cw - 18, yy + rh2 / 2, 11, '#f3d98a', 'right', G.FONT, 700); }
        yy += rh2; }
      if (U.clip) ctx.restore(); if (R.length * rh2 + 4 > vh2) G.txt('↕ 可捲動', cx + cw - 18, top2 - 8, 9, '#9a8f7c', 'right', G.FONT, 500); }
    ty = y + h - 40; G.txt('獵魔徽章 ' + coin('vpk') + '　神諭石 ' + coin('olk'), cx + 16, ty, 10, '#b8ab94', 'left', G.FONT, 500); G.txt('英靈之證 ' + coin('eiyu') + '　妖玉 ' + coin('yg'), cx + 16, ty + 18, 10, '#b8ab94', 'left', G.FONT, 500); }

  /* ---------- 兌換 ---------- */
  function buy(id, n, back) { const it = IT[id], have = inv()[id] || 0; n = Math.min(n, 99 - have); if (n <= 0) { G.UI.toast('最多帶 99 個'); return; } const cost = it.p * n;
    if (coin(it.cur) < cost) { G.UI.toast(CUR[it.cur] + '不夠（' + coin(it.cur) + '／' + cost + '）'); if (back) G.STORY.later(4, back); return; }
    d()[it.cur] -= cost; add(id, n); G.UI.toast('換到了 ' + it.n + ' ×' + n); if (back) G.STORY.later(4, back); }
  const rows = (cur, back) => Object.keys(IT).filter(k => IT[k].cur === cur).map(id => { const it = IT[id];
    return { label: it.n + '　' + it.p, then: [nar(it.n + '：' + it.d + '（持有 ' + (inv()[id] || 0) + '）'), { choice: [{ label: '換 1 個（' + it.p + '）', then: [{ do: () => buy(id, 1, back) }] }, { label: '換 5 個（' + it.p * 5 + '）', then: [{ do: () => buy(id, 5, back) }] }, { label: '再看看', then: [{ do: () => back && back() }] }] }] }; });
  function shopVP() { G.DLG.start([say('亞瑟', '徽章帶來了？……說吧，要什麼。（獵魔徽章 ' + coin('vpk') + '）'), { choice: rows('vpk', shopVP).concat([{ label: '離開', then: [] }]) }]); }
  function shopOL() { G.DLG.start([say('雅典娜', '神諭石，是眾神認可的證明。（神諭石 ' + coin('olk') + '）'), { choice: rows('olk', shopOL).concat([{ label: '離開', then: [] }]) }]); }
  /* 亞瑟：E02 酒館前（vp_end 後） */
  (function hk() { const HB = G.HUB; if (!HB || !HB.marks) return setTimeout(hk, 100); setInterval(() => { try { if (G.SC.id !== 'E02' || !F().vp_end || HB.marks.some(m => m.id === 'vpk_shop')) return; HB.marks.push({ id: 'vpk_shop', x: 500, y: 478, label: '獵魔兌換', kind: 'talk', main: false, run: () => G.ITEMS.shopVP() }); } catch (x) {} }, 900); })();
  /* 妖玉交換所 */
  (function sh() { const S = G.SHOP; if (!S) return setTimeout(sh, 100); const xr0 = S.xrows; S.xrows = (ty, id, pay) => { const L = xr0 ? xr0(ty, id, pay) : []; if (ty !== 'yg') return L; const it = IT.yg_maneki;
      return L.concat([{ n: it.n, d: it.d, ic: it.ic, p: it.p, sub: '持有 ' + (inv().yg_maneki || 0) + '・妖玉', buy: () => { if ((inv().yg_maneki || 0) >= 99) { G.UI.toast('最多帶 99 個'); return; } if (!pay(it.p, '妖玉')) return; add('yg_maneki', 1); G.UI.toast('換到了 ' + it.n); } }]); }; })();
  G.ITEMS = { IT, CUR, use, add, buf, inv, coin, give, rows, shopVP, shopOL, on };
})();
